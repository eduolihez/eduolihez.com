import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  SITE,
  cases,
  casesByKind,
  featuredCases,
  caseHref,
  caseCounts,
  certCase,
  experienceCase,
  projectCase,
  CASE_KINDS,
  type Case,
} from '../config';
import { experiences } from '../data/experience';
import certifications from '../../public/data/certifications.json';
import projects from '../../public/data/projects.es.json';
import posts from '../data/snapshot/posts.es.json';

const LANGS = ['es', 'en', 'ca'] as const;
const fileExists = (p: string) => existsSync(join(process.cwd(), 'public', decodeURIComponent(p)));

describe('cases (datos reales)', () => {
  it('ids unicos y en kebab-case, sin patron E-nn', () => {
    const ids = cases.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id, id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(id, id).not.toMatch(/E-\d\d/i);
    }
  });

  it('cubre los 16 casos (puestos, certificaciones, proyectos y premio)', () => {
    expect(cases).toHaveLength(16);
  });

  it('cada caso tiene tipo valido y al menos una fuente real (https o fichero de public)', () => {
    for (const c of cases) {
      expect(CASE_KINDS, c.id).toContain(c.kind);
      expect(c.sources.length, c.id).toBeGreaterThanOrEqual(1);
      for (const s of c.sources) {
        const ok = s.href.startsWith('https://') || (s.href.startsWith('/') && fileExists(s.href));
        expect(ok, `${c.id}: ${s.href}`).toBe(true);
        for (const l of LANGS) expect((s.label[l] ?? s.label.es).trim(), `${c.id} label ${l}`).not.toBe('');
      }
    }
  });

  it('titulo, alcance y resultado no vacios en es/en/ca; ca igual a es solo si esta declarado', () => {
    for (const c of cases) {
      for (const f of ['title', 'scope', 'result'] as const) {
        for (const l of LANGS) expect(c[f][l]?.trim(), `${c.id}.${f}.${l}`).toBeTruthy();
        if (c[f].ca === c[f].es && f !== 'title') {
          expect(c.caFromEs, `${c.id}.${f}: ca igual a es sin declarar caFromEs`).toBe(true);
        }
      }
    }
  });

  it('proyectos: el resumen en catalan esta traducido (no es el castellano) y ninguno queda con caFromEs', () => {
    const SAME_OK: string[] = []; // ids de casos cuyo resumen coincide por ser solo nombres propios
    for (const c of cases.filter((x) => x.kind === 'project')) {
      if (SAME_OK.includes(c.id)) continue;
      expect(c.scope.ca, `${c.id}: resumen ca igual a es`).not.toBe(c.scope.es);
      expect(c.caFromEs, c.id).toBeUndefined();
    }
  });

  it('ningun texto lleva raya (—) ni E-nn', () => {
    for (const c of cases) {
      const all = JSON.stringify([c.title, c.scope, c.result, c.sources.map((s) => s.label)]);
      expect(all, c.id).not.toContain('—');
      expect(all, c.id).not.toMatch(/E-\d\d/);
    }
  });

  it('los puestos salen de experience.ts (empresa, rol y ano)', () => {
    const exp = casesByKind('experience');
    expect(exp).toHaveLength(3);
    exp.forEach((c, i) => {
      expect(c.issuer).toBe(experiences[i].company);
      expect(c.title.es).toBe(`${experiences[i].role.es} · ${experiences[i].company}`);
      expect(String(c.year)).toContain(experiences[i].startDateISO.slice(0, 4));
    });
  });

  it('las certificaciones salen de certifications.json tal cual', () => {
    for (const c of casesByKind('certification')) {
      const j = certifications.find((x) => x.credential_url === c.sources[0].href)!;
      expect(j, c.id).toBeDefined();
      expect([c.title.es, c.issuer, c.year]).toEqual([j.name, j.issuer, j.issue_date]);
    }
  });

  it('los proyectos y el premio salen de projects.es.json con su repositorio', () => {
    for (const c of [...casesByKind('project'), ...casesByKind('award')]) {
      const p = projects.find((x) => x.repo_url === c.sources[0].href)!;
      expect(p, c.id).toBeDefined();
      expect(c.title.es).toBe(p.title);
      expect(c.scope.es).toBe(p.summary);
      if (c.kind === 'project') expect(c.year).toBeUndefined();
    }
    const [award] = casesByKind('award');
    expect(award.year).toBe(SITE.awards[0].year);
  });
});

describe('helpers', () => {
  it('casesByKind y featuredCases filtran', () => {
    expect(CASE_KINDS.flatMap((k) => casesByKind(k))).toHaveLength(cases.length);
    expect(featuredCases().length).toBeGreaterThan(0);
    expect(featuredCases().every((c) => c.featured)).toBe(true);
    const list: Case[] = [{ ...cases[0], featured: false }];
    expect(featuredCases(list)).toEqual([]);
    expect(casesByKind('award', list)).toEqual([]);
  });

  it('caseHref apunta a la ficha del indice por idioma', () => {
    expect(caseHref('kev-digest', 'es')).toBe('/casos/#kev-digest');
    expect(caseHref('kev-digest', 'en')).toBe('/en/cases/#kev-digest');
    expect(caseHref('kev-digest', 'ca')).toBe('/ca/casos/#kev-digest');
  });

  it('caseCounts son cifras calculadas de los datos', () => {
    const now = new Date('2099-01-01T00:00:00Z');
    expect(caseCounts(now)).toEqual({
      certifications: certifications.length,
      projects: projects.filter((p) => p.repo_url).length,
      posts: posts.length,
    });
    expect(caseCounts(new Date('2000-01-01T00:00:00Z')).posts).toBe(0);
  });
});

describe('builders con datos sinteticos', () => {
  const L = { es: 'x', en: 'x', ca: 'x' };
  const cert = { id: 1, name: 'N', issuer: 'I', issue_date: '2026', credential_url: 'https://a.b/c', logo_url: null, category: 'Cat' };
  const proj = { id: 1, title: 'P', summary: 'sum', repo_url: 'https://github.com/x/p', demo_url: null, stack: ['A'] } as never;

  it('experienceCase y projectCase lanzan si falta el dato', () => {
    expect(() => experienceCase('x', 99, L, L)).toThrow(/falta el puesto/);
    expect(() => projectCase('x', 9999, L)).toThrow(/falta la id/);
    expect(() => projectCase('x', 1, L, {}, { es: [{ ...(proj as object), repo_url: null } as never], en: [], ca: [] })).toThrow(/no tiene repositorio/);
    expect(() => certCase('x', 9999)).toThrow(/falta la id/);
  });

  it('certCase sin issue_date no inventa ano y usa fichero si no es https', () => {
    const c = certCase('x', 1, {}, [{ ...cert, issue_date: '', credential_url: '/certificaciones/a.pdf' }] as never);
    expect(c.year).toBeUndefined();
    expect(c.sources[0].kind).toBe('file');
    expect(c.result.es).not.toMatch(/\d{4}/);
  });

  it('certCase: «verificable» solo con insignia concreta, no con el perfil de Credly', () => {
    const badge = certCase('x', 1, {}, [{ ...cert, credential_url: 'https://www.credly.com/badges/0b1c2d3e-0000-4000-8000-000000000000' }] as never);
    expect(badge.sources[0].label.es).toMatch(/verificable/i);
    expect(badge.result.es).toMatch(/verificable/);
    const profile = certCase('x', 1, {}, [{ ...cert, credential_url: 'https://www.credly.com/users/eduardo-olivares' }] as never);
    expect(profile.sources[0].label).toEqual({ es: 'Ver perfil en Credly', en: 'View Credly profile', ca: 'Veure el perfil de Credly' });
    expect(JSON.stringify(profile)).not.toMatch(/verificable|verifiable/i);
    const none = certCase('x', 1, {}, [{ ...cert, credential_url: '' }] as never);
    expect(JSON.stringify(none)).not.toMatch(/verificable|verifiable/i);
  });

  it('projectCase cae al resumen en espanol si no hay en/ca y marca caFromEs; si hay, no', () => {
    const solo = projectCase('x', 1, L, {}, { es: [proj], en: [], ca: [] });
    expect(solo.scope).toEqual({ es: 'sum', en: 'sum', ca: 'sum' });
    expect(solo.caFromEs).toBe(true);
    const con = projectCase('x', 1, L, {}, {
      es: [proj],
      en: [{ id: 1, summary: 'sum en' }],
      ca: [{ id: 1, summary: 'sum ca' }],
    });
    expect(con.scope).toEqual({ es: 'sum', en: 'sum en', ca: 'sum ca' });
    expect(con.caFromEs).toBeUndefined();
  });

  it('caseCounts ignora posts sin published_at, con fecha no valida o futuros', () => {
    const now = new Date('2026-06-01T00:00:00Z');
    const posts = [
      { published_at: '2026-01-01 10:00:00' },
      { published_at: '' },
      {},
      { published_at: 'no es fecha' },
      { published_at: '2027-01-01 00:00:00' },
    ];
    expect(caseCounts(now, posts).posts).toBe(1);
  });
});
