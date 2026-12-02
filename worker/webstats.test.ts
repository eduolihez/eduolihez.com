// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { fetchWebStats } from './webstats';

const NOW = new Date('2026-12-02T10:00:00Z');
const mk = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
const env = { CF_API_TOKEN: 't', CF_ZONE_ID: 'z' };

describe('fetchWebStats', () => {
  it('avisa sin token o zona', async () => {
    expect(await fetchWebStats({}, mk({}), () => NOW)).toMatchObject({ ok: false });
  });
  it('agrega dias, paises y estados', async () => {
    const groups = [
      { dimensions: { date: '2026-12-01' }, sum: { requests: 10, pageViews: 4, bytes: 1000, countryMap: [{ clientCountryName: 'ES', requests: 8 }, { clientCountryName: 'US', requests: 2 }], responseStatusMap: [{ edgeResponseStatus: 200, requests: 9 }, { edgeResponseStatus: 404, requests: 1 }] }, uniq: { uniques: 3 } },
      { dimensions: { date: '2026-12-02' }, sum: { requests: 5, pageViews: 2, bytes: 500, countryMap: [{ clientCountryName: 'ES', requests: 5 }], responseStatusMap: [{ edgeResponseStatus: 200, requests: 5 }] }, uniq: { uniques: 2 } },
    ];
    const r = await fetchWebStats(env, mk({ data: { viewer: { zones: [{ httpRequests1dGroups: groups }] } } }), () => NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.stats.totals).toEqual({ requests: 15, pageViews: 6, uniques: 5, bytes: 1500 });
    expect(r.stats.countries[0]).toEqual({ name: 'ES', requests: 13 });
    expect(r.stats.statuses).toEqual([{ name: '2xx', requests: 14 }, { name: '4xx', requests: 1 }]);
  });
  it('maneja errores HTTP, GraphQL y respuestas vacias', async () => {
    expect(await fetchWebStats(env, mk({}, 403), () => NOW)).toMatchObject({ ok: false });
    expect(await fetchWebStats(env, mk({ errors: [{ message: 'nope' }] }), () => NOW)).toMatchObject({ ok: false });
    expect(await fetchWebStats(env, mk({ data: { viewer: { zones: [] } } }), () => NOW)).toMatchObject({ ok: false });
    expect(await fetchWebStats(env, (async () => { throw new Error('x'); }) as typeof fetch, () => NOW)).toMatchObject({ ok: false });
  });
});
