// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cachedRumStats, fetchRumStats } from './rumstats';
import { clearWebStatsCache } from './webstats';

const NOW = new Date('2026-12-28T12:00:00Z');
const env = { CF_API_TOKEN: 't', CF_ACCOUNT_ID: 'acc' };
const reply = (account: unknown) => ({ data: { viewer: { accounts: account ? [account] : [] } } });
const spy = (body: unknown) => vi.fn(async (_u: string, _init: RequestInit) => new Response(JSON.stringify(body)));
const sent = (f: ReturnType<typeof spy>) => JSON.parse(String(f.mock.calls[0][1].body)) as { query: string; variables: Record<string, string> };
const run = (f: ReturnType<typeof spy>, days: 7 | 30 = 30) => fetchRumStats(env, f as unknown as typeof fetch, () => NOW, days);

beforeEach(() => clearWebStatsCache());

describe('fetchRumStats', () => {
  it.each([{}, { CF_API_TOKEN: 't' }, { CF_ACCOUNT_ID: 'a' }])('sin variables no llama: %o', async (e) => {
    const f = spy({});
    expect(await fetchRumStats(e, f as unknown as typeof fetch)).toMatchObject({ ok: false });
    expect(f).not.toHaveBeenCalled();
  });
  it('a 7 dias pide tambien los 7 anteriores hasta la misma hora, desde las 00:00 UTC y solo del host', async () => {
    const f = spy(reply({ total: [] }));
    const r = await run(f, 7);
    expect(sent(f).variables).toEqual({ account: 'acc', host: 'eduolihez.com', from: '2026-12-22T00:00:00Z', to: NOW.toISOString(), prevFrom: '2026-12-15T00:00:00Z', prevTo: '2026-12-21T12:00:00.000Z', olderFrom: '2026-12-08T00:00:00Z' });
    expect(sent(f).query).toContain('prev:');
    expect(r).toMatchObject({ ok: true, stats: { views: 0, prev: null } });
  });
  it('solo compara si ya se media antes del periodo anterior', async () => {
    const prev = [{ count: 4, sum: { visits: 3 } }];
    expect(await run(spy(reply({ total: [], prev, older: [{ count: 1 }] })), 7)).toMatchObject({ stats: { prev: { views: 4, visits: 3 } } });
    expect(await run(spy(reply({ total: [], prev, older: [] })), 7)).toMatchObject({ stats: { prev: null } });
  });
  it('a 30 dias no compara', async () => {
    const f = spy(reply({ total: [{ count: 3, sum: { visits: 2 } }] }));
    const r = await run(f);
    expect(sent(f).query).not.toContain('prevFrom');
    expect(r).toMatchObject({ ok: true, stats: { views: 3, visits: 2, prev: null, pages: [] } });
  });
  it.each([[7, 7], [30, 5]] as const)('a %i dias ninguna de las %i consultas cuenta nuestras pruebas de navegador', async (days, blocks) => {
    const f = spy(reply({ total: [] }));
    await run(f, days);
    const filters = sent(f).query.match(/filter: \{ requestHost[^}]*\}/g) ?? [];
    expect(filters).toHaveLength(blocks);
    expect(filters.filter((x) => !x.includes('userAgentBrowser_neq: "ChromeHeadless"'))).toEqual([]);
  });
  it('quita la navegacion interna de los referentes', async () => {
    const referrers = [
      { sum: { visits: 0 }, dimensions: { refererHost: 'x.com' } },
      { sum: { visits: 5 }, dimensions: { refererHost: 'eduolihez.com' } },
      { sum: { visits: 2 }, dimensions: { refererHost: 'bing.com' } },
    ];
    const r = await run(spy(reply({ total: [], referrers })));
    expect(r.ok && r.stats.referrers).toEqual([{ name: 'bing.com', n: 2 }]);
  });
  it('errores de Cloudflare y respuesta sin cuenta', async () => {
    expect(await run(spy({ errors: [{ message: 'does not have access' }] }))).toEqual({ ok: false, reason: 'GraphQL: does not have access' });
    expect(await run(spy(reply(null)))).toMatchObject({ ok: false, reason: expect.stringContaining('CF_ACCOUNT_ID') });
  });
});

describe('cachedRumStats', () => {
  const call = (f: ReturnType<typeof spy>, e: Record<string, string> = env) => cachedRumStats(e, f as unknown as typeof fetch, () => NOW, 7);

  it('guarda el acierto y no el fallo', async () => {
    const bad = spy(reply(null));
    await call(bad);
    await call(bad);
    expect(bad).toHaveBeenCalledTimes(2);
    const good = spy(reply({ total: [] }));
    await call(good);
    await call(good);
    expect(good).toHaveBeenCalledTimes(1);
  });
  it('sin token no sirve lo guardado', async () => {
    await call(spy(reply({ total: [] })));
    expect(await call(spy({}), { CF_ACCOUNT_ID: 'acc' })).toMatchObject({ ok: false });
  });
});
