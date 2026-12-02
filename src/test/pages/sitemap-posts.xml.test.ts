import { describe, it, expect } from 'vitest';
import type { APIContext } from 'astro';
import { GET } from '../../pages/sitemap-posts.xml';
import updatedAt from '../../data/snapshot/updated_at.json';

// lastmod debe salir de updated_at.json, no de una fecha fija ni de la de build.
describe('GET /sitemap-posts.xml', () => {
  it('usa updated_at.json como lastmod de cada post', async () => {
    const body = await (await GET({} as APIContext)).text();
    const entries = Object.entries(updatedAt as Record<string, string>);
    expect(entries.length).toBeGreaterThan(0);
    let checked = 0;
    for (const [key, ts] of entries) {
      const [lang, slug] = key.split('/');
      const prefix = lang === 'es' ? '' : `/${lang}`;
      const loc = `<loc>https://eduolihez.com${prefix}/blog/post/${slug}/</loc>`;
      const start = body.indexOf(loc);
      if (start < 0) continue; // dato sin post publicado
      const end = body.indexOf('</url>', start);
      expect(body.slice(start, end)).toContain(`<lastmod>${ts.slice(0, 10)}</lastmod>`);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('el lastmod es una fecha ISO 8601 (YYYY-MM-DD)', async () => {
    const body = await (await GET({} as APIContext)).text();
    const dates = [...body.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
    expect(dates.length).toBeGreaterThan(0);
    for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
