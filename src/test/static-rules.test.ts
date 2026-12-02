import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (f: string) => readFileSync(join(process.cwd(), 'public', f), 'utf8');

describe('_headers', () => {
  const blocks = read('_headers')
    .split('\n')
    .reduce<{ pattern: string; lines: string[] }[]>((acc, line) => {
      if (!line.trim() || line.startsWith('#')) return acc;
      if (/^\S/.test(line)) acc.push({ pattern: line.trim(), lines: [] });
      else acc[acc.length - 1].lines.push(line.trim());
      return acc;
    }, []);

  it('/_astro/* tiene un unico Cache-Control inmutable', () => {
    const astro = blocks.find((b) => b.pattern === '/_astro/*')!;
    expect(astro.lines).toContain('! Cache-Control');
    expect(astro.lines.filter((l) => l.startsWith('Cache-Control'))).toEqual([
      'Cache-Control: public, max-age=31536000, immutable',
    ]);
  });

  it('/_astro/* va despues de toda regla por extension con Cache-Control', () => {
    const idxAstro = blocks.findIndex((b) => b.pattern === '/_astro/*');
    blocks.forEach((b, i) => {
      if (b.pattern !== '/_astro/*' && b.lines.some((l) => l.startsWith('Cache-Control'))) {
        expect(i).toBeLessThan(idxAstro);
      }
    });
  });

  it('ninguna otra regla de 30 dias queda tras /_astro/*', () => {
    const idxAstro = blocks.findIndex((b) => b.pattern === '/_astro/*');
    expect(blocks.slice(idxAstro + 1)).toEqual([]);
  });
});

describe('_redirects', () => {
  const rules = read('_redirects')
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => l.trim().split(/\s+/));
  const find = (src: string) => rules.findIndex((r) => r[0] === src);

  it.each(['/en', '/ca', '/evidencias', '/analista-soc-barcelona', '/blog'])('%s -> con barra en 301', (src) => {
    expect(rules[find(src)]).toEqual([src, `${src}/`, '301']);
  });

  it('/index.html -> / en 301', () => {
    expect(rules[find('/index.html')]).toEqual(['/index.html', '/', '301']);
  });

  it('uninstall.html de PromptMaster va al indice en 301 antes del comodin', () => {
    const cases: [string, string, string][] = [
      ['/promptmaster/uninstall.html', '/apps/prompt-master/', '/promptmaster/*'],
      ['/projects/promptmaster/uninstall.html', '/apps/prompt-master/', '/projects/promptmaster/*'],
      ['/en/projects/promptmaster/uninstall.html', '/en/apps/prompt-master/', '/en/projects/promptmaster/*'],
    ];
    for (const [src, dst, wildcard] of cases) {
      const i = find(src);
      expect(rules[i]).toEqual([src, dst, '301']);
      expect(i).toBeLessThan(find(wildcard));
    }
  });
});

describe('robots.txt', () => {
  it('no menciona uninstall.html', () => {
    expect(read('robots.txt')).not.toContain('uninstall.html');
  });
});
