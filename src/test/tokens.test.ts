import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Parsea src/styles/tokens.css y comprueba (1) que los dos bloques oscuros
// ([data-theme='dark'] y la media query del sistema) son identicos y declaran
// los mismos tokens que el claro, y (2) el contraste WCAG de los pares que de
// verdad se pintan, en claro y en oscuro.

const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');

type Tokens = Record<string, string>;

/** Cuerpo del primer bloque `{...}` que sigue a `selector` (llaves anidadas). */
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

function parseTokens(body: string): Tokens {
  const out: Tokens = {};
  const clean = body.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

/** Luminancia relativa WCAG 2.x de un #rrggbb (o #rgb). */
function luminance(hex: string): number {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`color no soportado: ${hex}`);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const light = parseTokens(blockAfter(css, ':root {'));
const darkAttr = parseTokens(blockAfter(css, ":root[data-theme='dark']"));
const darkMedia = parseTokens(
  blockAfter(blockAfter(css, '@media (prefers-color-scheme: dark)'), ":root:not([data-theme='light'])"),
);

describe('helper de contraste', () => {
  it('negro sobre blanco es 21:1 y es simetrico', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#fff', '#000')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#777777')).toBe(1);
  });
  it('falla con colores que no son hex (rgb(), nombres, vacio)', () => {
    expect(() => contrast('rgb(0 0 0)', '#fff')).toThrow(/no soportado/);
    expect(() => contrast('red', '#fff')).toThrow(/no soportado/);
    expect(() => luminance('')).toThrow(/no soportado/);
  });
  it('blockAfter falla si el selector no existe', () => {
    expect(() => blockAfter(css, '.no-existe')).toThrow(/no encontrado/);
  });
  it('blockAfter falla si el bloque no se cierra', () => {
    expect(() => blockAfter('.a { --x: 1;', '.a')).toThrow(/sin cerrar/);
  });
});

describe('tokens.css: bloques', () => {
  it('los dos bloques oscuros son identicos', () => {
    expect(Object.keys(darkAttr).length).toBeGreaterThan(20);
    expect(darkMedia).toEqual(darkAttr);
  });
  it('claro y oscuro declaran el mismo conjunto de tokens', () => {
    expect(Object.keys(darkAttr).sort()).toEqual(Object.keys(light).sort());
  });
  it('incluye los tokens de marcador, tinta y estados', () => {
    for (const k of ['--mark', '--mark-soft', '--on-mark', '--ink', '--danger', '--warn', '--oss', '--wip', '--closed']) {
      expect(light[k], k).toBeDefined();
    }
  });
  it('rediseno A «Editorial monocromo»: papel frio y un solo acento azul', () => {
    expect(light['--bg']).toBe('#f0f2f2');
    expect(light['--text']).toBe('#0b0c0e');
    expect(light['--accent']).toBe('#0027ff');
    // En oscuro, el mismo azul aclarado (el del bloque en tinta del boceto).
    expect(darkAttr['--accent']).toBe('#8fa2ff');
    expect(darkAttr['--accent']).toBe(light['--accent-on-ink']);
  });
  it('el bloque en tinta es igual en ambos temas', () => {
    for (const k of ['--ink', '--on-ink', '--on-ink-muted', '--accent-on-ink', '--ink-line']) {
      expect(darkAttr[k], k).toBe(light[k]);
    }
  });
});

const themes: [string, Tokens][] = [
  ['claro', light],
  ['oscuro', darkAttr],
];

describe.each(themes)('contraste WCAG (%s)', (_name, t) => {
  const aa: [string, string][] = [
    ['--text', '--bg'],
    ['--text', '--bg-card'],
    ['--text', '--bg-soft'],
    ['--text-title', '--bg'],
    ['--text-title', '--bg-soft'],
    ['--text-muted', '--bg'],
    ['--text-muted', '--bg-soft'],
    ['--text-faint', '--bg'],
    ['--text-faint', '--bg-soft'],
    ['--accent', '--bg'],
    ['--accent', '--bg-card'],
    ['--accent', '--bg-soft'],
    // Filas tipograficas con hover/foco: texto --on-accent sobre --accent.
    ['--on-accent', '--accent'],
    ['--on-accent', '--accent-hover'],
    // Texto seleccionado y opcion activa de la paleta.
    ['--text', '--selection'],
    ['--text-title', '--accent-soft'],
    ['--accent', '--accent-soft'],
    ['--accent-hover', '--bg'],
    ['--accent-hover', '--bg-soft'],
    // Estados (errores, avisos, etiquetas de proyecto).
    ['--danger', '--bg'],
    ['--danger', '--bg-soft'],
    ['--warn', '--bg'],
    ['--warn', '--bg-soft'],
    ['--oss', '--bg'],
    ['--oss', '--bg-soft'],
    ['--wip', '--bg'],
    ['--wip', '--bg-soft'],
    ['--closed', '--bg'],
    ['--closed', '--bg-soft'],
    // Cian de etiquetas: tambien sobre el fondo suave (antes 4,35:1).
    ['--cyan', '--bg'],
    ['--cyan', '--bg-soft'],
    // Marcador (tinta invertida) sobre su fondo suave.
    ['--text', '--mark-soft'],
    // Bloque en tinta (trayectoria): texto, gris y acento sobre --ink.
    ['--on-ink', '--ink'],
    ['--on-ink-muted', '--ink'],
    ['--on-ink-soft', '--ink'],
    ['--accent-on-ink', '--ink'],
  ];
  it.each(aa)('%s sobre %s >= 4.5:1', (fg, bg) => {
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it('--on-mark sobre --mark >= 7:1', () => {
    expect(contrast(t['--on-mark'], t['--mark'])).toBeGreaterThanOrEqual(7);
  });

  // WCAG 1.4.11: el borde de inputs/select/textarea y de .palette-input.
  it.each(['--bg', '--bg-soft'])('--ink-edge sobre %s >= 3:1', (bg) => {
    expect(contrast(t['--ink-edge'], t[bg])).toBeGreaterThanOrEqual(3);
  });
  it.each(['--bg', '--bg-card'])('--control-border sobre %s >= 3:1', (bg) => {
    expect(contrast(t['--control-border'], t[bg])).toBeGreaterThanOrEqual(3);
  });

  // El indicador de foco es el outline --text de 3 px (global.css :focus-visible).
  it.each(['--bg', '--bg-card'])('anillo de foco (--text) sobre %s >= 3:1', (bg) => {
    expect(contrast(t['--text'], t[bg])).toBeGreaterThanOrEqual(3);
  });

  // Sobre las bandas .bg-ink el anillo pasa a --on-ink (global.css): con --text
  // en claro seria #12161c sobre #12161c (1:1).
  it('anillo de foco (--on-ink) sobre --ink >= 3:1', () => {
    expect(contrast(t['--on-ink'], t['--ink'])).toBeGreaterThanOrEqual(3);
  });
});

describe('global.css: foco sobre tinta', () => {
  const global = readFileSync(join(process.cwd(), 'src/styles/global.css'), 'utf8');
  it('.bg-ink cambia el color del anillo a --on-ink', () => {
    expect(global).toMatch(/\.bg-ink :focus-visible\s*\{\s*outline-color:\s*var\(--on-ink\);/);
  });
});
