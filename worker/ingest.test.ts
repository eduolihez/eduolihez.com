// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateApiKey, sha256Hex } from './db';
import { handleIngest, MAX_PAYLOAD, purgeOldEvents, recordWebEvent } from './ingest';
import { makeTestDb } from './test-db';

let db: ReturnType<typeof makeTestDb>;
let key: string;
const NOW = new Date('2026-12-02T10:00:00Z');

async function addApp(origins: string[] = []) {
  key = generateApiKey();
  db.raw
    .prepare("INSERT INTO apps (slug, display_name, key_hash, allowed_origins) VALUES ('demo', 'Demo', ?, ?)")
    .run(await sha256Hex(key), JSON.stringify(origins));
}
const post = (body: unknown, headers: Record<string, string> = {}, k: string | null = key) =>
  new Request('https://eduolihez.com/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(k ? { 'X-API-Key': k } : {}), ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const ev = (over: Record<string, unknown> = {}) => ({ event_id: 'evt-0001-abc', type: 'install', payload: { v: 1 }, ...over });
const call = (r: Request, env: Record<string, unknown> = {}) => handleIngest(r, { DB: db, ...env }, { now: () => NOW });

beforeEach(async () => {
  db = makeTestDb();
  await addApp();
});

describe('handleIngest', () => {
  it('guarda un evento valido', async () => {
    const res = await call(post(ev()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, duplicate: false });
    const row = db.raw.prepare('SELECT type, payload, created_at FROM app_events').get() as Record<string, unknown>;
    expect(row.type).toBe('install');
    expect(JSON.parse(row.payload as string)).toEqual({ v: 1 });
    expect(row.created_at).toBe(Math.floor(NOW.getTime() / 1000));
  });
  it('B1: las respuestas JSON llevan nosniff y no-referrer', async () => {
    for (const res of [await call(post(ev())), await call(post(ev(), {}, null))]) {
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.headers.get('Referrer-Policy')).toBe('no-referrer');
    }
  });
  it('deduplica reintentos por event_id', async () => {
    await call(post(ev()));
    const res = await call(post(ev()));
    expect(await res.json()).toEqual({ ok: true, duplicate: true });
    expect((db.raw.prepare('SELECT COUNT(*) n FROM app_events').get() as { n: number }).n).toBe(1);
  });
  it('rechaza clave ausente, mal formada o desconocida con 401', async () => {
    expect((await call(post(ev(), {}, null))).status).toBe(401);
    expect((await call(post(ev(), {}, 'abc'))).status).toBe(401);
    expect((await call(post(ev(), {}, 'a'.repeat(64)))).status).toBe(401);
  });
  it('una app sin clave no autentica', async () => {
    db.raw.prepare('UPDATE apps SET key_hash = NULL').run();
    expect((await call(post(ev()))).status).toBe(401);
  });
  it('valida origen solo cuando llega Origin', async () => {
    db.raw.prepare("UPDATE apps SET allowed_origins = '[\"https://demo.app\"]'").run();
    expect((await call(post(ev(), { Origin: 'https://evil.com' }))).status).toBe(403);
    const ok = await call(post(ev({ event_id: 'evt-0002-abc' }), { Origin: 'https://demo.app' }));
    expect(ok.status).toBe(200);
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://demo.app');
    expect((await call(post(ev({ event_id: 'evt-0003-abc' })))).status).toBe(200); // sin Origin (programa)
  });
  it('valida campos', async () => {
    expect((await call(post('no json'))).status).toBe(400);
    expect((await call(post([]))).status).toBe(400);
    expect((await call(post(ev({ event_id: 'x' })))).status).toBe(400);
    expect((await call(post(ev({ type: 'Bad Type!' })))).status).toBe(400);
    expect((await call(post(ev({ payload: [1] })))).status).toBe(400);
    expect((await call(post(ev({ payload: { x: 'a'.repeat(MAX_PAYLOAD) } })))).status).toBe(413);
    expect((await call(post('x'.repeat(20_000)))).status).toBe(413);
  });
  // El cuerpo va como texto: un literal de JS ya llegaria redondeado al test.
  const withPayload = (payload: string) => post(`{"event_id":"evt-0001-abc","type":"install","payload":${payload}}`);
  const stored = () => db.raw.prepare('SELECT payload FROM app_events').all().map((r) => (r as { payload: string }).payload);
  it.each([
    ['un ID largo', '{"user":123456789012345678}'],
    ['el primer entero no seguro', '{"n":9007199254740992}'],
    ['uno negativo', '{"n":-9007199254740993}'],
    ['uno anidado', '{"a":[{"b":null},{"ids":[1,123456789012345678]}]}'],
    ['uno que desborda a Infinity (se guardaria null)', '{"n":1e400}'],
  ])('rechaza enteros que perderian cifras: %s', async (_name, payload) => {
    const res = await call(withPayload(payload));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, error: 'unsafe_integer', hint: expect.stringContaining('string') });
    expect(stored()).toEqual([]);
  });
  it('acepta el mayor entero seguro, decimales y el ID largo como texto', async () => {
    const payload = '{"max":9007199254740991,"min":-9007199254740991,"f":0.5,"user":"123456789012345678"}';
    expect((await call(withPayload(payload))).status).toBe(200);
    expect(stored()).toEqual([payload]);
  });
  it('tras el rechazo, el mismo event_id entra con el ID como texto', async () => {
    await call(withPayload('{"user":123456789012345678}'));
    const res = await call(withPayload('{"user":"123456789012345678"}'));
    expect(await res.json()).toEqual({ ok: true, duplicate: false });
  });
  it('aplica el limite por IP antes de mirar la clave', async () => {
    const limiter = { limit: async () => ({ success: false }) };
    const res = await call(post(ev(), {}, 'a'.repeat(64)), { EVENTS_LIMITER: limiter });
    expect(res.status).toBe(429);
  });
  it('responde 503 sin D1 y 405 con otro metodo', async () => {
    expect((await handleIngest(post(ev()), {})).status).toBe(503);
    expect((await call(new Request('https://eduolihez.com/api/events'))).status).toBe(405);
  });
  it('preflight: solo refleja origenes declarados', async () => {
    db.raw.prepare("UPDATE apps SET allowed_origins = '[\"https://demo.app\"]'").run();
    const pre = (o: string) => call(new Request('https://eduolihez.com/api/events', { method: 'OPTIONS', headers: { Origin: o } }));
    expect((await pre('https://demo.app')).headers.get('Access-Control-Allow-Origin')).toBe('https://demo.app');
    expect((await pre('https://evil.com')).headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
  it('el limite por IP tambien frena los preflight, sin tocar D1', async () => {
    const prepare = vi.fn();
    const env = { DB: { prepare } as never, EVENTS_LIMITER: { limit: async () => ({ success: false }) } };
    const res = await handleIngest(new Request('https://eduolihez.com/api/events', { method: 'OPTIONS', headers: { Origin: 'https://a.b' } }), env);
    expect(res.status).toBe(429);
    expect(prepare).not.toHaveBeenCalled();
  });
});

describe('recordWebEvent / purgeOldEvents', () => {
  it('registra eventos de la web en su app interna y tolera fallos', async () => {
    await recordWebEvent(db, 'contact_sent', { status: 200 }, () => NOW);
    const row = db.raw.prepare("SELECT a.slug, e.type FROM app_events e JOIN apps a ON a.id = e.app_id").get() as { slug: string; type: string };
    expect(row).toMatchObject({ slug: 'eduolihez-web', type: 'contact_sent' });
    await expect(recordWebEvent(undefined, 'contact_sent')).resolves.toBeUndefined();
    await expect(recordWebEvent({ prepare: () => { throw new Error('x'); } } as never, 'contact_sent')).resolves.toBeUndefined();
  });
  it('purga los eventos de mas de 400 dias', async () => {
    const t = Math.floor(NOW.getTime() / 1000);
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) VALUES (1, 'old-event-1', 'x', ?), (1, 'new-event-1', 'x', ?)").run(t - 401 * 86400, t - 10);
    await purgeOldEvents(db, () => NOW);
    expect((db.raw.prepare('SELECT event_id FROM app_events').all() as { event_id: string }[]).map((r) => r.event_id)).toEqual(['new-event-1']);
  });
});
