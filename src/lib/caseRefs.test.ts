import { describe, expect, it } from 'vitest';
import { cases, type Case } from '../config';
import { experiences } from '../data/experience';
import { caseRefBySource, experienceCaseRef } from './caseRefs';

describe('experienceCaseRef', () => {
  it('cada puesto con caso se resuelve exactamente una vez desde experience.ts', () => {
    const ids = experiences.map((x) => experienceCaseRef(x.role.es, x.company, 'es')?.id).filter(Boolean);
    const expected = cases.filter((c) => c.kind === 'experience').map((c) => c.id);
    expect([...ids].sort()).toEqual([...expected].sort());
  });

  it('devuelve el enlace a la ficha en el idioma pedido', () => {
    const x = experiences[0];
    expect(experienceCaseRef(x.role.es, x.company, 'es')).toMatchObject({
      id: 'dagram-analista-ciberseguridad',
      href: '/casos/#dagram-analista-ciberseguridad',
    });
    expect(experienceCaseRef(x.role.es, x.company, 'en')?.href).toBe('/en/cases/#dagram-analista-ciberseguridad');
    expect(experienceCaseRef(x.role.es, x.company, 'ca')?.title).toContain(x.role.ca);
  });

  it('null si el puesto no es un caso (no inventa)', () => {
    expect(experienceCaseRef('Puesto inexistente', 'Nadie', 'es')).toBeNull();
    expect(experienceCaseRef(experiences[0].role.es, 'Otra empresa', 'es')).toBeNull();
  });

  it('ignora otros tipos aunque coincida el emisor', () => {
    const list: Case[] = [
      { id: 'x', kind: 'project', title: { es: 'R · A' }, scope: { es: 's' }, result: { es: 'r' }, issuer: 'A', sources: [], tags: [] },
    ];
    expect(experienceCaseRef('R', 'A', 'es', list)).toBeNull();
  });
});

describe('caseRefBySource', () => {
  it('resuelve un repo y una credencial', () => {
    expect(caseRefBySource('https://github.com/eduolihez/kev-digest', 'es')?.id).toBe('kev-digest');
    expect(caseRefBySource('https://www.credly.com/users/eduolihez', 'en')?.href).toBe('/en/cases/#fortinet-nse');
  });

  it('null para una URL que no es fuente de ningun caso', () => {
    expect(caseRefBySource('https://example.com/x', 'es')).toBeNull();
  });

  it('no usa las fuentes genericas de los puestos (LinkedIn, CV)', () => {
    expect(caseRefBySource('https://www.linkedin.com/in/eduolihez/', 'es')).toBeNull();
  });
});
