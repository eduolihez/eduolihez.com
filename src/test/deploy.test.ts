import { describe, expect, it } from 'vitest';
// @ts-expect-error modulo .mjs sin tipos
import { deployMessage } from '../../scripts/deploy.mjs';

describe('deployMessage', () => {
  it('usa el hash corto del commit', () => {
    expect(deployMessage(() => 'abc1234\n')).toBe('commit abc1234');
  });
  it('si git falla, no rompe el despliegue', () => {
    expect(deployMessage(() => { throw new Error('no git'); })).toBe('commit desconocido');
  });
  it('en este repo devuelve un hash hexadecimal', () => {
    expect(deployMessage()).toMatch(/^commit [0-9a-f]{7,}$/);
  });
});
