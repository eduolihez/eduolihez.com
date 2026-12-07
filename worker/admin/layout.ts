/**
 * layout.ts - Pagina comun del panel: cabeceras de seguridad, CSP, escritorio con
 * la ventana principal, barra de tareas (Inicio, secciones, mensajes nuevos). El CSS va en /admin/_/admin.css (ver styles.ts).
 */
import { esc } from './components';
import { cssHref, minCssHref } from './styles';
import { jsHref } from './script';
import { themeControl } from './theme';

/** Favicon del panel: el monograma en papel (public/favicon-admin.svg) como data: URI, porque la CSP solo deja img-src data:. */
export const FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23ffffff'/%3E%3Crect x='1' y='1' width='62' height='62' fill='none' stroke='%23d4d4d4' stroke-width='2'/%3E%3Cpath d='M13 12h16v7h-9v4.5h7v7h-7V35h9v7H13z' fill='%230d0d0d'/%3E%3Cpath fill-rule='evenodd' d='M42 12a9 9 0 0 1 9 9v12a9 9 0 0 1-18 0V21a9 9 0 0 1 9-9zm0 6a3 3 0 0 0-3 3v12a3 3 0 0 0 6 0V21a3 3 0 0 0-3-3z' fill='%230d0d0d'/%3E%3Crect x='13' y='47' width='38' height='4' fill='%231631e0'/%3E%3C/svg%3E";

/** script-src 'self': solo /admin/_/admin.js (sin inline ni eval). Sin connect-src: el JS no hace peticiones. */
export const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

export type Section = 'resumen' | 'proyectos' | 'mensajes' | 'certificaciones' | 'auditoria';
export interface PageOpts {
  status?: number;
  /** Seccion activa (barra de tareas e icono de la ventana). */
  active?: Section;
  /** Email de la sesion de Access (se muestra en el menu Inicio). */
  email?: string;
  /** Sin barra de tareas y con la hoja minima (paginas 401/403 de Access). */
  bare?: boolean;
  /** Mensajes nuevos del buzon (null o ausente: tabla sin crear o sin dato; no se pinta). */
  inbox?: number | null;
  /** Icono de la barra de titulo de la ventana principal (por defecto, el de la seccion). */
  icon?: IconName;
  /** Barra de estado de la ventana principal: trozos de HTML ya escapado. */
  statusBar?: string[];
  /** Ventanas secundarias, hermanas de la principal dentro de <main>. */
  windows?: SubWin[];
  /** Sin JS en pantalla ancha: principal y secundarias en dos columnas; 'side' = la secundaria mas ancha. Sin valor: apiladas. */
  split?: 'main' | 'side';
}

/** Ventana secundaria: titulo h2 (la h1 es de la principal), ancla `id` y barra de estado opcional. */
export interface SubWin {
  id: string;
  title: string;
  icon: IconName;
  /** HTML ya escapado. */
  body: string;
  statusBar?: string[];
}

const NAV: { id: Section; href: string; label: string; keys: string }[] = [
  { id: 'resumen', href: '/admin', label: 'Resumen', keys: 'g r' },
  { id: 'proyectos', href: '/admin/apps', label: 'Proyectos', keys: 'g p' },
  { id: 'mensajes', href: '/admin/mensajes', label: 'Mensajes', keys: 'g m' },
  { id: 'certificaciones', href: '/admin/certificaciones', label: 'Certificaciones', keys: 'g c' },
  { id: 'auditoria', href: '/admin/auditoria', label: 'Auditoría', keys: 'g a' },
];

/** Icono SVG monocromo (trazo currentColor), decorativo: aria-hidden. */
function svg(body: string, size = 18): string {
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
export type IconName = Section | 'inicio' | 'error' | 'acerca' | 'eventos' | 'nuevo';
const ICON_PATHS: Record<IconName, string> = {
  resumen: '<path d="M3.5 20.5h17"/><path d="M6.5 17V11M11 17V6M15.5 17v-4M20 17V8.5"/>',
  proyectos: '<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4l2 2h8A1.5 1.5 0 0 1 20.5 9v8.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/>',
  mensajes: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M4 6.5l8 6.5 8-6.5"/>',
  certificaciones: '<circle cx="12" cy="9.5" r="5.5"/><path d="M8.8 14l-1.3 6.5 4.5-2.5 4.5 2.5-1.3-6.5"/>',
  auditoria: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.5 11.5h6M9.5 14.5h6M9.5 17.5h4"/>',
  inicio: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  error: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.2v.01"/>',
  acerca: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.01"/>',
  eventos: '<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>',
  nuevo: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M12 8v8M8 12h8"/>',
};
export const icon = (name: IconName, size = 18) => svg(ICON_PATHS[name], size);

/** Columna de iconos del escritorio (enlaces: funciona sin JS). «Acerca de» abre la ventana del resumen. */
const DESK_ICONS: { href: string; ico: IconName; label: string }[] = [
  ...NAV.map((n) => ({ href: n.href, ico: n.id as IconName, label: n.label })),
  { href: '/admin#acerca', ico: 'acerca', label: 'Acerca de' },
];
const deskIcons = () =>
  `<nav class="icons-nav" aria-label="Escritorio"><ul class="icons">${DESK_ICONS.map((d) => `<li><a class="icon" href="${d.href}">${icon(d.ico, 24)}<span>${d.label}</span></a></li>`).join('')}</ul></nav>`;

/** Bandeja: sobre con el contador de nuevos (enlace al buzon). Sin hora: sin JS no se puede mantener al dia. */
function tray(inbox: number | null | undefined): string {
  const label = inbox == null ? 'Mensajes' : inbox > 0 ? '' : 'Mensajes: ninguno nuevo';
  const inner = label ? `<span class="sr-only">${label}</span>` : `<span class="sr-only">Mensajes:</span>${badge(inbox)}`;
  return `<div class="tb-tray"><a class="tray-mail" href="/admin/mensajes">${icon('mensajes')}${inner}</a></div>`;
}

/** Contador de nuevos junto a «Mensajes» (texto accesible: «N nuevos»). */
function badge(n: number | null | undefined): string {
  if (!n || n < 1) return '';
  const v = n > 999 ? '999+' : String(n);
  return ` <span class="count">${v}<span class="sr-only"> ${n === 1 ? 'nuevo' : 'nuevos'}</span></span>`;
}

/**
 * Barra de tareas fija abajo: Inicio (<details>, funciona sin JS) con secciones,
 * herramientas, tema y sesion; las secciones (nav .side: la usan los atajos g x
 * de script.ts), con el contador de mensajes nuevos en «Mensajes». El icono va fuera del <a>
 * (enlace estirado por CSS): el texto del enlace es solo la etiqueta.
 */
function taskbar(active?: Section, email?: string, inbox?: number | null): string {
  const startLinks = NAV.map((n) => `<li><a href="${n.href}">${icon(n.id)}<span>${n.label}</span>${n.id === 'mensajes' ? badge(inbox) : ''}<kbd>${n.keys}</kbd></a></li>`).join('');
  const start = `<details class="start"><summary class="tb-start">${icon('inicio')}<span class="tb-start__l">Inicio</span></summary><div class="start__menu"><div class="start__head"><a class="brand" href="/admin">Panel</a><span class="mono">eduolihez.com/admin</span></div><div class="start__list">
<p class="start__h">Secciones</p><ul>${startLinks}</ul>
<p class="start__h">Herramientas</p><ul><li><button type="button" class="start-btn" data-open="cmd" hidden>Comandos <kbd>Ctrl K</kbd></button></li><li><button type="button" class="start-btn" data-open="keys" hidden>Atajos <kbd>?</kbd></button></li><li><a href="/admin/mensajes.csv" download>Exportar buzón (CSV)</a></li></ul>
<hr>${themeControl(null)}${email ? `<p class="session">Sesión de Access: <span class="mono">${esc(email)}</span></p>` : ''}</div></div></details>`;
  const tasks = NAV.map((n) => `<li>${icon(n.id)}<a href="${n.href}"${n.id === active ? ' aria-current="page"' : ''}>${n.label}${n.id === 'mensajes' ? badge(inbox) : ''}</a></li>`).join('');
  return `<div class="taskbar">${start}<span class="tb-sep" aria-hidden="true"></span><div class="side"><nav aria-label="Panel"><ul class="tb-tasks">${tasks}</ul></nav></div>${tray(inbox)}</div>`;
}

/**
 * Paleta de comandos y ayuda de atajos (las abre admin.js; sin JS quedan ocultas).
 * Destinos fijos: ningun dato de usuario. role=dialog + aria-modal; el foco lo
 * atrapa y lo devuelve el script.
 */
const DIALOGS = `<div class="overlay" id="cmd" hidden><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="cmd-t">
<p class="dlg-title" id="cmd-t">Ir a</p>
<label class="sr-only" for="cmd-q">Buscar destino</label><input id="cmd-q" type="search" autocomplete="off" placeholder="Buscar destino" aria-controls="cmd-list">
<ul class="cmd-list" id="cmd-list"><li><a href="/admin">Resumen <kbd>g r</kbd></a></li><li><a href="/admin/apps">Proyectos <kbd>g p</kbd></a></li><li><a href="/admin/mensajes">Mensajes <kbd>g m</kbd></a></li><li><a href="/admin/certificaciones">Certificaciones <kbd>g c</kbd></a></li><li><a href="/admin/auditoria">Auditoría <kbd>g a</kbd></a></li><li><a href="/admin/mensajes.csv" download>Exportar buzón (CSV)</a></li></ul>
<p class="muted" id="cmd-empty" hidden>Ningún destino coincide.</p>
<button type="button" class="button-ghost" data-close>Cerrar</button></div></div>
<div class="overlay" id="keys" hidden><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="keys-t">
<p class="dlg-title" id="keys-t">Atajos de teclado</p>
<dl class="meta-list"><dt><kbd>Ctrl</kbd> <kbd>K</kbd></dt><dd>Paleta de comandos (en Mac, <kbd>Cmd</kbd> <kbd>K</kbd>)</dd><dt><kbd>?</kbd></dt><dd>Esta lista</dd><dt><kbd>g</kbd> <kbd>r</kbd></dt><dd>Resumen</dd><dt><kbd>g</kbd> <kbd>p</kbd></dt><dd>Proyectos</dd><dt><kbd>g</kbd> <kbd>m</kbd></dt><dd>Mensajes</dd><dt><kbd>g</kbd> <kbd>a</kbd></dt><dd>Auditoría</dd><dt><kbd>Alt</kbd> <kbd>I</kbd></dt><dd>Menú Inicio</dd><dt><kbd>Esc</kbd></dt><dd>Cerrar el diálogo, el menú o la ventana secundaria con el foco</dd></dl>
<p class="start__h">Ventanas (pantalla ancha, con el foco dentro)</p>
<dl class="meta-list"><dt><kbd>Tab</kbd></dt><dd>La ventana que recibe el foco pasa al frente</dd><dt><kbd>Alt</kbd> <kbd>flechas</kbd></dt><dd>Mover 10 px (con <kbd>Mayús</kbd>, 50 px)</dd><dt><kbd>Ctrl</kbd> <kbd>M</kbd></dt><dd>Minimizar a la barra de tareas</dd><dt><kbd>F6</kbd></dt><dd>Siguiente ventana</dd><dt>Iconos del escritorio</dt><dd>Un clic selecciona; doble clic o <kbd>Intro</kbd> abre</dd></dl>
<label class="check"><input type="checkbox" id="keys-on" checked><span>Atajos activados</span></label>
<p class="muted">Apagados, <kbd>Ctrl</kbd> <kbd>K</kbd> sigue funcionando.</p>
<button type="button" class="button-ghost" data-close>Cerrar</button></div></div>`;

/**
 * Cabecera de la ventana principal: barra de titulo (icono que pone page() segun
 * la seccion, h1 y botones de ventana ocultos sin JS) y, debajo, miga y subtitulo.
 * `crumb` llega ya escapado.
 */
export function header(title: string, sub = '', crumb = ''): string {
  const btn = (act: string, label: string, d: string) =>
    `<button type="button" class="wbtn" data-act="${act}" aria-label="${label} ${esc(title)}"><svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.25"/></svg></button>`;
  const btns = `<div class="win__btns" hidden>${btn('min', 'Minimizar', 'M2.5 8.5h7')}${btn('max', 'Maximizar', 'M2.5 2.5h7v7h-7z')}${btn('close', 'Cerrar', 'M3 3l6 6M9 3L3 9')}</div>`;
  const head = crumb || sub ? `<div class="head">${crumb ? `<p class="crumb">${crumb}</p>` : ''}${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div>` : '';
  return `<header class="win__bar"><h1 class="win__title" id="win-t">${esc(title)}</h1>${btns}</header>${head}`;
}

/** Barra de estado informativa (trozos de HTML ya escapado); sin trozos, nada. */
const statusBar = (parts?: string[]) => (parts?.length ? `<div class="win__status">${parts.map((p) => `<span>${p}</span>`).join('')}</div>` : '');

/** Ventana principal: el cuerpo de la pagina dentro de .win; la barra (si la hay) va primero. */
function win(body: string, ico: string, status?: string[]): string {
  const BAR = '<header class="win__bar">';
  const i = body.indexOf(BAR);
  if (i < 0) return `<section class="win"><div class="win__body">${body}</div>${statusBar(status)}</section>`;
  const end = body.indexOf('</header>', i) + '</header>'.length;
  const bar = BAR + ico + body.slice(i + BAR.length, end);
  return `<section class="win" aria-labelledby="win-t">${bar}<div class="win__body">${body.slice(0, i)}${body.slice(end)}</div>${statusBar(status)}</section>`;
}

/** Ventana secundaria: misma barra que la principal pero con h2 y botones propios (ocultos sin JS). */
function subWin(w: SubWin): string {
  const t = `${w.id}-t`;
  const head = header(w.title).replace('<h1 class="win__title" id="win-t">', `<h2 class="win__title" id="${esc(t)}">`).replace('</h1>', '</h2>');
  return `<section class="win" id="${esc(w.id)}" aria-labelledby="${esc(t)}">${head.replace('<header class="win__bar">', `<header class="win__bar">${icon(w.icon, 16)}`)}<div class="win__body">${w.body}</div>${statusBar(w.statusBar)}</section>`;
}

export function page(title: string, body: string, opts: PageOpts = {}): Response {
  // bare: pagina de Access denegado, sin barra de tareas ni JS y con la hoja minima publica.
  const css = opts.bare ? minCssHref() : cssHref();
  const w = win(body, icon(opts.bare ? 'error' : (opts.icon ?? opts.active ?? 'resumen'), 16), opts.statusBar);
  const subs = opts.bare ? [] : (opts.windows ?? []);
  const split = subs.length && opts.split ? ` class="wins${opts.split === 'side' ? ' wins--side' : ''}"` : '';
  const main = subs.length ? `${w}<div class="wins__side">${subs.map(subWin).join('')}</div>` : w;
  const inner = opts.bare
    ? `<main id="main" class="bare-main">${w}</main>`
    : `<div class="desk desk--icons">${deskIcons()}<main id="main"${split}>${main}</main></div>${taskbar(opts.active, opts.email, opts.inbox)}${DIALOGS}`;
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
