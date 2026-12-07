import { describe, expect, it } from 'vitest';
import { certKey, PINNED_CERTS, pinFirst, pinIndex } from './cert-pins';

const certs = [{ name: 'A' }, { name: 'Azure AI Fundamentals' }, { name: 'B' }, { name: 'IT Specialist - Python' }, { name: 'C' }];

describe('pinIndex', () => {
  it('matches ignoring case, accents and surrounding spaces', () => {
    expect(pinIndex('  IT SPECIALIST - PYTHON ', ['x', 'it specialist - python'])).toBe(1);
    expect(pinIndex('Certificació', ['certificacio'])).toBe(0);
  });
  it('returns -1 for unknown or empty names', () => {
    expect(pinIndex('Nope', ['A'])).toBe(-1);
    expect(pinIndex(undefined, ['A'])).toBe(-1);
    expect(pinIndex('', [''])).toBe(-1);
  });
});

describe('pinFirst', () => {
  const pins = ['IT Specialist - Python', 'Azure AI Fundamentals'];
  it('puts pinned ones first in the order of the pins list and keeps the rest as they were', () => {
    const out = pinFirst(certs, pins);
    expect(out.map((c) => c.name)).toEqual(['IT Specialist - Python', 'Azure AI Fundamentals', 'A', 'B', 'C']);
    expect(out.map((c) => c.pinned)).toEqual([true, true, false, false, false]);
  });
  it('ignores pins that do not exist and does not mutate the input', () => {
    const copy = certs.map((c) => ({ ...c }));
    const out = pinFirst(certs, ['No existe']);
    expect(out.map((c) => c.name)).toEqual(['A', 'Azure AI Fundamentals', 'B', 'IT Specialist - Python', 'C']);
    expect(out.every((c) => !c.pinned)).toBe(true);
    expect(certs).toEqual(copy);
  });
  it('is a no-op with an empty list', () => {
    expect(pinFirst(certs, []).map((c) => c.name)).toEqual(certs.map((c) => c.name));
  });
});

describe('PINNED_CERTS', () => {
  it('has no duplicates', () => {
    expect(new Set(PINNED_CERTS.map((p) => p.toLowerCase())).size).toBe(PINNED_CERTS.length);
  });
});

// Mismos casos que worker/admin/cert-pins.test.ts (rama panel-retro): la clave de la web
// y la del panel tienen que coincidir siempre.
describe('certKey', () => {
  it.each([
    ['Microsoft Certified: Azure AI Fundamentals', 'microsoft certified: azure ai fundamentals'],
    ['  IT Specialist  -   Python ', 'it specialist - python'],
    ['Certificació d’Anglès', 'certificacio d’angles'],
    ['', ''],
  ])('%j -> %j', (input, key) => {
    expect(certKey(input)).toBe(key);
  });
  it('handles undefined', () => {
    expect(certKey(undefined)).toBe('');
  });
});
