/**
 * today-page.ts - Hoy (GET /admin): que hay pendiente y como va todo.
 *
 * Solo lee D1, nunca Cloudflare. Cada bloque falla por separado: un error de
 * D1 en uno deja un aviso fijo ahi y el resto de la pagina sigue.
 */
import { type D1Like, nowSec } from '../db';
import { esc, flashBlock, fmt, notice } from './components';
import type { Flash } from './flash';
import { contactMessagesSince, listMessages } from './inbox';
import { appDot, appState, header, page } from './layout';
import { type AppHealth, appHealth, contactCounts } from './queries';
import { dayLong, dayMedium, madridDay } from './time';

const DAY = 86400;
const APPS_FAIL = '<p>No se han podido leer las apps. Recarga la página para volver a intentarlo.</p>';

const plural = (n: number, one: string, many: string) => `${fmt(n)} ${n === 1 ? one : many}`;

/** «20 de diciembre»; con el año si queda tan lejos que confunde. */
const when = (sec: number, t: number) => dayMedium(sec) + (t - sec > 300 * DAY ? ` de ${madridDay(sec).slice(0, 4)}` : '');

const block = (id: string, title: string, body: string) => `<section aria-labelledby="${id}"><h2 id="${id}">${title}</h2>${body}</section>`;
const rows = (items: string[]) => (items.length ? `<ul class="rows" role="list">${items.join('')}</ul>` : '');

/** Fila de Pendiente: toda la fila es el enlace. */
const todo = (href: string, title: string, action: string, detail: string) =>
  `<li><a class="row todo" href="${esc(href)}"><b>${esc(title)}</b><span class="act">${action}</span>${detail ? `<p>${esc(detail)}</p>` : ''}</a></li>`;

/** Fila de Estado: punto y nombre, detalle y estado. */
const state = (name: string, detail: string, label: string, warn: boolean) => `<li class="row st"><b>${name}</b><p>${esc(detail)}</p><span class="${warn ? 'tag-warn' : 'muted'}">${esc(label)}</span></li>`;

/** «El ultimo, de X: asunto»; vacio si no se puede leer (el recuento ya sale). */
async function lastMessage(db: D1Like, n: number): Promise<string> {
  try {
    const [m] = await listMessages(db, { estado: 'new', destacados: false }, 1, 0);
    if (!m) return '';
    return `${n === 1 ? 'De' : 'El último, de'} ${m.name}${m.subject ? `: ${m.subject}` : ', sin asunto'}`;
  } catch {
    return '';
  }
}

/** Ritmo que llevaba una app antes de callarse. */
function pace(perDay: number): string {
  if (perDay < 0.75) return 'Antes enviaba menos de un evento al día';
  const n = Math.round(perDay);
  return n < 2 ? 'Antes enviaba alrededor de un evento al día' : `Antes enviaba unos ${fmt(n)} eventos al día`;
}

async function pending(db: D1Like, apps: AppHealth[] | null, inbox: number | null, t: number): Promise<string> {
  const items: string[] = [];
  if (inbox) items.push(todo('/admin/mensajes?estado=new', plural(inbox, 'mensaje sin leer', 'mensajes sin leer'), 'Leer', await lastMessage(db, inbox)));
  for (const a of apps ?? [])
    if (a.state === 'quiet' && a.last_at !== null)
      items.push(todo(`/admin/app/${a.slug}`, `${a.name} lleva ${Math.floor((t - a.last_at) / DAY)} días sin enviar nada`, 'Revisar', a.perDay > 0 ? pace(a.perDay) : ''));
  const fails = (inbox === null ? notice('error', '<p>No se han podido leer los mensajes. Recarga la página para volver a intentarlo.</p>') : '') + (apps ? '' : notice('error', APPS_FAIL));
  if (items.length || fails || !apps) return fails + rows(items);
  const all = !apps.length ? '' : apps.every((a) => a.state === 'ok') ? ' y todas las apps envían datos' : ' y ninguna app está callada';
  return `<p class="empty">Nada pendiente. No hay mensajes sin leer${all}.</p>`;
}

async function formRow(db: D1Like, t: number): Promise<string> {
  const [counts, stored] = await Promise.all([contactCounts(db, t), contactMessagesSince(db, t - 30 * DAY)]);
  const of = (type: string) => counts.find((c) => c.type === type);
  const sent = stored ?? of('contact_sent')?.n ?? 0;
  const failed = of('contact_failed')?.n ?? 0;
  // Manda el ultimo intento: ni un mensaje antiguo tapa un fallo reciente, ni un fallo ya superado avisa
  const bad = (of('contact_failed')?.last ?? 0) > (of('contact_sent')?.last ?? 0);
  const detail = `${plural(sent, 'mensaje', 'mensajes')} en 30 días${failed ? `, ${plural(failed, 'envío fallido', 'envíos fallidos')}` : ''}`;
  return state(`${appDot(bad ? 'quiet' : 'ok')}Formulario`, detail, bad ? 'Con fallos' : 'Funciona', bad);
}

function appRow(a: AppHealth, t: number): string {
  const detail =
    a.last_at === null ? `Creada el ${when(a.created_at, t)}, ningún evento todavía` : a.c24 ? `${plural(a.c24, 'evento', 'eventos')} en 24 horas` : `Último evento el ${when(a.last_at, t)}`;
  const s = appState(a.state);
  return state(`${appDot(a.state)}<a href="/admin/app/${esc(a.slug)}">${esc(a.name)}</a>`, detail, s[0].toUpperCase() + s.slice(1), a.state === 'quiet');
}

async function status(db: D1Like, apps: AppHealth[] | null, t: number): Promise<string> {
  const items: string[] = [];
  let fails = '';
  try {
    items.push(await formRow(db, t));
  } catch {
    fails += notice('error', '<p>No se ha podido leer el estado del formulario.</p>');
  }
  if (apps) items.push(...apps.map((a) => appRow(a, t)));
  else fails += notice('error', APPS_FAIL);
  return fails + rows(items);
}

/** GET /admin. Sin D1 responde 503 con el aviso; con D1 en error, 200 y avisos por bloque. */
export async function today(db: D1Like | null, deps: { now?: () => Date }, email: string, flash: Flash | null = null, inbox: number | null = null): Promise<Response> {
  const t = nowSec(deps.now);
  const head = header('Hoy', dayLong(t)) + flashBlock(flash);
  if (!db) {
    const missing = notice('error', '<p>Sin base de datos: falta el binding D1 (DB) en el Worker. Las apps y los mensajes no están disponibles.</p>');
    return page('Hoy', head + missing, { status: 503, active: 'hoy', email, inbox });
  }
  const apps = await appHealth(db, t).catch(() => null);
  const [p, s] = await Promise.all([pending(db, apps, inbox, t), status(db, apps, t)]);
  return page('Hoy', `${head}${block('pe-t', 'Pendiente', p)}${block('es-t', 'Estado', s)}`, { active: 'hoy', email, inbox });
}
