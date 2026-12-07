import { it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { describeDist, distPath } from '../dist';
import posts from '../../data/snapshot/posts.en.json';

// Depende de dist/ (como hreflangCheck): sin build se salta en local y falla en CI.
describeDist('dist/en/blog/index.html sin JS', () => {
  const file = distPath('en/blog/index.html');
  const html = existsSync(file) ? readFileSync(file, 'utf8') : '';

  it('contiene un enlace a cada post EN en el HTML estatico', () => {
    expect(posts.length).toBeGreaterThan(0);
    for (const p of posts) expect(html).toContain(`href="/en/blog/post/${p.slug}/"`);
  });

  it('muestra titulo, fecha y extracto de cada post', () => {
    // El HTML escapa &, <, > y las comillas: se compara con el texto ya escapado.
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    for (const p of posts) {
      expect(html).toContain(esc(p.title));
      expect(html).toContain(esc(p.summary.slice(0, 40)));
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
