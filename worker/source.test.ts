// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import worker from './index';
import { handleSource, sourceStats } from './source';
import { makeTestDb } from './test-db';

const NOW = new Date('2026-12-30T10:00:00Z');
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36';

function get(path: string, ua: string = BROWSER, method = 'GET') {
  return new Request(`https://eduolihez.com${path}`, { method, headers: { 'User-Agent': ua, 'CF-Connecting-IP': '203.0.113.7' } });
}

const seeded = async () => makeTestDb();

const events = async (db: ReturnType<typeof makeTestDb>) =>
  (await db.prepare('SELECT type, payload FROM app_events').all<{ type: string; payload: string }>()).results;

describe('handleSource', () => {
  it.each(['linkedin', 'github', 'cv'])('cuenta la entrada desde %s y manda a la portada', async (source) => {
    const db = await seeded();
    const res = await handleSource(get(`/desde/${source}`), { DB: db }, () => NOW);
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('https://eduolihez.com/');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await events(db)).toEqual([{ type: `source:${source}`, payload: '{}' }]);
  });

  it('un canal desconocido va a la portada sin contarse', async () => {
    const db = await seeded();
    const res = await handleSource(get('/desde/loquesea'), { DB: db });
    expect(res.status).toBe(302);
    expect(await events(db)).toEqual([]);
  });

  it.each(['LinkedInBot/1.0', 'facebookexternalhit/1.1', 'curl/8.5', ''])('no cuenta la vista previa o el bot «%s»', async (ua) => {
    const db = await seeded();
    expect((await handleSource(get('/desde/linkedin', ua), { DB: db })).status).toBe(302);
    expect(await events(db)).toEqual([]);
  });

  it('no cuenta una petición HEAD', async () => {
    const db = await seeded();
    await handleSource(get('/desde/linkedin', BROWSER, 'HEAD'), { DB: db });
    expect(await events(db)).toEqual([]);
  });

  it('pasado el límite por IP redirige pero no cuenta', async () => {
    const db = await seeded();
    const limit = vi.fn(async () => ({ success: false }));
    const res = await handleSource(get('/desde/cv'), { DB: db, EVENTS_LIMITER: { limit } });
    expect(res.status).toBe(302);
    expect(limit).toHaveBeenCalledWith({ key: 'source:203.0.113.7' });
    expect(await events(db)).toEqual([]);
  });

  it('si el limitador falla, redirige igual', async () => {
    const db = await seeded();
    const limit = vi.fn(async () => {
      throw new Error('caido');
    });
    expect((await handleSource(get('/desde/cv'), { DB: db, EVENTS_LIMITER: { limit } })).status).toBe(302);
    expect(await events(db)).toEqual([]);
  });

  it('el Worker enruta /desde/ y apunta sin retrasar la respuesta', async () => {
    const db = await seeded();
    const pending: Promise<unknown>[] = [];
    const res = await worker.fetch(get('/desde/github'), { DB: db } as never, { waitUntil: (p) => pending.push(p) });
    expect(res.status).toBe(302);
    await Promise.all(pending);
    expect((await events(db)).map((e) => e.type)).toEqual(['source:github']);
  });
});

describe('sourceStats', () => {
  it('suma por canal los últimos 30 días, con ceros para los que no tienen', async () => {
    const db = await seeded();
    for (const s of ['linkedin', 'linkedin', 'cv']) await handleSource(get(`/desde/${s}`), { DB: db }, () => NOW);
    await handleSource(get('/desde/github'), { DB: db }, () => new Date('2026-11-01T00:00:00Z'));
    expect(await sourceStats(db, () => NOW)).toEqual([
      { source: 'linkedin', n: 2 },
      { source: 'github', n: 0 },
      { source: 'cv', n: 1 },
    ]);
  });

  it('sin base de datos o si falla, devuelve null', async () => {
    expect(await sourceStats(undefined)).toBeNull();
    const broken = { prepare: () => { throw new Error('D1'); } };
    expect(await sourceStats(broken as never)).toBeNull();
  });
});
