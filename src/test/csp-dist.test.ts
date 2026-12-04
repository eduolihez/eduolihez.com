import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { describeDist, distPath } from './dist';

/**
 * CSP real del build (dist/): Astro inyecta la politica de cada pagina como
 * <meta http-equiv="content-security-policy"> (security.csp en astro.config.mjs).
 * Ver describeDist (./dist): sin dist/ se salta en local y falla en CI.
 */
const PAGES = [
  'index.html',
  'en/index.html',
  'blog/post/acceso-condicional-microsoft-365-politicas-base/index.html',
  'apps/nowait/index.html',
];

function csp(file: string): Map<string, string[]> {
  const html = readFileSync(distPath(file), 'utf8');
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

describeDist('CSP en dist/', () => {
  for (const page of PAGES) {
    it(`${page}: meta CSP completa`, () => {
      const p = csp(page);
      expect(p.get('object-src')).toEqual(["'none'"]);
      expect(p.get('base-uri')).toEqual(["'self'"]);
      expect(p.has('default-src')).toBe(true);
      expect([...p.values()].flat()).not.toContain("'unsafe-eval'");
      // Formspree y Turnstile se quedan; el beacon de Cloudflare Web Analytics se permite
      // (script-src y connect-src) sin abrir 'unsafe-inline' en scripts.
      expect(p.get('script-src')).toContain('https://static.cloudflareinsights.com');
      expect(p.get('connect-src')).toContain('https://cloudflareinsights.com');
      expect(p.get('script-src')).not.toContain("'unsafe-inline'");
      expect(p.get('connect-src')).toEqual(expect.arrayContaining(['https://formspree.io', 'https://challenges.cloudflare.com']));
      expect(p.get('script-src')).toContain('https://challenges.cloudflare.com');
    });
  }
});
