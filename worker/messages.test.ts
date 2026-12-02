// @vitest-environment node
// Buzon de mensajes: lo que se guarda (y lo que NO) al pasar por el formulario.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleContact, type ContactEnv } from './contact';
import type { D1Like } from './db';
import { saveContactMessage } from './messages';
import { makeTestDb } from './test-db';

const NOW = new Date('2026-12-02T10:00:00Z');
const T = Math.floor(NOW.getTime() / 1000);
const UA = 'Mozilla/5.0 TestAgent/9.9';
const GOOD = { name: 'Ana Pérez', email: 'ana@example.com', subject: 'Presupuesto', message: 'Hola\nmundo', lang: 'ca', turnstileToken: 'tok-secreto-123' };
let db: ReturnType<typeof makeTestDb>;

const req = (body: unknown) =>
  new Request('https://eduolihez.com/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://eduolihez.com', 'CF-Connecting-IP': '203.0.113.77', 'User-Agent': UA, Cookie: 'x=galleta' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
function setup(over: Partial<ContactEnv> = {}, turnstileOk = true) {
  const send = vi.fn().mockResolvedValue(undefined);
  const env: ContactEnv = { EMAIL: { send }, TURNSTILE_SECRET: 's3cret', CONTACT_TO: 'dest@example.com', CONTACT_FROM: 'web@example.com', DB: db, ...over };
  const fetchFn = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: turnstileOk })));
  return { env, send, deps: { makeMessage: (from: string, to: string, raw: string) => ({ from, to, raw }), fetchFn: fetchFn as unknown as typeof fetch, now: () => NOW } };
}
const rows = () => db.raw.prepare('SELECT * FROM contact_messages ORDER BY id').all() as Record<string, unknown>[];

beforeEach(() => {
  db = makeTestDb();
});
afterEach(() => vi.restoreAllMocks());

describe('guardado en el buzon desde handleContact', () => {
  it('guarda solo los campos del formulario, con fecha y estado inicial', async () => {
    const { env, deps, send } = setup();
    const res = await handleContact(req(GOOD), env, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(send).toHaveBeenCalledTimes(1);
    expect(rows()).toEqual([{ id: 1, created_at: T, name: 'Ana Pérez', email: 'ana@example.com', subject: 'Presupuesto', message: 'Hola\nmundo', lang: 'ca', status: 'new', starred: 0 }]);
  });
  it('no guarda IP, user-agent, token, cookies ni campos extra', async () => {
    const { env, deps } = setup();
    await handleContact(req({ ...GOOD, extra: 'campo-colado', phone: '600111222' }), env, deps);
    const dump = JSON.stringify(rows());
    for (const s of ['203.0.113.77', 'TestAgent', 'tok-secreto-123', 'galleta', 'campo-colado', '600111222', 's3cret']) expect(dump).not.toContain(s);
    expect(Object.keys(rows()[0]!).sort()).toEqual(['created_at', 'email', 'id', 'lang', 'message', 'name', 'starred', 'status', 'subject']);
  });
  it('guarda lo ya saneado y recortado (longitudes de contact.ts)', async () => {
    const { env, deps } = setup();
    await handleContact(req({ ...GOOD, name: 'x'.repeat(500), message: 'm'.repeat(9000), lang: 'fr' }), env, deps);
    const r = rows()[0]!;
    expect((r.name as string).length).toBe(100);
    expect((r.message as string).length).toBe(3000);
    expect(r.lang).toBe('');
  });
  it('no guarda con honeypot, validacion, Turnstile, limite o fallo del correo', async () => {
    const cases: [ReturnType<typeof setup>, unknown, number][] = [];
    const base = setup();
    cases.push([base, { ...GOOD, website: 'http://spam' }, 200]);
    cases.push([setup(), { ...GOOD, email: 'nope' }, 422]);
    cases.push([setup(), '{roto', 422]);
    cases.push([setup({}, false), GOOD, 403]);
    cases.push([setup(), { ...GOOD, turnstileToken: '' }, 403]);
    cases.push([setup({ CONTACT_LIMITER: { limit: async () => ({ success: false }) } }), GOOD, 429]);
    cases.push([setup({ TURNSTILE_SECRET: undefined }), GOOD, 500]);
    cases.push([setup({ CONTACT_TO: undefined }), GOOD, 500]);
    const failing = setup();
    failing.send.mockRejectedValueOnce(new Error('smtp'));
    cases.push([failing, GOOD, 500]);
    cases.push([setup({ CONTACT_ENABLED: '0' }), GOOD, 503]);
    for (const [s, body, status] of cases) expect((await handleContact(req(body), s.env, s.deps)).status).toBe(status);
    expect(rows()).toEqual([]);
  });
  it('sin D1, sin tabla o con D1 roto: el correo sale y la respuesta es la misma', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const throwing: D1Like = {
      prepare() {
        throw new Error('D1_ERROR: ana@example.com fallo raro');
      },
    };
    db.raw.exec('DROP TABLE contact_messages');
    for (const DB of [undefined, db, throwing]) {
      const s = setup({ DB });
      const res = await handleContact(req(GOOD), s.env, s.deps);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true });
      expect(s.send).toHaveBeenCalledTimes(1);
    }
    expect(warn).toHaveBeenCalledTimes(2);
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).toContain('migracion 0003');
    for (const v of [GOOD.name, GOOD.email, GOOD.subject, 'Hola', '203.0.113.77']) expect(logged).not.toContain(v);
  });
});

describe('saveContactMessage', () => {
  it('devuelve true al guardar y false sin D1', async () => {
    const d = { name: 'A', email: 'a@b.co', subject: '', message: 'm', lang: '' };
    expect(await saveContactMessage(db, d, NOW)).toBe(true);
    expect(await saveContactMessage(undefined, d, NOW)).toBe(false);
    expect(rows()).toHaveLength(1);
  });
});
