/**
 * styles.ts - CSS del panel, servido como asset propio en /admin/_/admin.css
 * (CSP style-src 'self': nada de <style> ni style= en el HTML).
 * Estetica «Informe», la misma de la web publica (DESIGN.md): papel blanco o
 * tinta casi negra, grises neutros, un solo acento azul, radio 0, bordes de
 * 1 px, sin sombras ni degradados. Lateral claro y, en móvil, barra inferior.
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
    '--ink': '#0d0d0d', '--on-ink': '#f2f2f2',
    '--scrim': 'rgb(13 13 13 / 0.55)',
  },
  dark: {
    '--bg': '#121212', '--soft': '#1c1c1c', '--line': '#2c2c2c', '--ctl': '#8c8c8c',
    '--text': '#f2f2f2', '--muted': '#a6a6a6',
    '--accent': '#8fa2ff', '--accent-hover': '#b5c2ff', '--accent-soft': '#1c2452', '--on-accent': '#0d0d0d',
    '--danger': '#f87171', '--warn': '#f59e0b', '--ok': '#10b981', '--sel': '#2b3a8c',
    '--ink': '#0d0d0d', '--on-ink': '#f2f2f2',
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
h1,h2,h3{margin:0;font-weight:600;letter-spacing:-.01em;overflow-wrap:anywhere}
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
.side{position:fixed;inset:0 auto 0 0;width:232px;height:100vh;overflow-y:auto;display:flex;flex-direction:column;padding:22px 12px;background:var(--bg);border-right:1px solid var(--line)}
.brand{font-weight:650;padding:0 12px 20px;color:var(--text);text-decoration:none}
.menu{display:flex;flex-direction:column;flex:1}
.menu a{display:flex;align-items:center;gap:12px;flex:none;min-height:40px;padding:0 12px;color:var(--text);text-decoration:none}
.menu a:hover{background:var(--soft)}
.menu a[aria-current]{background:var(--soft);font-weight:650}
.menu a[aria-current] .ico{color:var(--accent)}
.menu a>span:not(.count):not(.dot):not(.sr-only){min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.menu .g{padding:22px 12px 6px;min-height:0;color:var(--muted);font-size:.8125rem}
.menu .dot{flex:none;margin:0 5px}
.menu .end{margin-top:auto;padding-top:16px}
.count{margin-left:auto;min-width:18px;padding:0 5px;background:var(--accent);color:var(--on-accent);font-size:.75rem;font-weight:650;line-height:18px;text-align:center}
.dot{display:inline-block;width:8px;height:8px;margin-right:10px;background:var(--ok)}
.dot.w{background:var(--warn)}
.dot.o{background:none;border:1px solid var(--ctl)}
.bot{display:none}
.rows{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 20px;align-items:center;padding:14px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}
.row b{font-weight:600}
.todo p,.st p{margin:0;min-width:0;color:var(--muted);overflow:hidden;text-overflow:ellipsis}
a.row{color:var(--text);text-decoration:none}
a.row:hover{background:var(--soft);color:var(--text)}
.todo .act{color:var(--accent);font-weight:600}
.todo:hover .act{text-decoration:underline}
.st{grid-template-columns:200px minmax(0,1fr) auto}
.evs{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.ev{display:grid;grid-template-columns:150px 130px minmax(0,1fr);gap:4px 20px;padding:11px 0;border-bottom:1px solid var(--line)}
.ev>*{min-width:0;overflow-wrap:anywhere}
.ev .when,.ev .data,.ev .k{color:var(--muted)}
.ev .when{font-variant-numeric:tabular-nums}
.ev .data{margin:0}
.more{margin:16px 0 0}
.tabs{display:flex;gap:24px;border-bottom:1px solid var(--line);margin-bottom:24px;overflow-x:auto}
.tabs a{padding:10px 0;color:var(--muted);white-space:nowrap;text-decoration:none;border-bottom:2px solid transparent}
.tabs a:hover{color:var(--text)}
.tabs a:focus-visible{outline-offset:-2px}
.tabs a[aria-current]{color:var(--text);font-weight:600;border-bottom-color:var(--accent)}
.figs{display:flex;flex-wrap:wrap;gap:16px 48px;margin:0 0 20px}
.figs dt{color:var(--muted);font-size:.8125rem}
.figs dd{margin:0;font-size:1.25rem;font-weight:600}
.figs small{margin-left:6px;font-size:.8125rem;font-weight:400;color:var(--muted)}
.theme{margin:0}
.theme [role="group"]{display:flex;max-width:24rem;border:1px solid var(--ctl)}
.theme button{flex:1;min-height:40px;padding:5px 10px;border:0;background:transparent;color:var(--text);font:500 14px/1.2 var(--sans);cursor:pointer}
.theme button+button{border-left:1px solid var(--ctl)}
.theme button:hover{background:var(--soft);color:var(--text)}
.theme button[aria-pressed="true"]{background:var(--accent);color:var(--on-accent);font-weight:600}
.add{margin-top:16px}
.add summary{min-height:40px;display:flex;align-items:center;color:var(--accent);font-weight:600;cursor:pointer}
.rows .date{white-space:nowrap}
.pin{grid-template-columns:auto minmax(0,1fr) auto}
.pin .pos{width:52px;padding-inline:0;text-align:center;font-variant-numeric:tabular-nums}
.group{margin:0;border-bottom:1px solid var(--line)}
.group summary{padding:12px 0;font-size:16px;color:var(--text)}
.group .rows .row:last-child{border-bottom:0}
.main{margin-left:232px;min-height:100vh;padding:0 48px 64px;max-width:1412px}
.main>section{margin-top:36px;scroll-margin-top:16px}
.main>.pagehead+section,.main>.tabs+section,.main>.pagehead+.ok,.main>.pagehead+.warn,.main>.pagehead+.error,.main>.pagehead+.key,.main>.tabs+.ok,.main>.tabs+.warn,.main>.tabs+.error,.main>.tabs+.key{margin-top:0}
.pagehead{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px 24px;padding:28px 0 20px;margin-bottom:28px;border-bottom:1px solid var(--line)}
.crumb{margin:0 0 10px;font:400 13px/1.2 var(--mono);color:var(--muted)}
.crumb a{color:var(--muted)}.crumb a:hover{color:var(--accent)}
.sub{margin:6px 0 0;color:var(--muted)}
.pagehead .actions{margin:0}
.pagehead+.rows{border-top:0;margin-top:-28px}
h2{font-size:19px;line-height:1.25;letter-spacing:-.005em;margin:0 0 12px}
h3{font-size:15px;margin:0 0 8px}
.muted,.hint{color:var(--muted)}
.muted{font-size:14px}
code,.mono,.date,.slug{font-size:13.5px}
code{background:var(--soft);padding:1px 5px;border:1px solid var(--line)}
pre{margin:0;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-width:56ch}
.num,.figs dd,.count,.date{font-variant-numeric:tabular-nums}
.src{margin-top:16px}
.period{display:flex;gap:16px;margin:0 0 24px}
.period a[aria-current]{font-weight:600}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:24px;margin-top:24px;align-items:start}
.cols+h3{margin-top:24px}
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
.tag-warn{color:var(--warn)}
a.filter{display:inline-flex;align-items:center;min-height:24px;text-decoration:none;color:var(--muted)}a.filter .tag{color:inherit}
a.filter:has(.tag-warn){color:var(--warn)}
a.filter:hover .tag,a.filter[aria-current="true"] .tag{background:var(--accent-soft)}
a.filter[aria-current="true"] .tag{font-weight:600;border-width:2px;padding:0 7px}
a[aria-current="true"]{font-weight:600}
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
.key h2{margin:0 0 6px}.key label{color:var(--text)}.key input{margin:6px 0;font-size:15px}
.key p{color:var(--text)}.key .muted{color:var(--text)}
.meta-list{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:0;margin:0;border:1px solid var(--line);background:var(--bg)}
.meta-list dt,.meta-list dd{margin:0;padding:10px 16px;border-top:1px solid var(--line)}
.meta-list dt:first-of-type,.meta-list dd:first-of-type{border-top:0}
.meta-list dt{color:var(--muted);font:400 12.5px/1.6 var(--mono);letter-spacing:.04em;text-transform:uppercase;padding-top:12px}
.meta-list dd{overflow-wrap:anywhere}
.split{display:grid;grid-template-columns:clamp(240px,36%,340px) minmax(0,1fr);min-height:calc(100vh - 230px)}
.tabs+.split{margin-top:-24px}
.msg-list{position:relative;border-right:1px solid var(--line);min-width:0}
.msg{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;padding:13px 16px 13px 12px;border-bottom:1px solid var(--line);color:var(--text);text-decoration:none}
.msg b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg b{font-weight:600}
.msg>span{color:var(--muted);font-size:.8125rem}
.msg p{grid-column:1/-1;margin:0;color:var(--muted);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.msg.new p{font-weight:600;color:var(--text)}
.msg:hover{background:var(--soft)}
.msg[aria-current]{background:var(--accent-soft);font-weight:400}
.msg:focus-visible{outline-offset:-2px}
.read .row-actions{gap:8px}
.read{padding:24px 0 24px 36px;max-width:780px;min-width:0}
.read h2{font-size:1.25rem;margin:0;overflow-wrap:anywhere}
.read .meta{color:var(--muted);margin:4px 0 16px;overflow-wrap:anywhere}
.back{display:none}
.msg-body{white-space:pre-wrap;overflow-wrap:anywhere;max-width:65ch;font-size:1rem;line-height:1.6;margin:24px 0 0}
.msg-nav{display:flex;justify-content:space-between;gap:16px;border-top:1px solid var(--line);margin:28px 0 16px;padding-top:14px;color:var(--muted)}
.msg-nav>*{min-width:0;overflow-wrap:anywhere}
.del summary{display:inline-flex;align-items:center;min-height:40px;color:var(--danger);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.undo{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}
button.linklike{min-height:0;padding:0;border:0;background:none;color:var(--accent);text-decoration:underline;text-underline-offset:3px}
button.linklike:hover{background:none;color:var(--accent-hover)}
kbd{display:inline-block;padding:0 6px;font-size:12.5px;line-height:1.5;background:var(--bg);color:var(--text);border:1px solid var(--ctl);white-space:nowrap}
[hidden]{display:none!important}
.overlay{position:fixed;inset:0;z-index:40;background:var(--scrim);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}
.dialog{background:var(--bg);color:var(--text);border:1px solid var(--text);width:100%;max-width:32rem;max-height:76vh;overflow:auto;padding:0 20px 20px}
.dlg-title{margin:0 -20px 16px;padding:12px 20px;background:var(--ink);color:var(--on-ink);font:400 13px/1.2 var(--mono);letter-spacing:.04em;text-transform:uppercase}
.dialog input[type="search"]{margin-bottom:4px}
.cmd-list{list-style:none;margin:10px 0;padding:0}
.cmd-list a{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;color:var(--text);text-decoration:none}
.cmd-list a:hover,.cmd-list a:focus{background:var(--accent-soft);outline:2px solid var(--accent);outline-offset:-2px;color:var(--text)}
.dialog .meta-list{margin-bottom:12px}
body.modal-open{overflow:hidden}
@media (max-width:960px){
.main{padding:0 24px 40px}
.read{padding-left:24px}
.cols{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:860px){
html{scroll-padding-bottom:72px}
.side{display:none}
.main{margin-left:0;padding:0 16px 96px}
.bot{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));position:fixed;inset:auto 0 0;z-index:20;background:var(--bg);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.bot a{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;height:60px;font-size:.75rem;color:var(--muted);text-decoration:none}
.bot a[aria-current]{color:var(--accent);font-weight:650}
.bot .count{position:absolute;top:5px;left:calc(50% + 5px);margin:0;min-width:17px;padding:0 4px;font-size:.6875rem;line-height:17px}
.row{gap:4px 12px}
.st{grid-template-columns:minmax(0,1fr) auto}
.st p{grid-column:1/-1;grid-row:2}
.ev{grid-template-columns:minmax(0,1fr) auto}
.ev>.when{grid-area:1/2}
.ev>b{grid-area:1/1}
.ev>:nth-child(n+3){grid-column:1/-1}
.tabs{gap:18px}
.figs{gap:14px 32px}
.chart svg{height:110px}
h1{font-size:25px}
.pagehead{padding:20px 0 16px;margin-bottom:20px;align-items:flex-start}
.pagehead+.rows{margin-top:-20px}
button,a.button,a.button-ghost{min-height:44px}
.split{display:block;min-height:0}
.msg-list{border-right:0}
.msg{padding-left:0;padding-right:0}
.split:not(.det) .msg[aria-current]{background:none}
.split.det .msg-list,.split:not(.det) .read,.split .skip{display:none}
.read{padding:16px 0}
.back{display:inline-flex;align-items:center;min-height:44px;margin-bottom:16px}
.del summary,button.linklike,.msg-nav a{min-height:44px;display:inline-flex;align-items:center}
.main:has(>.split.det)>.tabs,.main:has(>.split.det)>.pagehead .actions{display:none}
.main:has(>.split.det)>.pagehead{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.main:has(>.split.det)>.split{margin-top:0}
input,select,textarea{min-height:44px}
.filters label{flex:1 1 100%}
.meta-list{grid-template-columns:minmax(0,1fr)}
.meta-list dt{border-top:1px solid var(--line);padding-bottom:0}
.meta-list dd{border-top:0;padding-top:2px}
.keys .meta-list{grid-template-columns:max-content minmax(0,1fr)}
.keys .meta-list dt{padding-bottom:10px}
.keys .meta-list dd:not(:first-of-type){border-top:1px solid var(--line)}
.keys .meta-list dt:first-of-type{border-top:0}
.keys .meta-list dd{padding-top:10px}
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
