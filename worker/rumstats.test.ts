// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cachedRumDetail, cachedRumStats, fetchRumDetail, fetchRumStats } from './rumstats';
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

describe('fetchRumDetail', () => {
  const detail = (f: ReturnType<typeof spy>, days: 7 | 30 = 7) => fetchRumDetail(env, f as unknown as typeof fetch, () => NOW, days);
  const visits = (n: number, dimensions: Record<string, string>) => ({ sum: { visits: n }, dimensions });

  it.each([{}, { CF_API_TOKEN: 't' }, { CF_ACCOUNT_ID: 'a' }])('sin variables no llama: %o', async (e) => {
    const f = spy({});
    expect(await fetchRumDetail(e, f as unknown as typeof fetch)).toMatchObject({ ok: false });
    expect(f).not.toHaveBeenCalled();
  });
  it('pide el mismo tramo que el resto y deja fuera nuestras pruebas en las tres consultas', async () => {
    const f = spy(reply({ days: [] }));
    await detail(f);
    expect(sent(f).variables).toEqual({ account: 'acc', host: 'eduolihez.com', from: '2026-12-22T00:00:00Z', to: NOW.toISOString() });
    const filters = sent(f).query.match(/filter: \{ requestHost[^}]*\}/g) ?? [];
    expect(filters).toHaveLength(3);
    expect(filters.every((x) => x.includes('userAgentBrowser_neq: "ChromeHeadless"'))).toBe(true);
  });
  it('da todos los dias del periodo en orden, con 0 en los que no hubo visitas', async () => {
    const r = await detail(spy(reply({ days: [visits(4, { date: '2026-12-27' }), visits(2, { date: '2026-12-23' })] })));
    expect(r.ok && r.detail.days).toEqual([
      { date: '2026-12-22', visits: 0 },
      { date: '2026-12-23', visits: 2 },
      { date: '2026-12-24', visits: 0 },
      { date: '2026-12-25', visits: 0 },
      { date: '2026-12-26', visits: 0 },
      { date: '2026-12-27', visits: 4 },
      { date: '2026-12-28', visits: 0 },
    ]);
  });
  it('los paises van por visitas, sin los que no suman ninguna', async () => {
    const countries = [visits(9, { countryName: 'ES' }), visits(1, { countryName: '' }), visits(0, { countryName: 'US' })];
    const r = await detail(spy(reply({ days: [], countries })));
    expect(r.ok && r.detail.countries).toEqual([{ name: 'ES', n: 9 }, { name: '', n: 1 }]);
  });
  it('cruza web de origen y pagina, sin lo directo ni la navegacion interna', async () => {
    const routes = [
      visits(40, { refererHost: '', requestPath: '/' }),
      visits(5, { refererHost: 'eduolihez.com', requestPath: '/blog' }),
      visits(3, { refererHost: 'www.google.com', requestPath: '/blog/kql' }),
      visits(0, { refererHost: 'bing.com', requestPath: '/' }),
    ];
    const r = await detail(spy(reply({ days: [], routes })));
    expect(r.ok && r.detail.routes).toEqual([{ from: 'www.google.com', to: '/blog/kql', n: 3 }]);
  });
  it('se queda con los 10 cruces con mas visitas', async () => {
    const routes = Array.from({ length: 14 }, (_, i) => visits(20 - i, { refererHost: 'bing.com', requestPath: `/${i}` }));
    const r = await detail(spy(reply({ days: [], routes })));
    expect(r.ok && r.detail.routes.map((x) => x.to)).toEqual(['/0', '/1', '/2', '/3', '/4', '/5', '/6', '/7', '/8', '/9']);
  });
  it('un campo que Cloudflare no reconoce y una respuesta sin cuenta se dicen, no se inventan ceros', async () => {
    expect(await detail(spy({ errors: [{ message: 'unknown field "countryName"' }] }))).toEqual({ ok: false, reason: 'GraphQL: unknown field "countryName"' });
    expect(await detail(spy(reply(null)))).toMatchObject({ ok: false, reason: expect.stringContaining('CF_ACCOUNT_ID') });
  });
});

describe('cachedRumDetail', () => {
  const call = (f: ReturnType<typeof spy>, e: Record<string, string> = env, days: 7 | 30 = 7) => cachedRumDetail(e, f as unknown as typeof fetch, () => NOW, days);

  it('guarda el acierto por periodo, aparte de las cifras generales', async () => {
    await cachedRumStats(env, spy(reply({ total: [] })) as unknown as typeof fetch, () => NOW, 7);
    const good = spy(reply({ days: [] }));
    expect(await call(good)).toHaveProperty('detail');
    await call(good);
    expect(good).toHaveBeenCalledTimes(1);
    await call(good, env, 30);
    expect(good).toHaveBeenCalledTimes(2);
  });
  it('sin token no sirve lo guardado', async () => {
    await call(spy(reply({ days: [] })));
    expect(await call(spy({}), { CF_ACCOUNT_ID: 'acc' })).toMatchObject({ ok: false });
  });
});
