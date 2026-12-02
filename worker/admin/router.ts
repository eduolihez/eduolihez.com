/**
 * router.ts - Entrada del panel /admin (HTML renderizado en el Worker, sin JS).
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
import { verifyAccess, type AccessEnv } from '../access';
import { type D1Like, SLUG_RE, WEB_SLUG } from '../db';
import type { WebStatsEnv } from '../webstats';
import { createApp, removeApp, rotateKey, saveOrigins } from './actions';
import { esc } from './components';
import { page } from './layout';
import { detail, overview } from './pages';

export interface AdminEnv extends AccessEnv, WebStatsEnv {
  DB?: D1Like;
}
export interface AdminDeps {
  fetchFn?: typeof fetch;
  now?: () => Date;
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
      if (action === 'key') return rotateKey(db, slug, deps);
      if (action === 'origins') return saveOrigins(db, slug, form, deps);
      return removeApp(db, slug, form, deps);
    }
  }

  if (path === '/admin/apps' && method === 'POST') return createApp(db, await request.formData(), deps);
  return page('No encontrado', '<h1>404</h1><p><a href="/admin">Volver</a></p>', 404);
}
