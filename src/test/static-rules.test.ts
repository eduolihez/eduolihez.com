import { existsSync, readFileSync } from 'node:fs';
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

  it('/_astro/* esta despues de toda otra regla con Cache-Control (el detach solo quita lo previo)', () => {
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

  it('toda regla X -> X/ en 301 tiene pagina en src/pages', () => {
    const slash = rules.filter((r) => r[1] === `${r[0]}/` && r[2] === '301');
    expect(slash.length).toBeGreaterThan(10);
    for (const [src] of slash) {
      const base = join(process.cwd(), 'src/pages', src);
      expect(
        existsSync(`${base}.astro`) || existsSync(join(base, 'index.astro')),
        src,
      ).toBe(true);
    }
  });

  it('uninstall.html tambien desde /apps/prompt-master/', () => {
    expect(rules[find('/apps/prompt-master/uninstall.html')]).toEqual(['/apps/prompt-master/uninstall.html', '/apps/prompt-master/', '301']);
    expect(rules[find('/en/apps/prompt-master/uninstall.html')]).toEqual(['/en/apps/prompt-master/uninstall.html', '/en/apps/prompt-master/', '301']);
  });

  it('comodines de promptmaster van a la pagina de la app sin :splat (B6)', () => {
    for (const [src, dst] of [
      ['/promptmaster/*', '/apps/prompt-master/'],
      ['/projects/promptmaster/*', '/apps/prompt-master/'],
      ['/en/projects/promptmaster/*', '/en/apps/prompt-master/'],
    ]) {
      expect(rules[find(src)]).toEqual([src, dst, '301']);
      expect(existsSync(join(process.cwd(), 'src/pages', `${dst.replace(/\/$/, '')}.astro`)), dst).toBe(true);
    }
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

describe('robots.txt', () => {
  it('Bytespider esta bloqueado (un solo grupo, Disallow: /)', () => {
    const txt = read('robots.txt');
    expect(txt.match(/^User-agent: Bytespider$/gim)).toHaveLength(1);
    expect(txt).toMatch(/User-agent: Bytespider\r?\nDisallow: \/\r?\n/);
  });
});
