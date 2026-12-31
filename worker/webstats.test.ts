// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cachedWebStats, clearWebStatsCache, fetchWebStats } from './webstats';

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
    expect(r.stats.totals).toEqual({ requests: 15, pageViews: 6, uniques: 5 });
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

describe('periodo', () => {
  const day = (date: string, pageViews: number) => ({ dimensions: { date }, sum: { requests: pageViews, pageViews }, uniq: { uniques: 1 } });
  const zone = (groups: unknown[]) => ({ data: { viewer: { zones: [{ httpRequests1dGroups: groups }] } } });
  const one = zone([day('2026-11-25', 5), day('2026-11-26', 7)]);
  /** Del 18-nov al 1-dic (7 días de 10 y 7 de 20) y hoy, 2-dic, a medias. */
  const full = [...Array.from({ length: 14 }, (_, i) => day(new Date(Date.UTC(2026, 10, 18 + i)).toISOString().slice(0, 10), i < 7 ? 10 : 20)), day('2026-12-02', 3)];
  const run = async (days: 7 | 30, body: unknown = one) => {
    let sent = '';
    const f = (async (_u: string, init: RequestInit) => ((sent = String(init.body)), new Response(JSON.stringify(body)))) as unknown as typeof fetch;
    const r = await fetchWebStats(env, f, () => NOW, days);
    return { sent: JSON.parse(sent).variables, stats: r.ok ? r.stats : null };
  };

  it('a 7 dias pide 15 y solo suma los 7; sin los 14 cerrados no compara', async () => {
    const { sent, stats } = await run(7);
    expect(sent).toMatchObject({ from: '2026-11-18', to: '2026-12-02' });
    expect(stats?.totals.pageViews).toBe(7);
    expect(stats?.change).toBeNull();
  });
  it('compara 7 dias cerrados con los 7 de antes, sin contar hoy', async () => {
    const { stats } = await run(7, zone(full));
    expect(stats?.totals.pageViews).toBe(6 * 20 + 3);
    expect(stats?.change).toEqual({ now: { pageViews: 140, uniques: 7 }, prev: { pageViews: 70, uniques: 7 } });
  });
  it('si falta un dia del periodo anterior no compara', async () => {
    expect((await run(7, zone(full.slice(1)))).stats?.change).toBeNull();
  });
  it('a 30 dias no compara', async () => {
    const { sent, stats } = await run(30, zone([...full.slice(0, 14)]));
    expect(sent).toMatchObject({ from: '2026-11-03' });
    expect(stats?.totals.pageViews).toBe(210);
    expect(stats?.change).toBeNull();
  });
  it('cada periodo tiene su cache', async () => {
    clearWebStatsCache();
    const f = vi.fn(mk(one));
    await cachedWebStats(env, f, () => NOW, 7);
    await cachedWebStats(env, f, () => NOW, 30);
    await cachedWebStats(env, f, () => NOW, 7);
    expect(f).toHaveBeenCalledTimes(2);
  });
});

describe('limite de 4 segundos', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const late = /no ha respondido a tiempo/;

  it('corta si Cloudflare no contesta, aunque fetch ignore la senal', async () => {
    let signal: AbortSignal | null | undefined;
    const hang = ((_u: string, init: RequestInit) => ((signal = init.signal), new Promise(() => {}))) as unknown as typeof fetch;
    const p = fetchWebStats(env, hang, () => NOW);
    let done = false;
    void p.then(() => (done = true));
    await vi.advanceTimersByTimeAsync(3999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await p).toMatchObject({ ok: false, reason: expect.stringMatching(late) });
    expect(signal?.aborted).toBe(true);
  });
  it('el limite cubre tambien el cuerpo de la respuesta', async () => {
    const slowBody = (async () => ({ ok: true, status: 200, json: () => new Promise(() => {}) })) as unknown as typeof fetch;
    const p = fetchWebStats(env, slowBody, () => NOW);
    await vi.advanceTimersByTimeAsync(4000);
    expect(await p).toMatchObject({ ok: false, reason: expect.stringMatching(late) });
  });
  it('no deja el temporizador vivo si contesta a tiempo', async () => {
    await fetchWebStats(env, mk({}, 500), () => NOW);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('cachedWebStats', () => {
  beforeEach(() => clearWebStatsCache());
  const good = { data: { viewer: { zones: [{ httpRequests1dGroups: [] }] } } };
  const counter = (body: unknown, status = 200) => {
    const fn = vi.fn(mk(body, status));
    return fn as typeof fn & typeof fetch;
  };
  const plus = (s: number) => () => new Date(NOW.getTime() + s * 1000);

  it('guarda una respuesta correcta 5 minutos', async () => {
    const f = counter(good);
    const first = await cachedWebStats(env, f, plus(0));
    expect(await cachedWebStats(env, f, plus(299))).toEqual(first);
    expect(f).toHaveBeenCalledTimes(1);
    await cachedWebStats(env, f, plus(300));
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('no guarda los fallos', async () => {
    const f = counter({}, 500);
    await cachedWebStats(env, f, plus(0));
    await cachedWebStats(env, f, plus(1));
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('no sirve lo guardado a otra zona ni sin token', async () => {
    const f = counter(good);
    await cachedWebStats(env, f, plus(0));
    await cachedWebStats({ ...env, CF_ZONE_ID: 'otra' }, f, plus(1));
    expect(f).toHaveBeenCalledTimes(2);
    expect(await cachedWebStats({ CF_ZONE_ID: 'otra' }, f, plus(2))).toMatchObject({ ok: false });
  });
});

describe('errores 5xx por dia y codigo', () => {
  const g = (date: string, codes: [number, number][]) => ({
    dimensions: { date },
    sum: { requests: 1, pageViews: 1, responseStatusMap: codes.map(([edgeResponseStatus, requests]) => ({ edgeResponseStatus, requests })) },
    uniq: { uniques: 1 },
  });
  const errors = async (groups: unknown[], days: 7 | 30 = 30) => {
    const r = await fetchWebStats(env, mk({ data: { viewer: { zones: [{ httpRequests1dGroups: groups }] } } }), () => NOW, days);
    if (!r.ok) throw new Error(r.reason);
    return r.stats.errors;
  };

  it('lo mas reciente primero y, dentro del dia, el codigo con mas peticiones', async () => {
    expect(await errors([g('2026-11-30', [[200, 90], [526, 3]]), g('2026-12-01', [[521, 2], [404, 7], [526, 8]])])).toEqual([
      { date: '2026-12-01', code: 526, requests: 8 },
      { date: '2026-12-01', code: 521, requests: 2 },
      { date: '2026-11-30', code: 526, requests: 3 },
    ]);
  });
  it('no cuenta los dias de fuera del periodo', async () => {
    expect(await errors([g('2026-11-20', [[526, 3]]), g('2026-12-01', [[503, 1]])], 7)).toEqual([{ date: '2026-12-01', code: 503, requests: 1 }]);
  });
  it('sin errores queda vacio', async () => {
    expect(await errors([g('2026-12-01', [[200, 5], [499, 1]])])).toEqual([]);
  });
});
