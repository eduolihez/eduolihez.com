import { describe, expect, it } from 'vitest';
import { ADMIN_CSS, MIN_CSS, PANEL_TOKENS } from './styles';

// Paleta propia del panel (ya no copia la de la web): este test calcula el
// contraste WCAG 2.x de cada par que pinta el CSS, en claro y en oscuro.
type Tokens = Record<string, string>;
function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function ratio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Texto (>=4,5:1): primer plano sobre cada fondo en el que aparece. */
const TEXT: [string, string[]][] = [
  ['--text', ['--bg', '--soft', '--accent-soft', '--sel']],
  ['--muted', ['--bg', '--soft', '--accent-soft']],
  ['--accent', ['--bg', '--soft', '--accent-soft']],
  ['--accent-hover', ['--bg', '--soft', '--accent-soft']],
  ['--on-accent', ['--accent', '--accent-hover']],
  ['--bg', ['--danger']], // boton «Borrar» al pasar el raton
  ['--ok', ['--bg', '--soft']],
  ['--warn', ['--bg', '--soft']],
  ['--danger', ['--bg', '--soft']],
  ['--on-ink', ['--ink']],
];
/** Componentes no textuales (>=3:1): bordes de control y foco sobre sus fondos. */
const UI: [string, string[]][] = [
  ['--ctl', ['--bg', '--soft']],
  ['--accent', ['--bg', '--soft', '--accent-soft']],
];

describe.each([
  ['claro', PANEL_TOKENS.light as Tokens],
  ['oscuro', PANEL_TOKENS.dark as Tokens],
])('contraste del panel (%s)', (_n, t) => {
  const pairs = (list: [string, string[]][]) => list.flatMap(([fg, bgs]) => bgs.map((bg) => [fg, bg] as const));
  it.each(pairs(TEXT))('texto %s sobre %s >= 4,5:1', (fg, bg) => {
    expect(ratio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(pairs(UI))('%s sobre %s >= 3:1', (fg, bg) => {
    expect(ratio(t[fg], t[bg])).toBeGreaterThanOrEqual(3);
  });
});

describe('tokens del panel', () => {
  it('claro y oscuro declaran los mismos tokens', () => {
    expect(Object.keys(PANEL_TOKENS.dark)).toEqual(Object.keys(PANEL_TOKENS.light));
  });
  it('los colores son hex de 6 cifras (salvo el velo del dialogo, translucido a proposito)', () => {
    for (const t of [PANEL_TOKENS.light, PANEL_TOKENS.dark] as Tokens[])
      for (const [k, v] of Object.entries(t)) expect(v, k).toMatch(k === '--scrim' ? /^rgb\(\d{1,3} \d{1,3} \d{1,3} \/ 0?\.\d+\)$/ : /^#[0-9a-f]{6}$/);
  });
  it('misma identidad que la web: acento azul de DESIGN.md en claro y en oscuro', () => {
    expect(PANEL_TOKENS.light['--accent']).toBe('#1631e0');
    expect(PANEL_TOKENS.dark['--accent']).toBe('#8fa2ff');
    expect(PANEL_TOKENS.light['--ink']).toBe('#0d0d0d');
  });
});

describe('CSS del panel', () => {
  const hexes = (s: string) => new Set((s.match(/#[0-9a-f]{6}\b/gi) ?? []).map((h) => h.toLowerCase()));
  const allowed = new Set<string>([...Object.values(PANEL_TOKENS.light), ...Object.values(PANEL_TOKENS.dark)].map((v) => v.toLowerCase()));
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: ningun color fuera de los tokens', (_n, sheet) => {
    for (const h of hexes(sheet)) expect(allowed.has(h), h).toBe(true);
  });
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: ningun rgb()/rgba()/hsl()/hsla() fuera de la declaracion de tokens', (_n, sheet) => {
    const rules = sheet.replace(/--[a-z0-9_-]+:[^;}]+/gi, '');
    expect(rules).not.toMatch(/(^|[^a-z-])(rgba?|hsla?)[(]/i);
  });
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: tema explicito y del sistema; solo fuentes propias de /fonts/, sin @import ni urls externas', (_n, sheet) => {
    expect(sheet).toContain(':root[data-theme="dark"]{');
    expect(sheet).toContain('@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){');
    expect(sheet).not.toMatch(/@import|https?:/);
    const urls = [...sheet.matchAll(/url\(([^)]*)\)/g)].map((m) => m[1]);
    expect(urls).toEqual(['"/fonts/archivo-latin-wdth-normal.woff2"', '"/fonts/ibm-plex-mono-latin-400-normal.woff2"']);
  });
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: toda variable usada esta declarada', (_n, sheet) => {
    const declared = new Set([...sheet.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
    for (const m of sheet.matchAll(/var\((--[\w-]+)\)/g)) expect(declared.has(m[1]), m[1]).toBe(true);
  });
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: estetica Informe: radio 0, sin sombras ni degradados', (_n, sheet) => {
    expect(sheet).toContain('border-radius:0');
    expect(sheet).not.toMatch(/box-shadow|text-shadow|gradient\(|backdrop-filter|border-radius:[1-9]/);
  });
  it('la hoja completa no arrastra nada del escritorio antiguo', () => {
    expect(ADMIN_CSS).not.toMatch(/\.win\b|\.win__|\.taskbar|\.tb-|\.desk|\.icons|html\.wm|\.start__|\.wbtn/);
  });
  it('los botones del tema conservan el color del texto al pasar el raton', () => {
    expect(ADMIN_CSS).toContain('.theme button:hover{background:var(--soft);color:var(--text)}');
  });
  it('un nombre largo sin espacios se parte en el titulo y en las filas en vez de ensanchar la pagina', () => {
    expect(ADMIN_CSS).toMatch(/(^|\n)h1,h2,h3\{[^}]*overflow-wrap:anywhere/);
    expect(ADMIN_CSS).toMatch(/(^|\n)\.row\{[^}]*overflow-wrap:anywhere/);
  });

  it('separa el titulo que va justo debajo de unas columnas, como hacen ellas con lo de arriba', () => {
    expect(ADMIN_CSS).toMatch(/(^|\n)\.cols\{[^}]*margin-top:24px/);
    expect(ADMIN_CSS).toMatch(/(^|\n)\.cols\+h3\{margin-top:24px\}/);
  });
  it('una lista pegada a la cabecera no repite la linea de arriba', () => {
    expect(ADMIN_CSS).toContain('.pagehead+.rows{border-top:0;margin-top:-28px}');
  });
  it('los atajos se ven tambien en movil y la barra fija no tapa el foco', () => {
    expect(ADMIN_CSS).not.toMatch(/\.keys[^{}]*\{[^}]*display:none/);
    expect(ADMIN_CSS).toContain('html{scroll-padding-bottom:72px}');
  });
  it('barra movil fija solo en estrecho; la tabla apilada no desborda', () => {
    expect(ADMIN_CSS).toContain('.bot{display:none}');
    expect(ADMIN_CSS).toContain('.side{display:none}');
    expect(ADMIN_CSS).toContain('.stack td{flex-wrap:wrap}');
  });
  it('foco visible, movimiento reducido y tabla apilada en movil', () => {
    expect(ADMIN_CSS).toContain(':focus-visible{outline:2px solid var(--accent)');
    expect(ADMIN_CSS).toContain('@media (prefers-reduced-motion:reduce)');
    expect(ADMIN_CSS).toContain('.stack td::before{content:attr(data-l)');
    // Ningun enlace ni control anula el foco.
    const killed = [...ADMIN_CSS.matchAll(/([^}]*)\{[^}]*outline:\s*(?:none|0)[;}]/g)].map((m) => m[1].trim());
    expect(killed).toEqual([]);
  });
  it('Mensajes: lista o lectura en movil, y la fila abierta no se confunde con una sin leer', () => {
    expect(ADMIN_CSS).toContain('.split.det .msg-list,.split:not(.det) .read,.split .skip{display:none}');
    expect(ADMIN_CSS).toContain('.msg b{font-weight:600}');
    expect(ADMIN_CSS).toContain('.msg[aria-current]{background:var(--accent-soft);font-weight:400}');
    expect(ADMIN_CSS).toContain('.msg.new p{font-weight:600;color:var(--text)}');
  });
  it('Mensajes: el asunto puede ocupar dos lineas; el nombre se queda en una', () => {
    const rule = (sel: string) => [...ADMIN_CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].trim().split(',').includes(sel)).map((m) => m[2]).join(';');
    expect(rule('.msg p')).toContain('-webkit-line-clamp:2');
    expect(rule('.msg p')).toContain('overflow-wrap:anywhere');
    expect(rule('.msg p')).not.toContain('white-space:nowrap');
    expect(rule('.msg b')).toContain('white-space:nowrap');
  });
  it('las etiquetas que filtran miden al menos 24 px de alto', () => {
    expect(ADMIN_CSS).toMatch(/a\.filter\{[^}]*display:inline-flex;[^}]*min-height:24px/);
  });
  it('Mensajes: en ventanas medianas cede la lista, no el texto del mensaje', () => {
    expect(ADMIN_CSS).toContain('.split{display:grid;grid-template-columns:clamp(240px,36%,340px) minmax(0,1fr)');
    const mid = ADMIN_CSS.slice(ADMIN_CSS.indexOf('@media (max-width:960px)'), ADMIN_CSS.indexOf('@media (max-width:860px)'));
    expect(mid).toContain('.read{padding-left:24px}');
  });
});
