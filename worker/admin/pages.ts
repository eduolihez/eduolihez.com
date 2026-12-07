/**
 * pages.ts - Pantallas del panel: resumen, lista de proyectos y errores (el detalle, en detail.ts).
 */
import { type D1Like, nowSec, WEB_SLUG } from '../db';
import { fetchWebStats, type WebStatsResult } from '../webstats';
import { bars, esc, filterLink, flashBlock, fmt, fmtBytes, fmtDate, keyTag, notice, section, stat, table } from './components';
import type { Flash } from './flash';
import { countryCell } from './flags';
import { header, icon, page } from './layout';
import { listQuery, parseListFilters } from './params';
import { contactMessagesSince } from './inbox';
import { contactCounts, listApps, originCount, type TypeCount } from './queries';
import type { AdminDeps, AdminEnv } from './router';

/** Pagina de error con su codigo HTTP. `msg` es HTML ya escapado por quien llama. */
export function errorPage(status: number, title: string, msg = '', bare = false): Response {
  const back = bare ? '<p class="hint"><a href="/admin">Volver a entrar</a></p>' : '';
  const dlg = `<div class="dlg">${icon('error', 32)}<div><p class="dlg__code">Error ${status}</p>${msg ? `<p class="dlg__msg">${msg}</p>` : ''}${back}</div></div>`;
  return page(title, `${header(title)}${dlg}`, { status, bare, icon: 'error' });
}

/** Ventana «Acerca del panel» del resumen (destino del icono «Acerca de»): texto fijo, sin datos. */
const ABOUT = `<p>Panel privado de <span class="mono">eduolihez.com</span>: tráfico de la web, proyectos que envían eventos, buzón del formulario de contacto y registro de acciones.</p>
<p class="hint">Todo se pinta en el servidor, detrás de Cloudflare Access, y la CSP no deja que el navegador pida nada. Con JS, <kbd>Ctrl</kbd> <kbd>K</kbd> abre la paleta de comandos y <kbd>?</kbd> enseña los atajos.</p>`;

/** Celda de proyecto: nombre enlazado al detalle y slug debajo. */
const projectCell = (a: { slug: string; display_name: string }) =>
  `<a href="/admin/app/${esc(a.slug)}">${esc(a.display_name)}</a><span class="slug">${esc(a.slug)}</span>`;

const TOP = 5;

/**
 * GET /admin. Con `db` null (falta el binding D1) sale igualmente con el trafico
 * de Cloudflare y un aviso, pero con estado 503.
 */
export async function overview(db: D1Like | null, env: AdminEnv, deps: AdminDeps, email: string, flash: Flash | null = null, inbox: number | null = null): Promise<Response> {
  const t = nowSec(deps.now);
  const [apps, web, contact, stored] = await Promise.all([
    db ? listApps(db, t) : Promise.resolve(null),
    fetchWebStats(env, deps.fetchFn, deps.now),
    db ? contactCounts(db, t) : Promise.resolve(null),
    db ? contactMessagesSince(db, t - 30 * 86400) : Promise.resolve(null),
  ]);
  const links = `<p class="links"><a href="/admin/apps">Ver todos los proyectos${apps ? ` (${fmt(apps.length)})` : ''}</a><a class="button" href="/admin/apps#nuevo">Nuevo proyecto</a></p>`;
  let projects: string;
  let topStatus: string[] | undefined;
  if (!apps) {
    projects = notice('error', '<p>Sin base de datos: falta el binding D1 (DB) en el Worker. Los proyectos y los mensajes no están disponibles.</p>');
  } else {
    const top = apps.filter((a) => a.c7 > 0).sort((a, b) => b.c7 - a.c7 || (b.last_at ?? 0) - (a.last_at ?? 0)).slice(0, TOP);
    topStatus = [`${fmt(top.length)} de ${fmt(apps.length)} ${apps.length === 1 ? 'proyecto' : 'proyectos'}`, 'Orden: eventos en 7 días'];
    projects = top.length
      ? table(
          [{ label: 'Proyecto' }, { label: '7 d', num: true }, { label: '30 d', num: true }, { label: 'Último evento' }],
          top.map((a) => [projectCell(a), fmt(a.c7), fmt(a.c30), `<span class="date">${fmtDate(a.last_at)}</span>`]),
          '',
          `Los ${TOP} proyectos con más eventos en 7 días`,
          true,
        )
      : '<p class="empty">Ningún proyecto ha enviado eventos en los últimos 7 días.</p>';
  }

  return page(
    'Resumen',
    `${header('Resumen', 'eduolihez.com · últimos 30 días')}${flashBlock(flash)}
${webSection(web, contact, stored)}`,
    {
      active: 'resumen',
      email,
      status: db ? 200 : 503,
      inbox,
      statusBar: [esc(`Cloudflare Analytics${web.ok ? '' : ' (no disponible)'} · D1${db ? '' : ' (sin binding)'}`), esc(`Generado ${fmtDate(t)}`)],
      windows: [
        { id: 'proyectos', title: 'Más activos · 7 días', icon: 'proyectos', body: projects + links, statusBar: topStatus },
        { id: 'acerca', title: 'Acerca del panel', icon: 'acerca', body: ABOUT },
      ],
      split: 'main',
    },
  );
}

const NEW_FORM = `<form method="post" action="/admin/apps" class="panel"><div class="fields">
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
  const ext = apps.filter((a) => a.slug !== WEB_SLUG);
  const withKey = ext.filter((a) => a.has_key).length;
  return page(
    'Proyectos',
    `${header('Proyectos', count)}${flashBlock(flash)}
${form}
<div class="gap">${list}</div>`,
    {
      active: 'proyectos',
      email,
      inbox,
      statusBar: [esc(count), esc(`${fmt(withKey)} con clave activa · ${fmt(ext.length - withKey)} sin generar`), 'La clave filtra la lista'],
      windows: [{ id: 'nuevo', title: 'Nuevo proyecto', icon: 'nuevo', body: NEW_FORM, statusBar: ['Crea el proyecto y su clave de API (se ve una sola vez)'] }],
    },
  );
}

/**
 * Seccion Web: trafico de Cloudflare (o el motivo por el que no hay) y contacto (null sin D1).
 * «Mensajes de contacto» sale del buzon si la tabla 0003 existe (`stored`); si no, de los eventos contact_sent.
 */
function webSection(web: WebStatsResult, contact: TypeCount[] | null, stored: number | null = null): string {
  const c = (type: string) => contact?.find((x) => x.type === type)?.n ?? 0;
  const sent = stored ?? c('contact_sent');
  const sentLabel = stored !== null ? `<a href="/admin/mensajes?estado=todos">${fmt(sent)}</a>` : fmt(sent);
  const contactStats = contact
    ? `<div class="stats gap"><div class="stat"><b>${sentLabel}</b><span>Mensajes de contacto (30 d)</span></div>${stat(fmt(c('contact_failed')), 'Contactos fallidos (30 d)')}</div>`
    : '';
  if (!web.ok) {
    return section(
      'Web',
      `${notice('warn', `<p>Tráfico no disponible: ${esc(web.reason)}</p><p class="muted">Define el secreto CF_API_TOKEN (permiso Analytics: Read) y la variable CF_ZONE_ID en el Worker.</p>`)}${contactStats}`,
    );
  }
  const s = web.stats;
  if (!s.days.length || s.totals.requests === 0) {
    return section('Web', `<p class="empty">Cloudflare no tiene tráfico registrado en los últimos 30 días.</p>${contactStats}`);
  }
  const list = (title: string, rows: { name: string; requests: number }[], cell: (name: string) => string = esc) =>
    `<div><h3>${esc(title)}</h3>${table([{ label: 'Valor' }, { label: 'Peticiones', num: true }], rows.map((r) => [cell(r.name), fmt(r.requests)]), 'Sin datos.', `${title}: peticiones en 30 días`, true)}</div>`;
  return section(
    'Web',
    `<div class="stats">${stat(fmt(s.totals.pageViews), 'Páginas vistas')}${stat(fmt(s.totals.uniques), 'Visitantes (suma de únicos diarios)')}${stat(fmt(s.totals.requests), 'Peticiones')}${stat(fmtBytes(s.totals.bytes), 'Transferido')}</div>
<div class="gap"><h3>Páginas vistas por día</h3>${bars(s.days.map((d) => d.pageViews), s.days.map((d) => d.date))}</div>
<div class="cols">${list('Países', s.countries, countryCell)}${list('Respuestas', s.statuses)}</div>${contactStats}`,
  );
}
