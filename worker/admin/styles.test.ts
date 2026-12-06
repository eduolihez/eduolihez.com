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
  ['--text', ['--face', '--field', '--head', '--status', '--sel', '--zebra', '--task', '--tab-on', '--ctl-bg', '--ctl-hover']],
  ['--muted', ['--face', '--field', '--head', '--status', '--zebra', '--task', '--ctl-bg', '--sel']],
  ['--link', ['--face', '--field', '--sel', '--zebra', '--status']],
  ['--on-accent', ['--accent']],
  ['--bar-text', ['--bar']],
  ['--desk-text', ['--desk']],
  ['--ok', ['--face', '--field', '--zebra', '--sel']],
  ['--warn', ['--face', '--field', '--zebra', '--sel']],
  ['--danger', ['--face', '--field', '--ctl-bg', '--ctl-hover', '--zebra']],
];
/** Componentes no textuales (>=3:1): bordes de control y foco sobre sus fondos. */
const UI: [string, string[]][] = [
  ['--ctl', ['--face', '--field', '--ctl-bg', '--status']],
  ['--focus', ['--face', '--field', '--sel', '--task', '--tab-on', '--status', '--head', '--ctl-bg']],
  ['--accent', ['--tab-on']],
  ['--desk-focus', ['--desk']],
  ['--chart', ['--field']],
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
  // Translucidos a proposito (se mezclan con el fondo que tengan debajo): velo, sombra y realces de hover/seleccion.
  const OVERLAY = new Set(['--btn-hover', '--icon-hover', '--icon-sel', '--icon-sel-line']);
  it('los colores son hex de 6 cifras (salvo sombra, velo y realces translucidos)', () => {
    for (const t of [PANEL_TOKENS.light, PANEL_TOKENS.dark] as Tokens[])
      for (const [k, v] of Object.entries(t)) {
        if (k === '--shadow' || k === '--scrim') continue;
        expect(v, k).toMatch(OVERLAY.has(k) ? /^rgb\(\d{1,3} \d{1,3} \d{1,3} \/ \.\d+\)$/ : /^#[0-9a-f]{6}$/);
      }
  });
});

describe('CSS del panel', () => {
  const hexes = (s: string) => new Set((s.match(/#[0-9a-f]{6}\b/gi) ?? []).map((h) => h.toLowerCase()));
  const allowed = new Set<string>([...Object.values(PANEL_TOKENS.light), ...Object.values(PANEL_TOKENS.dark)].map((v) => v.toLowerCase()));
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: ningun color fuera de los tokens (la paleta fria antigua no vuelve)', (_n, sheet) => {
    for (const h of hexes(sheet)) expect(allowed.has(h), h).toBe(true);
    expect(sheet).not.toContain('#1f3faf');
  });
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: ningun rgb()/rgba()/hsl()/hsla() fuera de la declaracion de tokens', (_n, sheet) => {
    const rules = sheet.replace(/--[a-z0-9_-]+:[^;}]+/gi, '');
    if (sheet === ADMIN_CSS) expect(rules).toContain('.wbtn:hover{background:var(--btn-hover)');
    expect(rules).not.toMatch(/(^|[^a-z-])(rgba?|hsla?)[(]/i);
  });
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: tema explicito y del sistema, sin fuentes externas', (_n, sheet) => {
    expect(sheet).toContain(':root[data-theme="dark"]{');
    expect(sheet).toContain('@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){');
    expect(sheet).not.toMatch(/@import|@font-face|url\(/);
  });
  it.each([
    ['admin.css', ADMIN_CSS],
    ['min.css', MIN_CSS],
  ])('%s: toda variable usada esta declarada', (_n, sheet) => {
    const declared = new Set([...sheet.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
    for (const m of sheet.matchAll(/var\((--[\w-]+)\)/g)) expect(declared.has(m[1]), m[1]).toBe(true);
  });
  it('foco visible y movimiento reducido', () => {
    expect(ADMIN_CSS).toContain(':focus-visible{outline:2px solid var(--focus)');
    expect(ADMIN_CSS).toContain('@media (prefers-reduced-motion:reduce)');
    // El unico outline anulado es el del enlace de la barra de tareas, que pasa el foco a su ::after.
    const killed = [...ADMIN_CSS.matchAll(/([^}]*)\{[^}]*outline:\s*(?:none|0)[;}]/g)].map((m) => m[1].trim());
    expect(killed).toEqual(['.tb-tasks a:focus-visible']);
    expect(ADMIN_CSS).toContain('.tb-tasks a:focus-visible::after{outline:2px solid var(--focus)');
  });
});
