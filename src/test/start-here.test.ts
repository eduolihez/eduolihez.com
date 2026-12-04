import { describe, it, expect } from 'vitest';
import { START_HERE, startHere } from '../config';
import es from '../data/snapshot/posts.es.json';
import en from '../data/snapshot/posts.en.json';
import ca from '../data/snapshot/posts.ca.json';

const SNAP = { es, en, ca } as const;
const latest = (list: readonly { slug: string; published_at: string }[]) =>
  [...list].sort((a, b) => (a.published_at < b.published_at ? 1 : -1))[0].slug;

describe('START_HERE (lecturas guia de la portada)', () => {
  it('cada slug elegido existe en el snapshot de su idioma', () => {
    for (const lang of ['es', 'en', 'ca'] as const) {
      const slugs = SNAP[lang].map((p) => p.slug);
      for (const s of START_HERE[lang]) expect(slugs, `${lang}: ${s}`).toContain(s);
    }
  });

  it('ES usa las tres de Search Console, en ese orden', () => {
    expect(startHere(START_HERE.es, es, latest(es)).map((p) => p.slug)).toEqual([
      'certificaciones-para-empezar-como-analista-soc',
      'he-hecho-clic-en-un-phishing-que-hacer-ahora',
      'kql-para-analistas-soc-consultas-base-defender',
    ]);
  });

  it('CA tiene sus tres equivalentes', () => {
    expect(startHere(START_HERE.ca, ca, latest(ca)).map((p) => p.slug)).toEqual([...START_HERE.ca]);
  });

  it('EN completa con las mas recientes sin repetir «Lo ultimo»', () => {
    const got = startHere(START_HERE.en, en, latest(en));
    expect(got).toHaveLength(3);
    expect(got[0].slug).toBe('kql-for-soc-analysts-base-queries-in-defender');
    expect(got.map((p) => p.slug)).not.toContain(latest(en));
    expect(new Set(got.map((p) => p.slug)).size).toBe(3);
  });

  it('ignora slugs inexistentes o repetidos y no pasa de n', () => {
    const posts = [
      { slug: 'a', published_at: '2026-01-03 00:00:00' },
      { slug: 'b', published_at: '2026-01-02 00:00:00' },
      { slug: 'c', published_at: '2026-01-01 00:00:00' },
    ];
    expect(startHere(['x', 'c', 'c'], posts, 'a').map((p) => p.slug)).toEqual(['c', 'b']);
    expect(startHere(['c', 'b', 'a'], posts, undefined, 2).map((p) => p.slug)).toEqual(['c', 'b']);
    expect(startHere([], [], 'a')).toEqual([]);
  });
});
