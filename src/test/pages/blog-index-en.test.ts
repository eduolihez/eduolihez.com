import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import posts from '../../data/snapshot/posts.en.json';

// Depende de dist/ (como hreflangCheck): se salta si no hay build previo.
describe.skipIf(!existsSync('dist/en/blog/index.html'))('dist/en/blog/index.html sin JS', () => {
  const html = existsSync('dist/en/blog/index.html') ? readFileSync('dist/en/blog/index.html', 'utf8') : '';

  it('contiene un enlace a cada post EN en el HTML estatico', () => {
    expect(posts.length).toBeGreaterThan(0);
    for (const p of posts) expect(html).toContain(`href="/en/blog/post/${p.slug}/"`);
  });

  it('muestra titulo, fecha y extracto de cada post', () => {
    for (const p of posts) {
      expect(html).toContain(p.title);
      expect(html).toContain(p.summary.slice(0, 40));
    }
    expect(html).toContain('<time datetime=');
  });

  it('no es noindex y declara el grafo Blog una sola vez', () => {
    expect(html).not.toMatch(/name="robots"[^>]*noindex/);
    expect(html.match(/"@type":"Blog"/g)?.length).toBe(1);
  });

  it('mantiene hreflang es/en/ca', () => {
    for (const u of ['/blog/', '/en/blog/', '/ca/blog/'])
      expect(html).toContain(`hreflang="${u === '/blog/' ? 'es' : u === '/ca/blog/' ? 'ca' : 'en'}" href="https://eduolihez.com${u}"`);
  });
});
