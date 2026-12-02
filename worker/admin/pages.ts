/**
 * pages.ts - Pantallas del panel: resumen, detalle y errores.
 */
import { type D1Like, nowSec, WEB_SLUG } from '../db';
import { fetchWebStats, type WebStatsResult } from '../webstats';
import { bars, esc, flashBlock, fmt, fmtBytes, fmtDate, keyTag, notice, section, stat, table } from './components';
import type { Flash } from './flash';
import { header, page } from './layout';
import { parseListFilters } from './params';
import { appStats, contactCounts, getApp, listApps, originCount, type TypeCount } from './queries';
import type { AdminDeps, AdminEnv } from './router';

/** Pagina de error con su codigo HTTP. `msg` es HTML ya escapado por quien llama. */
export function errorPage(status: number, title: string, msg = ''): Response {
  return page(title, `${header(title, `Error ${status}`)}${msg ? `<p>${msg}</p>` : ''}`, { status });
}

/** Celda de proyecto: nombre enlazado al detalle y slug debajo. */
const projectCell = (a: { slug: string; display_name: string }) =>
  `<a href="/admin/app/${esc(a.slug)}">${esc(a.display_name)}</a><span class="slug">${esc(a.slug)}</span>`;

const TOP = 5;

/**
 * GET /admin. Con `db` null (falta el binding D1) sale igualmente con el trafico
 * de Cloudflare y un aviso, pero con estado 503.
 */
export async function overview(db: D1Like | null, env: AdminEnv, deps: AdminDeps, email: string, flash: Flash | null = null): Promise<Response> {
  const t = nowSec(deps.now);
  const [apps, web, contact] = await Promise.all([
    db ? listApps(db, t) : Promise.resolve(null),
    fetchWebStats(env, deps.fetchFn, deps.now),
    db ? contactCounts(db, t) : Promise.resolve(null),
  ]);
  const links = `<p class="links"><a href="/admin/apps">Ver todos los proyectos${apps ? ` (${fmt(apps.length)})` : ''}</a><a class="button" href="/admin/apps#nuevo">Nuevo proyecto</a></p>`;
  let projects: string;
  if (!apps) {
    projects = notice('error', '<p>Sin base de datos: falta el binding D1 (DB) en el Worker. Los proyectos y los mensajes no están disponibles.</p>');
  } else {
    const top = apps.filter((a) => a.c7 > 0).sort((a, b) => b.c7 - a.c7 || (b.last_at ?? 0) - (a.last_at ?? 0)).slice(0, TOP);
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
${webSection(web, contact)}
${section('Más activos · 7 días', projects + links, 'proyectos')}`,
    { active: 'resumen', email, status: db ? 200 : 503 },
  );
}

const NEW_FORM = `<form method="post" action="/admin/apps" class="panel"><div class="fields">
<label><span>Slug</span><input name="slug" required placeholder="mi-proyecto" autocomplete="off"></label>
<label><span>Nombre</span><input name="display_name" required maxlength="100" placeholder="Mi proyecto"></label>
<label><span>Orígenes permitidos <span class="hint">(opcional)</span></span><input name="origins" placeholder="https://miproyecto.com"></label>
</div><div class="actions"><button>Crear y generar clave</button></div></form>`;

/** GET /admin/apps: todos los proyectos, con filtro por texto (?q=) y por clave (?clave=). */
export async function appsList(db: D1Like, deps: AdminDeps, sp: URLSearchParams, email: string, flash: Flash | null = null): Promise<Response> {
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
      keyTag(a.slug, a.has_key, WEB_SLUG),
      a.slug === WEB_SLUG ? '—' : fmt(n),
    ];
  });
  const opt = (v: string, label: string) => `<option value="${v}"${(f.clave ?? '') === v ? ' selected' : ''}>${label}</option>`;
  const form = `<form method="get" action="/admin/apps" class="filters" role="search" aria-label="Filtrar proyectos">
<label><span>Buscar por slug o nombre</span><input type="search" name="q" value="${esc(f.q ?? '')}" maxlength="60" autocomplete="off"></label>
<label><span>Clave</span><select name="clave">${opt('', 'Todas')}${opt('activa', 'Activa')}${opt('sin', 'Sin generar')}</select></label>
<div class="filter-actions"><button>Filtrar</button>${filtered ? '<a class="button-ghost" href="/admin/apps">Quitar filtros</a>' : ''}</div></form>`;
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
    : `<p class="empty">${filtered ? 'Ningún proyecto coincide con el filtro. <a href="/admin/apps">Quitar filtros</a>' : 'Todavía no hay proyectos. Crea el primero abajo.'}</p>`;
  const count = `${fmt(apps.length)} ${apps.length === 1 ? 'proyecto' : 'proyectos'}${filtered ? ' con el filtro actual' : ''}`;
  return page(
    'Proyectos',
    `${header('Proyectos', count)}${flashBlock(flash)}
${form}
<div class="gap">${list}</div>
${section('Nuevo proyecto', NEW_FORM, 'nuevo')}`,
    { active: 'proyectos', email },
  );
}

/** Seccion Web: trafico de Cloudflare (o el motivo por el que no hay) y contacto (null sin D1). */
function webSection(web: WebStatsResult, contact: TypeCount[] | null): string {
  const c = (type: string) => contact?.find((x) => x.type === type)?.n ?? 0;
  const contactStats = contact
    ? `<div class="stats gap">${stat(fmt(c('contact_sent')), 'Mensajes de contacto (30 d)')}${stat(fmt(c('contact_failed')), 'Contactos fallidos (30 d)')}</div>`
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
  const list = (title: string, rows: { name: string; requests: number }[]) =>
    `<div><h3>${esc(title)}</h3>${table([{ label: 'Valor' }, { label: 'Peticiones', num: true }], rows.map((r) => [esc(r.name), fmt(r.requests)]), 'Sin datos.', `${title}: peticiones en 30 días`, true)}</div>`;
  return section(
    'Web',
    `<div class="stats">${stat(fmt(s.totals.pageViews), 'Páginas vistas')}${stat(fmt(s.totals.uniques), 'Visitantes (suma de únicos diarios)')}${stat(fmt(s.totals.requests), 'Peticiones')}${stat(fmtBytes(s.totals.bytes), 'Transferido')}</div>
<div class="gap"><h3>Páginas vistas por día</h3>${bars(s.days.map((d) => d.pageViews), s.days.map((d) => d.date))}</div>
<div class="cols">${list('Países', s.countries)}${list('Respuestas', s.statuses)}</div>${contactStats}`,
  );
}

export async function detail(db: D1Like, slug: string, deps: AdminDeps, flash: Flash | null = null, email = ''): Promise<Response> {
  const app = await getApp(db, slug);
  if (!app) return errorPage(404, 'No encontrado', 'Proyecto no encontrado. <a href="/admin/apps">Volver a proyectos</a>');
  const t = nowSec(deps.now);
  const { types, daily, recent } = await appStats(db, app.id, t - 30 * 86400);
  // Rellena los dias sin eventos para que el grafico no engane.
  const map = new Map(daily.map((r) => [r.d, r.n]));
  const labels: string[] = [];
  const values: number[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date((t - i * 86400) * 1000).toISOString().slice(0, 10);
    labels.push(d);
    values.push(map.get(d) ?? 0);
  }
  let origins: string[] = [];
  try {
    origins = JSON.parse(app.allowed_origins || '[]');
  } catch {
    origins = [];
  }
  const isWeb = app.slug === WEB_SLUG;
  const s = esc(app.slug);
  const byType = table(
    [{ label: 'Tipo' }, { label: 'Eventos', num: true }, { label: 'Último' }],
    types.map((r) => [`<code>${esc(r.type)}</code>`, fmt(r.n), `<span class="date">${fmtDate(r.last_at)}</span>`]),
    'Sin eventos todavía.',
  );
  const last = table(
    [{ label: 'Fecha' }, { label: 'Tipo' }, { label: 'Datos' }],
    recent.map((r) => [`<span class="date">${fmtDate(r.created_at)}</span>`, `<code>${esc(r.type)}</code>`, `<pre>${esc((r.payload ?? '').slice(0, 600))}</pre>`]),
    'Nada que mostrar.',
  );
  const manage = isWeb
    ? section('Clave y orígenes', '<p class="muted">La web escribe sus propios eventos desde el Worker; no tiene clave ni se puede borrar.</p>')
    : `${section(
        'Clave y orígenes',
        `<div class="panel"><p class="muted">Clave: ${app.has_key ? `activa (rotada ${fmtDate(app.key_rotated_at)})` : 'sin generar'}</p>
<form method="post" action="/admin/app/${s}/key"><button>${app.has_key ? 'Rotar clave (la anterior deja de valer)' : 'Generar clave'}</button></form></div>
<form method="post" action="/admin/app/${s}/origins" class="panel gap"><label>Orígenes permitidos <span class="hint">Separados por espacios o comas. Vacío: solo clientes sin navegador (scripts, servidores); un navegador tiene que estar en la lista.</span><textarea name="origins" rows="2">${esc(origins.join(' '))}</textarea></label><div class="actions"><button>Guardar orígenes</button></div></form>`,
      )}
${section(
  'Zona peligrosa',
  `<form method="post" action="/admin/app/${s}/delete" class="panel danger-zone"><label>Escribe <code>${s}</code> para borrar el proyecto y TODOS sus eventos<input name="confirm" autocomplete="off"></label><div class="actions"><button class="danger">Borrar proyecto</button></div></form>`,
)}`;
  return page(
    app.display_name,
    `${header(app.display_name, app.slug, '<a href="/admin/apps">Proyectos</a>')}${flashBlock(flash)}
${section('Eventos · últimos 30 días', bars(values, labels))}
${section('Por tipo', byType)}
${section('Últimos 50 eventos', last)}
${manage}`,
    { active: 'proyectos', email },
  );
}
