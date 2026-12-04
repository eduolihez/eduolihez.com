// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error modulo .mjs sin tipos
import { check, caseUrls, loadCases } from '../../scripts/check-credential-links.mjs';
import { cases, type Case } from '../config';

const res = (status: number) => ({ status }) as Response;

describe('check-credential-links', () => {
  it('ok on 200', async () => {
    expect(await check('https://a.b', vi.fn().mockResolvedValue(res(200)))).toBe('ok');
  });
  it('reports 4xx/5xx', async () => {
    expect(await check('https://a.b', vi.fn().mockResolvedValue(res(404)))).toBe('HTTP 404');
  });
  it('retries with GET when HEAD is refused', async () => {
    const f = vi.fn().mockResolvedValueOnce(res(405)).mockResolvedValueOnce(res(200));
    expect(await check('https://a.b', f)).toBe('ok');
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('reports network errors', async () => {
    expect(await check('https://a.b', vi.fn().mockRejectedValue(new Error('boom')))).toContain('boom');
  });
});

describe('check-credential-links: URLs de los casos reales', () => {
  it('caseUrls solo toma https de credenciales y repos, sin repetir', () => {
    const src = (href: string, kind: string) => ({ href, kind });
    expect(
      caseUrls([
        { sources: [src('https://a', 'credential'), src('/b.pdf', 'file'), src('https://in', 'page')] },
        { sources: [src('https://a', 'repo'), src('https://r', 'repo'), {}] },
        {},
      ]),
    ).toEqual(['https://a', 'https://r']);
    expect(caseUrls(undefined)).toEqual([]);
  });
  it('loadCases carga la lista generada: mismas ids, credenciales y repos', async () => {
    const list = await loadCases();
    expect(list.map((c: Case) => c.id)).toEqual(cases.map((c) => c.id));
    const urls: string[] = caseUrls(list);
    expect(urls).toEqual(caseUrls(cases));
    expect(urls).toContain(cases.find((c) => c.id === 'azure-ai-fundamentals')!.sources[0].href);
    expect(urls.filter((u) => u.startsWith('https://github.com/'))).toHaveLength(6);
    expect(urls.some((u) => u.includes('linkedin.com'))).toBe(false);
  }, 30000);
});
