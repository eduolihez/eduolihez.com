import { describe, expect, it } from 'vitest';
import { evidence, type Evidence } from '../config';
import { experiences } from '../data/experience';
import { skillGroups } from '../data/skills';
import { experienceRef, toolRef } from './evidenceRefs';

describe('experienceRef', () => {
  it('cada celda de experiencia se resuelve exactamente una vez desde experience.ts', () => {
    const ids = experiences.map((x) => experienceRef(x.role.es, x.company)?.id).filter(Boolean);
    const cells = evidence.filter((e) => e.family === 'experience').map((e) => e.id);
    expect([...ids].sort()).toEqual([...cells].sort());
  });

  it('devuelve el ancla en minusculas', () => {
    const x = experiences[0];
    expect(experienceRef(x.role.es, x.company)).toEqual({ id: 'E-05', href: '#e-05', symbol: 'An' });
  });

  it('null si el puesto no es una celda (no inventa numero)', () => {
    expect(experienceRef('Puesto inexistente', 'Nadie')).toBeNull();
    expect(experienceRef(experiences[0].role.es, 'Otra empresa')).toBeNull();
  });

  it('ignora otras familias aunque coincida el emisor', () => {
    const list: Evidence[] = [
      { id: 'E-99', kind: 'anchor', label: 'x', href: '#', family: 'tool', symbol: 'Xx', issuer: 'A', name: { es: 'R', en: 'R' } },
    ];
    expect(experienceRef('R', 'A', list)).toBeNull();
  });
});

describe('toolRef', () => {
  it('cada celda de herramienta se resuelve exactamente una vez desde skills.ts', () => {
    const items = skillGroups.flatMap((g) => g.items);
    const ids = items.map((i) => toolRef(i)?.id).filter(Boolean);
    const cells = evidence.filter((e) => e.family === 'tool').map((e) => e.id);
    expect([...ids].sort()).toEqual([...cells].sort());
  });

  it('null para una habilidad que no es celda', () => {
    expect(toolRef('Rust')).toBeNull();
  });

  it('no confunde con una certificacion de la misma etiqueta', () => {
    const list: Evidence[] = [
      { id: 'E-98', kind: 'credential', label: 'Python', href: 'https://x', family: 'certification', symbol: 'Pp' },
    ];
    expect(toolRef('Python', list)).toBeNull();
  });
});
