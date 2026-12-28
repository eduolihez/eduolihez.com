/**
 * theme.ts - Tema del panel (claro / oscuro / sistema) persistente sin JS.
 * Cookie `__Host-theme` (en http local, `theme` sin Secure): HttpOnly,
 * SameSite=Strict, Path=/, un año. Solo la lee el servidor, que pinta
 * <html data-theme> (ver applyTheme). Sistema = sin cookie.
 *   POST /admin/tema   tema=light|dark|system  -> 303 a la pagina de origen
 * El router comprueba antes Access y el Origin (anti CSRF) como en el resto de POST.
 */

export type Theme = 'light' | 'dark' | null;
const YEAR = 365 * 86400;

export function themeName(url: URL): string {
  return url.protocol === 'https:' ? '__Host-theme' : 'theme';
}

function attrs(url: URL): string {
  return `HttpOnly; ${url.protocol === 'https:' ? 'Secure; ' : ''}SameSite=Strict; Path=/`;
}

/** Tema guardado; cualquier valor que no sea light|dark vale sistema (null). */
export function readTheme(request: Request, url: URL): Theme {
  const name = themeName(url);
  for (const part of (request.headers.get('Cookie') ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i < 0 || part.slice(0, i).trim() !== name) continue;
    const v = part.slice(i + 1).trim();
    return v === 'light' || v === 'dark' ? v : null;
  }
  return null;
}

/** Set-Cookie para guardar `theme`; null (sistema) la borra. */
export function themeCookie(url: URL, theme: Theme): string {
  return theme ? `${themeName(url)}=${theme}; ${attrs(url)}; Max-Age=${YEAR}` : `${themeName(url)}=; ${attrs(url)}; Max-Age=0`;
}

/**
 * Vuelta tras cambiar el tema: el Referer solo si es de este mismo origen y una
 * pagina del panel (nunca los assets ni otro sitio); si no, /admin.
 */
export function backTo(request: Request, url: URL): string {
  const ref = request.headers.get('Referer');
  if (!ref) return '/admin';
  try {
    const r = new URL(ref);
    if (r.origin !== url.origin) return '/admin';
    if (!/^\/admin(\/|$)/.test(r.pathname) || r.pathname.startsWith('/admin/_/')) return '/admin';
    return r.pathname + r.search;
  } catch {
    return '/admin';
  }
}

/** POST /admin/tema: valor fuera de la lista = 422 sin tocar la cookie. */
export function themeAction(request: Request, url: URL, form: FormData): Response {
  const v = String(form.get('tema') ?? '');
  if (v !== 'light' && v !== 'dark' && v !== 'system') return new Response('Tema no válido.', { status: 422, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  const headers = new Headers({ Location: backTo(request, url), 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', themeCookie(url, v === 'system' ? null : v));
  return new Response(null, { status: 303, headers });
}

const OPTIONS: { v: 'light' | 'dark' | 'system'; label: string }[] = [
  { v: 'light', label: 'Claro' },
  { v: 'dark', label: 'Oscuro' },
  { v: 'system', label: 'Sistema' },
];

/** Control de tema (pantalla Ajustes): tres botones de un formulario POST; el activo con aria-pressed. */
export function themeControl(theme: Theme, id = 'tema-l'): string {
  const cur = theme ?? 'system';
  const btns = OPTIONS.map((o) => `<button name="tema" value="${o.v}" aria-pressed="${o.v === cur}">${o.label}</button>`).join('');
  return `<form method="post" action="/admin/tema" class="theme"><p class="sr-only" id="${id}">Tema</p><div role="group" aria-labelledby="${id}">${btns}</div></form>`;
}

/**
 * Aplica el tema a una respuesta HTML del panel ya generada: anade data-theme a
 * <html> y marca el boton activo del control. Asi cada pagina (tambien las de
 * error que se generan en lo hondo) sale con el tema sin pasar el valor por
 * todas las funciones. Sin tema (sistema) o sin HTML, devuelve la misma respuesta.
 */
export async function applyTheme(res: Response, theme: Theme): Promise<Response> {
  if (!theme || !(res.headers.get('Content-Type') ?? '').startsWith('text/html') || !res.body) return res;
  const html = (await res.text()).replace('<html lang="es">', `<html lang="es" data-theme="${theme}">`).replace(themeControl(null), themeControl(theme));
  return new Response(html, { status: res.status, statusText: res.statusText, headers: res.headers });
}
