/**
 * layout.ts - Pagina comun del panel: cabeceras de seguridad, CSP, barra lateral
 * y cabecera de contenido. El CSS va en /admin/_/admin.css (ver styles.ts).
 */
import { esc } from './components';
import { cssHref } from './styles';

export const CSP =
  "default-src 'none'; style-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

export type Section = 'resumen' | 'proyectos';
export interface PageOpts {
  status?: number;
  /** Entrada activa de la barra lateral. */
  active?: Section;
  /** Email de la sesion de Access (se muestra en la barra lateral). */
  email?: string;
}

/** Solo enlaza lo que existe: Auditoria y Mensajes llegaran en otras tareas. */
const NAV: { id: Section; href: string; label: string }[] = [
  { id: 'resumen', href: '/admin', label: 'Resumen' },
  { id: 'proyectos', href: '/admin#proyectos', label: 'Proyectos' },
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
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · admin</title><link rel="stylesheet" href="${cssHref()}"></head><body><a class="skip" href="#main">Saltar al contenido</a><div class="shell">${sidebar(opts.active, opts.email)}<main id="main" class="content">${body}</main></div></body></html>`;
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
