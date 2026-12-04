/**
 * layout.ts - Pagina comun del panel: cabeceras de seguridad, CSP, barra lateral
 * y cabecera de contenido. El CSS va en /admin/_/admin.css (ver styles.ts).
 */
import { esc } from './components';
import { cssHref, minCssHref } from './styles';
import { jsHref } from './script';
import { themeControl } from './theme';

/** script-src 'self': solo /admin/_/admin.js (sin inline ni eval). Sin connect-src: el JS no hace peticiones. */
export const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

export type Section = 'resumen' | 'proyectos' | 'mensajes' | 'auditoria';
export interface PageOpts {
  status?: number;
  /** Entrada activa de la barra lateral. */
  active?: Section;
  /** Email de la sesion de Access (se muestra en la barra lateral). */
  email?: string;
  /** Sin barra lateral y con la hoja minima (paginas 401/403 de Access). */
  bare?: boolean;
  /** Mensajes nuevos del buzon (null o ausente: tabla sin crear o sin dato; no se pinta). */
  inbox?: number | null;
}

const NAV: { id: Section; href: string; label: string }[] = [
  { id: 'resumen', href: '/admin', label: 'Resumen' },
  { id: 'proyectos', href: '/admin/apps', label: 'Proyectos' },
  { id: 'mensajes', href: '/admin/mensajes', label: 'Mensajes' },
  { id: 'auditoria', href: '/admin/auditoria', label: 'Auditoría' },
];

/** Contador de nuevos junto a «Mensajes» (texto accesible: «N nuevos»). */
function badge(n: number | null | undefined): string {
  if (!n || n < 1) return '';
  const v = n > 999 ? '999+' : String(n);
  return ` <span class="count">${v}<span class="sr-only"> ${n === 1 ? 'nuevo' : 'nuevos'}</span></span>`;
}

function sidebar(active?: Section, email?: string, inbox?: number | null): string {
  const links = NAV.map((n) => `<li><a href="${n.href}"${n.id === active ? ' aria-current="page"' : ''}>${n.label}${n.id === 'mensajes' ? badge(inbox) : ''}</a></li>`).join('');
  return `<aside class="side"><a class="brand" href="/admin"><span class="mark" aria-hidden="true">Eo</span><span>Panel</span></a><nav aria-label="Panel"><ul>${links}</ul></nav><div class="side-foot"><button type="button" class="side-btn" data-open="cmd" hidden>Comandos <kbd>Ctrl K</kbd></button><button type="button" class="side-btn" data-open="keys" hidden>Atajos <kbd>?</kbd></button>${themeControl(null)}${email ? `<p class="session">${esc(email)}</p>` : ''}</div></aside>`;
}

/**
 * Paleta de comandos y ayuda de atajos (las abre admin.js; sin JS quedan ocultas).
 * Destinos fijos: ningun dato de usuario. role=dialog + aria-modal; el foco lo
 * atrapa y lo devuelve el script.
 */
const DIALOGS = `<div class="overlay" id="cmd" hidden><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="cmd-t">
<p class="dlg-title" id="cmd-t">Ir a</p>
<label class="sr-only" for="cmd-q">Buscar destino</label><input id="cmd-q" type="search" autocomplete="off" placeholder="Buscar destino" aria-controls="cmd-list">
<ul class="cmd-list" id="cmd-list"><li><a href="/admin">Resumen <kbd>g r</kbd></a></li><li><a href="/admin/apps">Proyectos <kbd>g p</kbd></a></li><li><a href="/admin/mensajes">Mensajes <kbd>g m</kbd></a></li><li><a href="/admin/auditoria">Auditoría <kbd>g a</kbd></a></li><li><a href="/admin/mensajes.csv" download>Exportar buzón (CSV)</a></li></ul>
<p class="muted" id="cmd-empty" hidden>Ningún destino coincide.</p>
<button type="button" class="button-ghost" data-close>Cerrar</button></div></div>
<div class="overlay" id="keys" hidden><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="keys-t">
<p class="dlg-title" id="keys-t">Atajos de teclado</p>
<dl class="meta-list"><dt><kbd>Ctrl</kbd> <kbd>K</kbd></dt><dd>Paleta de comandos (en Mac, <kbd>Cmd</kbd> <kbd>K</kbd>)</dd><dt><kbd>?</kbd></dt><dd>Esta lista</dd><dt><kbd>g</kbd> <kbd>r</kbd></dt><dd>Resumen</dd><dt><kbd>g</kbd> <kbd>p</kbd></dt><dd>Proyectos</dd><dt><kbd>g</kbd> <kbd>m</kbd></dt><dd>Mensajes</dd><dt><kbd>g</kbd> <kbd>a</kbd></dt><dd>Auditoría</dd><dt><kbd>Esc</kbd></dt><dd>Cerrar</dd></dl>
<label class="check"><input type="checkbox" id="keys-on" checked><span>Atajos activados</span></label>
<p class="muted">Apagados, <kbd>Ctrl</kbd> <kbd>K</kbd> sigue funcionando.</p>
<button type="button" class="button-ghost" data-close>Cerrar</button></div></div>`;

/** Cabecera de contenido: miga opcional (HTML ya escapado), titulo y subtitulo. */
export function header(title: string, sub = '', crumb = ''): string {
  return `<header class="head">${crumb ? `<p class="crumb">${crumb}</p>` : ''}<h1>${esc(title)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</header>`;
}

export function page(title: string, body: string, opts: PageOpts = {}): Response {
  // bare: pagina de Access denegado, sin barra lateral y con la hoja minima publica.
  const css = opts.bare ? minCssHref() : cssHref();
  const inner = opts.bare ? `<main id="main" class="content">${body}</main>` : `<div class="shell">${sidebar(opts.active, opts.email, opts.inbox)}<main id="main" class="content">${body}</main></div>${DIALOGS}`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · admin</title><link rel="stylesheet" href="${css}">${opts.bare ? '' : `<script src="${jsHref()}" defer></script>`}</head><body><a class="skip" href="#main">Saltar al contenido</a>${inner}</body></html>`;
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
