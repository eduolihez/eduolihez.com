/**
 * pages.ts - Pantallas del panel: lista de proyectos y errores (el detalle, en detail.ts).
 */
import { type D1Like, nowSec, WEB_SLUG } from '../db';
import { esc, filterLink, flashBlock, fmt, fmtDate, keyTag, table } from './components';
import type { Flash } from './flash';
import { header, icon, page } from './layout';
import { listQuery, parseListFilters } from './params';
import { listApps, originCount } from './queries';
import type { AdminDeps } from './router';

/** Pagina de error con su codigo HTTP. `msg` es HTML ya escapado por quien llama. */
export function errorPage(status: number, title: string, msg = '', bare = false): Response {
  const back = bare ? '<p class="hint"><a href="/admin">Volver a entrar</a></p>' : '';
  const dlg = `<div class="dlg">${icon('error', 32)}<div><p class="dlg__code">${status}</p><h1>${esc(title)}</h1>${msg ? `<p class="dlg__msg">${msg}</p>` : ''}${back}</div></div>`;
  return page(title, bare ? dlg : `<div class="panel">${dlg}</div>`, { status, bare });
}

/** Celda de proyecto: nombre enlazado al detalle y slug debajo. */
const projectCell = (a: { slug: string; display_name: string }) =>
  `<a href="/admin/app/${esc(a.slug)}">${esc(a.display_name)}</a><span class="slug">${esc(a.slug)}</span>`;

export const NEW_FORM = `<form method="post" action="/admin/apps" class="panel"><div class="fields">
<label><span>Slug</span><input name="slug" required placeholder="mi-proyecto" autocomplete="off"></label>
<label><span>Nombre</span><input name="display_name" required maxlength="100" placeholder="Mi proyecto"></label>
<label><span>Orígenes permitidos <span class="hint">(opcional)</span></span><input name="origins" placeholder="https://miproyecto.com"></label>
</div><div class="actions"><button>Crear y generar clave</button></div></form>`;

/** GET /admin/apps: todos los proyectos, con filtro por texto (?q=) y por clave (?clave=). */
export async function appsList(db: D1Like, deps: AdminDeps, sp: URLSearchParams, email: string, flash: Flash | null = null, inbox: number | null = null): Promise<Response> {
  const f = parseListFilters(sp);
  const apps = await listApps(db, nowSec(deps.now), f);
  const filtered = f.q !== null || f.clave !== null;
  const rows = apps.map((a) => {
    const n = originCount(a.allowed_origins);
    return [
      projectCell(a),
      fmt(a.c24),
      fmt(a.c7),
      fmt(a.c30),
      `<span class="date">${fmtDate(a.last_at)}</span>`,
      a.slug === WEB_SLUG ? keyTag(a.slug, a.has_key, WEB_SLUG) : filterLink(`/admin/apps${listQuery({ q: f.q, clave: a.has_key ? 'activa' : 'sin' })}`, keyTag(a.slug, a.has_key, WEB_SLUG), (f.clave === 'activa') === Boolean(a.has_key) && f.clave !== null),
      a.slug === WEB_SLUG ? '—' : fmt(n),
    ];
  });
  const opt = (v: string, label: string) => `<option value="${v}"${(f.clave ?? '') === v ? ' selected' : ''}>${label}</option>`;
  const form = `<form method="get" action="/admin/apps" class="filters" role="search" aria-label="Filtrar proyectos">
<label><span>Buscar por slug o nombre</span><input type="search" name="q" value="${esc(f.q ?? '')}" maxlength="60" autocomplete="off"></label>
<label><span>Clave</span><select name="clave">${opt('', 'Todas')}${opt('activa', 'Activa')}${opt('sin', 'Sin generar')}</select></label>
<div class="filter-actions"><button>Filtrar</button>${filtered ? '<a class="button-ghost" href="/admin/apps">Limpiar filtros</a>' : ''}</div></form>`;
  const cols = [
    { label: 'Proyecto' },
    { label: '24 h', num: true },
    { label: '7 d', num: true },
    { label: '30 d', num: true },
    { label: 'Último evento' },
    { label: 'Clave' },
    { label: 'Orígenes', num: true },
  ];
  const list = rows.length
    ? table(cols, rows, '', filtered ? 'Proyectos que coinciden con el filtro' : 'Todos los proyectos', true)
    : `<p class="empty">${filtered ? 'Ningún proyecto coincide con el filtro. <a href="/admin/apps">Limpiar filtros</a>' : 'Todavía no hay proyectos. Crea el primero abajo.'}</p>`;
  const count = `${fmt(apps.length)} ${apps.length === 1 ? 'proyecto' : 'proyectos'}${filtered ? ' con el filtro actual' : ''}`;
  return page(
    'Proyectos',
    `${header('Proyectos', count)}${flashBlock(flash)}
${form}
<div class="gap">${list}</div>`,
    {
      active: 'proyectos',
      email,
      inbox,
      windows: [{ id: 'nuevo', title: 'Nuevo proyecto', body: NEW_FORM }],
    },
  );
}
