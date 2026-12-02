import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GET } from '../../pages/sitemap.xml';
import type { APIContext } from 'astro';

const read = (p: string) => readFileSync(resolve(process.cwd(), p), 'utf-8');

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
    const body = await GET({} as APIContext).text();
    expect(body).not.toContain('/projects/phishlab');
  });
});
