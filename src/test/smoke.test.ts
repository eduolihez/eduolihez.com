import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// smoke.mjs se ejecuta al importarlo y Playwright no esta en package.json: se lee como texto.
const code = readFileSync('scripts/smoke.mjs', 'utf8');

describe('scripts/smoke.mjs', () => {
  it('bloquea la analitica antes de abrir ninguna pagina', () => {
    const block = code.indexOf('await context.route(/cloudflareinsights\\.com/, (route) => route.abort());');
    expect(block).toBeGreaterThan(-1);
    expect(block).toBeLessThan(code.indexOf('context.newPage('));
  });
});
