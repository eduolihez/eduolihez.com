/**
 * styles.ts - CSS del panel, servido como asset propio en /admin/_/admin.css
 * (CSP style-src 'self': nada de <style> ni style= en el HTML).
 * Paleta: los MISMOS tokens (nombre y valor) que src/styles/tokens.css, claro y
 * oscuro. El Worker no lee ese fichero; styles.test.ts falla si un valor de
 * PANEL_TOKENS deja de coincidir con el de la web. Tema: <html data-theme> lo
 * pinta el servidor (cookie, ver theme.ts); sin atributo manda el sistema.
 * Pila tipografica del sistema: el panel no pide fuentes externas.
 */

export const CSS_PATH = '/admin/_/admin.css';

/** Subconjunto de tokens de la web que usa el panel (mismos nombres que tokens.css). */
export const PANEL_TOKENS = {
  light: {
    '--bg': '#f0f2f2', '--bg-soft': '#e5e8e9', '--bg-border': '#c9cdd0', '--control-border': '#6e737a',
    '--text': '#0b0c0e', '--text-muted': '#55595f', '--accent': '#0027ff', '--accent-hover': '#001dbf',
    '--oss': '#0b7050', '--warn': '#8a5207', '--danger': '#b3261e', '--selection': '#b8c4ff', '--scrim': 'rgb(11 12 14 / 0.55)',
  },
  dark: {
    '--bg': '#131518', '--bg-soft': '#1b1e22', '--bg-border': '#2a2d31', '--control-border': '#8a8f96',
    '--text': '#f0f2f2', '--text-muted': '#a4a9af', '--accent': '#8fa2ff', '--accent-hover': '#b5c2ff',
    '--oss': '#10b981', '--warn': '#f59e0b', '--danger': '#f87171', '--selection': '#2b3a8c', '--scrim': 'rgb(5 6 7 / 0.72)',
  },
} as const;
type TokenName = keyof typeof PANEL_TOKENS.light;

const FONTS = '--sans:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--mono:ui-monospace,"SFMono-Regular","Cascadia Mono",Consolas,monospace';

/** Bloques :root claro, oscuro explicito y oscuro del sistema (sin eleccion) con los tokens `names`. */
export function themeCss(names: readonly TokenName[]): string {
  const decl = (t: Record<TokenName, string>) => names.map((n) => `${n}:${t[n]}`).join(';');
  const dark = `${decl(PANEL_TOKENS.dark)};color-scheme:dark`;
  return `:root{${decl(PANEL_TOKENS.light)};${FONTS};color-scheme:light}
:root[data-theme="dark"]{${dark}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${dark}}}
`;
}

export const ADMIN_CSS = `${themeCss(Object.keys(PANEL_TOKENS.light) as TokenName[])}*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font:400 15px/1.5 var(--sans)}
::selection{background:var(--selection)}
a{color:var(--accent);text-underline-offset:3px}a:hover{color:var(--accent-hover)}
:focus-visible{outline:3px solid var(--text);outline-offset:2px}
.skip{position:absolute;left:-999px;top:0}.skip:focus{left:8px;top:8px;z-index:2;background:var(--bg);padding:10px 14px;border:1px solid var(--text)}
.shell{display:grid;grid-template-columns:15rem minmax(0,1fr);min-height:100vh}
.side{border-right:1px solid var(--bg-border);padding:16px 12px;display:flex;flex-direction:column;gap:20px;position:sticky;top:0;height:100vh}
.brand{display:flex;align-items:center;gap:10px;min-height:44px;color:var(--text);text-decoration:none;font-weight:700}
.brand .mark{display:inline-grid;place-items:center;width:40px;height:40px;background:var(--text);color:var(--bg);font-weight:800;font-size:19px;letter-spacing:-.04em}
.side ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.side nav a{display:flex;align-items:center;min-height:44px;padding:0 12px;color:var(--text-muted);text-decoration:none;font-weight:500;border:1px solid transparent}
.side nav a:hover{color:var(--text);background:var(--bg-soft)}
.side nav a[aria-current="page"]{color:var(--bg);background:var(--text);font-weight:700}
.side-foot{margin-top:auto;display:flex;flex-direction:column;gap:12px}
.session{margin:0;font:500 12px/1.4 var(--mono);color:var(--text-muted);overflow-wrap:anywhere}
.content{padding:32px 32px 64px;max-width:72rem;width:100%}
.head{border-bottom:1px solid var(--text);padding-bottom:12px;margin-bottom:24px}
.crumb{margin:0 0 4px;font-size:14px}
h1{font-size:28px;line-height:1.1;font-weight:800;letter-spacing:-.025em;margin:0}
.sub{margin:6px 0 0;color:var(--text-muted);font:500 13px/1.4 var(--mono)}
section{margin-top:36px}
h2{font-size:19px;line-height:1.2;font-weight:700;letter-spacing:-.015em;margin:0 0 12px;display:flex;align-items:center;gap:10px}
h2::before{content:"";width:14px;height:14px;background:var(--text);flex:none}
h3{font-size:15px;font-weight:700;margin:0 0 8px}
p{margin:0 0 12px}
.muted{color:var(--text-muted);font-size:14px}
code,pre,.mono{font-family:var(--mono);font-size:13px}
pre{margin:0;white-space:pre-wrap;word-break:break-all;max-width:40rem}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));border-top:1px solid var(--bg-border);border-left:1px solid var(--bg-border)}
.stat{border-right:1px solid var(--bg-border);border-bottom:1px solid var(--bg-border);padding:14px 16px}
.stat b{display:block;font:600 24px/1.2 var(--mono);font-variant-numeric:tabular-nums}
.stat span{color:var(--text-muted);font-size:13px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:24px;margin-top:24px}
.panel{border:1px solid var(--bg-border);padding:16px}
.gap{margin-top:16px}
.chart{margin:0;border:1px solid var(--bg-border);padding:12px 12px 8px}
.chart svg{display:block;width:100%;height:96px}
.chart rect{fill:var(--accent)}
.chart figcaption{display:flex;justify-content:space-between;gap:12px;margin-top:6px;font:500 12px/1.4 var(--mono);color:var(--text-muted);font-variant-numeric:tabular-nums}
.table{overflow-x:auto;border:1px solid var(--bg-border)}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--bg-border);vertical-align:top}
thead th{font:500 12px/1.2 var(--mono);color:var(--text-muted);text-transform:uppercase;letter-spacing:.04em;border-bottom:1px solid var(--text);white-space:nowrap}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover{background:var(--bg-soft)}
.num{text-align:right;font-family:var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}
td.num{font-size:14px}
td pre{min-width:16rem}
.date{font-family:var(--mono);font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}
.slug{display:block;color:var(--text-muted);font:500 12px/1.4 var(--mono)}
.tag{display:inline-block;border:1px solid var(--bg-border);padding:2px 6px;font:500 12px/1.4 var(--mono);color:var(--text-muted)}
.tag-ok{border-color:var(--oss);color:var(--oss)}.tag-warn{border-color:var(--warn);color:var(--warn)}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.links{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;margin:16px 0 0}
.links a:not(.button){display:inline-flex;align-items:center;min-height:44px}
a.button,a.button-ghost{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border:1px solid var(--text);font:700 15px/1 var(--sans);text-decoration:none}
a.button{background:var(--text);color:var(--bg)}a.button:hover{color:var(--bg);text-decoration:underline;text-underline-offset:4px}
a.button-ghost{color:var(--text)}a.button-ghost:hover{background:var(--bg-soft);color:var(--text)}
.filters{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-end;border:1px solid var(--bg-border);padding:16px}
.filters label{flex:1 1 12rem}
.filter-actions{display:flex;gap:8px;flex:none}
.empty{border:1px dashed var(--control-border);padding:24px 16px;margin:0;color:var(--text-muted)}
tbody th{text-align:left;font-weight:400}
.meta{margin:-12px 0 20px;color:var(--text-muted);font-size:14px}
.pager{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:12px}
.pager a,.pager .off{display:inline-flex;align-items:center;min-height:44px;min-width:44px;padding:0 16px;border:1px solid var(--text);font-weight:700;text-decoration:none}
.pager a:hover{background:var(--bg-soft)}
.pager .off{border-color:var(--bg-border);color:var(--text-muted);font-weight:500}
.pager .pos{font:500 13px/1.4 var(--mono);color:var(--text-muted)}
details{margin-top:6px}summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--accent);font-size:13px}
a[aria-current="true"]{font-weight:700;text-decoration-thickness:2px}
.ok,.warn,.error{border:1px solid var(--bg-border);border-left:4px solid var(--oss);background:var(--bg-soft);padding:12px 16px;margin-bottom:16px}
.warn{border-left-color:var(--warn)}.error{border-left-color:var(--danger)}
.ok p:last-child,.warn p:last-child{margin:0}
.key{border:1px solid var(--text);padding:16px;margin-bottom:16px}
.key input{margin:8px 0}
form{margin:0}
.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:16px;align-items:end}
label{display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:14px}
label .hint{font-weight:400;color:var(--text-muted)}
input,textarea,select{width:100%;min-height:44px;background:var(--bg);color:var(--text);border:1px solid var(--control-border);border-radius:0;padding:10px 12px;font:400 14px/1.4 var(--mono)}
input[readonly]{background:var(--bg-soft)}
button{min-height:44px;padding:0 20px;background:var(--text);color:var(--bg);border:1px solid var(--text);border-radius:0;font:700 15px/1 var(--sans);cursor:pointer}
button:hover{text-decoration:underline;text-underline-offset:4px}
button.danger{background:var(--danger);border-color:var(--danger);color:var(--bg)}
.actions{margin-top:16px}
.danger-zone{border-color:var(--danger)}
button.button-ghost{background:var(--bg);color:var(--text)}button.button-ghost:hover{background:var(--bg-soft)}
.count{margin-left:auto;padding:0 6px;border:1px solid currentColor;font:600 12px/18px var(--mono);font-variant-numeric:tabular-nums}
a.filter{text-decoration:none}a.filter:hover .tag,a.filter[aria-current="true"] .tag{border-color:currentColor;color:var(--text)}a.filter[aria-current="true"] .tag{background:var(--bg-soft)}
.row-actions{display:flex;flex-wrap:wrap;gap:8px}
.meta-list{display:grid;grid-template-columns:8rem minmax(0,1fr);margin:0;border-top:1px solid var(--bg-border)}
.meta-list dt,.meta-list dd{margin:0;padding:10px 0;border-bottom:1px solid var(--bg-border)}
.meta-list dt{font:500 12px/1.6 var(--mono);color:var(--text-muted);text-transform:uppercase;letter-spacing:.04em}
.meta-list dd{overflow-wrap:anywhere}
.msg-body{white-space:pre-wrap;overflow-wrap:anywhere;max-width:44rem;border:1px solid var(--bg-border);padding:16px;font-size:15px;line-height:1.6}
a.unread{font-weight:700}
label.check{flex:none;flex-direction:row;align-items:center;gap:10px;min-height:44px;font-weight:500}
label.check input{width:20px;min-height:20px;height:20px;margin:0}
.theme-label{margin:0 0 6px;font:500 12px/1.4 var(--mono);color:var(--text-muted);text-transform:uppercase;letter-spacing:.04em}
.theme [role="group"]{display:flex}
.theme button{flex:1;min-height:44px;padding:0 8px;background:var(--bg);color:var(--text-muted);border-color:var(--control-border);font:500 13px/1 var(--sans)}
.theme button+button{border-left:0}
.theme button[aria-pressed="true"]{background:var(--text);color:var(--bg);border-color:var(--text);font-weight:700}
[hidden]{display:none!important}
kbd{font:500 12px/1 var(--mono);border:1px solid var(--control-border);padding:2px 5px;white-space:nowrap}
.side-btn{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--bg);color:var(--text-muted);border-color:var(--control-border);font:500 13px/1 var(--sans)}
.side-btn:hover{color:var(--text);background:var(--bg-soft)}
.overlay{position:fixed;inset:0;z-index:10;background:var(--scrim);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}
.dialog{background:var(--bg);color:var(--text);border:1px solid var(--text);width:100%;max-width:32rem;max-height:76vh;overflow:auto;padding:20px}
.dlg-title{margin:0 0 12px;font-size:19px;font-weight:700}
.cmd-list{list-style:none;margin:12px 0;padding:0;border-top:1px solid var(--bg-border)}
.cmd-list a{display:flex;justify-content:space-between;align-items:center;min-height:44px;padding:0 12px;border-bottom:1px solid var(--bg-border);color:var(--text);text-decoration:none}
.cmd-list a:hover,.cmd-list a:focus{background:var(--bg-soft)}
.dialog .meta-list{margin-bottom:12px}
body.modal-open{overflow:hidden}
@media (max-width:48rem){
.shell{display:block}
.side{position:static;height:auto;flex-direction:row;align-items:center;gap:12px;padding:8px 16px;border-right:0;border-bottom:1px solid var(--bg-border);overflow-x:auto}
.side nav{flex:1}
.side ul{flex-direction:row;flex-wrap:wrap;white-space:nowrap}
.side nav a{padding:0 10px}
.session{display:none}
.side-foot{margin:0;flex:none}
.side-btn{display:none!important}
.theme-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
.content{padding:20px 16px 48px}
h1{font-size:24px}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;

/** FNV-1a de 32 bits en hex: version corta del CSS para romper la cache. */
export function shortHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

let href: string | undefined;
/** URL del CSS con ?v=<hash del contenido>; se calcula una vez, al primer uso. */
export function cssHref(): string {
  href ??= `${CSS_PATH}?v=${shortHash(ADMIN_CSS)}`;
  return href;
}

export function cssResponse(): Response {
  return new Response(ADMIN_CSS, {
    headers: {
      'Content-Type': 'text/css; charset=utf-8',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Hoja minima para las paginas 401/403 de Access: se sirve SIN Access (la
 * completa no, y una pagina de error no puede cargarla). Solo paleta y
 * tipografia; nada del panel ni ningun dato.
 */
export const MIN_CSS_PATH = '/admin/_/min.css';
export const MIN_CSS = `${themeCss(['--bg', '--text', '--text-muted', '--accent'])}*,*::before,*::after{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:400 15px/1.5 var(--sans)}
a{color:var(--accent);text-underline-offset:3px}
:focus-visible{outline:3px solid var(--text);outline-offset:2px}
.skip{position:absolute;left:-999px;top:0}.skip:focus{left:8px;top:8px;background:var(--bg);padding:10px 14px;border:1px solid var(--text)}
.content{padding:48px 24px;max-width:40rem;margin:0 auto}
.head{border-bottom:1px solid var(--text);padding-bottom:12px;margin-bottom:24px}
h1{font-size:28px;line-height:1.1;font-weight:800;letter-spacing:-.025em;margin:0}
.sub{margin:6px 0 0;color:var(--text-muted);font:500 13px/1.4 var(--mono)}
p{margin:0 0 12px;overflow-wrap:anywhere}
`;

let minHref: string | undefined;
export function minCssHref(): string {
  minHref ??= `${MIN_CSS_PATH}?v=${shortHash(MIN_CSS)}`;
  return minHref;
}

export function minCssResponse(): Response {
  return new Response(MIN_CSS, {
    headers: { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' },
  });
}
