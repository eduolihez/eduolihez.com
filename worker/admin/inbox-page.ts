/**
 * inbox-page.ts - Buzon de mensajes del formulario (tabla contact_messages).
 *   GET  /admin/mensajes                 pestanas, lista (25 por pagina) y el primer mensaje abierto
 *   GET  /admin/mensaje/:id              la misma vista con ese mensaje (abrirlo NO lo marca leido)
 *   POST /admin/mensaje/:id/estado       estado=new|read|archived (archivar pasa al siguiente)
 *   POST /admin/mensaje/:id/destacar     valor=1|0
 *   POST /admin/mensaje/:id/borrar       confirm=borrar (borrado definitivo)
 * La pestana viaja en la URL (?estado=, ?destacados=1), tambien en los POST.
 * En movil el CSS ensena la lista o el mensaje, nunca los dos (.split / .split.det).
 * DATOS PERSONALES: todo lo guardado se escapa; el mailto lo monta reply.ts.
 * Ni el flash (cookie) ni la auditoria llevan nombre, email, asunto ni mensaje:
 * solo el id y el cambio. Si la tabla no existe (0003 sin aplicar), aviso.
 */
import { type D1Like, isMissingTable } from '../db';
import { MESSAGE_RETENTION_DAYS } from '../retention';
import { recordAudit } from './audit';
import { esc, flashBlock, fmt, notice, pager } from './components';
import { redirect, type Flash } from './flash';
import { header, page } from './layout';
import { errorPage } from './pages';
import { MAX_PAGES, MESSAGE_PAGE_SIZE, type MessageEstado, type MessageFilters, messagesQuery, pageCount, parseMessageFilters } from './params';
import {
  countMessages,
  countTabs,
  deleteMessage,
  getMessage,
  listMessages,
  type MessageRow,
  type Neighbour,
  type Neighbours,
  neighbours,
  setMessageStarred,
  setMessageStatus,
  type TabCounts,
} from './inbox';
import { mailto } from './reply';
import type { AdminDeps } from './router';
import { dayMedium, whenLong, whenShort } from './time';

type View = Pick<MessageFilters, 'estado' | 'destacados'>;

const BASE = '/admin/mensajes';
const msgPath = (id: number) => `/admin/mensaje/${id}`;
export const MISSING_MESSAGES_MSG = 'Falta aplicar la migración 0003: el buzón de mensajes aún no está activado.';
const missingBody = `<p>${esc(MISSING_MESSAGES_MSG)}</p><p class="muted">El formulario sigue enviando los mensajes por correo y el resto del panel funciona igual.</p>`;

const TABS: { key: keyof TabCounts; label: string; view: View; empty: string }[] = [
  { key: 'entrada', label: 'Entrada', view: { estado: 'entrada', destacados: false }, empty: 'No hay mensajes en la bandeja de entrada.' },
  { key: 'new', label: 'Sin leer', view: { estado: 'new', destacados: false }, empty: 'No hay mensajes sin leer.' },
  { key: 'destacados', label: 'Destacados', view: { estado: 'todos', destacados: true }, empty: 'No hay mensajes destacados.' },
  { key: 'archived', label: 'Archivados', view: { estado: 'archived', destacados: false }, empty: 'No hay mensajes archivados.' },
];
const ESTADO_LABEL: Record<MessageEstado, string> = { entrada: 'Entrada', new: 'Sin leer', read: 'Leídos', archived: 'Archivados', todos: 'Todos' };
const LANG_LABEL: Record<string, string> = { es: 'en español', en: 'en inglés', ca: 'en catalán' };

const tabFor = (f: View) => TABS.find((t) => t.view.estado === f.estado && t.view.destacados === f.destacados);

/** Pestanas del buzon. Un filtro de enlaces antiguos (?estado=read...) sale como pestana extra. */
function tabsNav(f: View, counts: TabCounts, total: number): string {
  const current = tabFor(f);
  const link = (label: string, view: View, n: number, on: boolean) =>
    `<a href="${esc(BASE + messagesQuery(view))}"${on ? ' aria-current="page"' : ''}>${label} <span class="n">${fmt(n)}</span></a>`;
  const extra = current ? '' : link(`${ESTADO_LABEL[f.estado]}${f.destacados ? ', solo destacados' : ''}`, f, total, true);
  return `<nav class="tabs" aria-label="Pestañas del buzón">${TABS.map((t) => link(t.label, t.view, counts[t.key], t === current)).join('')}${extra}</nav>`;
}

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

function row(r: Awaited<ReturnType<typeof listMessages>>[number], q: string, openId: number | null, now: number): string {
  const isNew = r.status === 'new';
  return `<a class="msg${isNew ? ' new' : ''}" href="${esc(msgPath(r.id) + q)}"${r.id === openId ? ' aria-current="true"' : ''}><b>${
    isNew ? '<span class="sr-only">Sin leer: </span>' : ''
  }${esc(r.name)}</b><span>${whenShort(r.created_at, now)}</span><p>${esc(oneLine(r.subject || r.preview))}</p></a>`;
}

/** «Deshacer» de un archivado: un POST normal que devuelve el estado que tenia. */
function flashOrUndo(flash: Flash | null, q: string): string {
  if (!flash?.undo) return flashBlock(flash);
  const { id, estado } = flash.undo;
  return `<div class="ok undo" role="status"><span>${esc(flash.msg)}</span><form method="post" action="${esc(`${msgPath(id)}/estado${q}`)}"><input type="hidden" name="estado" value="${estado}"><button class="linklike">Deshacer</button></form></div>`;
}

function reading(m: MessageRow, q: string, back: string, near: { prev: Neighbour | null; next: Neighbour | null }, confirmOpen: boolean, now: number): string {
  const btn = (action: string, field: string, value: string, label: string, extra = '') =>
    `<form method="post" action="${esc(`${msgPath(m.id)}/${action}${q}`)}"><input type="hidden" name="${field}" value="${value}">${extra}<button class="button-ghost">${label}</button></form>`;
  const reply = mailto(m);
  const archived = m.status === 'archived';
  const read = archived ? '' : m.status === 'new' ? btn('estado', 'estado', 'read', 'Marcar como leído') : btn('estado', 'estado', 'new', 'Marcar como no leído');
  const archive = archived ? btn('estado', 'estado', 'read', 'Sacar del archivo') : btn('estado', 'estado', 'archived', 'Archivar', `<input type="hidden" name="antes" value="${m.status}">`);
  const star = btn('destacar', 'valor', m.starred ? '0' : '1', m.starred ? 'Quitar destacado' : 'Destacar');
  const lang = LANG_LABEL[m.lang];
  const nav = (n: Neighbour | null, label: string, none: string) => (n ? `<a href="${esc(msgPath(n.id) + q)}">${label}: ${esc(n.name)}</a>` : `<span>${none}</span>`);
  return `<article class="read" id="mensaje" tabindex="-1">
<a class="back" href="${esc(back)}">Volver a la lista</a>
<h2>${esc(m.subject || 'Sin asunto')}</h2>
<p class="meta"><bdi>${esc(m.name)}</bdi><br>${esc(m.email)}. ${whenLong(m.created_at, now)}${lang ? `, ${lang}` : ''}.</p>
${reply ? '' : '<p class="muted">La dirección no tiene un formato válido: si quieres responder, cópiala a mano.</p>\n'}<div class="row-actions">${reply ? `<a class="button" href="${esc(reply)}">Responder</a>` : ''}${archive}${read}${star}</div>
<div class="msg-body">${esc(m.message)}</div>
<nav class="msg-nav" aria-label="Otros mensajes">${nav(near.prev, 'Anterior', 'No hay anterior')}${nav(near.next, 'Siguiente', 'No hay siguiente')}</nav>
<p class="muted">Se borra solo, como máximo el ${dayMedium(m.created_at + MESSAGE_RETENTION_DAYS * 86400)}.</p>
<details class="del"${confirmOpen ? ' open' : ''}><summary>Borrar este mensaje</summary>
<form method="post" action="${esc(`${msgPath(m.id)}/borrar${q}`)}"><label><span>Escribe «borrar» para confirmarlo. No se puede deshacer.</span><input name="confirm" autocomplete="off"></label><div class="actions"><button class="danger">Borrar para siempre</button></div></form></details>
</article>`;
}

function missingPage(email: string, flash: Flash | null, inbox?: number | null): Response {
  return page('Mensajes', `${header('Mensajes', 'Formulario de contacto')}${flashBlock(flash)}${notice('warn', missingBody)}`, { active: 'mensajes', email, inbox });
}

/** Texto fijo en el log: el mensaje de D1 no se copia a ningun sitio. */
const warnDb = () => console.warn('[admin] mensajes no disponibles: error de D1');

/** Fallo al leer: la tabla ausente tiene su aviso; el resto, uno con el menu del panel (no un 500 pelado). */
function unread(e: unknown, email: string, flash: Flash | null, inbox?: number | null): Response {
  if (isMissingTable(e)) return missingPage(email, flash, inbox);
  warnDb();
  return page('Mensajes', `${header('Mensajes', 'Formulario de contacto')}${flashBlock(flash)}${notice('error', 'No se han podido leer los mensajes. Vuelve a cargar la página en un momento.')}`, { active: 'mensajes', email, inbox, status: 503 });
}

interface ViewState {
  f: View;
  total: number;
  pageNo: number;
  /** Mensaje abierto (null: solo la lista). */
  open: MessageRow | null;
  /** true en /admin/mensaje/:id: en movil se ve el mensaje y no la lista. */
  detail: boolean;
  near?: { prev: Neighbour | null; next: Neighbour | null };
}

async function render(db: D1Like, v: ViewState, now: number, email: string, flash: Flash | null, inbox?: number | null): Promise<Response> {
  const { f, total, pageNo } = v;
  const q = messagesQuery(f);
  const [counts, rows] = await Promise.all([countTabs(db), listMessages(db, f, MESSAGE_PAGE_SIZE, (pageNo - 1) * MESSAGE_PAGE_SIZE)]);
  // En la lista se ensena abierto el primero; si lo acaban de borrar, solo la lista.
  const open = v.open ?? (rows.length ? await getMessage(db, rows[0].id) : null);
  const near = v.near ?? (open ? await neighbours(db, f, open) : { prev: null, next: null });
  const pages = pageCount(total, MESSAGE_PAGE_SIZE);
  const list = rows.length ? rows.map((r) => row(r, q, open?.id ?? null, now)).join('\n') : `<p class="empty">${tabFor(f)?.empty ?? 'No hay mensajes en esta vista.'}</p>`;
  const shown = total > MAX_PAGES * MESSAGE_PAGE_SIZE ? `<p class="muted">Solo se pueden recorrer los ${fmt(MAX_PAGES * MESSAGE_PAGE_SIZE)} más recientes.</p>` : '';
  const column = `${list}${shown}${pager(pageNo, pages, (n) => BASE + messagesQuery(f, n), 'Paginación de mensajes')}`;
  const exportLink = total ? `<a href="${esc(`/admin/mensajes.csv${q}`)}" download>Exportar CSV</a> (horas en UTC)` : '';
  const body = open
    ? `<div class="split${v.detail ? ' det' : ''}"><div class="msg-list"><a class="skip" href="#mensaje">Saltar la lista</a>
${column}</div>
${reading(open, q, BASE + messagesQuery(f, pageNo), near, v.detail && flash?.kind === 'error', now)}</div>`
    : column;
  return page(
    v.detail ? open?.subject || 'Mensaje' : 'Mensajes',
    `${header('Mensajes', '', '', exportLink)}${flashOrUndo(flash, q)}
${tabsNav(f, counts, total)}
${body}`,
    { active: 'mensajes', email, inbox },
  );
}

export async function messagesPage(db: D1Like, url: URL, now: number, email: string, flash: Flash | null = null, inbox?: number | null): Promise<Response> {
  const f = parseMessageFilters(url.searchParams);
  try {
    const total = await countMessages(db, f);
    const pages = pageCount(total, MESSAGE_PAGE_SIZE);
    if (f.pagina !== null && f.pagina > pages) return redirect(url, BASE + messagesQuery(f, pages));
    return await render(db, { f, total, pageNo: f.pagina ?? 1, open: null, detail: false }, now, email, flash, inbox);
  } catch (e) {
    return unread(e, email, flash, inbox);
  }
}

const notFound = () => errorPage(404, 'No encontrado', `Mensaje no encontrado. <a href="${BASE}">Volver a mensajes</a>`);

export async function messageDetail(db: D1Like, url: URL, id: number, now: number, email: string, flash: Flash | null = null, inbox?: number | null): Promise<Response> {
  try {
    return await openMessage(db, url, id, now, email, flash, inbox);
  } catch (e) {
    return unread(e, email, flash, inbox);
  }
}

async function openMessage(db: D1Like, url: URL, id: number, now: number, email: string, flash: Flash | null, inbox?: number | null): Promise<Response> {
  const m = await getMessage(db, id);
  if (!m) return notFound();
  const parsed = parseMessageFilters(url.searchParams);
  // Enlace sin pestana a un archivado: su sitio es Archivados, no Entrada.
  const f: View = !url.searchParams.has('estado') && !parsed.destacados && m.status === 'archived' ? { estado: 'archived', destacados: false } : parsed;
  const [near, total] = await Promise.all([neighbours(db, f, m), countMessages(db, f)]);
  // La pagina de la lista en la que esta (o estaria) el mensaje.
  const pageNo = Math.min(Math.floor(near.newer / MESSAGE_PAGE_SIZE) + 1, MAX_PAGES, pageCount(total, MESSAGE_PAGE_SIZE));
  return render(db, { f, total, pageNo, open: m, detail: true, near }, now, email, flash, inbox);
}

/** POST /admin/mensaje/:id/(estado|destacar|borrar). El router ya comprobo Access y Origin. */
export async function messageAction(db: D1Like, url: URL, id: number, action: string, form: FormData, deps: AdminDeps, actor: string): Promise<Response> {
  try {
    return await runAction(db, url, id, action, form, deps, actor);
  } catch (e) {
    if (isMissingTable(e)) return errorPage(503, 'Buzón no disponible', esc(MISSING_MESSAGES_MSG));
    warnDb();
    const back = msgPath(id) + messagesQuery(parseMessageFilters(url.searchParams));
    return errorPage(503, 'No se ha podido guardar', `La base de datos no ha respondido bien. <a href="${esc(back)}">Vuelve al mensaje</a> y comprueba cómo ha quedado.`);
  }
}

/**
 * Pagina de la lista a la que volver tras borrar o archivar: la del mensaje o, si al salir de
 * la lista la deja vacia, la anterior. `stays`: el mensaje sigue en ella y tambien cuenta.
 * Tiene que existir siempre: si no, messagesPage redirige otra vez y el aviso (y su
 * «Deshacer») se pierde, porque la cookie se borra en cuanto se lee.
 */
const pageAfter = (near: Neighbours, stays = false) => pageCount(near.newer + (near.next || stays ? 1 : 0), MESSAGE_PAGE_SIZE);

async function runAction(db: D1Like, url: URL, id: number, action: string, form: FormData, deps: AdminDeps, actor: string): Promise<Response> {
  const f = parseMessageFilters(url.searchParams);
  const q = messagesQuery(f);
  const p = msgPath(id) + q;
  if (action === 'estado') {
    const s = String(form.get('estado') ?? '');
    if (s !== 'new' && s !== 'read' && s !== 'archived') return errorPage(422, 'Datos no válidos', `Estado no válido. <a href="${esc(p)}">Volver al mensaje</a>`);
    const before = await getMessage(db, id);
    if (!before) return notFound();
    // Los vecinos se buscan ANTES de archivar: despues ya no estaria en la pestana.
    const near = s === 'archived' ? await neighbours(db, f, before) : null;
    // Doble clic en Archivar: el navegador solo se queda con la segunda respuesta, asi que
    // tiene que traer el mismo «Deshacer» (el estado de antes viaja en el formulario).
    const again = s === 'archived' && before.status === 'archived';
    const antes = String(form.get('antes') ?? '');
    const prev = !again ? before.status : antes === 'new' || antes === 'read' ? antes : null;
    if ((await setMessageStatus(db, id, s)) === 0) return notFound();
    const archiveChange = s === 'archived' || before.status === 'archived';
    if (!again) {
      await recordAudit(
        db,
        archiveChange
          ? { actor, action: 'message.archive', app_slug: null, detail: { id, archived: s === 'archived' ? 1 : 0 } }
          : { actor, action: 'message.read', app_slug: null, detail: { id, status: s } },
        deps.now,
      );
    }
    const msg = s === 'archived' ? 'Mensaje archivado.' : archiveChange ? 'Mensaje sacado del archivo.' : s === 'read' ? 'Mensaje marcado como leído.' : 'Mensaje marcado como no leído.';
    if (!near) return redirect(url, p, { kind: 'ok', msg });
    const undo = prev === 'new' || prev === 'read' ? { undo: { id, estado: prev } } : {};
    // «Todos» (con Destacados) y «Archivados» siguen enseñando lo archivado.
    const stays = (f.estado === 'todos' || f.estado === 'archived') && (!f.destacados || before.starred === 1);
    return redirect(url, near.next ? msgPath(near.next.id) + q : BASE + messagesQuery(f, pageAfter(near, stays)), { kind: 'ok', msg, ...undo });
  }
  if (action === 'destacar') {
    const v = String(form.get('valor') ?? '');
    if (v !== '0' && v !== '1') return errorPage(422, 'Datos no válidos', `Valor no válido. <a href="${esc(p)}">Volver al mensaje</a>`);
    if ((await setMessageStarred(db, id, v === '1')) === 0) return notFound();
    await recordAudit(db, { actor, action: 'message.star', app_slug: null, detail: { id, starred: Number(v) } }, deps.now);
    return redirect(url, p, { kind: 'ok', msg: v === '1' ? 'Mensaje destacado.' : 'Destacado quitado.' });
  }
  // borrar
  const m = await getMessage(db, id);
  if (!m) return notFound();
  if (String(form.get('confirm') ?? '').trim().toLowerCase() !== 'borrar') {
    return redirect(url, p, { kind: 'error', msg: 'No se ha borrado: escribe «borrar» para confirmar.' });
  }
  const near = await neighbours(db, f, m);
  if ((await deleteMessage(db, id)) === 0) return notFound();
  await recordAudit(db, { actor, action: 'message.delete', app_slug: null, detail: { id } }, deps.now);
  return redirect(url, BASE + messagesQuery(f, pageAfter(near)), { kind: 'ok', msg: `Mensaje n.º ${id} borrado definitivamente.` });
}
