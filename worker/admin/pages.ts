/**
 * pages.ts - Pantallas del panel: resumen, detalle y errores.
 */
import { type D1Like, nowSec, WEB_SLUG } from '../db';
import { fetchWebStats, type WebStatsResult } from '../webstats';
import { bars, esc, flashBlock, fmt, fmtBytes, fmtDate, notice, section, stat, table } from './components';
import type { Flash } from './flash';
import { header, page } from './layout';
import { appStats, contactCounts, getApp, listApps, type TypeCount } from './queries';
import type { AdminDeps, AdminEnv } from './router';

/** Pagina de error con su codigo HTTP. `msg` es HTML ya escapado por quien llama. */
export function errorPage(status: number, title: string, msg = ''): Response {
  return page(title, `${header(title, `Error ${status}`)}${msg ? `<p>${msg}</p>` : ''}`, { status });
}

export async function overview(db: D1Like, env: AdminEnv, deps: AdminDeps, email: string, flash: Flash | null = null): Promise<Response> {
  const t = nowSec(deps.now);
  const [apps, web] = await Promise.all([listApps(db, t), fetchWebStats(env, deps.fetchFn, deps.now)]);
  const contact = await contactCounts(db, t);

  const rows = apps.map((a) => [
    `<a href="/admin/app/${esc(a.slug)}">${esc(a.display_name)}</a><span class="slug">${esc(a.slug)}</span>`,
    fmt(a.c24),
    fmt(a.c7),
    fmt(a.c30),
    `<span class="date">${fmtDate(a.last_at)}</span>`,
    `<span class="tag">${a.slug === WEB_SLUG ? 'interna' : a.has_key ? 'activa' : 'sin generar'}</span>`,
  ]);
  const projects = table(
    [{ label: 'Proyecto' }, { label: '24 h', num: true }, { label: '7 d', num: true }, { label: '30 d', num: true }, { label: 'Último evento' }, { label: 'Clave' }],
    rows,
    'Sin proyectos.',
  );
  const form = `<form method="post" action="/admin/apps" class="panel"><div class="fields">
<label><span>Slug</span><input name="slug" required placeholder="mi-proyecto" autocomplete="off"></label>
<label><span>Nombre</span><input name="display_name" required maxlength="100" placeholder="Mi proyecto"></label>
<label><span>Orígenes permitidos <span class="hint">(opcional)</span></span><input name="origins" placeholder="https://miproyecto.com"></label>
</div><div class="actions"><button>Crear y generar clave</button></div></form>`;

  return page(
    'Resumen',
    `${header('Resumen', 'eduolihez.com · últimos 30 días')}${flashBlock(flash)}
${webSection(web, contact)}
${section('Proyectos', projects, 'proyectos')}
${section('Nuevo proyecto', form)}`,
    { active: 'resumen', email },
  );
}

function webSection(web: WebStatsResult, contact: TypeCount[]): string {
  const c = (type: string) => contact.find((x) => x.type === type)?.n ?? 0;
  const contactStats = `<div class="stats gap">${stat(fmt(c('contact_sent')), 'Mensajes de contacto (30 d)')}${stat(fmt(c('contact_failed')), 'Contactos fallidos (30 d)')}</div>`;
  if (!web.ok) {
    return section(
      'Web',
      `${notice('warn', `<p>Tráfico no disponible: ${esc(web.reason)}</p><p class="muted">Define el secreto CF_API_TOKEN (permiso Analytics: Read) y la variable CF_ZONE_ID en el Worker.</p>`)}${contactStats}`,
    );
  }
  const s = web.stats;
  const list = (title: string, rows: { name: string; requests: number }[]) =>
    `<div><h3>${esc(title)}</h3>${table([{ label: 'Valor' }, { label: 'Peticiones', num: true }], rows.map((r) => [esc(r.name), fmt(r.requests)]))}</div>`;
  return section(
    'Web',
    `<div class="stats">${stat(fmt(s.totals.pageViews), 'Páginas vistas')}${stat(fmt(s.totals.uniques), 'Visitantes (suma de únicos diarios)')}${stat(fmt(s.totals.requests), 'Peticiones')}${stat(fmtBytes(s.totals.bytes), 'Transferido')}</div>
<div class="gap"><h3>Páginas vistas por día</h3>${bars(s.days.map((d) => d.pageViews), s.days.map((d) => d.date))}</div>
<div class="cols">${list('Países', s.countries)}${list('Respuestas', s.statuses)}</div>${contactStats}`,
  );
}

export async function detail(db: D1Like, slug: string, deps: AdminDeps, flash: Flash | null = null, email = ''): Promise<Response> {
  const app = await getApp(db, slug);
  if (!app) return errorPage(404, 'No encontrado', 'Proyecto no encontrado. <a href="/admin">Volver</a>');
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
    `${header(app.display_name, app.slug, '<a href="/admin#proyectos">Proyectos</a>')}${flashBlock(flash)}
${section('Eventos · últimos 30 días', bars(values, labels))}
${section('Por tipo', byType)}
${section('Últimos 50 eventos', last)}
${manage}`,
    { active: 'proyectos', email },
  );
}
