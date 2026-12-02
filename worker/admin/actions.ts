/**
 * actions.ts - Acciones POST del panel: crear, rotar clave, origenes y borrar.
 * El router ya ha comprobado Access, el Origin (anti CSRF) y que el slug no es la web.
 */
import { type D1Like, generateApiKey, nowSec, parseOrigins, sha256Hex, SLUG_RE, WEB_SLUG } from '../db';
import { page } from './layout';
import { detail } from './pages';
import { deleteApp, insertApp, setKeyHash, setOrigins } from './queries';
import type { AdminDeps } from './router';

export async function createApp(db: D1Like, form: FormData, deps: AdminDeps): Promise<Response> {
  const slug = String(form.get('slug') ?? '').trim();
  const name = String(form.get('display_name') ?? '').trim().slice(0, 100);
  if (!SLUG_RE.test(slug) || slug === WEB_SLUG || !name) return page('Datos no validos', '<h1>422</h1><p>Slug o nombre no validos. <a href="/admin">Volver</a></p>', 422);
  const key = generateApiKey();
  const changes = await insertApp(db, slug, name, await sha256Hex(key), parseOrigins(String(form.get('origins') ?? '')), nowSec(deps.now));
  if (changes === 0) return page('Ya existe', '<h1>409</h1><p>Ya hay un proyecto con ese slug. <a href="/admin">Volver</a></p>', 409);
  return detail(db, slug, deps, key);
}

export async function rotateKey(db: D1Like, slug: string, deps: AdminDeps): Promise<Response> {
  const key = generateApiKey();
  const changes = await setKeyHash(db, slug, await sha256Hex(key), nowSec(deps.now));
  if (changes === 0) return detail(db, slug, deps);
  return detail(db, slug, deps, key);
}

export async function saveOrigins(db: D1Like, slug: string, form: FormData, deps: AdminDeps): Promise<Response> {
  await setOrigins(db, slug, parseOrigins(String(form.get('origins') ?? '')));
  return detail(db, slug, deps, undefined, 'Origenes guardados.');
}

export async function removeApp(db: D1Like, slug: string, form: FormData, deps: AdminDeps): Promise<Response> {
  if (String(form.get('confirm') ?? '') !== slug) return detail(db, slug, deps, undefined, 'No se ha borrado: el texto de confirmacion no coincide.');
  await deleteApp(db, slug);
  return new Response(null, { status: 303, headers: { Location: '/admin', 'Cache-Control': 'no-store' } });
}
