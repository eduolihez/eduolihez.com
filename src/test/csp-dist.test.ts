import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

/**
 * CSP real del build (dist/): Astro inyecta la politica de cada pagina como
 * <meta http-equiv="content-security-policy"> (security.csp en astro.config.mjs).
 * Si no hay dist/ se salta; en CI (process.env.CI) la ausencia de dist/ falla.
 */
const PAGES = [
  'dist/index.html',
  'dist/en/index.html',
  'dist/blog/post/acceso-condicional-microsoft-365-politicas-base/index.html',
  'dist/apps/nowait/index.html',
];
const hasDist = existsSync('dist');

function csp(file: string): Map<string, string[]> {
  const html = readFileSync(file, 'utf8');
  const tag = html.match(/<meta[^>]*http-equiv="content-security-policy"[^>]*>/i)?.[0];
  expect(tag, `falta la meta CSP en ${file}`).toBeTruthy();
  const content = tag!.match(/content="([^"]*)"/)![1];
  const out = new Map<string, string[]>();
  for (const d of content.split(';')) {
    const [name, ...vals] = d.trim().split(/\s+/);
    if (name) out.set(name, vals);
  }
  return out;
}

describe('CSP en dist/', () => {
  if (!hasDist && process.env.CI) {
    it('dist/ debe existir en CI (ejecuta npm run build antes)', () => {
      expect(hasDist).toBe(true);
    });
    return;
  }
  const t = hasDist ? it : it.skip;

  for (const page of PAGES) {
    t(`${page}: meta CSP completa`, () => {
      const p = csp(page);
      expect(p.get('object-src')).toEqual(["'none'"]);
      expect(p.get('base-uri')).toEqual(["'self'"]);
      expect(p.has('default-src')).toBe(true);
      expect([...p.values()].flat()).not.toContain("'unsafe-eval'");
    });
  }
});
