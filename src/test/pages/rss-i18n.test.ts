import { it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { describeDist, distPath } from '../dist';
import postsEs from '../../data/snapshot/posts.es.json';
import postsCa from '../../data/snapshot/posts.ca.json';
import postsEn from '../../data/snapshot/posts.en.json';

// Depende de dist/: sin build se salta en local y falla en CI (como blog-index-en).
describeDist('RSS por idioma en dist/', () => {
  const read = (p: string) => (existsSync(distPath(p)) ? readFileSync(distPath(p), 'utf8') : '');
  const feeds = [
    { lang: 'es', file: 'blog/rss.xml', prefix: '', posts: postsEs },
    { lang: 'ca', file: 'ca/blog/rss.xml', prefix: '/ca', posts: postsCa },
    { lang: 'en', file: 'en/blog/rss.xml', prefix: '/en', posts: postsEn },
  ];

  for (const f of feeds) {
    it(`${f.file} tiene un item por post ${f.lang} con URLs de su idioma`, () => {
      const xml = read(f.file);
      expect(xml).toContain(`<language>${f.lang}</language>`);
      expect(xml.match(/<item>/g)?.length).toBe(f.posts.length);
      for (const p of f.posts) expect(xml).toContain(`/${f.prefix ? f.prefix.slice(1) + '/' : ''}blog/post/${p.slug}/</link>`);
    });
  }

  it('el índice de cada idioma enlaza su propio feed', () => {
    expect(read('ca/blog/index.html')).toContain('href="/ca/blog/rss.xml"');
    expect(read('en/blog/index.html')).toContain('href="/en/blog/rss.xml"');
    expect(read('blog/index.html')).toContain('href="/blog/rss.xml"');
  });
});
