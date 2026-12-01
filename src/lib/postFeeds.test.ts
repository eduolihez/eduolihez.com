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
  it('llms-blog: cabecera, URL canonica y texto', () => {
    const t = buildLlmsBlog(posts, '2026-12-01');
    expect(t).toContain('Articulos publicados: 2');
    expect(t).toContain('URL: https://eduolihez.com/blog/post/a-b/');
    expect(t).toContain('Idioma: catalan');
    expect(t).toContain('Temas: a, b');
  });
});
