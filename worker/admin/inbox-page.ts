/**
 * inbox-page.ts - Buzon de mensajes del formulario (tabla contact_messages).
 *   GET  /admin/mensajes                 lista, 25 por pagina (?estado=, ?destacados=1, ?pagina=)
 *   GET  /admin/mensaje/:id              detalle (abrirlo NO lo marca leido)
 *   POST /admin/mensaje/:id/estado       estado=new|read|archived
 *   POST /admin/mensaje/:id/destacar     valor=1|0
 *   POST /admin/mensaje/:id/borrar       confirm=borrar (borrado definitivo)
 * DATOS PERSONALES: todo lo guardado se escapa; el email es texto (sin mailto).
 * Ni el flash (cookie) ni la auditoria llevan nombre, email, asunto ni mensaje:
 * solo el id y el cambio. Si la tabla no existe (0003 sin aplicar), aviso.
 */
import { type D1Like, isMissingTable } from '../db';
import { MESSAGE_RETENTION_DAYS } from '../retention';
import { recordAudit } from './audit';
import { esc, filterLink, flashBlock, fmt, fmtDate, notice, pager, section, table } from './components';
import { redirect, type Flash } from './flash';
import { header, page } from './layout';
import { errorPage } from './pages';
import { MAX_PAGES, MESSAGE_PAGE_SIZE, type MessageEstado, messagesQuery, pageCount, parseMessageFilters } from './params';
import { countMessages, deleteMessage, getMessage, listMessages, type MessageStatus, setMessageStarred, setMessageStatus } from './inbox';
import type { AdminDeps } from './router';

const BASE = '/admin/mensajes';
const msgPath = (id: number) => `/admin/mensaje/${id}`;
export const MISSING_MESSAGES_MSG = 'Falta aplicar la migración 0003: el buzón de mensajes aún no está activado.';
const missingBody = `<p>${esc(MISSING_MESSAGES_MSG)}</p><p class="muted">El formulario sigue enviando los mensajes por correo y el resto del panel funciona igual.</p>`;

const ESTADOS: { v: MessageEstado; label: string }[] = [
  { v: 'entrada', label: 'Entrada (nuevos y leídos)' },
  { v: 'new', label: 'Nuevos' },
  { v: 'read', label: 'Leídos' },
  { v: 'archived', label: 'Archivados' },
  { v: 'todos', label: 'Todos' },
];
const STATUS_LABEL: Record<MessageStatus, string> = { new: 'nuevo', read: 'leído', archived: 'archivado' };
const LANG_LABEL: Record<string, string> = { es: 'Español', en: 'Inglés', ca: 'Catalán' };

export function statusTag(s: string): string {
  const label = (STATUS_LABEL as Record<string, string>)[s];
  if (!label) return `<code>${esc(s)}</code>`;
  return `<span class="tag${s === 'new' ? ' tag-ok' : ''}">${esc(label)}</span>`;
}
const starMark = (starred: number) => (starred ? ' <span class="tag tag-warn">destacado</span>' : '');

function missingPage(email: string, flash: Flash | null, inbox?: number | null): Response {
  return page('Mensajes', `${header('Mensajes', 'Formulario de contacto')}${flashBlock(flash)}${notice('warn', missingBody)}`, { active: 'mensajes', email, inbox });
}

export async function messagesPage(db: D1Like, url: URL, email: string, flash: Flash | null = null, inbox?: number | null): Promise<Response> {
  const f = parseMessageFilters(url.searchParams);
  const q = { estado: f.estado, destacados: f.destacados };
  let total: number;
  try {
    total = await countMessages(db, q);
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return missingPage(email, flash, inbox);
  }
  const pages = pageCount(total, MESSAGE_PAGE_SIZE);
  if (f.pagina !== null && f.pagina > pages) return redirect(url, BASE + messagesQuery(f, pages));
  const current = f.pagina ?? 1;
  const rows = await listMessages(db, q, MESSAGE_PAGE_SIZE, (current - 1) * MESSAGE_PAGE_SIZE);
  const filtered = f.estado !== 'entrada' || f.destacados;

  const opt = (e: (typeof ESTADOS)[number]) => `<option value="${e.v === 'entrada' ? '' : e.v}"${f.estado === e.v ? ' selected' : ''}>${esc(e.label)}</option>`;
  const form = `<form method="get" action="${BASE}" class="filters" aria-label="Filtrar mensajes">
<label><span>Estado</span><select name="estado">${ESTADOS.map(opt).join('')}</select></label>
<label class="check"><input type="checkbox" name="destacados" value="1"${f.destacados ? ' checked' : ''}><span>Solo destacados</span></label>
<div class="filter-actions"><button>Filtrar</button>${filtered ? `<a class="button-ghost" href="${BASE}">Limpiar filtros</a>` : ''}</div></form>`;
  const list = rows.length
    ? table(
        [{ label: 'Fecha' }, { label: 'De' }, { label: 'Asunto y extracto' }, { label: 'Estado' }],
        rows.map((r) => [
          `<span class="date">${fmtDate(r.created_at)}</span>`,
          `<a href="${msgPath(r.id)}"${r.status === 'new' ? ' class="unread"' : ''}>${esc(r.name)}</a><span class="slug">${esc(r.email)}</span>`,
          `${r.subject ? `<b>${esc(r.subject)}</b> ` : ''}<span class="muted">${esc(r.preview.replace(/\s+/g, ' '))}${r.preview.length >= 120 ? '…' : ''}</span>`,
          `${filterLink(BASE + messagesQuery({ estado: r.status, destacados: f.destacados }), statusTag(r.status), f.estado === r.status)}${
            r.starred ? ` ${filterLink(BASE + messagesQuery({ estado: f.estado, destacados: true }), starMark(1).trim(), f.destacados)}` : ''
          }`,
        ]),
        '',
        `Mensajes, página ${current} de ${pages}`,
        true,
      )
    : `<p class="empty">${filtered ? `Ningún mensaje coincide con los filtros. <a href="${BASE}">Limpiar filtros</a>` : 'No hay mensajes en la bandeja de entrada.'}</p>`;
  const shown = total > MAX_PAGES * MESSAGE_PAGE_SIZE ? `<p class="muted">Solo se pueden recorrer los ${fmt(MAX_PAGES * MESSAGE_PAGE_SIZE)} más recientes.</p>` : '';
  const exportLink = total ? ` · <a href="${esc(`/admin/mensajes.csv${messagesQuery(f)}`)}" download>Exportar CSV</a>` : '';
  const summary = `<p class="muted gap">${fmt(total)} ${total === 1 ? 'mensaje' : 'mensajes'}${filtered ? ' con los filtros actuales' : ''}${pages > 1 ? ` · página ${fmt(current)} de ${fmt(pages)}` : ''} · se borran a los ${MESSAGE_RETENTION_DAYS} días${exportLink}</p>`;
  return page(
    'Mensajes',
    `${header('Mensajes', 'Formulario de contacto')}${flashBlock(flash)}
${form}${summary}${shown}<div class="gap">${list}</div>${pager(current, pages, (n) => BASE + messagesQuery(f, n), 'Paginación de mensajes')}`,
    {
      active: 'mensajes',
      email,
      inbox,
      statusBar: [esc(`${fmt(rows.length)} de ${fmt(total)} en pantalla`), esc(`Se borran a los ${MESSAGE_RETENTION_DAYS} días`)],
    },
  );
}

const notFound = () => errorPage(404, 'No encontrado', `Mensaje no encontrado. <a href="${BASE}">Volver a mensajes</a>`);

export async function messageDetail(db: D1Like, id: number, email: string, flash: Flash | null = null, inbox?: number | null): Promise<Response> {
  let m;
  try {
    m = await getMessage(db, id);
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return missingPage(email, flash, inbox);
  }
  if (!m) return notFound();
  const p = msgPath(m.id);
  const btn = (action: string, field: string, value: string, label: string) =>
    `<form method="post" action="${p}/${action}"><input type="hidden" name="${field}" value="${value}"><button class="button-ghost">${label}</button></form>`;
  const actions = `<div class="row-actions">${
    m.status === 'new' ? btn('estado', 'estado', 'read', 'Marcar como leído') : m.status === 'read' ? btn('estado', 'estado', 'new', 'Marcar como no leído') : ''
  }${btn('destacar', 'valor', m.starred ? '0' : '1', m.starred ? 'Quitar destacado' : 'Destacar')}${
    m.status === 'archived' ? btn('estado', 'estado', 'read', 'Sacar del archivo') : btn('estado', 'estado', 'archived', 'Archivar')
  }</div>`;
  const dl = `<dl class="meta-list">
<dt>Nombre</dt><dd>${esc(m.name)}</dd>
<dt>Email</dt><dd><span class="mono">${esc(m.email)}</span></dd>
<dt>Asunto</dt><dd>${m.subject ? esc(m.subject) : '<span class="muted">(sin asunto)</span>'}</dd>
<dt>Idioma</dt><dd>${esc(LANG_LABEL[m.lang] ?? 'No indicado')}</dd>
<dt>Recibido</dt><dd><span class="date">${fmtDate(m.created_at)}</span></dd>
<dt>Estado</dt><dd>${statusTag(m.status)}${starMark(m.starred)}</dd>
</dl>`;
  const danger = `<form method="post" action="${p}/borrar" class="panel danger-zone"><label><span>Escribe <code>borrar</code> para eliminar este mensaje para siempre</span><input name="confirm" autocomplete="off"></label><div class="actions"><button class="danger">Borrar definitivamente</button></div></form>`;
  return page(
    m.subject || 'Mensaje',
    `${header(m.subject || '(sin asunto)', `Mensaje n.º ${m.id}`, `<a href="${BASE}">Mensajes</a>`)}${flashBlock(flash)}
${actions}
${section('Datos', dl)}
${section('Mensaje', `<div class="msg-body">${esc(m.message)}</div>`)}
${section('Zona peligrosa', danger)}`,
    { active: 'mensajes', email, inbox, statusBar: [esc(`Mensaje n.º ${m.id}`), 'Abrirlo no lo marca como leído'] },
  );
}

/** POST /admin/mensaje/:id/(estado|destacar|borrar). El router ya comprobo Access y Origin. */
export async function messageAction(db: D1Like, url: URL, id: number, action: string, form: FormData, deps: AdminDeps, actor: string): Promise<Response> {
  try {
    return await runAction(db, url, id, action, form, deps, actor);
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return errorPage(503, 'Buzón no disponible', esc(MISSING_MESSAGES_MSG));
  }
}

async function runAction(db: D1Like, url: URL, id: number, action: string, form: FormData, deps: AdminDeps, actor: string): Promise<Response> {
  const p = msgPath(id);
  if (action === 'estado') {
    const s = String(form.get('estado') ?? '');
    if (s !== 'new' && s !== 'read' && s !== 'archived') return errorPage(422, 'Datos no válidos', `Estado no válido. <a href="${p}">Volver al mensaje</a>`);
    const before = await getMessage(db, id);
    if (!before) return notFound();
    if ((await setMessageStatus(db, id, s)) === 0) return notFound();
    const archiveChange = s === 'archived' || before.status === 'archived';
    await recordAudit(
      db,
      archiveChange
        ? { actor, action: 'message.archive', app_slug: null, detail: { id, archived: s === 'archived' ? 1 : 0 } }
        : { actor, action: 'message.read', app_slug: null, detail: { id, status: s } },
      deps.now,
    );
    const msg = s === 'archived' ? 'Mensaje archivado.' : archiveChange ? 'Mensaje sacado del archivo.' : s === 'read' ? 'Mensaje marcado como leído.' : 'Mensaje marcado como no leído.';
    return redirect(url, s === 'archived' ? BASE : p, { kind: 'ok', msg });
  }
  if (action === 'destacar') {
    const v = String(form.get('valor') ?? '');
    if (v !== '0' && v !== '1') return errorPage(422, 'Datos no válidos', `Valor no válido. <a href="${p}">Volver al mensaje</a>`);
    if ((await setMessageStarred(db, id, v === '1')) === 0) return notFound();
    await recordAudit(db, { actor, action: 'message.star', app_slug: null, detail: { id, starred: Number(v) } }, deps.now);
    return redirect(url, p, { kind: 'ok', msg: v === '1' ? 'Mensaje destacado.' : 'Destacado quitado.' });
  }
  // borrar
  if (String(form.get('confirm') ?? '').trim().toLowerCase() !== 'borrar') {
    if (!(await getMessage(db, id))) return notFound();
    return redirect(url, p, { kind: 'error', msg: 'No se ha borrado: escribe «borrar» para confirmar.' });
  }
  if ((await deleteMessage(db, id)) === 0) return notFound();
  await recordAudit(db, { actor, action: 'message.delete', app_slug: null, detail: { id } }, deps.now);
  return redirect(url, BASE, { kind: 'ok', msg: `Mensaje n.º ${id} borrado definitivamente.` });
}
