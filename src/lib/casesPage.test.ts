import { describe, expect, it } from 'vitest';
import { cases, type Case } from '../config';
import { caseGroups, caseRow, casesCopy, casesPaths } from './casesPage';

const mk = (id: string, kind: Case['kind'], year?: number | string): Case => ({
  id,
  kind,
  title: { es: id, en: id, ca: id },
  scope: { es: 's' },
  result: { es: 'r' },
  ...(year !== undefined ? { year } : {}),
  sources: [{ label: { es: 'x' }, href: 'https://a.b', kind: 'page' }],
  tags: [],
});

describe('casesPage', () => {
  it('agrupa todos los casos por tipo, sin perder ninguno', () => {
    const groups = caseGroups('es');
    expect(groups.flatMap((g) => g.rows).map((r) => r.id).sort()).toEqual(cases.map((c) => c.id).sort());
    expect(groups.map((g) => g.kind)).toEqual(['experience', 'project', 'award', 'certification']);
  });

  it('ordena del mas reciente al mas antiguo y deja los sin ano al final', () => {
    const list = [mk('a', 'project'), mk('b', 'project', 2024), mk('c', 'project', '2024-2026'), mk('d', 'project', 2025)];
    expect(caseGroups('es', list)[0].rows.map((r) => r.id)).toEqual(['c', 'd', 'b', 'a']);
  });

  it('omite los grupos vacios', () => {
    expect(caseGroups('es', [mk('a', 'award')]).map((g) => g.kind)).toEqual(['award']);
  });

  it('caseRow localiza textos y fuentes, con respaldo a espanol', () => {
    const r = caseRow(mk('a', 'project', 2026), 'en');
    expect(r).toMatchObject({ scope: 's', result: 'r', year: '2026', issuer: '' });
    expect(r.sources[0].label).toBe('x');
  });

  it('textos e idiomas completos y rutas por idioma', () => {
    for (const lang of ['es', 'en', 'ca'] as const) {
      expect(Object.values(casesCopy[lang]).every(Boolean)).toBe(true);
      expect(Object.values(casesCopy[lang].kinds).every(Boolean)).toBe(true);
      expect(casesPaths[lang].endsWith('/')).toBe(true);
    }
    expect(casesPaths).toEqual({ es: '/casos/', en: '/en/cases/', ca: '/ca/casos/' });
  });
});
