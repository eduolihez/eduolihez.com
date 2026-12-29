/**
 * layout.ts - Pagina comun del panel: cabeceras de seguridad, CSP, barra lateral
 * (secciones, una entrada por app y Ajustes), barra inferior en movil (sin JS),
 * cabecera de pagina. El CSS va en /admin/_/admin.css (ver styles.ts).
 */
import { esc, plural } from './components';
import { cssHref, minCssHref } from './styles';
import { jsHref } from './script';
import type { NavApp } from './queries';
import { whenDay } from './time';

/** Favicon del panel: el monograma en papel (public/favicon-admin.svg) como data: URI, porque la CSP solo deja img-src data:. */
export const FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23ffffff'/%3E%3Crect x='1' y='1' width='62' height='62' fill='none' stroke='%23d4d4d4' stroke-width='2'/%3E%3Cpath d='M13 12h16v7h-9v4.5h7v7h-7V35h9v7H13z' fill='%230d0d0d'/%3E%3Cpath fill-rule='evenodd' d='M42 12a9 9 0 0 1 9 9v12a9 9 0 0 1-18 0V21a9 9 0 0 1 9-9zm0 6a3 3 0 0 0-3 3v12a3 3 0 0 0 6 0V21a3 3 0 0 0-3-3z' fill='%230d0d0d'/%3E%3Crect x='13' y='47' width='38' height='4' fill='%231631e0'/%3E%3C/svg%3E";

/**
 * script-src 'self': solo /admin/_/admin.js (sin inline ni eval). font-src 'self': las dos
 * fuentes de /fonts/. Sin connect-src: el JS no hace peticiones.
 */
export const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

export type Section = 'hoy' | 'web' | 'proyectos' | 'mensajes' | 'certificaciones' | 'auditoria' | 'ajustes';
export interface PageOpts {
  status?: number;
  /** Seccion activa de la barra lateral. */
  active?: Section;
  /** Email de la sesion de Access. page() ya no lo pinta: sale en Ajustes. */
  email?: string;
  /** Sin barra lateral ni JS y con la hoja minima (paginas 401/403 de Access). */
  bare?: boolean;
  /** Mensajes nuevos del buzon (null o ausente: tabla sin crear o sin dato; no se pinta). */
  inbox?: number | null;
  /** Secciones extra al final de la pagina, con titulo h2 y ancla `id`. */
  windows?: SubWin[];
}

/** Seccion extra de la pagina: titulo h2 y ancla `id` (p. ej. /admin/apps#nuevo). */
export interface SubWin {
  id: string;
  title: string;
  /** HTML ya escapado. */
  body: string;
}

/** Icono SVG monocromo (trazo currentColor), decorativo: aria-hidden. */
function svg(body: string, size = 18): string {
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true" focusable="false">${body}</svg>`;
}
export type IconName = Exclude<Section, 'certificaciones'> | 'error' | 'salir';
const ICON_PATHS: Record<IconName, string> = {
  hoy: '<path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4"/>',
  web: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  proyectos: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  mensajes: '<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',
  auditoria: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6"/>',
  error: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.2v.01"/>',
  salir: '<path d="M10 4H5v16h5M14 8l5 4-5 4M19 12H9"/>',
};
export const icon = (name: IconName, size = 18) => svg(ICON_PATHS[name], size);

/** Contador de nuevos junto a «Mensajes» (texto accesible: «N nuevos»). */
function badge(n: number | null | undefined): string {
  if (!n || n < 1) return '';
  const v = n > 999 ? '999+' : String(n);
  return ` <span class="count">${v}<span class="sr-only"> ${n === 1 ? 'nuevo' : 'nuevos'}</span></span>`;
}

/** Marca de posicion de las apps del menu: la rellena withApps(). */
const APPS_SLOT = '<!--apps-->';
const CMD_APPS_SLOT = '<!--cmd-apps-->';

/**
 * Barra lateral (escritorio) e inferior (movil). La auditoria cuelga de
 * Ajustes y las certificaciones de Web: alli se marca la seccion padre.
 */
function sidebar(active?: Section, inbox?: number | null): string {
  const cur = (id: Section) => (active === id ? ' aria-current="page"' : (id === 'ajustes' && active === 'auditoria') || (id === 'web' && active === 'certificaciones') ? ' aria-current="true"' : '');
  const link = (id: Section, href: string, label: string, extra = '', attrs = '') =>
    `<a href="${href}"${cur(id)}${attrs}>${icon(id as IconName)}<span>${label}</span>${extra}</a>`;
  const main = [link('hoy', '/admin', 'Hoy'), link('mensajes', '/admin/mensajes', 'Mensajes', badge(inbox))];
  const settings = link('ajustes', '/admin/ajustes', 'Ajustes');
  const side = `<aside class="side"><a class="brand" href="/admin">eduolihez.com</a><nav class="menu" aria-label="Principal">${main.join('')}${link('web', '/admin/web', 'Web')}<a class="g" href="/admin/apps"${cur('proyectos')}><span>Apps</span></a>${APPS_SLOT}<div class="end">${settings}</div></nav></aside>`;
  const bottom = `<nav class="bot" aria-label="Principal">${main.join('')}${link('web', '/admin/web', 'Web')}${link('proyectos', '/admin/apps', 'Apps')}${settings}</nav>`;
  return side + bottom;
}

const STATE_DOT = { ok: ['dot', 'activa'], quiet: ['dot w', 'callada'], new: ['dot o', 'sin estrenar'] } as const;

/** Punto de estado con su texto para lectores de pantalla (el color no va solo). */
export const appDot = (state: NavApp['state']) => `<span class="${STATE_DOT[state][0]}" aria-hidden="true"></span>`;
export const appState = (state: NavApp['state']) => STATE_DOT[state][1];
/** El estado como etiqueta suelta: con mayuscula inicial. */
export const appLabel = (state: NavApp['state']) => appState(state).replace(/^./, (c) => c.toUpperCase());
/** Que ha hecho la app ultimamente, en una frase (texto sin escapar). */
export function appLine(a: { created_at: number; last_at: number | null; c24: number }, t: number): string {
  if (a.last_at === null) return `Creada el ${whenDay(a.created_at, t)}, ningún evento todavía`;
  return a.c24 ? `${plural(a.c24, 'evento', 'eventos')} en 24 horas` : `Último evento el ${whenDay(a.last_at, t)}`;
}

/**
 * Rellena las apps del menu y de la paleta con una sola consulta. Solo consulta si
 * la respuesta es HTML con menu, y si falla la pagina sale sin apps.
 */
export async function withApps(res: Response, load: () => Promise<NavApp[]>, path: string): Promise<Response> {
  if (!res.body || !res.headers.get('Content-Type')?.startsWith('text/html')) return res;
  let html = await res.text();
  if (html.includes(APPS_SLOT)) {
    let apps: NavApp[] = [];
    try {
      apps = await load();
    } catch {
      // Sin apps en el menu ni en la paleta; el resto de la pagina no depende de esta consulta.
    }
    const items = apps.map((a) => {
      const href = `/admin/app/${a.slug}`;
      return `<a href="${esc(href)}"${path === href ? ' aria-current="page"' : ''}>${appDot(a.state)}<span>${esc(a.name)}</span><span class="sr-only">, ${appState(a.state)}</span></a>`;
    });
    // En cualquier ficha (tambien la de la web, que no sale en la lista) Apps es el padre, no la pagina.
    if (path.startsWith('/admin/app/')) {
      html = html.replaceAll('href="/admin/apps" aria-current="page"', 'href="/admin/apps" aria-current="true"');
    }
    const cmd = apps.map((a) => `<li><a href="/admin/app/${esc(a.slug)}">${esc(a.name)}</a></li>`);
    html = html.replace(APPS_SLOT, () => items.join('')).replace(CMD_APPS_SLOT, () => cmd.join(''));
  }
  return new Response(html, { status: res.status, statusText: res.statusText, headers: res.headers });
}

/**
 * Paleta de comandos y ayuda de atajos (las abre admin.js; sin JS quedan ocultas).
 * Destinos fijos y, al final, las apps (las pone withApps). role=dialog + aria-modal; el foco lo
 * atrapa y lo devuelve el script.
 */
const DIALOGS = `<div class="overlay" id="cmd" hidden><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="cmd-t">
<p class="dlg-title" id="cmd-t">Ir a</p>
<label class="sr-only" for="cmd-q">Buscar destino</label><input id="cmd-q" type="search" autocomplete="off" placeholder="Buscar destino" aria-controls="cmd-list">
<ul class="cmd-list" id="cmd-list"><li><a href="/admin">Hoy <kbd>g h</kbd></a></li><li><a href="/admin/web">Web <kbd>g w</kbd></a></li><li><a href="/admin/apps">Apps <kbd>g p</kbd></a></li><li><a href="/admin/mensajes">Mensajes <kbd>g m</kbd></a></li><li><a href="/admin/certificaciones">Certificaciones <kbd>g c</kbd></a></li><li><a href="/admin/auditoria">Auditoría <kbd>g a</kbd></a></li><li><a href="/admin/ajustes">Ajustes</a></li><li><a href="/admin/mensajes.csv" download>Exportar buzón (CSV)</a></li>${CMD_APPS_SLOT}</ul>
<p class="muted" id="cmd-empty" role="status"></p>
<button type="button" class="button-ghost" data-close>Cerrar</button></div></div>
<div class="overlay" id="keys" hidden><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="keys-t">
<p class="dlg-title" id="keys-t">Atajos de teclado</p>
<dl class="meta-list"><dt><kbd>Ctrl</kbd> <kbd>K</kbd></dt><dd>Paleta de comandos (en Mac, <kbd>Cmd</kbd> <kbd>K</kbd>)</dd><dt><kbd>?</kbd></dt><dd>Esta lista</dd><dt><kbd>g</kbd> <kbd>h</kbd></dt><dd>Hoy</dd><dt><kbd>g</kbd> <kbd>w</kbd></dt><dd>Web</dd><dt><kbd>g</kbd> <kbd>p</kbd></dt><dd>Apps</dd><dt><kbd>g</kbd> <kbd>m</kbd></dt><dd>Mensajes</dd><dt><kbd>g</kbd> <kbd>c</kbd></dt><dd>Certificaciones</dd><dt><kbd>g</kbd> <kbd>a</kbd></dt><dd>Auditoría</dd><dt><kbd>Esc</kbd></dt><dd>Cerrar el diálogo</dd></dl>
<label class="check"><input type="checkbox" id="keys-on" checked><span>Atajos activados</span></label>
<p class="muted">Apagados, <kbd>Ctrl</kbd> <kbd>K</kbd> sigue funcionando.</p>
<button type="button" class="button-ghost" data-close>Cerrar</button></div></div>`;

/**
 * Cabecera de la pagina: miga (HTML ya escapado), h1, subtitulo y acciones
 * (HTML ya escapado: enlaces o botones de la pagina).
 */
export function header(title: string, sub = '', crumb = '', actions = ''): string {
  const crumbHtml = crumb ? `<p class="crumb">${crumb}</p>` : '';
  const subHtml = sub ? `<p class="sub">${esc(sub)}</p>` : '';
  return `<header class="pagehead"><div>${crumbHtml}<h1>${esc(title)}</h1>${subHtml}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</header>`;
}

/** Seccion extra: h2 y ancla. */
function extra(w: SubWin): string {
  const t = `${w.id}-t`;
  return `<section id="${esc(w.id)}" aria-labelledby="${esc(t)}"><h2 id="${esc(t)}">${esc(w.title)}</h2>${w.body}</section>`;
}


export function page(title: string, body: string, opts: PageOpts = {}): Response {
  // bare: pagina de Access denegado, sin barra lateral ni JS y con la hoja minima publica.
  const css = opts.bare ? minCssHref() : cssHref();
  const inner = opts.bare
    ? `<main id="main" class="bare-main"><div class="bare-box"><div class="bare-top">eduolihez.com · admin</div>${body}</div></main>`
    : `${sidebar(opts.active, opts.inbox)}<main id="main" class="main">${body}${(opts.windows ?? []).map(extra).join('')}</main>${DIALOGS}`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · admin</title><link rel="icon" type="image/svg+xml" href="${FAVICON}"><link rel="stylesheet" href="${css}">${opts.bare ? '' : `<script src="${jsHref()}" defer></script>`}</head><body><a class="skip" href="#main">Saltar al contenido</a>${inner}</body></html>`;
  return new Response(html, {
    status: opts.status ?? 200,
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
