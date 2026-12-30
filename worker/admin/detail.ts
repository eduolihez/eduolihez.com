/**
 * detail.ts - Ficha de una app (GET /admin/app/<slug>).
 *
 * Tres pestañas en la URL: Actividad (por defecto), Eventos y Clave y ajustes.
 * Cada una hace solo sus consultas. La web no tiene clave ni se borra, asi que
 * se queda sin la tercera.
 */
import { type D1Like, nowSec, WEB_SLUG } from '../db';
import { bars, block, esc, figure, flashBlock, fmt, notice, pager, plural } from './components';
import { eventData } from './event-data';
import { type Flash, redirect } from './flash';
import { header, page } from './layout';
import { errorPage } from './pages';
import { type AppTab, eventRange, eventsQuery, MAX_PAGES, PAGE_SIZE, pageCount, parseAppTab, parseEventFilters } from './params';
import { type AppRow, appStateOf, appStats, appTotals, compareText, countEvents, type EventRow, eventTypes, getApp, lastEvent, listEvents } from './queries';
import type { AdminDeps } from './router';
import { dayMedium, dayShort, dayStart, lastDays, whenDay, whenLong, whenRow } from './time';

const ALL = { tipo: null, since: null, until: null };
const LATEST = 5;
const FAR = 300 * 86400;
const NO_EVENTS = '<p class="empty">Esta app todavía no ha enviado eventos.</p>';

/** Una linea con lo que hay que saber antes de mirar nada mas. */
function status(app: AppRow, last: number | null, t: number): string {
  const lines = {
    new: () => `Sin estrenar. Creada el ${whenDay(app.created_at, t)}, ningún evento todavía`,
    ok: () => `Activa. Último evento ${lastText(last!, t)}`,
    quiet: () => `Callada. Último evento ${lastText(last!, t)}`,
  };
  return lines[appStateOf(last, t)]() + (app.has_key ? '' : '. Sin clave: todavía no puede enviar eventos');
}

/** «hoy a las 20:37»; muy atras cuenta el año, no la hora. */
function lastText(sec: number, t: number): string {
  if (t - sec > FAR) return `el ${whenDay(sec, t)}`;
  const s = whenLong(sec, t);
  return s[0].toLowerCase() + s.slice(1);
}

function tabs(base: string, current: AppTab, isWeb: boolean): string {
  const all: [AppTab, string, string][] = [
    ['actividad', '', 'Actividad'],
    ['eventos', '?ver=eventos', 'Eventos'],
    ['ajustes', '?ver=ajustes', 'Clave y ajustes'],
  ];
  const links = all
    .filter(([id]) => !(isWeb && id === 'ajustes'))
    .map(([id, query, label]) => `<a href="${esc(base + query)}"${id === current ? ' aria-current="page"' : ''}>${label}</a>`);
  return `<nav class="tabs" aria-label="Pestañas de la app">${links.join('')}</nav>`;
}

const eventRows = (events: EventRow[], t: number) =>
  `<ul class="evs" role="list">${events
    .map((e) => `<li class="ev"><span class="when">${whenRow(e.created_at, t)}</span><b>${esc(e.type)}</b>${eventData(e.payload)}</li>`)
    .join('')}</ul>`;

async function activity(db: D1Like, app: AppRow, base: string, t: number): Promise<string> {
  const labels = lastDays(t, 30);
  const [totals, stats, latest] = await Promise.all([
    appTotals(db, app.id, t),
    appStats(db, app.id, dayStart(labels[0])),
    listEvents(db, app.id, ALL, LATEST, 0),
  ]);
  const perDay = new Map(stats.daily.map((r) => [r.d, r.n]));
  const values = labels.map((d) => perDay.get(d) ?? 0);
  const max = Math.max(...values);
  const foot = max ? `Máximo ${fmt(max)}, el ${dayShort(labels[values.indexOf(max)])}` : '';
  return `<dl class="figs">${figure('Últimas 24 horas', totals.c24)}${figure('7 días', totals.c7, compareText(totals.c7, totals.p7, 7, app.created_at, t))}${figure(
    '30 días',
    totals.c30,
    compareText(totals.c30, totals.p30, 30, app.created_at, t),
  )}</dl>${bars(values, labels.map(dayShort), 150, 'Eventos por día, últimos 30 días', foot)}${block(
    'eventos',
    'Últimos eventos',
    latest.length ? `${eventRows(latest, t)}<p class="more"><a href="${esc(base)}?ver=eventos">Ver todos los eventos</a></p>` : NO_EVENTS,
  )}`;
}

async function events(db: D1Like, app: AppRow, base: string, url: URL, t: number): Promise<string | Response> {
  const f = parseEventFilters(url.searchParams);
  const q = { tipo: f.tipo, ...eventRange(f) };
  const [total, types] = await Promise.all([countEvents(db, app.id, q), eventTypes(db, app.id)]);
  const pages = pageCount(total);
  if (f.pagina !== null && f.pagina > pages) return redirect(url, base + eventsQuery(f, pages));
  const current = f.pagina ?? 1;
  const list = await listEvents(db, app.id, q, PAGE_SIZE, (current - 1) * PAGE_SIZE);

  const filtered = Boolean(f.tipo || f.desde || f.hasta);
  const clear = `${esc(base)}?ver=eventos`;
  // El tipo filtrado puede venir de un enlace antiguo y no estar en la lista
  const options = f.tipo && !types.some((o) => o.type === f.tipo) ? [{ type: f.tipo, n: total }, ...types] : types;
  const form = `<form method="get" action="${esc(base)}" class="filters" aria-label="Filtrar eventos"><input type="hidden" name="ver" value="eventos">
<label><span>Tipo</span><select name="tipo"><option value="">Todos</option>${options
    .map((o) => `<option value="${esc(o.type)}"${o.type === f.tipo ? ' selected' : ''}>${esc(o.type)} (${fmt(o.n)})</option>`)
    .join('')}</select></label>
<label><span>Desde</span><input type="date" name="desde" value="${esc(f.desde ?? '')}"></label>
<label><span>Hasta</span><input type="date" name="hasta" value="${esc(f.hasta ?? '')}"></label>
<div class="filter-actions"><button>Filtrar</button>${filtered ? `<a class="button-ghost" href="${clear}">Limpiar filtros</a>` : ''}</div></form>`;

  const warnings = f.warnings.map((w) => notice('warn', `<p>${esc(w)}</p>`)).join('');
  const capped =
    total > MAX_PAGES * PAGE_SIZE ? `<p class="muted">Solo se pueden recorrer los ${fmt(MAX_PAGES * PAGE_SIZE)} más recientes; acota con fechas para ver los anteriores.</p>` : '';
  const empty = filtered ? `<p class="empty">Ningún evento coincide con los filtros. <a href="${clear}">Limpiar filtros</a></p>` : NO_EVENTS;
  const title = plural(total, 'evento', 'eventos') + (filtered ? ' con los filtros actuales' : '');
  return `${form}${warnings}${block('lista', title, `${capped}${list.length ? eventRows(list, t) : empty}${pager(current, pages, (n) => base + eventsQuery(f, n))}`)}`;
}

function parseSaved(json: string): string[] {
  try {
    const list: unknown = JSON.parse(json || '[]');
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return [];
  }
}

async function manage(db: D1Like, app: AppRow, base: string, draft: string | null): Promise<string> {
  const n = await countEvents(db, app.id, ALL);
  const lost = n === 0 ? 'No se puede deshacer.' : `Se ${n === 1 ? 'borra también su evento' : `borran también sus ${fmt(n)} eventos`} y no se puede deshacer.`;
  const action = app.has_key ? 'Regenerar clave' : 'Generar clave';
  const key = app.has_key
    ? `La clave actual deja de funcionar al momento.${app.key_rotated_at ? ` Es del ${dayMedium(app.key_rotated_at)}.` : ''}`
    : 'Sin clave, la app no puede enviar eventos.';
  return (
    block(
      'origenes',
      'Orígenes permitidos',
      `<form method="post" action="${esc(base)}/origins" class="gap"><label><span>Desde qué webs puede enviar eventos, una por línea</span><textarea name="origins" rows="4" spellcheck="false" aria-describedby="origenes-ayuda">${esc(draft ?? parseSaved(app.allowed_origins).join('\n'))}</textarea></label><span class="hint" id="origenes-ayuda">Vacío: solo clientes sin navegador (scripts, servidores); un navegador tiene que estar en la lista.</span><div class="actions"><button>Guardar orígenes</button></div></form>`,
    ) +
    block('clave', action, `<form method="post" action="${esc(base)}/key" class="gap"><p>${key}</p><div class="actions"><button${app.has_key ? ' class="button-ghost"' : ''}>${action}</button></div></form>`) +
    block(
      'borrar',
      'Borrar app',
      `<form method="post" action="${esc(base)}/delete" class="panel danger-zone"><p>${lost}</p><label><span>Escribe «${esc(app.slug)}» para confirmarlo.</span><input name="confirm" autocomplete="off"></label><div class="actions"><button class="danger">Borrar app y eventos</button></div></form>`,
    )
  );
}

export async function detail(db: D1Like, slug: string, deps: AdminDeps, url: URL, flash: Flash | null = null, email = '', inbox: number | null = null, draft: string | null = null): Promise<Response> {
  const app = await getApp(db, slug);
  if (!app) return errorPage(404, 'No encontrado', 'App no encontrada. <a href="/admin/apps">Volver a Apps</a>');
  const t = nowSec(deps.now);
  const isWeb = app.slug === WEB_SLUG;
  const base = `/admin/app/${app.slug}`;
  const tab = parseAppTab(url.searchParams, isWeb);

  const [last, body] = await Promise.all([
    isWeb ? null : lastEvent(db, app.id),
    tab === 'eventos' ? events(db, app, base, url, t) : tab === 'ajustes' ? manage(db, app, base, draft) : activity(db, app, base, t),
  ]);
  if (body instanceof Response) return body;
  const sub = isWeb ? 'La web escribe sus propios eventos desde el Worker; no tiene clave ni se puede borrar.' : status(app, last, t);
  return page(app.display_name, header(app.display_name, sub, '<a href="/admin/apps">Apps</a>') + tabs(base, tab, isWeb) + flashBlock(flash) + body, { active: 'proyectos', email, inbox, status: draft === null ? 200 : 422 });
}
