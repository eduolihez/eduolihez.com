// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import worker from './index';
import { cvStats, handleCv } from './cv';
import { makeTestDb } from './test-db';

const NOW = new Date('2026-12-30T10:00:00Z');
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36';
const ES = '/cv/eduardo-olivares-cv-es.pdf';

function get(path: string, headers: Record<string, string> = {}, method = 'GET') {
  return new Request(`https://eduolihez.com${path}`, {
    method,
    headers: { 'User-Agent': BROWSER, 'CF-Connecting-IP': '203.0.113.7', ...headers },
  });
}

/** Los assets de Cloudflare: devuelven el PDF con sus cabeceras. */
const assets = (status = 200) => ({
  fetch: vi.fn(async (_request: Request) =>
    new Response(status === 304 ? null : '%PDF-1.7', { status, headers: { 'Content-Type': 'application/pdf', ETag: '"abc"' } }),
  ),
});

const events = async (db: ReturnType<typeof makeTestDb>) =>
  (await db.prepare('SELECT type, payload FROM app_events').all<{ type: string; payload: string }>()).results;

describe('handleCv', () => {
  it.each(['es', 'en', 'ca'])('entrega el CV en %s y apunta la apertura con su idioma, sin datos de quien lo abre', async (lang) => {
    const db = makeTestDb();
    const ASSETS = assets();
    const request = get(`/cv/eduardo-olivares-cv-${lang}.pdf`);
    const res = await handleCv(request, { DB: db, ASSETS }, () => NOW);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(await res.text()).toBe('%PDF-1.7');
    expect(ASSETS.fetch).toHaveBeenCalledWith(request);
    expect(await events(db)).toEqual([{ type: `cv:${lang}`, payload: '{}' }]);
  });

  it.each([
    ['un bot', { 'User-Agent': 'Googlebot/2.1' }],
    ['un cliente sin navegador', { 'User-Agent': '' }],
    ['una precarga del navegador', { 'Sec-Purpose': 'prefetch;prerender' }],
    ['un trozo posterior del mismo PDF', { Range: 'bytes=65536-131071' }],
    ['el final del PDF', { Range: 'bytes=-1024' }],
  ])('no cuenta %s, pero entrega el PDF', async (_caso, headers) => {
    const db = makeTestDb();
    const res = await handleCv(get(ES, headers as Record<string, string>), { DB: db, ASSETS: assets() }, () => NOW);
    expect(res.status).toBe(200);
    expect(await events(db)).toEqual([]);
  });

  it('no cuenta una petición HEAD', async () => {
    const db = makeTestDb();
    await handleCv(get(ES, {}, 'HEAD'), { DB: db, ASSETS: assets() }, () => NOW);
    expect(await events(db)).toEqual([]);
  });

  it('cuenta la descarga por trozos una sola vez: el que empieza en 0', async () => {
    const db = makeTestDb();
    const env = { DB: db, ASSETS: assets(206) };
    await handleCv(get(ES, { Range: 'bytes=0-65535' }), env, () => NOW);
    await handleCv(get(ES, { Range: 'bytes=65536-' }), env, () => NOW);
    expect(await events(db)).toHaveLength(1);
  });

  it('volver a abrirlo desde la caché (304) también es una apertura', async () => {
    const db = makeTestDb();
    const res = await handleCv(get(ES, { 'If-None-Match': '"abc"' }), { DB: db, ASSETS: assets(304) }, () => NOW);
    expect(res.status).toBe(304);
    expect(await events(db)).toHaveLength(1);
  });

  it('no cuenta si el PDF no se ha podido entregar', async () => {
    const db = makeTestDb();
    const res = await handleCv(get(ES), { DB: db, ASSETS: assets(404) }, () => NOW);
    expect(res.status).toBe(404);
    expect(await events(db)).toEqual([]);
  });

  it.each(['/cv/', '/cv/otro.pdf', '/cv/eduardo-olivares-cv-fr.pdf', '/cv/x/eduardo-olivares-cv-es.pdf'])('%s pasa a los assets sin contarse', async (path) => {
    const db = makeTestDb();
    const ASSETS = assets();
    await handleCv(get(path), { DB: db, ASSETS }, () => NOW);
    expect(ASSETS.fetch).toHaveBeenCalledOnce();
    expect(await events(db)).toEqual([]);
  });

  it('por encima del límite entrega el PDF sin contarlo, con un cupo aparte del de /desde/', async () => {
    const db = makeTestDb();
    const limit = vi.fn(async () => ({ success: false }));
    const res = await handleCv(get(ES), { DB: db, ASSETS: assets(), VISITS_LIMITER: { limit } }, () => NOW);
    expect(res.status).toBe(200);
    expect(limit).toHaveBeenCalledWith({ key: 'cv:203.0.113.7' });
    expect(await events(db)).toEqual([]);
  });

  it('entrega el PDF aunque fallen el límite o la base de datos, o no haya ninguna', async () => {
    const limit = vi.fn(async () => { throw new Error('límite caído'); });
    const roto = { prepare: () => { throw new Error('D1 caído'); } } as never;
    for (const env of [{ DB: makeTestDb(), VISITS_LIMITER: { limit } }, { DB: roto }, {}]) {
      const res = await handleCv(get(ES), { ...env, ASSETS: assets() }, () => NOW);
      expect(await res.text()).toBe('%PDF-1.7');
    }
  });

  it('Cloudflare pasa /cv/* por el Worker; sin eso los assets lo servirían sin contarlo', () => {
    expect(readFileSync('wrangler.jsonc', 'utf8')).toMatch(/"run_worker_first": \[[^\]]*"\/cv\/\*"/);
  });

  it('Cloudflare no guarda un registro por petición (llevaría IP y user-agent), pero sí los logs propios', () => {
    expect(readFileSync('wrangler.jsonc', 'utf8')).toMatch(/^\s*"observability": \{ "logs": \{ "enabled": true, "invocation_logs": false \} \}/m);
  });

  it('el Worker lo atiende y apunta la apertura después de responder', async () => {
    const db = makeTestDb();
    const pending: Promise<unknown>[] = [];
    const env = { DB: db, ASSETS: assets() } as never;
    const res = await worker.fetch(get(ES), env, { waitUntil: (p: Promise<unknown>) => void pending.push(p) } as never);
    expect(res.status).toBe(200);
    expect(pending).toHaveLength(1);
    await Promise.all(pending);
    expect(await events(db)).toEqual([{ type: 'cv:es', payload: '{}' }]);
  });
});

describe('cvStats', () => {
  const open = (db: ReturnType<typeof makeTestDb>, lang: string, day: string) =>
    handleCv(get(`/cv/eduardo-olivares-cv-${lang}.pdf`), { ASSETS: assets(), DB: db }, () => new Date(`${day}T00:00:00Z`));

  it('el borde entre periodos es del más reciente, y nada se cuenta dos veces', async () => {
    const db = makeTestDb();
    const ins = db.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) SELECT id, ?, 'cv:es', ? FROM apps WHERE slug = 'eduolihez-web'");
    for (const days of [1, 7, 8, 14, 20]) ins.run(`borde-${days}`, NOW.getTime() / 1000 - days * 86400);
    expect((await cvStats(db, () => NOW, 7))?.rows[0]).toEqual({ lang: 'es', n: 2, prev: 2 });
  });

  it('separa por idioma el periodo y el anterior, con ceros para los que no tienen', async () => {
    const db = makeTestDb();
    for (const [lang, day] of [['es', '2026-12-28'], ['es', '2026-12-27'], ['es', '2026-12-20'], ['en', '2026-12-01']] as const) await open(db, lang, day);
    expect(await cvStats(db, () => NOW, 7)).toEqual({
      rows: [
        { lang: 'es', n: 2, prev: 1 },
        { lang: 'en', n: 0, prev: 0 },
        { lang: 'ca', n: 0, prev: 0 },
      ],
      first: Date.parse('2026-12-01T00:00:00Z') / 1000,
    });
  });

  it('no cuenta las entradas por el enlace del CV (/desde/cv)', async () => {
    const db = makeTestDb();
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) SELECT id, 'evt-source-cv-1', 'source:cv', ? FROM apps WHERE slug = 'eduolihez-web'").run(NOW.getTime() / 1000);
    expect(await cvStats(db, () => NOW, 30)).toMatchObject({ rows: [{ n: 0 }, { n: 0 }, { n: 0 }], first: null });
  });

  it('sin base de datos o si falla, devuelve null', async () => {
    expect(await cvStats(undefined, () => NOW, 7)).toBeNull();
    const broken = { prepare: () => { throw new Error('D1'); } };
    expect(await cvStats(broken as never, () => NOW, 7)).toBeNull();
  });
});
