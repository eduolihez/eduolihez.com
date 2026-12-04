import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { CASES_PATHS } from '../../config';

// Las 301 salen de public/_redirects (Workers Assets), igual que el resto.
const rules = readFileSync(join(process.cwd(), 'public/_redirects'), 'utf8')
  .split('\n')
  .filter((l) => l.trim() && !l.startsWith('#'))
  .map((l) => l.trim().split(/\s+/));
const dest = (src: string) => rules.find((r) => r[0] === src);

const MOVES: [string, string][] = [
  ['/evidencias', CASES_PATHS.es],
  ['/en/evidence', CASES_PATHS.en],
  ['/ca/evidencies', CASES_PATHS.ca],
];

describe('301 de evidencias a casos', () => {
  it.each(MOVES)('%s y %s/ -> destino en 301 (un solo salto, idioma conservado)', (old, to) => {
    expect(dest(old)).toEqual([old, to, '301']);
    expect(dest(`${old}/`)).toEqual([`${old}/`, to, '301']);
  });

  it('el destino es una pagina real y no tiene regla de salida (sin bucle)', () => {
    for (const [, to] of MOVES) {
      const page = join(process.cwd(), 'src/pages', to.replace(/\/$/, ''));
      expect(existsSync(`${page}.astro`), to).toBe(true);
      expect(dest(to), to).toBeUndefined();
    }
  });

  it('las rutas nuevas sin barra suben a la version con barra', () => {
    for (const [, to] of MOVES) {
      const bare = to.replace(/\/$/, '');
      expect(dest(bare)).toEqual([bare, to, '301']);
    }
  });

  it('las rutas viejas ya no son paginas', () => {
    for (const f of ['evidencias', 'en/evidence', 'ca/evidencies']) {
      expect(existsSync(join(process.cwd(), 'src/pages', `${f}.astro`))).toBe(false);
    }
  });
});
