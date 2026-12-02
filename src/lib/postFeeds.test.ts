import { describe, expect, it } from 'vitest';
import { buildLlmsBlog, buildPostsSitemap, postUrl, toPlainText } from './postFeeds';
import type { PostDetail } from './posts';

const base = { cover_url: null, category: null, read_minutes: 3, tags: ['a', 'b'], summary: 'Resumen' };
const posts: PostDetail[] = [
  { ...base, id: 1, title: 'ES uno', slug: 'a-b', lang: 'es', published_at: '2026-01-02 09:00:00', updated_at: '2026-02-03 10:00:00', content: '<p>Hola &amp; adios</p><script>x()</script><ul><li>uno</li></ul>' },
  { ...base, id: 2, title: 'CA uno', slug: 'a-b-ca', lang: 'ca', published_at: '2026-01-02 09:00:00', updated_at: '2026-01-05 10:00:00', content: '<p>Hola</p>' },
];

describe('postFeeds', () => {
  it('postUrl por idioma', () => {
    expect(postUrl('es', 'x y')).toBe('https://eduolihez.com/blog/post/x%20y/');
    expect(postUrl('ca', 'x')).toBe('https://eduolihez.com/ca/blog/post/x/');
    expect(postUrl('en', 'x')).toBe('https://eduolihez.com/en/blog/post/x/');
  });
  it('toPlainText quita scripts, etiquetas y entidades', () => {
    expect(toPlainText(posts[0]!.content)).toBe('Hola & adios\n- uno');
  });
  it('sitemap: lastmod, orden y XML valido', () => {
    const xml = buildPostsSitemap(posts);
    expect(xml.startsWith('<?xml')).toBe(true);
    expect(xml.indexOf('/blog/post/a-b/')).toBeLessThan(xml.indexOf('/ca/blog/post/a-b-ca/'));
    expect(xml).toContain('<lastmod>2026-02-03</lastmod>');
    expect((xml.match(/<url>/g) ?? []).length).toBe(2);
  });
  it('sitemap: trio es/ca/en con hreflang reciprocos, sin es-ES/ca-ES y con x-default', () => {
    const es = 'kql-para-analistas-soc-consultas-base-defender';
    const ca = 'kql-per-a-analistes-soc-consultes-base-a-defender';
    const en = 'kql-for-soc-analysts-base-queries-in-defender';
    const mk = (id: number, slug: string, lang: string) => ({ ...base, id, title: slug, slug, lang, published_at: '2026-01-02 09:00:00', updated_at: '2026-01-02 09:00:00', content: '' }) as PostDetail;
    const xml = buildPostsSitemap([mk(1, es, 'es'), mk(2, ca, 'ca'), mk(3, en, 'en')]);
    const urls = { es: postUrl('es', es), ca: postUrl('ca', ca), en: postUrl('en', en) };
    const blocks = xml.split('<url>').slice(1);
    expect(blocks).toHaveLength(3);
    for (const [lang, loc] of Object.entries(urls)) {
      const b = blocks.find((x) => x.includes(`<loc>${loc}</loc>`))!;
      expect(b, lang).toBeTruthy();
      for (const [l, u] of Object.entries(urls)) expect(b).toContain(`hreflang="${l}" href="${u}"`);
      expect(b).toContain(`hreflang="x-default" href="${urls.es}"`);
      expect(b).not.toMatch(/hreflang="(es|ca)-ES"/);
    }
  });
  it('sitemap: sin version ES publicada no se declara hreflang', () => {
    // Slug CA que SI esta en el mapa, pero su ES no esta publicado.
    const ca = 'kql-per-a-analistes-soc-consultes-base-a-defender';
    const xml = buildPostsSitemap([{ ...posts[1]!, slug: ca }]);
    expect(xml).not.toContain('hreflang');
  });
  it('llms-blog: cabecera, URL canonica y texto', () => {
    const t = buildLlmsBlog(posts, '2026-12-01');
    expect(t).toContain('Articulos publicados: 2');
    expect(t).toContain('URL: https://eduolihez.com/blog/post/a-b/');
    expect(t).toContain('Idioma: catalan');
    expect(t).toContain('Temas: a, b');
  });
});
