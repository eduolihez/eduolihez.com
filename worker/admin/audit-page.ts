/**
 * audit-page.ts - GET /admin/auditoria: registro de acciones del panel, 50 por
 * pagina (mismo patron que los eventos del detalle), con filtros ?accion= y
 * ?proyecto= que se mantienen al paginar. Si la tabla admin_audit aun no existe
 * (migracion 0002 sin aplicar) sale un aviso y el resto del panel sigue igual.
 * Las limpiezas diarias (cron.*) solo salen al filtrar por ellas: ver audit.ts.
 */
import { type D1Like, isMissingTable } from '../db';
import { AUDIT_ACTIONS, AUDIT_RETENTION_DAYS, type AuditAction, countAudit, isAuditAction, listAudit, stepNames } from './audit';
import { esc, filterLink, flashBlock, fmt, fmtDate, notice, pager, table } from './components';
import { redirect, type Flash } from './flash';
import { header, page } from './layout';
import { AUDIT_PAGE_SIZE, auditQuery, MAX_PAGES, pageCount, parseAuditFilters, SLUG_FILTER_RE } from './params';

const BASE = '/admin/auditoria';
export const MISSING_TABLE_MSG = 'La auditoría aún no está activada: falta aplicar la migración 0002.';

export const ACTION_LABELS: Record<AuditAction, string> = {
  'app.create': 'App creada',
  'app.key_rotate': 'Clave rotada',
  'app.origins_update': 'Orígenes cambiados',
  'app.delete': 'App borrada',
  'message.read': 'Mensaje leído / no leído',
  'message.star': 'Mensaje destacado',
  'message.archive': 'Mensaje archivado',
  'message.delete': 'Mensaje borrado',
  'message.export': 'Buzón exportado',
  'cert.pin': 'Certificación fijada',
  'cert.unpin': 'Certificación quitada',
  'cert.reorder': 'Certificación reordenada',
  'cron.ok': 'Limpieza diaria hecha',
  'cron.fail': 'Limpieza diaria con fallos',
};

const plural = (n: number, one: string, many: string) => `${fmt(n)} ${n === 1 ? one : many}`;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Detalle legible a partir del JSON guardado; si no se reconoce, el JSON tal cual (escapado). */
export function auditDetail(action: string, json: string | null): string {
  if (!json) return '<span class="muted">—</span>';
  let d: Record<string, unknown> | null = null;
  try {
    const v = JSON.parse(json);
    d = v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    d = null;
  }
  if (d) {
    const [o, before, after, events] = [num(d.origins), num(d.before), num(d.after), num(d.events)];
    if (action === 'app.create' && o !== null) return esc(plural(o, 'origen', 'orígenes'));
    if (action === 'app.origins_update' && before !== null && after !== null) return esc(`Orígenes: ${fmt(before)} → ${fmt(after)}`);
    if (action === 'app.delete' && events !== null) return esc(`${plural(events, 'evento borrado', 'eventos borrados')}`);
    const rows = num(d.rows);
    if (action === 'message.export' && rows !== null) return esc(`${plural(rows, 'mensaje', 'mensajes')} en CSV${typeof d.estado === 'string' && d.estado !== 'entrada' ? ` · estado ${d.estado}` : ''}${d.destacados ? ' · destacados' : ''}`);
    if (action === 'cert.reorder' && typeof d.orden === 'string') return esc(d.orden);
    if (action.startsWith('cert.') && typeof d.cert === 'string') {
      const dir = num(d.dir);
      return esc(`${d.cert}${action === 'cert.reorder' && dir !== null ? (dir < 0 ? ' · subida' : ' · bajada') : ''}`);
    }
    if (action === 'cron.fail' && typeof d.fallos === 'string') return esc(`No se pudo limpiar: ${stepNames(d.fallos)}`);
    const id = num(d.id);
    if (action.startsWith('message.') && id !== null) {
      const ref = `Mensaje n.º ${id}`;
      if (action === 'message.read' && (d.status === 'read' || d.status === 'new')) return esc(`${ref}: ${d.status === 'read' ? 'leído' : 'no leído'}`);
      if (action === 'message.star' && num(d.starred) !== null) return esc(`${ref}: ${d.starred ? 'destacado' : 'sin destacar'}`);
      if (action === 'message.archive' && num(d.archived) !== null) return esc(`${ref}: ${d.archived ? 'archivado' : 'sacado del archivo'}`);
      if (action === 'message.delete') return esc(`${ref}: borrado definitivo`);
    }
  }
  return `<code>${esc(json.slice(0, 200))}</code>`;
}

/** Acciones que conviene ver de un vistazo: lo que se borro y lo que fallo. */
const WARN_ACTIONS: readonly string[] = ['app.delete', 'message.delete', 'cron.fail'];

const actionCell = (a: string) => {
  const label = (ACTION_LABELS as Record<string, string>)[a];
  if (!label) return `<code>${esc(a)}</code>`;
  return `<span class="tag${WARN_ACTIONS.includes(a) ? ' tag-warn' : ''}">${esc(label)}</span>`;
};

/** Slug enlazado al detalle (si existe) y enlace «filtrar» que acota la auditoria a esa app. */
const projectCell = (slug: string | null, exists: number, f: { accion: string | null; proyecto: string | null }) => {
  if (!slug) return '<span class="muted">—</span>';
  const name = exists ? `<a href="/admin/app/${esc(slug)}"><code>${esc(slug)}</code></a>` : `<code>${esc(slug)}</code> <span class="muted">(borrada)</span>`;
  if (!SLUG_FILTER_RE.test(slug)) return name;
  return `${name} ${filterLink(BASE + auditQuery({ accion: f.accion, proyecto: slug }), `filtrar<span class="sr-only"> por ${esc(slug)}</span>`, f.proyecto === slug)}`;
};

/** Accion conocida: la etiqueta filtra la auditoria por esa accion (conserva el proyecto). */
const actionLink = (a: string, f: { accion: string | null; proyecto: string | null }) =>
  isAuditAction(a) ? filterLink(BASE + auditQuery({ accion: a, proyecto: f.proyecto }), actionCell(a), f.accion === a) : actionCell(a);

export async function auditPage(db: D1Like, url: URL, email: string, flash: Flash | null = null, inbox: number | null = null): Promise<Response> {
  const f = parseAuditFilters(url.searchParams, AUDIT_ACTIONS);
  const q = { accion: f.accion as AuditAction | null, proyecto: f.proyecto };
  const filtered = f.accion !== null || f.proyecto !== null;
  let total: number;
  try {
    total = await countAudit(db, q);
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return page('Auditoría', `${header('Auditoría', 'Acciones hechas desde el panel')}${flashBlock(flash)}${notice('warn', `<p>${esc(MISSING_TABLE_MSG)}</p><p class="muted">El resto del panel funciona igual; las acciones se registrarán cuando exista la tabla.</p>`)}`, {
      active: 'auditoria',
      email,
      inbox,
    });
  }
  const pages = pageCount(total, AUDIT_PAGE_SIZE);
  if (f.pagina !== null && f.pagina > pages) return redirect(url, BASE + auditQuery(f, pages));
  const current = f.pagina ?? 1;
  const rows = await listAudit(db, q, AUDIT_PAGE_SIZE, (current - 1) * AUDIT_PAGE_SIZE);

  const opt = (v: string, label: string) => `<option value="${esc(v)}"${(f.accion ?? '') === v ? ' selected' : ''}>${esc(label)}</option>`;
  const form = `<form method="get" action="${BASE}" class="filters" aria-label="Filtrar auditoría">
<label><span>Acción</span><select name="accion">${opt('', 'Todas')}${AUDIT_ACTIONS.map((a) => opt(a, ACTION_LABELS[a])).join('')}</select></label>
<label><span>App (slug)</span><input name="proyecto" value="${esc(f.proyecto ?? '')}" maxlength="40" autocomplete="off" placeholder="mi-app"></label>
<div class="filter-actions"><button>Filtrar</button>${filtered ? `<a class="button-ghost" href="${BASE}">Limpiar filtros</a>` : ''}</div></form>`;
  const list = rows.length
    ? table(
        [{ label: 'Fecha' }, { label: 'Actor' }, { label: 'Acción' }, { label: 'App' }, { label: 'Detalle' }],
        rows.map((r) => [`<span class="date">${fmtDate(r.at)}</span>`, esc(r.actor), actionLink(r.action, f), projectCell(r.app_slug, r.app_exists, f), auditDetail(r.action, r.detail)]),
        '',
        `Auditoría, página ${current} de ${pages}`,
        true,
      )
    : `<p class="empty">${filtered ? `Ninguna acción coincide con los filtros. <a href="${BASE}">Limpiar filtros</a>` : 'Todavía no hay acciones registradas. Aparecerán al crear, rotar, cambiar orígenes o borrar una app, y al gestionar un mensaje.'}</p>`;
  const shown = total > MAX_PAGES * AUDIT_PAGE_SIZE ? `<p class="muted">Solo se pueden recorrer las ${fmt(MAX_PAGES * AUDIT_PAGE_SIZE)} más recientes; filtra para ver las anteriores.</p>` : '';
  const summary = `<p class="muted gap">${plural(total, 'acción', 'acciones')}${filtered ? ' con los filtros actuales' : ''}${pages > 1 ? ` · página ${fmt(current)} de ${fmt(pages)}` : ''} · se conservan ${fmt(AUDIT_RETENTION_DAYS)} días</p>`;
  const cronHint = f.accion === null
    ? `<p class="muted">Las limpiezas diarias no salen en esta lista: mira <a href="${esc(BASE + auditQuery({ accion: 'cron.ok', proyecto: null }))}">las que fueron bien</a> o <a href="${esc(BASE + auditQuery({ accion: 'cron.fail', proyecto: null }))}">las que fallaron</a>.</p>`
    : '';
  const subtitle = f.accion?.startsWith('cron.') ? 'Limpiezas que hace el sistema cada noche' : 'Acciones hechas desde el panel';
  return page(
    'Auditoría',
    `${header('Auditoría', subtitle)}${flashBlock(flash)}
${form}${summary}${cronHint}${shown}<div class="gap">${list}</div>${pager(current, pages, (n) => BASE + auditQuery(f, n), 'Paginación de la auditoría')}`,
    {
      active: 'auditoria',
      email,
      inbox,
    },
  );
}
