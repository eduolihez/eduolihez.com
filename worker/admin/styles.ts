/**
 * styles.ts - CSS del panel, servido como asset propio en /admin/_/admin.css
 * (CSP style-src 'self': nada de <style> ni style= en el HTML).
 * Estetica «Informe», la misma de la web publica (DESIGN.md): papel blanco o
 * tinta casi negra, grises neutros, un solo acento azul, radio 0, bordes de
 * 1 px, sin sombras ni degradados. Barra lateral en tinta en los dos temas.
 * Archivo para el texto y IBM Plex Mono para datos (woff2 en /fonts/, CSP font-src 'self').
 * Paleta PROPIA del panel: styles.test.ts calcula los contrastes WCAG de cada par
 * texto/fondo (>=4,5:1) y de bordes de control y foco (>=3:1). Tema: <html data-theme>
 * lo pinta el servidor (cookie, ver theme.ts); sin atributo manda el sistema.
 * Sin JS todo funciona igual: el JS (script.ts) solo anade la paleta y los atajos.
 */

export const CSS_PATH = '/admin/_/admin.css';

/** Tokens del panel, claro y oscuro (mismos nombres en ambos). */
export const PANEL_TOKENS = {
  light: {
    '--bg': '#ffffff', '--soft': '#f2f2f2', '--line': '#d4d4d4', '--ctl': '#6e6e6e',
    '--text': '#0d0d0d', '--muted': '#555555',
    '--accent': '#1631e0', '--accent-hover': '#1026b0', '--accent-soft': '#e3e7fd', '--on-accent': '#ffffff',
    '--danger': '#b3261e', '--warn': '#8a5207', '--ok': '#0b7050', '--sel': '#c5cdfa',
    '--ink': '#0d0d0d', '--on-ink': '#f2f2f2', '--on-ink-muted': '#a6a6a6', '--ink-accent': '#8fa2ff', '--ink-line': '#3a3a3a', '--ink-active': '#1f1f1f', '--ink-ctl': '#8c8c8c',
    '--scrim': 'rgb(13 13 13 / 0.55)',
  },
  dark: {
    '--bg': '#121212', '--soft': '#1c1c1c', '--line': '#2c2c2c', '--ctl': '#8c8c8c',
    '--text': '#f2f2f2', '--muted': '#a6a6a6',
    '--accent': '#8fa2ff', '--accent-hover': '#b5c2ff', '--accent-soft': '#1c2452', '--on-accent': '#0d0d0d',
    '--danger': '#f87171', '--warn': '#f59e0b', '--ok': '#10b981', '--sel': '#2b3a8c',
    '--ink': '#0d0d0d', '--on-ink': '#f2f2f2', '--on-ink-muted': '#a6a6a6', '--ink-accent': '#8fa2ff', '--ink-line': '#2c2c2c', '--ink-active': '#1c1c1c', '--ink-ctl': '#8c8c8c',
    '--scrim': 'rgb(0 0 0 / 0.66)',
  },
} as const;
type TokenName = keyof typeof PANEL_TOKENS.light;

const FONTS = `--sans:"Archivo","Archivo Fallback",Arial,system-ui,sans-serif;--mono:"IBM Plex Mono","IBM Plex Mono Fallback",ui-monospace,"Cascadia Mono",Consolas,monospace`;

/** Bloques :root claro, oscuro explicito y oscuro del sistema (sin eleccion) con los tokens `names`. */
export function themeCss(names: readonly TokenName[]): string {
  const decl = (t: Record<TokenName, string>) => names.map((n) => `${n}:${t[n]}`).join(';');
  const dark = `${decl(PANEL_TOKENS.dark)};color-scheme:dark`;
  return `:root{${decl(PANEL_TOKENS.light)};${FONTS};color-scheme:light}
:root[data-theme="dark"]{${dark}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${dark}}}
`;
}

/** Fuentes propias (public/fonts/): la CSP del panel las permite con font-src 'self'. */
const FONT_FACES = `@font-face{font-family:"Archivo";font-style:normal;font-display:swap;font-weight:100 900;font-stretch:62% 125%;src:url("/fonts/archivo-latin-wdth-normal.woff2") format("woff2")}
@font-face{font-family:"IBM Plex Mono";font-style:normal;font-display:swap;font-weight:400;src:url("/fonts/ibm-plex-mono-latin-400-normal.woff2") format("woff2")}
`;

/** Base comun a la hoja completa y a la minima: reset, tipografia, foco y avisos de error. */
const BASE_CSS = `${FONT_FACES}*,*::before,*::after{box-sizing:border-box;border-radius:0}
html{-webkit-text-size-adjust:100%}
body{margin:0;min-height:100vh;background:var(--bg);color:var(--text);font:400 15px/1.55 var(--sans)}
a{color:var(--accent);text-decoration-thickness:1px;text-underline-offset:3px}a:hover{color:var(--accent-hover)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.skip{position:absolute;left:-999px;top:8px;z-index:60;background:var(--accent);color:var(--on-accent);padding:8px 14px}.skip:focus{left:8px}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.ico{flex:none}
h1,h2,h3{margin:0;font-weight:600;letter-spacing:-.01em}
h1{font-size:30px;line-height:1.12;letter-spacing:-.015em}
p{margin:0 0 12px;overflow-wrap:anywhere}
code,pre,kbd,.mono,.date,.slug{font-family:var(--mono)}
.bare-main{min-height:100vh;display:grid;place-items:center;padding:24px}
.bare-box{width:min(100%,34rem);border:1px solid var(--line);background:var(--bg)}
.bare-top{padding:14px 20px;background:var(--ink);color:var(--on-ink);font:400 13px/1 var(--mono)}
.bare-box .dlg{padding:24px 20px}
.dlg{display:flex;gap:14px;align-items:flex-start}
.dlg>.ico{color:var(--muted);margin-top:2px}
.dlg>div{min-width:0}
.dlg__code{margin:0 0 6px;font:400 40px/1 var(--mono);letter-spacing:-.03em}
.dlg__msg{font-size:16px}
.dlg p:last-child{margin-bottom:0}
.dlg h1{font-size:22px;margin-bottom:8px}
`;

export const ADMIN_CSS = `${themeCss(Object.keys(PANEL_TOKENS.light) as TokenName[])}${BASE_CSS}::selection{background:var(--sel)}
::placeholder{color:var(--muted);opacity:1}
.side :focus-visible,.mtop :focus-visible{outline-color:var(--ink-accent)}
.side{position:fixed;inset:0 auto 0 0;width:248px;z-index:10;display:flex;flex-direction:column;background:var(--ink);color:var(--on-ink);border-right:1px solid var(--ink-line);overflow-y:auto}
.brand{display:block;padding:20px 20px 18px;border-bottom:1px solid var(--ink-line);color:var(--on-ink);text-decoration:none}
.brand:hover{color:var(--on-ink)}
.brand strong{display:block;font-size:18px;font-weight:600;letter-spacing:-.015em;line-height:1.15}
.brand span{display:block;margin-top:4px;font:400 12.5px/1 var(--mono);color:var(--on-ink-muted)}
.nav-wrap{flex:1}
.nav__label{margin:0;padding:14px 20px 8px;font:400 12px/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--on-ink-muted)}
.nav{list-style:none;margin:0;padding:0 0 14px}
.nav li{position:relative;display:flex;align-items:center;gap:12px;min-height:42px;padding:0 20px;border-left:3px solid transparent;color:var(--on-ink)}
.nav li:hover,.nav li:has([aria-current="page"]){background:var(--ink-active)}
.nav li:has([aria-current="page"]){border-left-color:var(--ink-accent);color:var(--ink-accent)}
.nav a{display:flex;align-items:center;flex:1;gap:8px;min-height:42px;color:inherit;text-decoration:none;font-weight:500}
.nav a::after{content:"";position:absolute;inset:0}
.nav a:focus-visible{outline:0}.nav a:focus-visible::after{outline:2px solid var(--ink-accent);outline-offset:-4px}
.nav kbd{margin-left:auto;background:transparent;color:var(--on-ink-muted);border-color:var(--ink-line)}
.count{margin-left:auto;display:inline-block;min-width:24px;padding:2px 7px;text-align:center;font:400 12.5px/1.3 var(--mono);background:var(--ink-accent);color:var(--ink);font-variant-numeric:tabular-nums}
.side__foot{display:grid;gap:10px;padding:14px 20px 18px;border-top:1px solid var(--ink-line)}
.who{margin:0;font:400 12.5px/1.35 var(--mono);color:var(--on-ink-muted);overflow-wrap:anywhere}
.who strong{display:block;margin-bottom:3px;font:600 13px/1.2 var(--sans);color:var(--on-ink)}
.side__foot a.tool,.side__foot button.tool{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px;padding:5px 10px;border:1px solid var(--ink-ctl);background:transparent;color:var(--on-ink);font:500 14px/1.2 var(--sans);text-decoration:none;cursor:pointer;text-align:left;width:100%}
.side__foot a.tool:hover,.side__foot button.tool:hover{background:var(--ink-active);border-color:var(--on-ink);color:var(--on-ink)}
.side kbd{background:transparent;color:var(--on-ink-muted);border-color:var(--ink-line)}
.theme{margin:0}
.theme-label{margin:0 0 6px;font:400 12px/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--on-ink-muted)}
.theme [role="group"]{display:flex;border:1px solid var(--ink-ctl)}
.theme button{flex:1;min-height:34px;padding:5px 6px;border:0;background:transparent;color:var(--on-ink);font:500 14px/1.2 var(--sans);cursor:pointer}
.theme button+button{border-left:1px solid var(--ink-ctl)}
.theme button:hover{background:var(--ink-active)}
.theme button[aria-pressed="true"]{background:var(--ink-accent);color:var(--ink);font-weight:600}
.mtop{display:none}
.main{margin-left:248px;min-height:100vh;padding:0 40px 56px;max-width:1488px}
.main>section{margin-top:36px;scroll-margin-top:16px}
.main>.pagehead+section,.main>.pagehead+.ok,.main>.pagehead+.warn,.main>.pagehead+.error,.main>.pagehead+.key{margin-top:0}
.pagehead{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px 24px;padding:28px 0 20px;margin-bottom:28px;border-bottom:1px solid var(--line)}
.crumb{margin:0 0 10px;font:400 13px/1.2 var(--mono);color:var(--muted)}
.crumb a{color:var(--muted)}.crumb a:hover{color:var(--accent)}
.sub{margin:6px 0 0;color:var(--muted)}
.pagehead .actions{margin:0}
h2{font-size:19px;line-height:1.25;letter-spacing:-.005em;margin:0 0 12px}
h3{font-size:15px;margin:0 0 8px}
.muted,.hint{color:var(--muted)}
.muted{font-size:14px}
code,.mono,.date,.slug{font-size:13.5px}
code{background:var(--soft);padding:1px 5px;border:1px solid var(--line)}
pre{margin:0;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-width:56ch}
.num,.stat b,.count,.date{font-variant-numeric:tabular-nums}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:1px;background:var(--line);border:1px solid var(--line)}
.stat{padding:16px 20px 18px;min-width:0;background:var(--bg)}
.stat b{display:block;order:2;margin-top:6px;font:400 30px/1.1 var(--mono);letter-spacing:-.02em}
.stat span{display:block;font-size:14px;line-height:1.3;color:var(--muted)}
.stat{display:flex;flex-direction:column}
.stat a{color:inherit;text-decoration-color:var(--ctl)}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:24px;margin-top:24px;align-items:start}
.panel{background:var(--bg);border:1px solid var(--line);padding:20px}
.gap{margin-top:12px}
.chart{margin:0;padding:18px 20px 14px;background:var(--bg);border:1px solid var(--line)}
.chart svg{display:block;width:100%;height:160px;border-bottom:1px solid var(--ctl)}
.chart rect{fill:var(--accent)}.chart rect:hover{fill:var(--text)}
.chart figcaption{display:flex;justify-content:space-between;gap:8px;margin-top:8px;font:400 12.5px/1.2 var(--mono);color:var(--muted)}
.table{position:relative;overflow:auto;max-height:70vh;background:var(--bg);border:1px solid var(--line)}
table{width:100%;border-collapse:collapse;font-size:15px}
caption{text-align:left;caption-side:bottom}
th,td{text-align:left;padding:9px 14px;vertical-align:top;border-bottom:1px solid var(--line);line-height:1.45}
thead th{position:sticky;top:0;z-index:1;background:var(--soft);color:var(--muted);font:400 12.5px/1.2 var(--mono);letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}
tbody th{font-weight:400}
tbody tr:last-child>*{border-bottom:0}
tbody tr:hover>*{background:var(--soft)}
td a,th a{font-weight:500}
.num{text-align:right;white-space:nowrap}
.flag{display:inline-block;vertical-align:-2px;margin-right:8px;border:1px solid var(--line)}
td pre{min-width:16rem}
.date{white-space:nowrap;color:var(--muted)}
.slug{display:block;white-space:nowrap;color:var(--muted);font-size:12.5px}
.tag{display:inline-block;padding:1px 8px;border:1px solid currentColor;background:var(--bg);font:400 12.5px/1.5 var(--mono);white-space:nowrap;color:var(--muted)}
.tag-ok{color:var(--ok)}.tag-warn{color:var(--warn)}
a.filter{text-decoration:none;color:var(--muted)}a.filter .tag{color:inherit}
a.filter:has(.tag-ok){color:var(--ok)}a.filter:has(.tag-warn){color:var(--warn)}
a.filter:hover .tag,a.filter[aria-current="true"] .tag{background:var(--accent-soft)}
a.filter[aria-current="true"] .tag{font-weight:600;border-width:2px;padding:0 7px}
a[aria-current="true"]{font-weight:600}
a.unread{font-weight:700;color:var(--text);text-decoration-color:var(--accent)}
.links{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between;margin:14px 0 0}
.meta{margin:4px 0 12px;color:var(--muted)}
.empty{margin:0;padding:20px;color:var(--muted);background:var(--bg);border:1px dashed var(--ctl)}
.pager{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;margin-top:14px;color:var(--muted)}
.pager .pos{font:400 13px/1 var(--mono)}
.pager a,.pager .off{display:inline-flex;align-items:center;min-height:38px;padding:5px 14px;border:1px solid var(--ctl);background:var(--bg);color:var(--text);text-decoration:none;font-weight:500}
.pager a:hover{background:var(--soft);border-color:var(--text);color:var(--text)}
.pager .off{border-color:var(--line);color:var(--muted)}
details{margin-top:4px}summary{cursor:pointer;color:var(--accent);font-size:14px}
button,a.button,a.button-ghost{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:38px;padding:8px 16px;border:1px solid var(--accent);background:var(--accent);color:var(--on-accent);font:600 14.5px/1.2 var(--sans);text-decoration:none;text-align:center;cursor:pointer}
button:hover,a.button:hover{background:var(--accent-hover);border-color:var(--accent-hover);color:var(--on-accent)}
button.button-ghost,a.button-ghost{background:var(--bg);border-color:var(--ctl);color:var(--text)}
button.button-ghost:hover,a.button-ghost:hover{background:var(--soft);border-color:var(--text);color:var(--text)}
button.danger{background:var(--bg);border-color:var(--danger);color:var(--danger)}
button.danger:hover{background:var(--danger);border-color:var(--danger);color:var(--bg)}
button[disabled]{opacity:.45;cursor:not-allowed}
input,textarea,select{width:100%;min-height:38px;min-width:0;background:var(--bg);color:var(--text);border:1px solid var(--ctl);padding:8px 10px;font:400 15px/1.3 var(--sans)}
textarea{font:400 13.5px/1.5 var(--mono);resize:vertical}
input:focus-visible,select:focus-visible,textarea:focus-visible{outline-offset:1px;border-color:var(--accent)}
input[readonly]{background:var(--soft);font-family:var(--mono);font-size:14px}
input[type="checkbox"]{width:18px;height:18px;min-height:0;margin:0;accent-color:var(--accent)}
form{margin:0}
label{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:500}
label input,label select,label textarea{color:var(--text)}
label.check{flex:none;flex-direction:row;align-items:center;gap:10px;min-height:38px;font-weight:400;font-size:15px}
.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:16px;align-items:end}
.filters{display:flex;flex-wrap:wrap;gap:14px 16px;align-items:flex-end;padding:14px 16px;background:var(--soft);border:1px solid var(--line);margin-bottom:14px}
.filters label{flex:1 1 12rem}
.filter-actions{display:flex;gap:8px;flex:none}
.actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:16px}
.row-actions{display:flex;flex-wrap:wrap;gap:6px}
.danger-zone{border-color:var(--danger)}
section:has(>.danger-zone)>h2{color:var(--danger)}
.ok,.warn,.error{border:1px solid var(--accent);background:var(--soft);padding:12px 16px;margin:0 0 16px}
.ok{border-color:var(--ok)}.warn{border-color:var(--warn)}.error{border-color:var(--danger)}
.ok p:last-child,.warn p:last-child,.error p:last-child{margin:0}
.key{border:1px solid var(--accent);background:var(--accent-soft);padding:20px;margin:0 0 16px}
.key label{color:var(--text)}.key input{margin:6px 0;font-size:15px}
.key p{color:var(--text)}.key .muted{color:var(--text)}
.meta-list{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:0;margin:0;border:1px solid var(--line);background:var(--bg)}
.meta-list dt,.meta-list dd{margin:0;padding:10px 16px;border-top:1px solid var(--line)}
.meta-list dt:first-of-type,.meta-list dd:first-of-type{border-top:0}
.meta-list dt{color:var(--muted);font:400 12.5px/1.6 var(--mono);letter-spacing:.04em;text-transform:uppercase;padding-top:12px}
.meta-list dd{overflow-wrap:anywhere}
.msg-body{white-space:pre-wrap;overflow-wrap:anywhere;max-width:72ch;background:var(--bg);border:1px solid var(--line);padding:20px 24px;font-size:16px;line-height:1.7}
kbd{display:inline-block;padding:0 6px;font-size:12.5px;line-height:1.5;background:var(--bg);color:var(--text);border:1px solid var(--ctl);white-space:nowrap}
[hidden]{display:none!important}
.foot{margin:48px 0 0;padding-top:14px;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:8px 16px;flex-wrap:wrap;font:400 12.5px/1.4 var(--mono);color:var(--muted)}
.overlay{position:fixed;inset:0;z-index:40;background:var(--scrim);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}
.dialog{background:var(--bg);color:var(--text);border:1px solid var(--text);width:100%;max-width:32rem;max-height:76vh;overflow:auto;padding:0 20px 20px}
.dlg-title{margin:0 -20px 16px;padding:12px 20px;background:var(--ink);color:var(--on-ink);font:400 13px/1.2 var(--mono);letter-spacing:.04em;text-transform:uppercase}
.dialog input[type="search"]{margin-bottom:4px}
.cmd-list{list-style:none;margin:10px 0;padding:0}
.cmd-list a{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;color:var(--text);text-decoration:none}
.cmd-list a:hover,.cmd-list a:focus{background:var(--accent-soft);outline:2px solid var(--accent);outline-offset:-2px;color:var(--text)}
.dialog .meta-list{margin-bottom:12px}
.dialog .start__h{margin:14px 0 6px;font:400 12px/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
body.modal-open{overflow:hidden}
@media (max-width:960px){
.main{padding:0 24px 40px}
.cols{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:800px){
.side{display:none}
.main{margin-left:0;padding:0 16px 40px}
.mtop{display:block;position:sticky;top:0;z-index:20;background:var(--ink);color:var(--on-ink);border-bottom:1px solid var(--ink-line);margin:0}
.mtop summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;padding:0 16px;cursor:pointer;color:var(--on-ink);font-size:16px}
.mtop summary::-webkit-details-marker{display:none}
.mtop summary strong{font-weight:600;letter-spacing:-.01em}
.mtop summary span{display:inline-flex;align-items:center;gap:10px;font:600 14.5px/1 var(--sans)}
.mtop summary .count{margin:0}
.mtop .menu-close{display:none}
.mtop[open] summary{border-bottom:1px solid var(--ink-line)}
.mtop[open] .menu-open{display:none}
.mtop[open] .menu-close{display:inline}
.mtop .nav li,.mtop .nav a{min-height:48px}
.mtop[open]{max-height:100vh;max-height:100dvh;overflow:auto}
html{scroll-padding-top:64px}
.main>section{scroll-margin-top:64px}
h1{font-size:25px}
.pagehead{padding:20px 0 16px;margin-bottom:20px;align-items:flex-start}
button,a.button,a.button-ghost{min-height:44px}
input,select,textarea{min-height:44px}
.filters label{flex:1 1 100%}
.stat b{font-size:25px}
.stat{padding:14px 14px 16px}
.stats{grid-template-columns:repeat(2,minmax(0,1fr))}
.meta-list{grid-template-columns:minmax(0,1fr)}
.meta-list dt{border-top:1px solid var(--line);padding-bottom:0}
.meta-list dd{border-top:0;padding-top:2px}
.links{justify-content:flex-start}
td pre{min-width:0}
.stack td{flex-wrap:wrap}
.stack .slug,.stack .date{white-space:normal;overflow-wrap:anywhere}
table.stack,.stack tbody,.stack tr,.stack td,.stack tbody th{display:block;width:100%}
.stack thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
.stack tr{padding:10px 0;border-bottom:1px solid var(--line)}
.stack tbody tr:last-child{border-bottom:0}
.stack td,.stack tbody th{border:0;padding:3px 14px}
.stack td{display:flex;gap:12px;justify-content:space-between;align-items:baseline;text-align:right}
.stack td::before{content:attr(data-l);flex:none;font:400 12px/1.5 var(--mono);letter-spacing:.04em;text-transform:uppercase;color:var(--muted);text-align:left}
.stack tbody tr:hover>*{background:transparent}
.table{max-height:none;overflow:visible}
}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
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
export const MIN_CSS = `${themeCss(['--bg', '--soft', '--line', '--ctl', '--text', '--muted', '--accent', '--accent-hover', '--on-accent', '--ink', '--on-ink'])}${BASE_CSS}`;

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
