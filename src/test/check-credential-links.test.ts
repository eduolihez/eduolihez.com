// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error modulo .mjs sin tipos
import { check, evidenceUrls, loadEvidence } from '../../scripts/check-credential-links.mjs';
import { evidence, type Evidence } from '../config';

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

describe('check-credential-links: URLs de la evidencia real', () => {
  it('evidenceUrls solo toma https, sin repetir', () => {
    expect(
      evidenceUrls([{ href: 'https://a' }, { href: '/b.pdf' }, { href: '#c' }, { href: 'https://a' }, {}]),
    ).toEqual(['https://a']);
  });
  it('loadEvidence carga la lista generada: E-01/E-02, Credly de E-08 y los repos', async () => {
    const list = await loadEvidence();
    expect(list.map((e: Evidence) => e.id)).toEqual(evidence.map((e) => e.id));
    const urls: string[] = evidenceUrls(list);
    expect(urls).toEqual(evidenceUrls(evidence));
    expect(urls).toContain(evidence.find((e) => e.id === 'E-01')!.href);
    expect(urls).toContain(evidence.find((e) => e.id === 'E-08')!.href);
    expect(urls.filter((u) => u.startsWith('https://github.com/'))).toHaveLength(6);
  }, 30000);
});
