import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Utilidades de los tests que leen el build (dist/). La ruta se resuelve desde
 * este fichero, no desde el cwd, para que no se salten en silencio si vitest se
 * lanza desde otra carpeta.
 */
// (con path en vez de `new URL`: en el entorno jsdom `URL` no es el de Node)
export const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '../../dist');
export const hasDist = existsSync(join(DIST, 'index.html'));

/** Ruta absoluta dentro de dist/ a partir de una ruta relativa (`en/index.html`). */
export const distPath = (rel: string): string => join(DIST, rel);

/**
 * `describe` que depende de dist/: sin build se salta en local y FALLA en CI
 * (process.env.CI), para que un CI sin `npm run build` previo no pase en falso.
 */
export function describeDist(name: string, fn: () => void): void {
  if (hasDist) describe(name, fn);
  else if (process.env.CI) {
    describe(name, () => {
      it('dist/ debe existir en CI (ejecuta npm run build antes)', () => {
        expect(hasDist).toBe(true);
      });
    });
  } else describe.skip(name, fn);
}
