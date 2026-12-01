/** Redirecciones de enlaces antiguos (sin dependencias de Cloudflare, testeable). */
/** Enlaces antiguos /blog/post/?slug=x (el articulo se cargaba del API PHP) -> /blog/post/x/. */
export const LEGACY_POST_RE = /^\/((?:en|ca)\/)?blog\/post\/?$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,120}$/;

export function legacyPostRedirect(url: URL): string | null {
  const m = LEGACY_POST_RE.exec(url.pathname);
  const slug = url.searchParams.get('slug');
  if (!m || !slug || !SLUG_RE.test(slug)) return null;
  return `/${m[1] ?? ''}blog/post/${slug}/`;
}
