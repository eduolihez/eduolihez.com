import { describe, it, expect } from 'vitest';
import { POST_TRANSLATIONS_CA, POST_TRANSLATIONS_EN, caSlugFor, esSlugFor, postAlternates, postGroup } from './postTranslations';

describe('POST_TRANSLATIONS_CA', () => {
  it('no repite slugs catalanes (la relacion es 1 a 1)', () => {
    const ca = Object.values(POST_TRANSLATIONS_CA);
    expect(new Set(ca).size).toBe(ca.length);
  });

  it('usa slugs validos para una URL (minusculas, digitos y guiones)', () => {
    for (const [es, ca] of Object.entries(POST_TRANSLATIONS_CA)) {
      expect(es).toMatch(/^[a-z0-9-]+$/);
      expect(ca).toMatch(/^[a-z0-9-]+$/);
    }
  });
});

describe('caSlugFor / esSlugFor', () => {
  it('traduce en los dos sentidos', () => {
    const [es, ca] = Object.entries(POST_TRANSLATIONS_CA)[0];
    expect(caSlugFor(es)).toBe(ca);
    expect(esSlugFor(ca)).toBe(es);
  });

  it('devuelve undefined si el articulo no tiene traduccion', () => {
    expect(caSlugFor('no-existe')).toBeUndefined();
    expect(esSlugFor('no-existe')).toBeUndefined();
  });
});

describe('postAlternates', () => {
  const es = 'joiner-mover-leaver-cuentas-huerfanas';
  const ca = 'joiner-mover-leaver-comptes-orfes';

  it('desde el articulo ES declara es y ca cuando la version catalana esta publicada', () => {
    expect(postAlternates('es', es, new Set([ca]))).toEqual({
      es: `/blog/post/${es}/`,
      ca: `/ca/blog/post/${ca}/`,
    });
  });

  it('NO declara alternos si la version catalana todavia no esta publicada', () => {
    expect(postAlternates('es', es, new Set())).toBeUndefined();
  });

  it('desde el articulo CA declara es y ca', () => {
    expect(postAlternates('ca', ca, new Set([ca]))).toEqual({
      es: `/blog/post/${es}/`,
      ca: `/ca/blog/post/${ca}/`,
    });
  });

  it('no declara alternos para un articulo sin traduccion', () => {
    expect(postAlternates('es', 'sin-traduccion', new Set([ca]))).toBeUndefined();
    expect(postAlternates('ca', 'sense-traduccio', new Set([ca]))).toBeUndefined();
  });
});

describe('POST_TRANSLATIONS_EN y alternos en ingles', () => {
  const es = 'kql-para-analistas-soc-consultas-base-defender';
  const ca = 'kql-per-a-analistes-soc-consultes-base-a-defender';
  const en = 'kql-for-soc-analysts-base-queries-in-defender';
  const set = (s: string) => new Set([s]);

  it('el mapa EN es 1 a 1 y cada clave tiene par catalan', () => {
    const vals = Object.values(POST_TRANSLATIONS_EN);
    expect(new Set(vals).size).toBe(vals.length);
    for (const k of Object.keys(POST_TRANSLATIONS_EN)) expect(POST_TRANSLATIONS_CA[k]).toBeDefined();
  });

  it('los 3 articulos nuevos (KQL, eventos Windows, IA en el SOC) tienen par es-ca', () => {
    expect(caSlugFor(es)).toBe(ca);
    expect(caSlugFor('eventos-de-windows-para-triaje-soc-4624-4625-4688')).toBeDefined();
    expect(caSlugFor('ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano')).toBeDefined();
  });

  it('es, ca y en obtienen EXACTAMENTE el mismo conjunto de alternos (reciprocidad)', () => {
    const a = postAlternates('es', es, set(ca), set(en));
    expect(a).toEqual({
      es: `/blog/post/${es}/`,
      ca: `/ca/blog/post/${ca}/`,
      en: `/en/blog/post/${en}/`,
    });
    expect(postAlternates('ca', ca, set(ca), set(en))).toEqual(a);
    expect(postAlternates('en', en, set(ca), set(en))).toEqual(a);
  });

  it('omite el idioma no publicado en los tres lados a la vez', () => {
    const a = postAlternates('es', es, set(ca), new Set());
    expect(a).toEqual({ es: `/blog/post/${es}/`, ca: `/ca/blog/post/${ca}/` });
    expect(postAlternates('ca', ca, set(ca), new Set())).toEqual(a);
    const b = postAlternates('es', es, new Set(), set(en));
    expect(b).toEqual({ es: `/blog/post/${es}/`, en: `/en/blog/post/${en}/` });
    expect(postAlternates('en', en, new Set(), set(en))).toEqual(b);
  });

  it('no declara hreflang si el slug ES no esta publicado (ni desde CA ni desde EN)', () => {
    const none = new Set<string>();
    expect(postAlternates('ca', ca, set(ca), set(en), none)).toBeUndefined();
    expect(postAlternates('en', en, set(ca), set(en), none)).toBeUndefined();
    expect(postAlternates('es', es, set(ca), set(en), none)).toBeUndefined();
    expect(postGroup('ca', ca, { es: none, ca: set(ca) })).toBeUndefined();
    expect(postGroup('ca', ca, { es: set(es), ca: set(ca) })).toEqual({ es, ca });
  });

  it('un articulo EN sin mapa no declara alternos', () => {
    expect(postAlternates('en', 'no-existe', set(ca), set(en))).toBeUndefined();
  });
});
