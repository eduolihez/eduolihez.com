/**
 * actions.ts - Acciones POST del panel: crear, rotar clave, origenes y borrar.
 * El router ya ha comprobado Access, el Origin (anti CSRF) y que el slug no es la web.
 * Todas acaban en 303 a la pantalla que toca, con el mensaje (y la clave nueva,
 * si la hay) en la cookie flash. Los errores de validacion son paginas 422/409.
 */
import { type D1Like, generateApiKey, nowSec, parseOrigins, sha256Hex, SLUG_RE, WEB_SLUG } from '../db';
import { redirect } from './flash';
import { errorPage } from './pages';
import { deleteApp, insertApp, setKeyHash, setOrigins } from './queries';
import type { AdminDeps } from './router';

const appPath = (slug: string) => `/admin/app/${slug}`;
const notFound = () => errorPage(404, 'No encontrado', 'Proyecto no encontrado. <a href="/admin/apps">Volver a proyectos</a>');

export async function createApp(db: D1Like, url: URL, form: FormData, deps: AdminDeps): Promise<Response> {
  const slug = String(form.get('slug') ?? '').trim();
  const name = String(form.get('display_name') ?? '').trim().slice(0, 100);
  if (!SLUG_RE.test(slug) || slug === WEB_SLUG || !name) return errorPage(422, 'Datos no válidos', 'Slug o nombre no válidos. <a href="/admin/apps">Volver a proyectos</a>');
  const key = generateApiKey();
  const changes = await insertApp(db, slug, name, await sha256Hex(key), parseOrigins(String(form.get('origins') ?? '')), nowSec(deps.now));
  if (changes === 0) return errorPage(409, 'Ya existe', 'Ya hay un proyecto con ese slug. <a href="/admin/apps">Volver a proyectos</a>');
  return redirect(url, appPath(slug), { kind: 'ok', msg: 'Proyecto creado.', key });
}

export async function rotateKey(db: D1Like, url: URL, slug: string, deps: AdminDeps): Promise<Response> {
  const key = generateApiKey();
  const changes = await setKeyHash(db, slug, await sha256Hex(key), nowSec(deps.now));
  if (changes === 0) return notFound();
  return redirect(url, appPath(slug), { kind: 'ok', msg: 'Clave nueva generada. La anterior ya no vale.', key });
}

export async function saveOrigins(db: D1Like, url: URL, slug: string, form: FormData): Promise<Response> {
  const changes = await setOrigins(db, slug, parseOrigins(String(form.get('origins') ?? '')));
  if (changes === 0) return notFound();
  return redirect(url, appPath(slug), { kind: 'ok', msg: 'Orígenes guardados.' });
}

export async function removeApp(db: D1Like, url: URL, slug: string, form: FormData): Promise<Response> {
  if (String(form.get('confirm') ?? '') !== slug) {
    return redirect(url, appPath(slug), { kind: 'error', msg: 'No se ha borrado: el texto de confirmación no coincide.' });
  }
  if ((await deleteApp(db, slug)) === 0) return notFound();
  return redirect(url, '/admin', { kind: 'ok', msg: `Proyecto ${slug} borrado con todos sus eventos.` });
}
