import { describe, it, expect } from 'vitest';
import { checkReciprocity, conflictingLangs, extractHreflang, extractHreflangList, loadDist, type HreflangMap } from './hreflangCheck';
import { SITE } from '../config';
import { DIST, describeDist } from '../test/dist';

const A = 'https://x.test/a/';
const B = 'https://x.test/en/a/';
const m = (o: Record<string, string>) => new Map(Object.entries(o));

describe('extractHreflang', () => {
  it('lee rel=alternate con hreflang e ignora el resto', () => {
    const html = `<link rel="alternate" hreflang="es" href="${A}"><link rel="canonical" href="${A}">
      <link rel="alternate" type="application/rss+xml" href="/feed"><link href='${B}' hreflang='en' rel='alternate'>`;
    expect(extractHreflang(html)).toEqual(m({ es: A, en: B }));
  });
});

describe('extractHreflangList / conflictingLangs', () => {
  const html = `<link rel="alternate" hreflang="en" href="${A}"><link rel="alternate" hreflang="en" href="${B}"><link rel="alternate" hreflang="es" href="${A}"><link rel="alternate" hreflang="es" href="${A}">`;
  it('acumula en lista sin colapsar los repetidos (el Map los ocultaba)', () => {
    expect(extractHreflangList(html)).toHaveLength(4);
    expect(extractHreflang(html).get('en')).toBe(B);
  });
  it('marca el idioma repetido con URLs distintas, no el repetido con la misma URL', () => {
    expect(conflictingLangs(extractHreflangList(html))).toEqual([`en (${A}, ${B})`]);
    expect(conflictingLangs([['es', A], ['en', B]])).toEqual([]);
  });
});

describe('checkReciprocity', () => {
  it('acepta un par recíproco que se lista a si mismo', () => {
    const pages: HreflangMap = new Map([
      [A, m({ es: A, en: B, 'x-default': A })],
      [B, m({ es: A, en: B, 'x-default': A })],
    ]);
    expect(checkReciprocity(pages)).toEqual([]);
  });

  it('detecta un alterno que no apunta de vuelta, que no existe, sin autoreferencia y duplicados', () => {
    const pages: HreflangMap = new Map([
      [A, m({ es: A, en: B, ca: 'https://x.test/ca/a/' })],
      [B, m({ en: B })],
      ['https://x.test/c/', m({ es: 'https://x.test/c/', 'es-ES': 'https://x.test/c/' })],
      ['https://x.test/d/', m({ en: B })],
    ]);
    const p = checkReciprocity(pages).join('\n');
    expect(p).toContain(`${A}: apunta a ${B} pero este no apunta de vuelta`);
    expect(p).toContain('que no declara hreflang o no existe');
    expect(p).toContain('https://x.test/d/: no se lista a si misma');
    expect(p).toContain('duplicado');
  });
});

describeDist('dist/ construido', () => {
  // Solo corre con build previo (`npm run build`): comprueba TODAS las paginas.
  it('todo hreflang de dist/ es recíproco', () => {
    const problems: string[] = [];
    const pages = loadDist(DIST, SITE.domain, problems);
    expect(pages.size).toBeGreaterThan(0);
    expect(problems).toEqual([]);
    expect(checkReciprocity(pages)).toEqual([]);
  });
});
