/**
 * layout.ts - Pagina comun del panel: cabeceras de seguridad, CSP, barra lateral
 * y cabecera de contenido. El CSS va en /admin/_/admin.css (ver styles.ts).
 */
import { esc } from './components';
import { cssHref, minCssHref } from './styles';
import { themeControl } from './theme';

export const CSP =
  "default-src 'none'; style-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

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
  return `<aside class="side"><a class="brand" href="/admin"><span class="mark" aria-hidden="true">Eo</span><span>Panel</span></a><nav aria-label="Panel"><ul>${links}</ul></nav><div class="side-foot">${themeControl(null)}${email ? `<p class="session">${esc(email)}</p>` : ''}</div></aside>`;
}

/** Cabecera de contenido: miga opcional (HTML ya escapado), titulo y subtitulo. */
export function header(title: string, sub = '', crumb = ''): string {
  return `<header class="head">${crumb ? `<p class="crumb">${crumb}</p>` : ''}<h1>${esc(title)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</header>`;
}

export function page(title: string, body: string, opts: PageOpts = {}): Response {
  // bare: pagina de Access denegado, sin barra lateral y con la hoja minima publica.
  const css = opts.bare ? minCssHref() : cssHref();
  const inner = opts.bare ? `<main id="main" class="content">${body}</main>` : `<div class="shell">${sidebar(opts.active, opts.email, opts.inbox)}<main id="main" class="content">${body}</main></div>`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · admin</title><link rel="stylesheet" href="${css}"></head><body><a class="skip" href="#main">Saltar al contenido</a>${inner}</body></html>`;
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
