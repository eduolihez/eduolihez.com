/**
 * admin.ts - Panel /admin (HTML renderizado en el Worker, sin JS).
 * ---------------------------------------------------------------------------
 *   GET  /admin                      resumen: trafico de la web + proyectos
 *   GET  /admin/app/:slug            detalle de un proyecto
 *   POST /admin/apps                 crear proyecto (muestra la clave UNA vez)
 *   POST /admin/app/:slug/key        rotar clave (muestra la nueva UNA vez)
 *   POST /admin/app/:slug/origins    origenes permitidos
 *   POST /admin/app/:slug/delete     borrar proyecto y sus eventos
 * Cada peticion pasa antes por verifyAccess (Cloudflare Access). Los POST exigen
 * Origin de este mismo sitio (anti CSRF). Todo texto dinamico va escapado.
 */
import { verifyAccess, type AccessEnv } from './access';
import { type D1Like, generateApiKey, nowSec, parseOrigins, sha256Hex, SLUG_RE, WEB_SLUG } from './db';
import { fetchWebStats, type WebStatsEnv, type WebStatsResult } from './webstats';

export interface AdminEnv extends AccessEnv, WebStatsEnv {
  DB?: D1Like;
}
export interface AdminDeps {
  fetchFn?: typeof fetch;
  now?: () => Date;
}

const CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

export function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}
const fmt = (n: number) => new Intl.NumberFormat('es-ES').format(n);
const fmtDate = (sec: number | null | undefined) =>
  sec ? new Date(sec * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : '—';
const fmtBytes = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} kB`);

const STYLE = `
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;background:#0e0f12;color:#e6e6ea;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:1000px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:32px 0 10px;color:#b9bcc6;text-transform:uppercase;letter-spacing:.06em}
a{color:#e0a3b0}.muted{color:#8b8f9c;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.card{background:#16181d;border:1px solid #23262e;border-radius:10px;padding:14px}
.card b{display:block;font-size:24px}
table{width:100%;border-collapse:collapse;background:#16181d;border:1px solid #23262e;border-radius:10px;overflow:hidden}
th,td{text-align:left;padding:8px 12px;border-bottom:1px solid #23262e;vertical-align:top;font-size:14px}
th{color:#8b8f9c;font-weight:600;font-size:12px;text-transform:uppercase}tr:last-child td{border-bottom:0}
code,pre,input,textarea{font:13px ui-monospace,Menlo,Consolas,monospace}
pre{margin:0;white-space:pre-wrap;word-break:break-all;max-width:520px}
input,textarea{width:100%;background:#0e0f12;color:#e6e6ea;border:1px solid #2c303a;border-radius:8px;padding:8px}
button{background:#7a2e3f;color:#fff;border:0;border-radius:8px;padding:8px 14px;cursor:pointer;font:inherit}
button.danger{background:#5b1f1f}form{margin:0}.row{display:flex;gap:10px;flex-wrap:wrap;align-items:end}.row>*{flex:1 1 200px}
.warn{background:#2a2113;border:1px solid #5a4620;border-radius:10px;padding:12px}.key{background:#10261a;border:1px solid #1f5a3a;border-radius:10px;padding:14px}
nav{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}svg{display:block;width:100%;height:auto}`;

function page(title: string, body: string, status = 200): Response {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · admin</title><style>${STYLE}</style></head><body><main>${body}</main></body></html>`;
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': CSP,
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    },
  });
}

/** Barras SVG: values[i] con etiqueta labels[i] (se muestra primera y ultima). */
export function bars(values: number[], labels: string[], height = 80): string {
  if (!values.length) return '<p class="muted">Sin datos.</p>';
  const max = Math.max(1, ...values);
  const w = 600;
  const bw = w / values.length;
  const rects = values
    .map((v, i) => {
      const h = Math.max(v > 0 ? 2 : 0, Math.round((v / max) * (height - 4)));
      return `<rect x="${(i * bw + 1).toFixed(1)}" y="${height - h}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h}" rx="2" fill="#b4566c"><title>${esc(labels[i])}: ${fmt(v)}</title></rect>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${w} ${height + 16}" role="img" aria-label="Grafico de barras">${rects}<text x="0" y="${height + 13}" fill="#8b8f9c" font-size="11">${esc(labels[0])}</text><text x="${w}" y="${height + 13}" fill="#8b8f9c" font-size="11" text-anchor="end">${esc(labels[labels.length - 1])} · max ${fmt(max)}</text></svg>`;
}

interface AppSummary {
  id: number;
  slug: string;
  display_name: string;
  has_key: number;
  c24: number;
  c7: number;
  c30: number;
  last_at: number | null;
}

async function overview(db: D1Like, env: AdminEnv, deps: AdminDeps, email: string): Promise<Response> {
  const t = nowSec(deps.now);
  const [{ results: apps }, web] = await Promise.all([
    db
      .prepare(
        `SELECT a.id, a.slug, a.display_name, (a.key_hash IS NOT NULL) AS has_key,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c24,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c7,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c30,
          (SELECT MAX(created_at) FROM app_events e WHERE e.app_id = a.id) AS last_at
         FROM apps a ORDER BY (a.slug = ?) DESC, a.slug`,
      )
      .bind(t - 86400, t - 7 * 86400, t - 30 * 86400, WEB_SLUG)
      .all<AppSummary>(),
    fetchWebStats(env, deps.fetchFn, deps.now),
  ]);

  const contact = await db
    .prepare(
      `SELECT e.type, COUNT(*) AS n FROM app_events e JOIN apps a ON a.id = e.app_id
       WHERE a.slug = ? AND e.created_at >= ? AND e.type LIKE 'contact%' GROUP BY e.type`,
    )
    .bind(WEB_SLUG, t - 30 * 86400)
    .all<{ type: string; n: number }>();

  return page(
    'Resumen',
    `<nav><div><h1>Panel de eduolihez.com</h1><span class="muted">Sesion: ${esc(email)}</span></div></nav>
${webSection(web, contact.results)}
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

function webSection(web: WebStatsResult, contact: { type: string; n: number }[]): string {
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

async function detail(db: D1Like, slug: string, deps: AdminDeps, newKey?: string, notice?: string): Promise<Response> {
  const app = await db
    .prepare('SELECT id, slug, display_name, key_hash IS NOT NULL AS has_key, allowed_origins, key_rotated_at FROM apps WHERE slug = ?')
    .bind(slug)
    .first<{ id: number; slug: string; display_name: string; has_key: number; allowed_origins: string; key_rotated_at: number | null }>();
  if (!app) return page('No encontrado', '<p>Proyecto no encontrado. <a href="/admin">Volver</a></p>', 404);
  const t = nowSec(deps.now);
  const since = t - 30 * 86400;
  const [types, daily, recent] = await Promise.all([
    db.prepare('SELECT type, COUNT(*) AS n, MAX(created_at) AS last_at FROM app_events WHERE app_id = ? AND created_at >= ? GROUP BY type ORDER BY n DESC LIMIT 30').bind(app.id, since).all<{ type: string; n: number; last_at: number }>(),
    db.prepare("SELECT date(created_at, 'unixepoch') AS d, COUNT(*) AS n FROM app_events WHERE app_id = ? AND created_at >= ? GROUP BY d").bind(app.id, since).all<{ d: string; n: number }>(),
    db.prepare('SELECT type, payload, created_at FROM app_events WHERE app_id = ? ORDER BY id DESC LIMIT 50').bind(app.id).all<{ type: string; payload: string | null; created_at: number }>(),
  ]);
  // Rellena los dias sin eventos para que el grafico no engane.
  const map = new Map(daily.results.map((r) => [r.d, r.n]));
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
<table><tr><th>Tipo</th><th>Eventos</th><th>Ultimo</th></tr>${types.results.map((r) => `<tr><td><code>${esc(r.type)}</code></td><td>${fmt(r.n)}</td><td>${fmtDate(r.last_at)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Sin eventos todavia.</td></tr>'}</table>
<h2>Ultimos 50 eventos</h2>
<table><tr><th>Fecha</th><th>Tipo</th><th>Datos</th></tr>${recent.results.map((r) => `<tr><td>${fmtDate(r.created_at)}</td><td><code>${esc(r.type)}</code></td><td><pre>${esc((r.payload ?? '').slice(0, 600))}</pre></td></tr>`).join('') || '<tr><td colspan="3" class="muted">Nada que mostrar.</td></tr>'}</table>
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

export async function handleAdmin(request: Request, env: AdminEnv, deps: AdminDeps = {}): Promise<Response> {
  const auth = await verifyAccess(request, env, deps.fetchFn, deps.now);
  if (!auth.ok) return page('Acceso denegado', `<h1>${auth.status}</h1><p>${esc(auth.reason)}</p>`, auth.status);
  const db = env.DB;
  if (!db) return page('Sin base de datos', '<h1>503</h1><p>Falta el binding D1 (DB).</p>', 503);

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/admin';
  const method = request.method;

  if (method === 'POST') {
    // Anti CSRF: Access ya autentica por cookie, asi que el Origin debe ser este mismo sitio.
    const origin = request.headers.get('Origin');
    const sameOrigin = origin === url.origin || (origin === 'null' && request.headers.get('Sec-Fetch-Site') === 'same-origin');
    if (!sameOrigin) {
      return page('Prohibido', `<h1>403</h1><p>Origen no valido (${esc(String(origin))} / esperado ${esc(url.origin)}).</p>`, 403);
    }
  } else if (method !== 'GET' && method !== 'HEAD') {
    return page('Metodo no permitido', '<h1>405</h1>', 405);
  }

  if (path === '/admin' && method !== 'POST') return overview(db, env, deps, auth.email);

  const m = path.match(/^\/admin\/app\/([a-z0-9-]+)(?:\/(key|origins|delete))?$/);
  if (m && SLUG_RE.test(m[1])) {
    const slug = m[1];
    const action = m[2];
    if (!action && method !== 'POST') return detail(db, slug, deps);
    if (action && method === 'POST') {
      if (slug === WEB_SLUG) return page('Prohibido', '<h1>403</h1><p>La app de la web no se modifica desde aqui.</p>', 403);
      const form = await request.formData();
      if (action === 'key') {
        const key = generateApiKey();
        const res = await db.prepare('UPDATE apps SET key_hash = ?, key_rotated_at = ? WHERE slug = ?').bind(await sha256Hex(key), nowSec(deps.now), slug).run();
        if ((res.meta?.changes ?? 0) === 0) return detail(db, slug, deps);
        return detail(db, slug, deps, key);
      }
      if (action === 'origins') {
        await db.prepare('UPDATE apps SET allowed_origins = ? WHERE slug = ?').bind(JSON.stringify(parseOrigins(String(form.get('origins') ?? ''))), slug).run();
        return detail(db, slug, deps, undefined, 'Origenes guardados.');
      }
      if (String(form.get('confirm') ?? '') !== slug) return detail(db, slug, deps, undefined, 'No se ha borrado: el texto de confirmacion no coincide.');
      await db.prepare('DELETE FROM app_events WHERE app_id = (SELECT id FROM apps WHERE slug = ?)').bind(slug).run();
      await db.prepare('DELETE FROM apps WHERE slug = ?').bind(slug).run();
      return new Response(null, { status: 303, headers: { Location: '/admin', 'Cache-Control': 'no-store' } });
    }
  }

  if (path === '/admin/apps' && method === 'POST') {
    const form = await request.formData();
    const slug = String(form.get('slug') ?? '').trim();
    const name = String(form.get('display_name') ?? '').trim().slice(0, 100);
    if (!SLUG_RE.test(slug) || slug === WEB_SLUG || !name) return page('Datos no validos', '<h1>422</h1><p>Slug o nombre no validos. <a href="/admin">Volver</a></p>', 422);
    const key = generateApiKey();
    const res = await db
      .prepare('INSERT OR IGNORE INTO apps (slug, display_name, key_hash, allowed_origins, key_rotated_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(slug, name, await sha256Hex(key), JSON.stringify(parseOrigins(String(form.get('origins') ?? ''))), nowSec(deps.now), nowSec(deps.now))
      .run();
    if ((res.meta?.changes ?? 0) === 0) return page('Ya existe', '<h1>409</h1><p>Ya hay un proyecto con ese slug. <a href="/admin">Volver</a></p>', 409);
    return detail(db, slug, deps, key);
  }
  return page('No encontrado', '<h1>404</h1><p><a href="/admin">Volver</a></p>', 404);
}
