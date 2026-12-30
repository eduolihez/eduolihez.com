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
const html = async (fetchFn: typeof fetch, env = ENV, query = '') => (await web(env, { fetchFn, now: () => NOW }, E, null, null, new URLSearchParams(query))).text();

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
    for (const x of ['Correctas (2xx)', 'Redirecciones (3xx)', 'No encontradas (4xx)', 'Errores (5xx)', '76 %', 'Peticiones a Cloudflare, bots incluidos.']) expect(h).toContain(x);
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
    expect(h).toContain('<a class="button-ghost" href="/admin/web?dias=30">Volver a intentarlo</a>');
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

/** Del 14 al 27-dic: 7 días de 10 páginas y 10 visitantes, y 7 de 11 y 20. */
const WEEK = Array.from({ length: 14 }, (_, i) => group(`2026-12-${14 + i}`, i < 7 ? 10 : 11, i < 7 ? 10 : 20, [[200, 40]]));
const RUM_ENV = { ...(ENV as object), CF_ACCOUNT_ID: 'acc' } as never;
const rumAccount = {
  total: [{ count: 120, sum: { visits: 60 } }],
  prev: [{ count: 100, sum: { visits: 80 } }],
  older: [{ count: 1 }],
  pages: [{ count: 70, dimensions: { requestPath: '/blog/<x>' } }],
  referrers: [{ sum: { visits: 9 }, dimensions: { refererHost: '' } }, { sum: { visits: 4 }, dimensions: { refererHost: 'google.com' } }],
  devices: [{ count: 80, dimensions: { deviceType: 'mobile' } }, { count: 40, dimensions: { deviceType: '' } }],
  browsers: [{ count: 120, dimensions: { userAgentBrowser: 'Firefox' } }],
};
/** Zona y cuenta responden cada una con lo suyo. */
const both = (account: unknown, zone: unknown[] = WEEK) =>
  vi.fn(async (_u: string, init: RequestInit) =>
    new Response(JSON.stringify(String(init.body).includes('accountTag') ? { data: { viewer: { accounts: [account] } } } : { data: { viewer: { zones: [{ httpRequests1dGroups: zone }] } } })),
  ) as unknown as typeof fetch;

describe('Web: periodo', () => {
  it('por defecto 30 dias, sin comparar, y marca el enlace', async () => {
    const h = await html(answer(GROUPS), ENV, 'dias=999');
    expect(h).toContain('Visitas, últimos 30 días');
    expect(h).toMatch(/href="\/admin\/web\?dias=30"[^>]*aria-current/);
    expect(h).toMatch(/Páginas vistas<\/dt><dd>430<\/dd>/);
  });
  it('a 7 dias compara con los 7 anteriores y no los suma', async () => {
    const h = await html(answer(WEEK), ENV, 'dias=7');
    expect(h).toContain('Visitas, últimos 7 días');
    expect(h).toMatch(/Páginas vistas<\/dt><dd>66<small>10 % más</);
    expect(h).toMatch(/Visitantes al día<\/dt><dd>20<small>media, 100 % más</);
    expect(h).toMatch(/href="\/admin\/web\?dias=7"[^>]*aria-current/);
    expect(h).toContain('La comparación es entre los 7 últimos días completos y los 7 de antes.');
  });
  it('sin la semana anterior completa no saca porcentajes', async () => {
    const h = await html(both({ ...rumAccount, older: [] }, WEEK.slice(1)), RUM_ENV, 'dias=7');
    expect(h).toMatch(/Páginas vistas<\/dt><dd>66<\/dd>/);
    expect(h).toMatch(/Visitantes al día<\/dt><dd>20<small>media<\/small>/);
    expect(h).toMatch(/Visitas<\/dt><dd>60<\/dd>/);
    expect(h).not.toMatch(/La comparación es|Se compara con/);
  });
});

describe('Web: paginas y referentes', () => {
  it('ensena visitas, paginas, referentes, dispositivos y navegadores', async () => {
    const h = await html(both(rumAccount), RUM_ENV, 'dias=7');
    expect(h).toMatch(/Visitas<\/dt><dd>60<small>25 % menos</);
    expect(h).toMatch(/Páginas cargadas<\/dt><dd>120<small>20 % más</);
    for (const x of ['/blog/&lt;x&gt;', 'google.com', 'Directo o sin referente', 'Móvil', 'Sin identificar', 'Firefox']) expect(h).toContain(x);
    expect(h).not.toContain('/blog/<x>');
    expect(h).toContain('Se compara con la semana anterior hasta esta misma hora.');
    expect(h).toContain('No cuenta Chrome sin ventana, el de nuestras pruebas.');
  });
  it('sin CF_ACCOUNT_ID avisa y el trafico sigue', async () => {
    const h = await html(answer(GROUPS));
    expect(h).toContain('Faltan CF_API_TOKEN y CF_ACCOUNT_ID.');
    expect(h).toMatch(/Páginas vistas<\/dt><dd>430</);
  });
  it('sin visitas medidas', async () => {
    expect(await html(both({ total: [] }), RUM_ENV)).toContain('Web Analytics no ha medido visitas en los últimos 30 días.');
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
