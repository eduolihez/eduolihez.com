/**
 * router.ts - Entrada del panel /admin (HTML renderizado en el Worker; JS solo como mejora).
 * ---------------------------------------------------------------------------
 *   GET  /admin                      Hoy: pendiente y estado (solo D1)
 *   GET  /admin/web                  trafico de la web (Cloudflare); no necesita D1
 *   GET  /admin/apps                 lista de apps (?q=, ?clave=activa|sin)
 *   GET  /admin/app/:slug            detalle de una app
 *   GET  /admin/ajustes              tema, alta de apps, atajos, auditoria y sesion
 *   GET  /admin/auditoria            registro de acciones (?accion=, ?proyecto=, ?pagina=)
 *   GET  /admin/mensajes             buzon del formulario (?estado=, ?destacados=1, ?pagina=)
 *   GET  /admin/certificaciones      certificaciones fijadas en la web (ver cert-pins-page.ts)
 *   GET  /admin/mensajes.csv         exporta el buzon con los filtros (ver csv.ts)
 *   GET  /admin/mensaje/:id          detalle de un mensaje (no lo marca leido)
 *   POST /admin/apps                 crear app (303 al detalle; clave UNA vez)
 *   POST /admin/app/:slug/key        rotar clave (303 al detalle; clave UNA vez)
 *   POST /admin/app/:slug/origins    origenes permitidos
 *   POST /admin/app/:slug/delete     borrar app y sus eventos
 *   POST /admin/mensaje/:id/(estado|destacar|borrar)  acciones del buzon (inbox-page.ts)
 *   POST /admin/certificaciones/(fijar|soltar|orden)  fijadas de la web
 *   POST /admin/tema                 tema claro|oscuro|sistema (cookie; ver theme.ts)
 *   GET  /admin/_/admin.css          hoja de estilos del panel (?v=hash)
 *   GET  /admin/_/admin.js           paleta Ctrl+K y atajos (?v=hash; ver script.ts)
 *   GET  /admin/_/min.css            hoja minima de las paginas 401/403 (unica ruta SIN Access)
 * Cada peticion pasa antes por verifyAccess (Cloudflare Access). Los POST exigen
 * Origin de este mismo sitio (anti CSRF). Todo texto dinamico va escapado.
 * Los POST responden 303 con cookie flash (./flash.ts); el GET siguiente la
 * muestra y la borra. HEAD devuelve las mismas cabeceras sin cuerpo ni consumir el flash.
 */
import { verifyAccess, type AccessEnv } from '../access';
import { type D1Like, SLUG_RE, WEB_SLUG } from '../db';
import type { RumEnv } from '../rumstats';
import type { WebStatsEnv } from '../webstats';
import { createApp, removeApp, rotateKey, saveOrigins } from './actions';
import { auditPage } from './audit-page';
import { certAction, certsPage } from './cert-pins-page';
import { countNewSafe } from './inbox';
import { messageAction, messageDetail, messagesPage } from './inbox-page';
import { parseMessageId } from './params';
import { esc } from './components';
import { clearFlashCookie, readFlash, redirect } from './flash';
import type { Flash } from './flash';
import { CSS_PATH, cssResponse, MIN_CSS_PATH, minCssResponse } from './styles';
import { detail } from './detail';
import { JS_PATH, jsResponse } from './script';
import { CSV_PATH, messagesCsv } from './csv';
import { applyTheme, readTheme, themeAction } from './theme';
import { appsList, errorPage } from './pages';
import { today } from './today-page';
import { web } from './web-page';
import { settings } from './settings-page';
import { withApps } from './layout';
import { navApps } from './queries';
import { nowSec } from '../db';

export interface AdminEnv extends AccessEnv, WebStatsEnv, RumEnv {
  DB?: D1Like;
  /** Assets estaticos: /admin/certificaciones lee /data/certifications.json (ausente = sin lista). */
  ASSETS?: { fetch(request: Request): Promise<Response> };
}
export interface AdminDeps {
  fetchFn?: typeof fetch;
  now?: () => Date;
}

export async function handleAdmin(request: Request, env: AdminEnv, deps: AdminDeps = {}): Promise<Response> {
  const url = new URL(request.url);
  // Las apps del menu solo se consultan si la pagina lleva menu (nunca antes de Access).
  let page: Response;
  try {
    page = await route(request, env, deps);
  } catch (err) {
    // Fallo no previsto (D1 caida): pagina propia, sin menu (puede venir de antes de Access) ni texto del error.
    console.error('[admin]', request.method, err instanceof Error ? err.name : typeof err);
    const msg = request.method === 'POST' ? 'Comprueba si el cambio se ha guardado antes de repetirlo.' : 'Vuelve a intentarlo en un momento.';
    page = errorPage(500, 'No se ha podido cargar', msg, true);
  }
  const withMenu = await withApps(page, () => (env.DB ? navApps(env.DB, nowSec(deps.now)) : Promise.resolve([])), url.pathname.replace(/\/+$/, ''));
  const res = await applyTheme(withMenu, readTheme(request, url));
  if (request.method !== 'HEAD') return res;
  return new Response(null, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function route(request: Request, env: AdminEnv, deps: AdminDeps): Promise<Response> {
  const url = new URL(request.url);
  // Hoja minima de las paginas 401/403 (sin datos ni cookies). En el dominio la cubre
  // Access como el resto de /admin; esta rama solo servia sin Access en workers.dev
  // (desactivado en wrangler.jsonc) y se conserva porque no cambia el comportamiento.
  if (url.pathname === MIN_CSS_PATH && (request.method === 'GET' || request.method === 'HEAD')) return minCssResponse();
  const auth = await verifyAccess(request, env, deps.fetchFn, deps.now);
  if (!auth.ok) return errorPage(auth.status, 'Acceso denegado', esc(auth.reason), true);
  // El CSS va tras Access como el resto, pero no necesita D1 ni consume el flash.
  if (url.pathname === CSS_PATH && (request.method === 'GET' || request.method === 'HEAD')) return cssResponse();
  if (url.pathname === JS_PATH && (request.method === 'GET' || request.method === 'HEAD')) return jsResponse();
  const path = url.pathname.replace(/\/+$/, '') || '/admin';
  const method = request.method;
  // El metodo se comprueba antes que D1: un PUT es 405 haya o no base de datos.
  if (method !== 'GET' && method !== 'HEAD' && method !== 'POST') return errorPage(405, 'Método no permitido');
  // El tema no necesita D1: se atiende antes, con el mismo control de Origin.
  if (path === '/admin/tema' && method === 'POST') {
    if (!sameOrigin(request, url)) return errorPage(403, 'Prohibido', 'Origen no válido.');
    return themeAction(request, url, await request.formData());
  }
  // Reabrir la URL de un POST (recargar, historial, volver de Access) lleva a su pantalla.
  if (method !== 'POST') {
    const home = postOnlyHome(path);
    if (home) return redirect(url, home);
  }
  // El trafico sale de Cloudflare: con D1 caido o sin binding, la pantalla sigue funcionando.
  if (path === '/admin/web' && method !== 'POST') {
    const fl = method === 'GET' ? readFlash(request, url) : { present: false, flash: null };
    const res = await web(env, deps, auth.email, fl.flash, env.DB ? await countNewSafe(env.DB) : null, url.searchParams);
    if (fl.present) res.headers.append('Set-Cookie', clearFlashCookie(url));
    return res;
  }
  const db = env.DB;
  if (!db) {
    // Hoy y Ajustes salen con aviso y 503; el resto, pagina de error.
    const get = method === 'GET' || method === 'HEAD';
    const res =
      path === '/admin' && get ? await today(null, deps, auth.email)
      : path === '/admin/ajustes' && get ? await settings(null, deps, auth.email)
      : errorPage(503, 'Sin base de datos', 'Falta el binding D1 (DB).');
    // Un flash pendiente no se va a mostrar: el GET lo borra igual (HEAD no lo consume).
    if (method === 'GET' && readFlash(request, url).present) res.headers.append('Set-Cookie', clearFlashCookie(url));
    return res;
  }

  if (method === 'POST') {
    // Anti CSRF: Access ya autentica por cookie, asi que el Origin debe ser este mismo sitio.
    // Mensaje fijo: no se repite el Origin recibido.
    if (!sameOrigin(request, url)) return errorPage(403, 'Prohibido', 'Origen no válido.');
    return post(request, db, env, url, path, deps, auth.email);
  }

  // Descarga: no consume el flash ni cuenta nuevos. HEAD no registra en la auditoria.
  // La descarga escribe auditoria: solo navegacion propia (same-origin) o directa (none).
  if (path === CSV_PATH) {
    const site = request.headers.get('Sec-Fetch-Site');
    if (site !== null && site !== 'same-origin' && site !== 'none') return errorPage(403, 'Prohibido', 'Origen no válido.');
    return messagesCsv(db, url, deps, auth.email, method === 'GET');
  }
  // Solo un GET consume el flash; HEAD lo deja para el GET de verdad.
  const fl = method === 'GET' ? readFlash(request, url) : { present: false, flash: null };
  // Contador de nuevos de la barra lateral: una consulta, null si la tabla 0003 no existe.
  const inbox = await countNewSafe(db);
  const res = await getPage(db, env, deps, url, path, auth.email, fl.flash, inbox);
  if (fl.present) res.headers.append('Set-Cookie', clearFlashCookie(url));
  return res;
}

/** Pantalla de una ruta que solo existe como POST; null si no lo es (o si el id o el slug no valen). */
export function postOnlyHome(path: string): string | null {
  if (path === '/admin/tema') return '/admin/ajustes';
  if (/^\/admin\/certificaciones\/(fijar|soltar|orden)$/.test(path)) return '/admin/certificaciones';
  const msg = /^\/admin\/mensaje\/([^/]+)\/(estado|destacar|borrar)$/.exec(path);
  if (msg) {
    const id = parseMessageId(msg[1]);
    return id === null ? null : `/admin/mensaje/${id}`;
  }
  const app = /^\/admin\/app\/([^/]+)\/(key|origins|delete)$/.exec(path);
  return app && SLUG_RE.test(app[1]) ? `/admin/app/${app[1]}?ver=ajustes` : null;
}

/** Anti CSRF: Origin de este mismo sitio (o `null` con Sec-Fetch-Site same-origin). */
function sameOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get('Origin');
  return origin === url.origin || (origin === 'null' && request.headers.get('Sec-Fetch-Site') === 'same-origin');
}

function getPage(db: D1Like, env: AdminEnv, deps: AdminDeps, url: URL, path: string, email: string, flash: Flash | null, inbox: number | null): Promise<Response> | Response {
  if (path === '/admin') return today(db, deps, email, flash, inbox);
  if (path === '/admin/ajustes') return settings(db, deps, email, flash, inbox);
  if (path === '/admin/apps') return appsList(db, deps, url.searchParams, email, flash, inbox);
  if (path === '/admin/auditoria') return auditPage(db, url, email, flash, inbox);
  if (path === '/admin/mensajes') return messagesPage(db, url, nowSec(deps.now), email, flash, inbox);
  if (path === '/admin/certificaciones') return certsPage(db, env, url, email, flash, inbox);
  const mm = path.match(/^\/admin\/mensaje\/([^/]+)$/);
  const mid = mm ? parseMessageId(mm[1]) : null;
  if (mid !== null) return messageDetail(db, url, mid, nowSec(deps.now), email, flash, inbox);
  const m = path.match(/^\/admin\/app\/([a-z0-9-]+)$/);
  if (m && SLUG_RE.test(m[1])) return detail(db, m[1], deps, url, flash, email, inbox);
  return errorPage(404, 'No encontrado', '<a href="/admin">Volver</a>');
}

async function post(request: Request, db: D1Like, env: AdminEnv, url: URL, path: string, deps: AdminDeps, actor: string): Promise<Response> {
  if (path === '/admin/apps') return createApp(db, url, await request.formData(), deps, actor);
  const cm = path.match(/^\/admin\/certificaciones\/(fijar|soltar|orden)$/);
  if (cm) return certAction(db, env, url, cm[1], await request.formData(), deps, actor);
  const mm = path.match(/^\/admin\/mensaje\/([^/]+)\/(estado|destacar|borrar)$/);
  if (mm) {
    const id = parseMessageId(mm[1]);
    if (id === null) return errorPage(404, 'No encontrado', '<a href="/admin/mensajes">Volver a mensajes</a>');
    return messageAction(db, url, id, mm[2], await request.formData(), deps, actor);
  }
  const m = path.match(/^\/admin\/app\/([a-z0-9-]+)\/(key|origins|delete)$/);
  if (!m || !SLUG_RE.test(m[1])) return errorPage(404, 'No encontrado', '<a href="/admin">Volver</a>');
  const [, slug, action] = m;
  if (slug === WEB_SLUG) return errorPage(403, 'Prohibido', 'La app de la web no se modifica desde aquí.');
  const form = await request.formData();
  if (action === 'key') return rotateKey(db, url, slug, deps, actor);
  if (action === 'origins') return saveOrigins(db, url, slug, form, deps, actor);
  return removeApp(db, url, slug, form, deps, actor);
}
