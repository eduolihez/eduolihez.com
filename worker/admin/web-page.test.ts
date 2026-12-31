// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearWebStatsCache } from '../webstats';
import { handleCv } from '../cv';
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
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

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
  it('los errores 5xx, por dia y con el codigo explicado', async () => {
    const h = await html(answer([group('2026-12-14', 9, 9, [[200, 40], [526, 1200]]), group('2026-12-15', 9, 9, [[521, 2], [599, 1]])]));
    expect(h).toContain('<h3>Errores 5xx, por día</h3>');
    const rows = [...h.matchAll(/<tr[^>]*><th[^>]*>(\d+ dic)<\/th><td[^>]*>([^<]*)<\/td><td[^>]*>([^<]*)<\/td><\/tr>/g)].map((m) => m.slice(1));
    expect(rows).toEqual([
      ['15 dic', '521 · servidor de origen caído', '2'],
      ['15 dic', '599', '1'],
      ['14 dic', '526 · certificado del origen no válido', '1200'],
    ]);
    expect(h).toContain('Cuentan todo el dominio, subdominios incluidos.');
    expect(h).not.toContain('filas más recientes');
  });
  it('con muchos errores enseña 12 filas y dice lo que falta', async () => {
    const days = Array.from({ length: 14 }, (_, i) => group(`2026-12-${String(i + 1).padStart(2, '0')}`, 9, 9, [[503, i + 1]]));
    const h = await html(answer(days));
    expect(h.match(/503 · servicio no disponible/g)).toHaveLength(12);
    expect(h).toContain('Salen las 12 filas más recientes de 14.');
  });
  it('sin errores no sale la tabla', async () => {
    const h = await html(answer([group('2026-12-15', 9, 9, [[200, 40]])]));
    expect(h).toMatch(/Errores 5xx<\/dt><dd>0</);
    expect(h).not.toMatch(/Errores 5xx, por día|subdominios incluidos/);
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
const rumDetail = {
  days: [{ sum: { visits: 5 }, dimensions: { date: '2026-12-26' } }, { sum: { visits: 12 }, dimensions: { date: '2026-12-27' } }],
  countries: [{ sum: { visits: 40 }, dimensions: { countryName: 'ES' } }, { sum: { visits: 3 }, dimensions: { countryName: '' } }],
  routes: [
    { sum: { visits: 9 }, dimensions: { refererHost: '', requestPath: '/' } },
    { sum: { visits: 4 }, dimensions: { refererHost: 'google.com', requestPath: '/blog/<kql>' } },
  ],
};
/** Zona, cuenta y detalle de la cuenta responden cada uno con lo suyo; sin `detail`, Cloudflare rechaza esa consulta. */
const both = (account: unknown, zone: unknown[] = WEEK, detail: unknown = null) =>
  vi.fn(async (_u: string, init: RequestInit) => {
    const body = String(init.body);
    if (body.includes('countryName')) return new Response(JSON.stringify(detail ? { data: { viewer: { accounts: [detail] } } } : { data: null, errors: [{ message: 'unknown field <countryName>' }] }));
    return new Response(JSON.stringify(body.includes('accountTag') ? { data: { viewer: { accounts: [account] } } } : { data: { viewer: { zones: [{ httpRequests1dGroups: zone }] } } }));
  }) as unknown as typeof fetch;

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

describe('Web: detalle de las visitas', () => {
  it('ensena las visitas por dia, los paises y de que web a que pagina', async () => {
    const h = await html(both(rumAccount, WEEK, rumDetail), RUM_ENV, 'dias=7');
    expect(h).toContain('<h3>Visitas por día</h3>');
    expect(h).toContain('<span>22 dic</span><span>Máximo 12, el 27 dic</span>');
    expect(h).toContain('Países, por visitas');
    expect(h).toMatch(/>ES<\/span><\/th><td[^>]*>40</);
    expect(h).toMatch(/Sin identificar<\/th><td[^>]*>3</);
    expect(h).toContain('De qué web a qué página');
    expect(h).toMatch(/google\.com<\/th><td[^>]*>\/blog\/&lt;kql&gt;<\/td><td[^>]*>4</);
    expect(h).not.toContain('/blog/<kql>');
  });
  it('sin visitas de otras webs lo dice', async () => {
    expect(await html(both(rumAccount, WEEK, { ...rumDetail, routes: [] }), RUM_ENV)).toContain('Ninguna otra web ha traído visitas.');
  });
  it('si Cloudflare rechaza el detalle, avisa y lo demas sigue', async () => {
    const h = await html(both(rumAccount), RUM_ENV, 'dias=7');
    expect(h).toContain('Faltan las visitas por día, los países y el cruce entre webs y páginas.');
    expect(h).toContain('<a class="button-ghost" href="/admin/web?dias=7">Volver a intentarlo</a>');
    expect(h).toMatch(/Visitas<\/dt><dd>60</);
    expect(h).toContain('Páginas más vistas');
    expect(h).toMatch(/Páginas vistas<\/dt><dd>66</);
    expect(h).not.toContain('Países, por visitas');
    expect(h).toContain('unknown field &lt;countryName&gt;');
  });
});

const T = NOW.getTime() / 1000;
const DAY = 86400;
const withDb = (DB: unknown) => ({ ...(ENV as object), DB }) as never;
const addCv = (DB: ReturnType<typeof makeTestDb>, lang: string, t: number) =>
  DB.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) SELECT id, ?, ?, ? FROM apps WHERE slug = 'eduolihez-web'").run(`${lang}-${t}`, `cv:${lang}`, t);
const addMessage = (DB: ReturnType<typeof makeTestDb>, t: number) =>
  DB.raw.prepare("INSERT INTO contact_messages (created_at, name, email, message) VALUES (?, 'n', 'a@b.co', 'm')").run(t);

describe('Web: resultados', () => {
  it('va lo primero y cuenta una apertura real del CV y un mensaje', async () => {
    const DB = makeTestDb();
    const ASSETS = { fetch: async () => new Response('%PDF', { headers: { 'Content-Type': 'application/pdf' } }) };
    await handleCv(new Request('https://eduolihez.com/cv/eduardo-olivares-cv-en.pdf', { headers: { 'User-Agent': 'Mozilla/5.0' } }), { DB, ASSETS } as never, () => NOW);
    addMessage(DB, T - DAY);
    const h = await html(answer(GROUPS), withDb(DB));
    expect(h.indexOf('Resultados, últimos 30 días')).toBeGreaterThan(-1);
    expect(h.indexOf('Resultados, últimos 30 días')).toBeLessThan(h.indexOf('Visitas, últimos 30 días'));
    expect(h).toMatch(/CV abiertos<\/dt><dd>1<small>aún no hay con qué comparar</);
    expect(h).toMatch(/Mensajes recibidos<\/dt><dd>1<small>aún no hay con qué comparar</);
    expect(h).toMatch(/Inglés<\/th><td[^>]*>1</);
    expect(h).toMatch(/Español<\/th><td[^>]*>0</);
    expect(h).toMatch(/Catalán<\/th><td[^>]*>0</);
    expect(h).toContain('Las aperturas del CV se cuentan desde el 28 de diciembre');
  });
  it('con historia de sobra compara con el periodo anterior', async () => {
    const DB = makeTestDb();
    for (const d of [1, 2, 3, 8, 9, 20]) addCv(DB, 'es', T - d * DAY);
    for (const d of [1, 8, 9, 20]) addMessage(DB, T - d * DAY);
    const h = await html(answer(WEEK), withDb(DB), 'dias=7');
    expect(h).toMatch(/CV abiertos<\/dt><dd>3<small>50 % más</);
    expect(h).toMatch(/Mensajes recibidos<\/dt><dd>1<small>50 % menos</);
    expect(h).toMatch(/Español<\/th><td[^>]*>3<\/td><td[^>]*>50 % más</);
    expect(h).toContain('Las aperturas del CV se cuentan desde el 8 de diciembre');
  });
  it('los mensajes se comparan desde que existe el buzón, no desde el más antiguo que queda', async () => {
    const DB = makeTestDb();
    for (const d of [1, 2, 3, 8, 9]) addMessage(DB, T - d * DAY);
    const h = await html(answer(WEEK), withDb(DB), 'dias=7');
    expect(h).toMatch(/Mensajes recibidos<\/dt><dd>3<small>50 % más</);
    expect(h).toContain('Los mensajes, desde el 2 de diciembre; los que borres dejan de contar.');
  });
  it('explica qué suma como apertura y qué días abarca', async () => {
    const h = await html(answer(GROUPS), withDb(makeTestDb()));
    expect(h).toContain('Cada vez que se abre suma, aunque sea la misma persona. No cuentan los bots que se identifican.');
    expect(h).toContain('Aquí los días son de 24 horas, hasta ahora mismo; en las visitas van en UTC.');
  });
  it('sin ninguna apertura todavia lo dice, en vez de dar una fecha', async () => {
    const h = await html(answer(GROUPS), withDb(makeTestDb()));
    expect(h).toMatch(/CV abiertos<\/dt><dd>0</);
    expect(h).toContain('Todavía no se ha apuntado ninguna apertura del CV');
    expect(h).not.toContain('Las aperturas del CV se cuentan desde');
  });
  it('sin base de datos lo dice', async () => {
    expect(await html(answer(GROUPS))).toContain('Sin base de datos no hay recuento del CV ni de los mensajes.');
  });
  it.each([
    ['app_events', 'No se han podido contar las aperturas del CV.', /Mensajes recibidos<\/dt><dd>1<[\s\S]*Los mensajes, desde el/, ['CV abiertos</dt>', 'Cada vez que se abre suma']],
    ['contact_messages', 'No se han podido contar los mensajes.', /CV abiertos<\/dt><dd>1<[\s\S]*Cada vez que se abre suma/, ['Mensajes recibidos</dt>', 'Los mensajes, desde el']],
  ])('si falla %s, avisa y el otro recuento sale con su nota', async (table, warning, other, missing) => {
    const DB = makeTestDb();
    addCv(DB, 'ca', T - DAY);
    addMessage(DB, T - DAY);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = { prepare: (sql: string) => { if (sql.includes(table)) throw new Error('interno'); return DB.prepare(sql); } };
    const h = await html(answer(GROUPS), withDb(broken));
    expect(h).toContain(warning);
    expect(h).toMatch(other);
    for (const text of missing) expect(h).not.toContain(text);
    expect(h).not.toContain('interno');
    expect(h).toMatch(/Páginas vistas<\/dt><dd>430</);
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
