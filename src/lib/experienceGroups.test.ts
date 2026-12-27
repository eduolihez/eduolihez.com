import { describe, it, expect } from 'vitest';
import type { Experience } from '../data/experience';
import { groupByCompany, groupPeriod } from './experienceGroups';

const exp = (company: string, period = 'Ene 2025 - Abr 2025'): Experience =>
  ({ company, period: { es: period, en: period, ca: period } }) as Experience;

describe('groupByCompany', () => {
  it('lista vacia', () => {
    expect(groupByCompany([])).toEqual([]);
  });

  it('agrupa solo entradas consecutivas y conserva el orden', () => {
    const list = [exp('A', '1'), exp('A', '2'), exp('B'), exp('A', '3')];
    expect(groupByCompany(list)).toEqual([
      { company: 'A', roles: [list[0], list[1]] },
      { company: 'B', roles: [list[2]] },
      { company: 'A', roles: [list[3]] },
    ]);
  });
});

describe('groupPeriod', () => {
  it('va del inicio del mas antiguo al fin del mas reciente', () => {
    const roles = [exp('A', 'Abr 2026 - Presente'), exp('A', 'Ene 2026 - Abr 2026')];
    expect(groupPeriod(roles, 'es')).toBe('Ene 2026 - Presente');
  });
});
