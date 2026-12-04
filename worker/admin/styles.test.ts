import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ADMIN_CSS, MIN_CSS, PANEL_TOKENS } from './styles';

// Una sola fuente de valores: los tokens del panel deben ser los de la web
// (src/styles/tokens.css), claro y oscuro. Si la web cambia un color, este test
// obliga a copiarlo en PANEL_TOKENS.
const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');

function blockAfter(source: string, selector: string): string {
  const start = source.indexOf(selector);
  if (start < 0) throw new Error(`selector no encontrado: ${selector}`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}' && --depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`bloque sin cerrar: ${selector}`);
}
function parseTokens(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim().toLowerCase();
  return out;
}

const webLight = parseTokens(blockAfter(css, ':root {'));
const webDark = parseTokens(blockAfter(css, ":root[data-theme='dark']"));

describe('tokens del panel = tokens de la web', () => {
  it.each(Object.entries(PANEL_TOKENS.light))('claro %s', (name, value) => {
    expect(webLight[name], `${name} no existe en tokens.css`).toBeDefined();
    expect(value).toBe(webLight[name]);
  });
  it.each(Object.entries(PANEL_TOKENS.dark))('oscuro %s', (name, value) => {
    expect(webDark[name], `${name} no existe en tokens.css`).toBeDefined();
    expect(value).toBe(webDark[name]);
  });
  it('claro y oscuro declaran los mismos tokens', () => {
    expect(Object.keys(PANEL_TOKENS.dark)).toEqual(Object.keys(PANEL_TOKENS.light));
  });
});

describe('CSS del panel', () => {
  const hexes = (s: string) => new Set((s.match(/#[0-9a-f]{6}\b/gi) ?? []).map((h) => h.toLowerCase()));
  const allowed = new Set<string>([...Object.values(PANEL_TOKENS.light), ...Object.values(PANEL_TOKENS.dark)]);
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
  ])('%s: tema explicito y del sistema, sin fuentes externas', (_n, sheet) => {
    expect(sheet).toContain(':root[data-theme="dark"]{');
    expect(sheet).toContain('@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){');
    expect(sheet).not.toMatch(/@import|@font-face|url\(/);
  });
  it('toda variable usada esta declarada', () => {
    const declared = new Set([...ADMIN_CSS.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
    for (const m of ADMIN_CSS.matchAll(/var\((--[\w-]+)\)/g)) expect(declared.has(m[1]), m[1]).toBe(true);
  });
});
