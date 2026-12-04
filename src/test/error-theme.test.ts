import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describeDist, distPath } from './dist';

// Pagina de error en claro y oscuro: todo color que pinta .error-page* sale de
// un token declarado en ambos temas, y los pares texto/fondo cumplen WCAG AA.

const root = process.cwd();
const tokensCss = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
const globalCss = readFileSync(join(root, 'src/styles/global.css'), 'utf8');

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
  for (const m of body.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}
function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** Variables usadas por las reglas `.error-page*` de global.css. */
const used = new Set<string>();
for (const m of globalCss.matchAll(/(^|\n)\.error-page[^{]*\{([^}]*)\}/g)) {
  for (const v of m[2].matchAll(/var\((--[\w-]+)/g)) used.add(v[1]);
}

const themes: [string, Record<string, string>][] = [
  ['claro', parseTokens(blockAfter(tokensCss, ':root {'))],
  ['oscuro', parseTokens(blockAfter(tokensCss, ":root[data-theme='dark']"))],
];

describe.each(themes)('pagina de error (%s)', (_n, t) => {
  it('las reglas .error-page usan tokens (y los de color existen en este tema)', () => {
    expect(used.size).toBeGreaterThan(3);
    for (const v of used) if (/^--(text|bg|accent)/.test(v)) expect(t[v], v).toBeDefined();
  });
  it.each([
    ['--text-title', '--bg'],
    ['--text-muted', '--bg'],
    ['--text-faint', '--bg'],
  ])('%s sobre %s >= 4.5:1', (fg, bg) => {
    expect(used.has(fg), fg).toBe(true);
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

describeDist('pagina de error (dist)', () => {
  it.each(['404.html', '500.html'])('%s: usa la plantilla de error, sin colores en linea', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html).toContain('class="error-page');
    expect(html).not.toMatch(/<[^>]*class="error-page[^"]*"[^>]*style="[^"]*#[0-9a-f]{3,6}/i);
  });
});
