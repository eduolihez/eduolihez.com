/**
 * router.ts - Entrada del panel /admin (HTML renderizado en el Worker, sin JS).
 * ---------------------------------------------------------------------------
 *   GET  /admin                      resumen: trafico de la web + proyectos
 *   GET  /admin/apps                 lista de proyectos (?q=, ?clave=activa|sin)
 *   GET  /admin/app/:slug            detalle de un proyecto
 *   GET  /admin/auditoria            registro de acciones (?accion=, ?proyecto=, ?pagina=)
 *   POST /admin/apps                 crear proyecto (303 al detalle; clave UNA vez)
 *   POST /admin/app/:slug/key        rotar clave (303 al detalle; clave UNA vez)
 *   POST /admin/app/:slug/origins    origenes permitidos
 *   POST /admin/app/:slug/delete     borrar proyecto y sus eventos
 *   GET  /admin/_/admin.css          hoja de estilos del panel (?v=hash)
 *   GET  /admin/_/min.css            hoja minima de las paginas 401/403 (unica ruta SIN Access)
 * Cada peticion pasa antes por verifyAccess (Cloudflare Access). Los POST exigen
 * Origin de este mismo sitio (anti CSRF). Todo texto dinamico va escapado.
 * Los POST responden 303 con cookie flash (./flash.ts); el GET siguiente la
 * muestra y la borra. HEAD devuelve las mismas cabeceras sin cuerpo ni consumir el flash.
 */
import { verifyAccess, type AccessEnv } from '../access';
import { type D1Like, SLUG_RE, WEB_SLUG } from '../db';
import type { WebStatsEnv } from '../webstats';
import { createApp, removeApp, rotateKey, saveOrigins } from './actions';
import { auditPage } from './audit-page';
import { esc } from './components';
import { clearFlashCookie, readFlash } from './flash';
import type { Flash } from './flash';
import { CSS_PATH, cssResponse, MIN_CSS_PATH, minCssResponse } from './styles';
import { detail } from './detail';
import { appsList, errorPage, overview } from './pages';

export interface AdminEnv extends AccessEnv, WebStatsEnv {
  DB?: D1Like;
}
export interface AdminDeps {
  fetchFn?: typeof fetch;
  now?: () => Date;
}

export async function handleAdmin(request: Request, env: AdminEnv, deps: AdminDeps = {}): Promise<Response> {
  const res = await route(request, env, deps);
  if (request.method !== 'HEAD') return res;
  return new Response(null, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function route(request: Request, env: AdminEnv, deps: AdminDeps): Promise<Response> {
  const url = new URL(request.url);
  // Unica ruta sin Access: la hoja minima de las paginas 401/403 (sin datos ni cookies).
  if (url.pathname === MIN_CSS_PATH && (request.method === 'GET' || request.method === 'HEAD')) return minCssResponse();
  const auth = await verifyAccess(request, env, deps.fetchFn, deps.now);
  if (!auth.ok) return errorPage(auth.status, 'Acceso denegado', esc(auth.reason), true);
  // El CSS va tras Access como el resto, pero no necesita D1 ni consume el flash.
  if (url.pathname === CSS_PATH && (request.method === 'GET' || request.method === 'HEAD')) return cssResponse();
  const path = url.pathname.replace(/\/+$/, '') || '/admin';
  const method = request.method;
  const db = env.DB;
  if (!db) {
    // El resumen sale igual (trafico de Cloudflare + aviso) con estado 503; el resto, pagina de error.
    if (path === '/admin' && (method === 'GET' || method === 'HEAD')) return overview(null, env, deps, auth.email);
    return errorPage(503, 'Sin base de datos', 'Falta el binding D1 (DB).');
  }

  if (method === 'POST') {
    // Anti CSRF: Access ya autentica por cookie, asi que el Origin debe ser este mismo sitio.
    const origin = request.headers.get('Origin');
    const sameOrigin = origin === url.origin || (origin === 'null' && request.headers.get('Sec-Fetch-Site') === 'same-origin');
    if (!sameOrigin) {
      return errorPage(403, 'Prohibido', `Origen no válido (${esc(String(origin))} / esperado ${esc(url.origin)}).`);
    }
    return post(request, db, url, path, deps, auth.email);
  }
  if (method !== 'GET' && method !== 'HEAD') return errorPage(405, 'Método no permitido');

  // Solo un GET consume el flash; HEAD lo deja para el GET de verdad.
  const fl = method === 'GET' ? readFlash(request, url) : { present: false, flash: null };
  const res = await getPage(db, env, deps, url, path, auth.email, fl.flash);
  if (fl.present) res.headers.append('Set-Cookie', clearFlashCookie(url));
  return res;
}

function getPage(db: D1Like, env: AdminEnv, deps: AdminDeps, url: URL, path: string, email: string, flash: Flash | null): Promise<Response> | Response {
  if (path === '/admin') return overview(db, env, deps, email, flash);
  if (path === '/admin/apps') return appsList(db, deps, url.searchParams, email, flash);
  if (path === '/admin/auditoria') return auditPage(db, url, email, flash);
  const m = path.match(/^\/admin\/app\/([a-z0-9-]+)$/);
  if (m && SLUG_RE.test(m[1])) return detail(db, m[1], deps, url, flash, email);
  return errorPage(404, 'No encontrado', '<a href="/admin">Volver</a>');
}

async function post(request: Request, db: D1Like, url: URL, path: string, deps: AdminDeps, actor: string): Promise<Response> {
  if (path === '/admin/apps') return createApp(db, url, await request.formData(), deps, actor);
  const m = path.match(/^\/admin\/app\/([a-z0-9-]+)\/(key|origins|delete)$/);
  if (!m || !SLUG_RE.test(m[1])) return errorPage(404, 'No encontrado', '<a href="/admin">Volver</a>');
  const [, slug, action] = m;
  if (slug === WEB_SLUG) return errorPage(403, 'Prohibido', 'La app de la web no se modifica desde aquí.');
  const form = await request.formData();
  if (action === 'key') return rotateKey(db, url, slug, deps, actor);
  if (action === 'origins') return saveOrigins(db, url, slug, form, deps, actor);
  return removeApp(db, url, slug, form, deps, actor);
}
