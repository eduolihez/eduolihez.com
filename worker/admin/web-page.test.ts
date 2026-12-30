// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearWebStatsCache } from '../webstats';
import { handleSource } from '../source';
import { makeTestDb } from '../test-db';
import { web, webTabs } from './web-page';

const NOW = new Date('2026-12-28T12:00:00Z');
const E = 'admin@example.com';
const ENV = { CF_API_TOKEN: 't', CF_ZONE_ID: 'z' } as never;
const group = (date: string, pageViews: number, uniques: number, codes: [number, number][]) => ({
  dimensions: { date },
  sum: { requests: codes.reduce((a, [, n]) => a + n, 0), pageViews, countryMap: [{ clientCountryName: 'ES', requests: 0.75 * codes.reduce((a, [, n]) => a + n, 0) }, { clientCountryName: 'US', requests: 0.25 * codes.reduce((a, [, n]) => a + n, 0) }], responseStatusMap: codes.map(([edgeResponseStatus, requests]) => ({ edgeResponseStatus, requests })) },
  uniq: { uniques },
});
const answer = (groups: unknown[]) => vi.fn(async () => new Response(JSON.stringify({ data: { viewer: { zones: [{ httpRequests1dGroups: groups }] } } }))) as unknown as typeof fetch;
const GROUPS = [group('2026-11-29', 100, 80, [[200, 40]]), group('2026-12-15', 330, 95, [[200, 36], [301, 10], [404, 10], [503, 4]])];
const html = async (fetchFn: typeof fetch, env = ENV) => (await web(env, { fetchFn, now: () => NOW }, E)).text();

beforeEach(() => clearWebStatsCache());
afterEach(() => vi.useRealTimers());

describe('webTabs', () => {
  it.each([['trafico', '/admin/web'], ['certificaciones', '/admin/certificaciones']] as const)('marca %s', (tab, href) => {
    const t = webTabs(tab);
    expect(t).toContain(`<a href="${href}" aria-current="page">`);
    expect(t.match(/aria-current/g)).toHaveLength(1);
  });
});

describe('Web: trafico', () => {
  it('cifras, maximo del grafico, paises y respuestas en %', async () => {
    const h = await html(answer(GROUPS));
    expect(h).toContain('<h1>Web</h1>');
    expect(h).toMatch(/Páginas vistas<\/dt><dd>430</);
    expect(h).toMatch(/Visitantes al día<\/dt><dd>88</);
    expect(h).toMatch(/Errores 5xx<\/dt><dd>4</);
    expect(h).toContain('<span>29 nov</span><span>Máximo 330, el 15 dic</span>');
    expect(h).toContain('75 %');
    for (const x of ['Correctas (2xx)', 'Redirecciones (3xx)', 'No encontradas (4xx)', 'Errores (5xx)', '76 %', '<p class="muted src">Datos de Cloudflare. Los días van en UTC.</p>']) expect(h).toContain(x);
    expect(h).not.toMatch(/Peticiones totales|Datos transferidos/i);
  });
  it('un valor pequeño no se redondea a 0 %', async () => {
    expect(await html(answer([group('2026-12-15', 1, 1, [[200, 999], [500, 1]])]))).toContain('&lt;1 %');
  });
  it('sin trafico registrado', async () => {
    expect(await html(answer([]))).toContain('Cloudflare no tiene tráfico registrado en los últimos 30 días.');
  });
  it('sin token: dice que falta y no llama', async () => {
    const f = answer(GROUPS);
    const h = await html(f, {} as never);
    expect(h).toContain('CF_API_TOKEN');
    expect(h).toContain('La web funciona igual');
    expect(f).not.toHaveBeenCalled();
  });
  it('Cloudflare caido: aviso, reintento y el resto de la pagina con 200', async () => {
    const res = await web(ENV, { fetchFn: (async () => { throw new Error('interno'); }) as never, now: () => NOW }, E);
    expect(res.status).toBe(200);
    const h = await res.text();
    expect(h).toContain('La web funciona igual, solo faltan estas cifras.');
    expect(h).toContain('<a class="button-ghost" href="/admin/web">Volver a intentarlo</a>');
    expect(h).toContain('/admin/certificaciones');
    expect(h).not.toContain('interno');
  });
  it('Cloudflare lento: a los 4 s sale el aviso', async () => {
    vi.useFakeTimers();
    const slow = ((_u: string, init?: RequestInit) => new Promise((_r, no) => init?.signal?.addEventListener('abort', () => no(init.signal!.reason)))) as unknown as typeof fetch;
    const p = html(slow);
    await vi.advanceTimersByTimeAsync(4100);
    expect(await p).toContain('Cloudflare no ha respondido a tiempo.');
  });
});

describe('Web: de donde vienen', () => {
  it('cuenta las entradas por enlace corto y los ensena para copiar', async () => {
    const DB = makeTestDb();
    await handleSource(new Request('https://eduolihez.com/desde/linkedin', { headers: { 'User-Agent': 'Mozilla/5.0' } }), { DB }, () => NOW);
    const h = await html(answer(GROUPS), { ...(ENV as object), DB } as never);
    expect(h).toContain('De dónde vienen, últimos 30 días');
    expect(h).toContain('<code>/desde/linkedin</code>');
    expect(h).toContain('LinkedIn');
    expect(h).toMatch(/LinkedIn[\s\S]*?>1</);
  });

  it('sin base de datos lo dice y la pagina sigue en pie', async () => {
    expect(await html(answer(GROUPS))).toContain('Sin base de datos no hay recuento de orígenes.');
  });
});
