/**
 * pages.ts - Pantallas del panel: resumen, detalle y errores.
 */
import { type D1Like, nowSec, WEB_SLUG } from '../db';
import { fetchWebStats, type WebStatsResult } from '../webstats';
import { bars, esc, fmt, fmtBytes, fmtDate } from './components';
import { page } from './layout';
import { appStats, contactCounts, getApp, listApps, type TypeCount } from './queries';
import type { AdminDeps, AdminEnv } from './router';

export function errorPage(status: number, title: string, msg = ''): Response {
  return page(title, `<h1>${status}</h1>${msg ? `<p>${msg}</p>` : ''}`, status);
}

export async function overview(db: D1Like, env: AdminEnv, deps: AdminDeps, email: string): Promise<Response> {
  const t = nowSec(deps.now);
  const [apps, web] = await Promise.all([listApps(db, t), fetchWebStats(env, deps.fetchFn, deps.now)]);
  const contact = await contactCounts(db, t);

  return page(
    'Resumen',
    `<nav><div><h1>Panel de eduolihez.com</h1><span class="muted">Sesion: ${esc(email)}</span></div></nav>
${webSection(web, contact)}
<h2>Proyectos</h2>
<table><tr><th>Proyecto</th><th>24 h</th><th>7 d</th><th>30 d</th><th>Ultimo evento</th><th>Clave</th></tr>
${apps
  .map(
    (a) =>
      `<tr><td><a href="/admin/app/${esc(a.slug)}">${esc(a.display_name)}</a><br><span class="muted">${esc(a.slug)}</span></td><td>${fmt(a.c24)}</td><td>${fmt(a.c7)}</td><td>${fmt(a.c30)}</td><td>${fmtDate(a.last_at)}</td><td>${a.slug === WEB_SLUG ? 'interna' : a.has_key ? 'activa' : 'sin generar'}</td></tr>`,
  )
  .join('')}</table>
<h2>Nuevo proyecto</h2>
<form method="post" action="/admin/apps" class="card"><div class="row">
<label>Slug<input name="slug" required placeholder="mi-proyecto"></label>
<label>Nombre<input name="display_name" required maxlength="100" placeholder="Mi proyecto"></label>
<label>Origenes permitidos (opcional)<input name="origins" placeholder="https://miproyecto.com"></label>
<button>Crear y generar clave</button></div></form>`,
  );
}

function webSection(web: WebStatsResult, contact: TypeCount[]): string {
  const c = (type: string) => contact.find((x) => x.type === type)?.n ?? 0;
  const contactCards = `<div class="grid" style="margin-top:10px"><div class="card"><b>${fmt(c('contact_sent'))}</b><span class="muted">Mensajes de contacto (30 d)</span></div><div class="card"><b>${fmt(c('contact_failed'))}</b><span class="muted">Contactos fallidos (30 d)</span></div></div>`;
  if (!web.ok) {
    return `<h2>Web · ultimos 30 dias</h2><div class="warn">Trafico no disponible: ${esc(web.reason)}<br><span class="muted">Define el secreto CF_API_TOKEN (permiso Analytics: Read) y la variable CF_ZONE_ID en el Worker.</span></div>${contactCards}`;
  }
  const s = web.stats;
  const list = (rows: { name: string; requests: number }[]) =>
    `<table>${rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${fmt(r.requests)}</td></tr>`).join('') || '<tr><td class="muted">Sin datos</td></tr>'}</table>`;
  return `<h2>Web · ultimos 30 dias</h2>
<div class="grid"><div class="card"><b>${fmt(s.totals.pageViews)}</b><span class="muted">Paginas vistas</span></div>
<div class="card"><b>${fmt(s.totals.uniques)}</b><span class="muted">Visitantes (suma de unicos diarios)</span></div>
<div class="card"><b>${fmt(s.totals.requests)}</b><span class="muted">Peticiones</span></div>
<div class="card"><b>${fmtBytes(s.totals.bytes)}</b><span class="muted">Transferido</span></div></div>
<div class="card" style="margin-top:10px">${bars(s.days.map((d) => d.pageViews), s.days.map((d) => d.date))}<span class="muted">Paginas vistas por dia</span></div>
<div class="grid" style="margin-top:10px"><div><span class="muted">Paises (peticiones)</span>${list(s.countries)}</div><div><span class="muted">Respuestas</span>${list(s.statuses)}</div></div>${contactCards}`;
}

export async function detail(db: D1Like, slug: string, deps: AdminDeps, newKey?: string, notice?: string): Promise<Response> {
  const app = await getApp(db, slug);
  if (!app) return page('No encontrado', '<p>Proyecto no encontrado. <a href="/admin">Volver</a></p>', 404);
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
  const keyBlock = newKey
    ? `<div class="key"><b>Clave de API (se muestra una sola vez, copiala ahora)</b><br><input readonly value="${esc(newKey)}"><p class="muted">Envia los eventos con <code>POST /api/events</code> y la cabecera <code>X-API-Key</code>.</p></div>`
    : '';
  return page(
    app.display_name,
    `<nav><div><h1>${esc(app.display_name)}</h1><span class="muted">${esc(app.slug)} · <a href="/admin">← Resumen</a></span></div></nav>
${notice ? `<div class="warn">${esc(notice)}</div>` : ''}${keyBlock}
<h2>Eventos · ultimos 30 dias</h2>
<div class="card">${bars(values, labels)}</div>
<h2>Por tipo</h2>
<table><tr><th>Tipo</th><th>Eventos</th><th>Ultimo</th></tr>${types.map((r) => `<tr><td><code>${esc(r.type)}</code></td><td>${fmt(r.n)}</td><td>${fmtDate(r.last_at)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Sin eventos todavia.</td></tr>'}</table>
<h2>Ultimos 50 eventos</h2>
<table><tr><th>Fecha</th><th>Tipo</th><th>Datos</th></tr>${recent.map((r) => `<tr><td>${fmtDate(r.created_at)}</td><td><code>${esc(r.type)}</code></td><td><pre>${esc((r.payload ?? '').slice(0, 600))}</pre></td></tr>`).join('') || '<tr><td colspan="3" class="muted">Nada que mostrar.</td></tr>'}</table>
${
  isWeb
    ? '<p class="muted" style="margin-top:24px">La web escribe sus propios eventos desde el Worker; no tiene clave ni se puede borrar.</p>'
    : `<h2>Clave y origenes</h2>
<div class="card"><p class="muted">Clave: ${app.has_key ? `activa (rotada ${fmtDate(app.key_rotated_at)})` : 'sin generar'}</p>
<form method="post" action="/admin/app/${esc(app.slug)}/key"><button>${app.has_key ? 'Rotar clave (la anterior deja de valer)' : 'Generar clave'}</button></form></div>
<form method="post" action="/admin/app/${esc(app.slug)}/origins" class="card" style="margin-top:10px"><label>Origenes permitidos (separados por espacios o comas; vacio = solo clientes sin navegador (scripts, servidores); un navegador exige estar en la lista)<textarea name="origins" rows="2">${esc(origins.join(' '))}</textarea></label><p><button>Guardar origenes</button></p></form>
<h2>Zona peligrosa</h2>
<form method="post" action="/admin/app/${esc(app.slug)}/delete" class="card"><label>Escribe <code>${esc(app.slug)}</code> para borrar el proyecto y TODOS sus eventos<input name="confirm" autocomplete="off"></label><p><button class="danger">Borrar proyecto</button></p></form>`
}`,
  );
}
