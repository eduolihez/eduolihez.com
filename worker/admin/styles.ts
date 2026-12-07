/**
 * styles.ts - CSS del panel, servido como asset propio en /admin/_/admin.css
 * (CSP style-src 'self': nada de <style> ni style= en el HTML).
 * Aspecto «escritorio profesional» (boceto D13): escritorio grafito, ventanas
 * planas (borde 1 px, radio 8, sombra suave), barra de tareas fija abajo.
 * Paleta PROPIA del panel (ya no copia src/styles/tokens.css): styles.test.ts
 * calcula los contrastes WCAG de cada par texto/fondo (>=4,5:1) y de bordes de
 * control y foco (>=3:1). Tema: <html data-theme> lo pinta el servidor (cookie,
 * ver theme.ts); sin atributo manda el sistema. Sin JS todo queda en flujo
 * normal (ventanas apiladas); el gestor de ventanas es cosa de script.ts.
 * Pila tipografica del sistema; monoespaciada solo para datos.
 */

export const CSS_PATH = '/admin/_/admin.css';

/** Tokens del panel, claro y oscuro (mismos nombres en ambos). */
export const PANEL_TOKENS = {
  light: {
    '--desk': '#2e3440', '--desk-text': '#ffffff', '--desk-focus': '#ffffff',
    '--face': '#f4f5f7', '--field': '#ffffff', '--text': '#1a1d23', '--muted': '#4b5361',
    '--line': '#d5d9df', '--line-strong': '#9aa1ad', '--ctl': '#767c87', '--ctl-bg': '#ffffff', '--ctl-hover': '#eef0f4',
    '--accent': '#1631e0', '--on-accent': '#ffffff', '--link': '#1631e0', '--focus': '#1631e0',
    '--bar': '#1631e0', '--bar-text': '#ffffff',
    '--sel': '#e8ecfd', '--head': '#eceef2', '--status': '#eceef2', '--zebra': '#f8f9fb',
    '--ok': '#146c2e', '--warn': '#8a4b00', '--danger': '#b3261e',
    '--chart': '#1631e0', '--task': '#eceef2', '--task-line': '#b9bec7', '--tab-on': '#ffffff',
    '--btn-hover': 'rgb(127 127 127 / .22)', '--icon-hover': 'rgb(255 255 255 / .08)', '--icon-sel': 'rgb(255 255 255 / .12)', '--icon-sel-line': 'rgb(255 255 255 / .35)',
    '--scrim': 'rgb(16 20 28 / 0.55)', '--shadow': '0 10px 28px rgb(16 20 28 / .28),0 1px 3px rgb(16 20 28 / .2)',
  },
  dark: {
    '--desk': '#111418', '--desk-text': '#e8eaee', '--desk-focus': '#8fa2ff',
    '--face': '#23272e', '--field': '#1a1d22', '--text': '#e8eaee', '--muted': '#aab1bd',
    '--line': '#363b44', '--line-strong': '#4a505b', '--ctl': '#858c98', '--ctl-bg': '#2b3038', '--ctl-hover': '#333943',
    '--accent': '#8fa2ff', '--on-accent': '#0e1226', '--link': '#8fa2ff', '--focus': '#8fa2ff',
    '--bar': '#8fa2ff', '--bar-text': '#0e1226',
    '--sel': '#283052', '--head': '#2b3038', '--status': '#1d2026', '--zebra': '#1e2126',
    '--ok': '#7fd69a', '--warn': '#f0b860', '--danger': '#ff9a92',
    '--chart': '#8fa2ff', '--task': '#181b20', '--task-line': '#3a404a', '--tab-on': '#2b3038',
    '--btn-hover': 'rgb(127 127 127 / .22)', '--icon-hover': 'rgb(255 255 255 / .08)', '--icon-sel': 'rgb(255 255 255 / .12)', '--icon-sel-line': 'rgb(255 255 255 / .35)',
    '--scrim': 'rgb(0 0 0 / 0.66)', '--shadow': '0 10px 28px rgb(0 0 0 / .55),0 1px 3px rgb(0 0 0 / .4)',
  },
} as const;
type TokenName = keyof typeof PANEL_TOKENS.light;

const FONTS = '--sans:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:ui-monospace,Consolas,"Cascadia Mono","SFMono-Regular",monospace';

/** Bloques :root claro, oscuro explicito y oscuro del sistema (sin eleccion) con los tokens `names`. */
export function themeCss(names: readonly TokenName[]): string {
  const decl = (t: Record<TokenName, string>) => names.map((n) => `${n}:${t[n]}`).join(';');
  const dark = `${decl(PANEL_TOKENS.dark)};color-scheme:dark`;
  return `:root{${decl(PANEL_TOKENS.light)};${FONTS};color-scheme:light}
:root[data-theme="dark"]{${dark}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${dark}}}
`;
}

/** Base comun a la hoja completa y a la minima: escritorio, ventana y foco. */
const BASE_CSS = `*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;min-height:100vh;background:var(--desk);color:var(--text);font:400 15px/1.5 var(--sans)}
a{color:var(--link);text-underline-offset:2px}a:hover{text-decoration-thickness:2px}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.skip{position:absolute;left:-999px;top:8px;z-index:30;background:var(--field);color:var(--text);padding:8px 12px;border:1px solid var(--text)}.skip:focus{left:8px}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.ico{flex:none}
.win{min-width:0;position:relative;background:var(--face);color:var(--text);border:1px solid var(--line-strong);border-radius:8px;box-shadow:var(--shadow)}
.win__bar{display:flex;align-items:center;gap:8px;min-height:36px;padding:0 6px 0 12px;background:var(--bar);color:var(--bar-text);border-radius:7px 7px 0 0}
.win__title{flex:1;min-width:0;font-size:15px;font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.win__body{padding:14px 18px 18px}
.head{margin:0 0 4px}
h1{font-size:22px;line-height:1.2;font-weight:600;margin:0}
.sub{margin:2px 0 0;color:var(--muted);font-size:15px}
p{margin:0 0 12px;overflow-wrap:anywhere}
.win__bar :focus-visible{outline:2px solid currentColor;outline-offset:-2px}
.dlg{display:flex;gap:14px;align-items:flex-start;padding:6px 0 2px}
.dlg>.ico{color:var(--muted);margin-top:2px}
.dlg>div{min-width:0}
.dlg__code{margin:0 0 4px;font:600 14px/1.4 var(--mono);color:var(--muted)}
.dlg__msg{font-size:16px}
.dlg p:last-child{margin-bottom:0}
`;

export const ADMIN_CSS = `${themeCss(Object.keys(PANEL_TOKENS.light) as TokenName[])}${BASE_CSS}body{padding-bottom:64px;overflow-x:hidden}
::selection{background:var(--sel);color:var(--text)}
::placeholder{color:var(--muted);opacity:1}
.desk{max-width:80rem;margin:0 auto;padding:24px}
.desk>main{display:grid;gap:24px;min-width:0}
.win__btns{display:flex;gap:2px;flex:none}
.wbtn{width:32px;height:28px;min-height:0;padding:0;border:0;border-radius:4px;background:transparent;color:inherit;display:grid;place-items:center}
.wbtn svg{width:12px;height:12px}
.wbtn:hover{background:var(--btn-hover);text-decoration:none}
.win__status{display:flex;flex-wrap:wrap;font-size:14px;color:var(--muted);background:var(--status);border-top:1px solid var(--line);border-radius:0 0 7px 7px}
.win__status>span{padding:4px 12px}.win__status>span+span{border-left:1px solid var(--line)}.win__status>span:last-child{margin-left:auto}
.crumb{margin:0 0 2px;font-size:15px}
section{margin-top:22px}
h2{font-size:16px;line-height:1.3;font-weight:600;margin:0 0 10px;padding-bottom:6px;border-bottom:1px solid var(--line)}
h3{font-size:15px;font-weight:600;margin:16px 0 6px}
.muted,.hint{color:var(--muted)}
.muted{font-size:14px}
code,pre,kbd,.mono,.date,.slug{font-family:var(--mono)}
code,.mono,.date,.slug{font-size:13px}
pre{margin:0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;max-width:56ch}
.num,.stat b,.count,.date{font-variant-numeric:tabular-nums}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:8px}
.stat{padding:8px 12px;min-width:0;background:var(--field);border:1px solid var(--line);border-radius:6px}
.stat b{display:block;font-size:22px;font-weight:600;line-height:1.3}
.stat span{display:block;font-size:14px;line-height:1.35;color:var(--muted)}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:16px;margin-top:4px}
.cols>section{margin-top:18px}
.panel{background:var(--field);border:1px solid var(--line);border-radius:6px;padding:14px}
.gap{margin-top:12px}
.chart{margin:0;padding:10px 10px 6px;background:var(--field);border:1px solid var(--line);border-radius:6px}
.chart svg{display:block;width:100%;height:140px}
.chart rect{fill:var(--chart)}.chart rect:hover{fill:var(--text)}
.chart figcaption{display:flex;justify-content:space-between;gap:8px;margin-top:4px;font-size:14px;color:var(--muted);font-variant-numeric:tabular-nums}
.table{position:relative;overflow:auto;max-height:70vh;background:var(--field);border:1px solid var(--line);border-radius:6px}
table{width:100%;border-collapse:separate;border-spacing:0;font-size:15px}
caption{text-align:left;caption-side:bottom}
th,td{text-align:left;padding:5px 10px;vertical-align:top;border-bottom:1px solid var(--line);line-height:1.4}
thead th{position:sticky;top:0;z-index:1;background:var(--head);color:var(--text);font-weight:600;font-size:14px;padding:6px 10px;white-space:nowrap;border-bottom-color:var(--line-strong)}
tbody th{font-weight:400}
tbody tr:last-child>*{border-bottom:0}
tbody tr:hover>*{background:var(--zebra)}
.num{text-align:right;white-space:nowrap}
.flag{display:inline-block;vertical-align:-2px;margin-right:8px;border:1px solid var(--line);border-radius:2px}
td pre{min-width:16rem}
.date{white-space:nowrap}
.slug{display:block;white-space:nowrap;color:var(--muted)}
.tag{display:inline-block;padding:0 6px;border:1px solid currentColor;border-radius:3px;font-size:13px;line-height:1.45;white-space:nowrap;color:var(--muted)}
.tag-ok{color:var(--ok)}.tag-warn{color:var(--warn)}
a.filter{text-decoration:none;border-radius:3px;color:var(--muted)}a.filter .tag{color:inherit}
a.filter:has(.tag-ok){color:var(--ok)}a.filter:has(.tag-warn){color:var(--warn)}
a.filter:hover .tag,a.filter[aria-current="true"] .tag{background:var(--sel)}
a.filter[aria-current="true"] .tag{font-weight:600;border-width:2px;padding:0 5px}
a[aria-current="true"]{font-weight:600}
a.unread{font-weight:700}
.links{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between;margin:12px 0 0}
.meta{margin:4px 0 12px;color:var(--muted);font-size:15px}
.empty{margin:0;padding:16px;color:var(--muted);background:var(--field);border:1px dashed var(--ctl);border-radius:6px}
.pager{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;margin-top:10px;color:var(--muted)}
.pager .pos{font-size:14px;font-variant-numeric:tabular-nums}
.pager a,.pager .off{display:inline-flex;align-items:center;min-height:34px;padding:5px 14px;border:1px solid var(--ctl);border-radius:4px;background:var(--ctl-bg);color:var(--text);text-decoration:none;font-weight:500}
.pager a:hover{background:var(--ctl-hover)}
.pager .off{border-color:var(--line);color:var(--muted)}
details{margin-top:4px}summary{cursor:pointer;color:var(--link);font-size:14px}
button,a.button,a.button-ghost{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:5px 14px;border:1px solid var(--accent);border-radius:4px;background:var(--accent);color:var(--on-accent);font:500 15px/1.3 var(--sans);text-decoration:none;text-align:center;cursor:pointer}
button:hover,a.button:hover{text-decoration:underline;text-underline-offset:3px;color:var(--on-accent)}
button:active,a.button:active,a.button-ghost:active{transform:translateY(1px)}
button.button-ghost,a.button-ghost{background:var(--ctl-bg);border-color:var(--ctl);color:var(--text)}
button.button-ghost:hover,a.button-ghost:hover{background:var(--ctl-hover);color:var(--text);text-decoration:none}
button.danger{background:var(--ctl-bg);border-color:var(--danger);color:var(--danger)}
button.danger:hover{background:var(--ctl-hover);color:var(--danger)}
input,textarea,select{width:100%;min-height:34px;min-width:0;background:var(--field);color:var(--text);border:1px solid var(--ctl);border-radius:4px;padding:5px 8px;font:400 15px/1.4 var(--sans)}
textarea{font-family:var(--mono);resize:vertical}
input:focus-visible,select:focus-visible,textarea:focus-visible{outline-offset:0;border-color:var(--focus)}
input[readonly]{background:var(--face);font-family:var(--mono);font-size:14px}
input[type="checkbox"]{width:16px;height:16px;min-height:0;margin:0;accent-color:var(--accent)}
form{margin:0}
label{display:flex;flex-direction:column;gap:2px;font-size:14px;font-weight:500;color:var(--muted)}
label input,label select,label textarea{color:var(--text)}
label.check{flex:none;flex-direction:row;align-items:center;gap:8px;min-height:34px;font-size:15px;color:var(--text)}
.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:12px;align-items:end}
.filters{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:flex-end;padding:10px 12px;background:var(--status);border:1px solid var(--line);border-radius:6px;margin-bottom:10px}
.filters label{flex:1 1 12rem}
.filter-actions{display:flex;gap:8px;flex:none}
.actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px}
.row-actions{display:flex;flex-wrap:wrap;gap:8px}
.danger-zone{border-color:var(--danger)}
section:has(>.danger-zone)>h2{color:var(--danger)}
.ok,.warn,.error{border:1px solid var(--line);border-left:4px solid var(--ok);background:var(--field);border-radius:4px;padding:8px 12px;margin:10px 0}
.warn{border-left-color:var(--warn)}.error{border-left-color:var(--danger)}
.ok p:last-child,.warn p:last-child,.error p:last-child{margin:0}
.key{border:1px solid var(--accent);border-radius:6px;background:var(--field);padding:12px 14px;margin:10px 0}
.key label{color:var(--text)}.key input{margin:6px 0}
.meta-list{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 16px;margin:0;padding:10px 0;border-block:1px solid var(--line)}
.meta-list dt,.meta-list dd{margin:0}
.meta-list dt{color:var(--muted)}
.meta-list dd{overflow-wrap:anywhere}
.msg-body{white-space:pre-wrap;overflow-wrap:anywhere;max-width:62ch;background:var(--field);border:1px solid var(--line);border-radius:6px;padding:12px 14px;line-height:1.6}
kbd{display:inline-block;padding:0 5px;font-size:13px;line-height:1.4;background:var(--field);color:var(--text);border:1px solid var(--line-strong);border-bottom-width:2px;border-radius:3px;white-space:nowrap}
.count{display:inline-block;min-width:20px;padding:0 6px;border-radius:10px;font-size:13px;font-weight:600;line-height:20px;text-align:center;background:var(--accent);color:var(--on-accent)}
[hidden]{display:none!important}
.taskbar{position:fixed;left:0;right:0;bottom:0;z-index:20;display:flex;align-items:center;gap:4px;height:48px;padding:0 6px;background:var(--task);border-top:1px solid var(--task-line);color:var(--text)}
.start{flex:none;margin:0}
.tb-start{display:flex;align-items:center;gap:8px;height:38px;padding:0 12px;border-radius:6px;color:var(--text);font-size:15px;list-style:none;cursor:pointer}
.tb-start::-webkit-details-marker{display:none}
.tb-start:hover,.start[open]>.tb-start{background:var(--tab-on)}
.tb-start:focus-visible,.side nav a:focus-visible{outline-offset:-2px}
.start__menu{position:fixed;left:6px;bottom:54px;z-index:21;width:min(360px,calc(100vw - 12px));max-height:calc(100vh - 64px);overflow:auto;background:var(--face);border:1px solid var(--line-strong);border-radius:8px;box-shadow:var(--shadow)}
.start__head{display:flex;flex-direction:column;padding:10px 14px;border-bottom:1px solid var(--line);font-size:15px}
.start__head .mono{color:var(--muted)}.start__head .brand{color:var(--text);font-weight:600;text-decoration:none}.start__head .brand:hover{text-decoration:underline}
.start__list{padding:4px 6px 10px}
.start__h,.theme-label{margin:10px 8px 2px;font-size:14px;font-weight:600;color:var(--muted)}
.start__list ul{list-style:none;margin:0;padding:0}
.start__list a,.start-btn{display:flex;width:100%;align-items:center;gap:10px;min-height:34px;padding:6px 8px;border:0;border-radius:4px;background:transparent;color:var(--text);text-decoration:none;font:400 15px/1.3 var(--sans);text-align:left}
.start__list a:hover,.start__list a:focus-visible,.start-btn:hover,.start-btn:focus-visible{background:var(--sel);text-decoration:none;color:var(--text)}
.start__list a:focus-visible,.start-btn:focus-visible{outline-offset:-2px}
.start__list kbd,.start__list .count{margin-left:auto}.start__list .count+kbd{margin-left:8px}
.start__list hr{border:0;border-top:1px solid var(--line);margin:8px 4px}
.desk--icons{display:grid;grid-template-columns:88px minmax(0,1fr);gap:24px;align-items:start}
.icons{display:grid;gap:10px;margin:0;padding:0;list-style:none}
.icon{display:grid;justify-items:center;gap:6px;padding:8px 4px;border:1px solid transparent;border-radius:6px;color:var(--desk-text);text-decoration:none;text-align:center;font-size:14px;line-height:1.3}
.icon:hover{background:var(--icon-hover);text-decoration:none}
.icon:focus-visible{outline:2px solid var(--desk-focus);outline-offset:0}
main>.win,.wins__side>.win{margin-top:0}
.wins__side{display:grid;gap:24px;min-width:0;align-content:start}
.wins{grid-template-columns:minmax(0,8fr) minmax(0,5fr);align-items:start}
.wins--side{grid-template-columns:minmax(0,6fr) minmax(0,7fr)}
.win__bar h2.win__title{margin:0;padding:0;border:0;font-size:15px}
main>.win:has(>.win__body>.dlg){max-width:40rem}
.wins>.win .stats{grid-template-columns:repeat(auto-fit,minmax(8rem,1fr))}
.win__body>section:first-child,.win__body>.head+section{margin-top:12px}
.tb-tray{flex:none;display:flex;align-items:center;gap:6px;padding:0 6px;border-left:1px solid var(--task-line)}
.tray-mail{display:flex;align-items:center;gap:6px;min-height:38px;padding:0 10px;border-radius:6px;color:var(--text);text-decoration:none}
.tray-mail:hover{background:var(--tab-on)}
.tray-mail:focus-visible{outline-offset:-2px}
.theme{margin:0}
.theme [role="group"]{display:flex;margin:4px 8px;border:1px solid var(--ctl);border-radius:4px;overflow:hidden}
.theme button{flex:1;min-height:32px;padding:5px 6px;border:0;border-radius:0;background:var(--ctl-bg);color:var(--text);font:400 15px/1.2 var(--sans)}
.theme button+button{border-left:1px solid var(--ctl)}
.theme button:hover{background:var(--ctl-hover);color:var(--text)}
.theme button[aria-pressed="true"]{background:var(--accent);color:var(--on-accent);font-weight:600}
.theme button:focus-visible{outline:2px solid currentColor;outline-offset:-4px}
.session{margin:10px 8px 0;font-size:14px;color:var(--muted);overflow-wrap:anywhere}
.tb-sep{flex:none;width:1px;height:26px;margin:0 4px;background:var(--task-line)}
.side{flex:1;min-width:0;height:100%}
.side nav{height:100%}
.tb-tasks{display:flex;gap:2px;height:100%;align-items:center;margin:0;padding:0;list-style:none;overflow-x:auto;scrollbar-width:none}
.tb-tasks li{flex:none;position:relative;display:flex;align-items:center;gap:8px;height:38px;padding:0 12px;border-radius:6px;color:var(--text)}
.tb-tasks li:hover,.tb-tasks li:has([aria-current="page"]){background:var(--tab-on)}
.tb-tasks li:has([aria-current="page"]){box-shadow:inset 0 -2px var(--accent)}
.tb-tasks a{display:flex;align-items:center;gap:6px;color:var(--text);text-decoration:none;font-size:15px;white-space:nowrap}
.tb-tasks a::after{content:"";position:absolute;inset:0;border-radius:6px}
.tb-tasks a:focus-visible{outline:0}.tb-tasks a:focus-visible::after{outline:2px solid var(--focus);outline-offset:-2px}
.tb-tasks a[aria-current="page"]{font-weight:600}
.overlay{position:fixed;inset:0;z-index:40;background:var(--scrim);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}
.dialog{background:var(--face);color:var(--text);border:1px solid var(--line-strong);border-radius:8px;box-shadow:var(--shadow);width:100%;max-width:32rem;max-height:76vh;overflow:auto;padding:0 18px 18px}
.dlg-title{margin:0 -18px 14px;padding:8px 12px;background:var(--bar);color:var(--bar-text);font-size:15px;font-weight:600;border-radius:7px 7px 0 0}
.dialog input[type="search"]{margin-bottom:4px}
.cmd-list{list-style:none;margin:10px 0;padding:0}
.cmd-list a{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 8px;border-radius:4px;color:var(--text);text-decoration:none}
.cmd-list a:hover,.cmd-list a:focus{background:var(--sel);outline:2px solid var(--focus);outline-offset:-2px}
.dialog .meta-list{margin-bottom:12px}
body.modal-open{overflow:hidden}
@media (max-width:760px){
.desk{padding:10px 8px 16px}
.desk>main{gap:14px}
.win__body{padding:12px 12px 14px}
.cols{grid-template-columns:minmax(0,1fr)}
.stats{grid-template-columns:repeat(2,minmax(0,1fr))}
.stat b{font-size:20px}
.meta-list{grid-template-columns:minmax(0,1fr);gap:0}
.meta-list dd{margin-bottom:6px}
.filters>*{flex:1 1 140px}
.links{justify-content:flex-start}
.win__status>span:last-child{margin-left:0}.win__status>span+span{border-left:0}
.tb-start__l{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.tb-tasks a{font-size:0;gap:0}.tb-tasks a .count{font-size:13px;margin-left:4px}
.tb-tasks li{padding:0 10px}
td pre{min-width:12rem}
.icons-nav{display:none}
.wins__side{gap:14px}
.tray-mail{padding:0 8px}
}
@media (max-width:1100px){
.desk--icons{grid-template-columns:minmax(0,1fr);gap:16px}
.icons{display:flex;flex-wrap:wrap;gap:4px 8px}
.icon{grid-auto-flow:column;align-items:center;gap:6px;padding:4px 10px}
.wins,.wins--side{grid-template-columns:minmax(0,1fr)}
}
.icon.is-sel{background:var(--icon-sel);border-color:var(--icon-sel-line)}
.tb-tasks li.tb-winli{padding:0;background:none;box-shadow:none}
.tb-win{height:38px;min-height:0;max-width:220px;padding:0 12px;border:0;border-radius:6px 6px 2px 2px;background:transparent;color:var(--text);font:400 15px/1.2 var(--sans);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;box-shadow:inset 0 -2px var(--line-strong)}
.tb-win:hover{background:var(--tab-on);color:var(--text);text-decoration:none}
.tb-win.is-cur{background:var(--tab-on);font-weight:600;box-shadow:inset 0 -2px var(--accent)}
.tb-win[aria-expanded="false"]{color:var(--muted);box-shadow:none}
.tb-win:focus-visible{outline-offset:-2px}
html.wm body{height:100vh;overflow:hidden;padding-bottom:0}
html.wm .desk{position:fixed;inset:0 0 48px 0;display:block;max-width:none;margin:0;padding:0;overflow:hidden}
html.wm .icons-nav{position:absolute;left:10px;top:12px;width:88px}
html.wm .icons{display:grid;gap:10px}
html.wm .icon{grid-auto-flow:row;gap:6px;padding:8px 4px}
html.wm #main,html.wm .wins__side{display:block;position:static}
html.wm .win{position:absolute;display:flex;flex-direction:column;max-height:calc(100% - 24px)}
html.wm .win:focus-visible{outline:2px solid var(--desk-focus);outline-offset:2px}
html.wm .win:not(.is-active) .win__bar{background:var(--head);color:var(--text)}
html.wm .win__bar{cursor:default;touch-action:none;user-select:none;-webkit-user-select:none}
html.wm .win__title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.wm .win__body{flex:1 1 auto;min-height:0;overflow:auto}
html.wm #main>.win{left:116px;top:16px;width:min(960px,calc(100% - 140px))}
html.wm #main:has(>.wins__side)>.win{width:min(800px,calc(60% - 120px))}
html.wm .wins__side>.win{right:16px;top:16px;width:min(520px,calc(40% - 40px));max-height:calc(100% - 32px)}
html.wm .wins__side>.win+.win{top:auto;bottom:16px;max-height:calc(50% - 24px)}
html.wm .win.is-max{left:0!important;top:0!important;width:100%!important;height:100%!important;max-height:none!important;border-radius:0;box-shadow:none}
html.wm .win.is-max .win__bar,html.wm .win.is-max .win__status{border-radius:0}
html.wm .win.drag{opacity:.94}
html.wm .win.drag .win__bar{cursor:grabbing}
@media (prefers-reduced-motion:no-preference){html.wm .win.is-opening{animation:win-pop .12s ease-out}@keyframes win-pop{from{transform:translateY(6px) scale(.985);opacity:.5}to{transform:none;opacity:1}}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}button:active,a.button:active,a.button-ghost:active{transform:none}}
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
export const MIN_CSS = `${themeCss(['--desk', '--face', '--text', '--muted', '--line-strong', '--link', '--focus', '--field', '--bar', '--bar-text', '--shadow'])}${BASE_CSS}.bare-main{min-height:100vh;display:grid;place-items:center;padding:16px}
.bare-main .win{width:min(34rem,100%)}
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
