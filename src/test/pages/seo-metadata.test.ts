import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GET } from '../../pages/sitemap.xml';
import type { APIContext } from 'astro';

// Raiz del repo desde este fichero (no desde el cwd). `path`, no `new URL`: en jsdom URL no es el de Node.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf-8');

describe('titulos del indice del blog', () => {
  it.each(['src/pages/blog/index.astro', 'src/pages/ca/blog/index.astro'])('%s tiene el title <= 60 caracteres', (f) => {
    const m = read(f).match(/^const title = '([^']+)';/m);
    expect(m).not.toBeNull();
    expect(m![1]!.length).toBeLessThanOrEqual(60);
  });
});

describe('PhishLab noindex', () => {
  it('la pagina lleva robots noindex, follow', () => {
    const html = read('public/projects/phishlab/index.html');
    expect(html).toContain('<meta name="robots" content="noindex, follow">');
    expect(html).not.toContain('content="index, follow"');
  });

  it('no esta en sitemap.xml', async () => {
    const body = await (await GET({} as APIContext)).text();
    expect(body).not.toContain('/projects/phishlab');
  });
});
