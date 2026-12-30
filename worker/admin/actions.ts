/**
 * actions.ts - Acciones POST del panel: crear, rotar clave, origenes y borrar.
 * El router ya ha comprobado Access, el Origin (anti CSRF) y que el slug no es la web.
 * Todas acaban en 303 a la pantalla que toca, con el mensaje (y la clave nueva,
 * si la hay) en la cookie flash. Los errores de validacion son paginas 422/409;
 * los del alta repintan la lista con el formulario tal como se envio.
 * Cada accion que cambia algo deja una fila en admin_audit (best effort, sin
 * secretos: ni la clave ni su hash). `actor` es el email de Cloudflare Access.
 */
import { type D1Like, generateApiKey, nowSec, originsError, parseOrigins, sha256Hex, SLUG_RE, WEB_SLUG } from '../db';
import { recordAudit } from './audit';
import { esc } from './components';
import { detail } from './detail';
import { redirect } from './flash';
import { countNewSafe } from './inbox';
import { appsList, errorPage, type NewAppDraft } from './pages';
import { deleteApp, getApp, insertApp, originCount, setKeyHash, setOrigins } from './queries';
import type { AdminDeps } from './router';

/** Los formularios de una app viven en Clave y ajustes: ahi se vuelve tras cada POST. */
const appPath = (slug: string) => `/admin/app/${slug}?ver=ajustes`;
const notFound = () => errorPage(404, 'No encontrado', 'App no encontrada. <a href="/admin/apps">Volver a Apps</a>');

export async function createApp(db: D1Like, url: URL, form: FormData, deps: AdminDeps, actor = ''): Promise<Response> {
  const slug = String(form.get('slug') ?? '').trim();
  const name = String(form.get('display_name') ?? '').trim().slice(0, 100);
  const again = async (status: number, campo: NewAppDraft['campo'], error: string) => {
    const draft = { slug, display_name: name, origins: String(form.get('origins') ?? ''), campo, error };
    return appsList(db, deps, new URLSearchParams(), actor, null, await countNewSafe(db), { draft, status });
  };
  if (!SLUG_RE.test(slug) || slug === WEB_SLUG) return again(422, 'slug', 'No se ha creado la app: el slug no es válido. Usa minúsculas, números y guiones, como «mi-app».');
  if (!name) return again(422, 'display_name', 'No se ha creado la app: falta el nombre.');
  const key = generateApiKey();
  const parsed = parseOrigins(String(form.get('origins') ?? ''));
  const bad = originsError(parsed);
  if (bad) return again(422, 'origins', `No se ha creado la app. ${bad}`);
  const { origins } = parsed;
  const changes = await insertApp(db, slug, name, await sha256Hex(key), origins, nowSec(deps.now));
  if (changes === 0) return again(409, 'slug', 'No se ha creado la app: ya hay una con ese slug.');
  await recordAudit(db, { actor, action: 'app.create', app_slug: slug, detail: { origins: origins.length } }, deps.now);
  return redirect(url, appPath(slug), { kind: 'ok', msg: 'App creada.', key });
}

export async function rotateKey(db: D1Like, url: URL, slug: string, deps: AdminDeps, actor = ''): Promise<Response> {
  const before = await getApp(db, slug);
  const key = generateApiKey();
  const changes = await setKeyHash(db, slug, await sha256Hex(key), nowSec(deps.now));
  if (changes === 0) return notFound();
  await recordAudit(db, { actor, action: 'app.key_rotate', app_slug: slug }, deps.now);
  return redirect(url, appPath(slug), { kind: 'ok', msg: before?.has_key ? 'La anterior ya no funciona.' : 'La app ya puede enviar eventos.', key });
}

export async function saveOrigins(db: D1Like, url: URL, slug: string, form: FormData, deps: AdminDeps = {}, actor = ''): Promise<Response> {
  const app = await getApp(db, slug);
  if (!app) return notFound();
  const escrito = String(form.get('origins') ?? '');
  const parsed = parseOrigins(escrito);
  const bad = originsError(parsed);
  // Sin 303: se repinta Ajustes con lo escrito para corregirlo sin reteclear.
  if (bad) return detail(db, slug, deps, new URL(appPath(slug), url), { kind: 'error', msg: `No se ha guardado nada. ${bad}` }, actor, await countNewSafe(db), escrito);
  const { origins } = parsed;
  if ((await setOrigins(db, slug, origins)) === 0) return notFound();
  await recordAudit(db, { actor, action: 'app.origins_update', app_slug: slug, detail: { before: originCount(app.allowed_origins), after: origins.length } }, deps.now);
  return redirect(url, appPath(slug), { kind: 'ok', msg: 'Orígenes guardados.' });
}

export async function removeApp(db: D1Like, url: URL, slug: string, form: FormData, deps: AdminDeps = {}, actor = ''): Promise<Response> {
  if (String(form.get('confirm') ?? '') !== slug) {
    // A proposito 303 con flash de error y no un 4xx: se sigue el patron POST a
    // GET, el usuario vuelve al detalle con el aviso y recargar no reenvia el formulario.
    return redirect(url, appPath(slug), { kind: 'error', msg: 'No se ha borrado: el texto de confirmación no coincide.' });
  }
  const res = await deleteApp(db, slug);
  if (res.apps === 0) return notFound();
  await recordAudit(db, { actor, action: 'app.delete', app_slug: slug, detail: { events: res.events } }, deps.now);
  return redirect(url, '/admin', { kind: 'ok', msg: `App ${slug} borrada con todos sus eventos.` });
}
