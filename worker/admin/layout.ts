/**
 * layout.ts - Pagina comun del panel: cabeceras de seguridad, CSP, barra lateral
 * y cabecera de contenido. El CSS va en /admin/_/admin.css (ver styles.ts).
 */
import { esc } from './components';
import { cssHref, minCssHref } from './styles';

export const CSP =
  "default-src 'none'; style-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

export type Section = 'resumen' | 'proyectos' | 'auditoria';
export interface PageOpts {
  status?: number;
  /** Entrada activa de la barra lateral. */
  active?: Section;
  /** Email de la sesion de Access (se muestra en la barra lateral). */
  email?: string;
  /** Sin barra lateral y con la hoja minima (paginas 401/403 de Access). */
  bare?: boolean;
}

/** Solo enlaza lo que existe (el buzon de mensajes tiene su propia puerta). */
const NAV: { id: Section; href: string; label: string }[] = [
  { id: 'resumen', href: '/admin', label: 'Resumen' },
  { id: 'proyectos', href: '/admin/apps', label: 'Proyectos' },
  { id: 'auditoria', href: '/admin/auditoria', label: 'Auditoría' },
];

function sidebar(active?: Section, email?: string): string {
  const links = NAV.map((n) => `<li><a href="${n.href}"${n.id === active ? ' aria-current="page"' : ''}>${n.label}</a></li>`).join('');
  return `<aside class="side"><a class="brand" href="/admin"><span class="mark" aria-hidden="true">Eo</span><span>Panel</span></a><nav aria-label="Panel"><ul>${links}</ul></nav>${email ? `<p class="session">${esc(email)}</p>` : ''}</aside>`;
}

/** Cabecera de contenido: miga opcional (HTML ya escapado), titulo y subtitulo. */
export function header(title: string, sub = '', crumb = ''): string {
  return `<header class="head">${crumb ? `<p class="crumb">${crumb}</p>` : ''}<h1>${esc(title)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</header>`;
}

export function page(title: string, body: string, opts: PageOpts = {}): Response {
  // bare: pagina de Access denegado, sin barra lateral y con la hoja minima publica.
  const css = opts.bare ? minCssHref() : cssHref();
  const inner = opts.bare ? `<main id="main" class="content">${body}</main>` : `<div class="shell">${sidebar(opts.active, opts.email)}<main id="main" class="content">${body}</main></div>`;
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
