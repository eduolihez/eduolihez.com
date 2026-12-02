import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { checkReciprocity, extractHreflang, loadDist, type HreflangMap } from './hreflangCheck';
import { SITE } from '../config';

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

describe('dist/ construido', () => {
  // Solo corre si hay build previo (`npm run build`): comprueba TODAS las paginas.
  it.skipIf(!existsSync('dist/index.html'))('todo hreflang de dist/ es recíproco', () => {
    const pages = loadDist('dist', SITE.domain);
    expect(pages.size).toBeGreaterThan(0);
    expect(checkReciprocity(pages)).toEqual([]);
  });
});
