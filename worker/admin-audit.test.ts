// @vitest-environment node
// Auditoria del panel (registro, pantalla, purga) y tests de huecos del router.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAccessCache } from './access';
import { handleAdmin } from './admin';
import { sha256Hex } from './db';
import { makeTestDb } from './test-db';

const HOST = 'edu.cloudflareaccess.com';
const AUD = 'aud-1';
const NOW = new Date('2026-12-02T10:00:00Z');
const T = Math.floor(NOW.getTime() / 1000);
const ORIGIN = 'https://eduolihez.com';
const EMAIL = 'edu@example.com';
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
let token: string;
let jwk: JsonWebKey;
let db: ReturnType<typeof makeTestDb>;

const fetchFn = (async (u: string | URL | Request) =>
  String(u).includes('/cdn-cgi/access/certs') ? new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] })) : new Response('{}', { status: 403 })) as typeof fetch;
const env = (withDb = true) => ({ DB: withDb ? db : undefined, ACCESS_TEAM_DOMAIN: HOST, ACCESS_AUD: AUD, CF_API_TOKEN: undefined });
const deps = { fetchFn, now: () => NOW };
const req = (path: string, method = 'GET', headers: Record<string, string> = {}, body?: Record<string, string>) =>
  new Request(ORIGIN + path, { method, headers: { 'Cf-Access-Jwt-Assertion': token, ...headers }, body: body ? new URLSearchParams(body) : undefined });
const get = (path: string, method = 'GET', withDb = true) => handleAdmin(req(path, method), env(withDb), deps);
const post = (path: string, fields: Record<string, string> = {}, headers: Record<string, string> = { Origin: ORIGIN }, withDb = true) =>
  handleAdmin(req(path, 'POST', headers, fields), env(withDb), deps);
const KEY_RE = /value="([a-f0-9]{64})"/;
const cookieOf = (res: Response) => (res.headers.get('Set-Cookie') ?? '').split(';')[0];
/** Clave mostrada tras un POST con 303 (sigue la redireccion con la cookie flash). */
const keyOf = async (res: Response) => {
  const page = await handleAdmin(req(res.headers.get('Location')!, 'GET', { Cookie: cookieOf(res) }), env(), deps);
  return KEY_RE.exec(await page.text())![1];
};
const audit = () => db.raw.prepare('SELECT at, actor, action, app_slug, detail FROM admin_audit ORDER BY id').all() as { at: number; actor: string; action: string; app_slug: string | null; detail: string | null }[];
const appsCount = () => (db.raw.prepare('SELECT COUNT(*) n FROM apps').get() as { n: number }).n;

beforeAll(async () => {
  const pair = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const h = b64({ alg: 'RS256', kid: 'k1' });
  const p = b64({ aud: [AUD], iss: `https://${HOST}`, exp: T + 3600, email: EMAIL });
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(`${h}.${p}`));
  token = `${h}.${p}.${Buffer.from(sig).toString('base64url')}`;
});
beforeEach(() => {
  resetAccessCache();
  db = makeTestDb();
});
afterEach(() => vi.restoreAllMocks());

describe('registro de auditoria', () => {
  it('crear, rotar, origenes y borrar dejan una fila cada uno con el email de Access y recuentos', async () => {
    await post('/admin/apps', { slug: 'aud', display_name: 'Aud', origins: 'https://a.com https://b.com' });
    await post('/admin/app/aud/key');
    await post('/admin/app/aud/origins', { origins: 'https://c.com' });
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type) SELECT apps.id, 'evt-' || j.value, 'x' FROM apps, json_each('[10000001,10000002,10000003]') j WHERE slug='aud'").run();
    await post('/admin/app/aud/delete', { confirm: 'aud' });
    expect(audit()).toEqual([
      { at: T, actor: EMAIL, action: 'app.create', app_slug: 'aud', detail: '{"origins":2}' },
      { at: T, actor: EMAIL, action: 'app.key_rotate', app_slug: 'aud', detail: null },
      { at: T, actor: EMAIL, action: 'app.origins_update', app_slug: 'aud', detail: '{"before":2,"after":1}' },
      { at: T, actor: EMAIL, action: 'app.delete', app_slug: 'aud', detail: '{"events":3}' },
    ]);
  });
  it('las acciones que fallan o no cambian nada no se registran', async () => {
    await post('/admin/apps', { slug: 'A B', display_name: 'x' }); // 422
    await post('/admin/apps', { slug: 'dup', display_name: 'Dup' });
    await post('/admin/apps', { slug: 'dup', display_name: 'Dup' }); // 409
    await post('/admin/app/nadie/key'); // 404
    await post('/admin/app/nadie/origins', { origins: '' }); // 404
    await post('/admin/app/nadie/delete', { confirm: 'nadie' }); // 404
    await post('/admin/app/dup/delete', { confirm: 'otro' }); // confirmacion que no coincide
    await post('/admin/apps', { slug: 'csrf', display_name: 'x' }, { Origin: 'https://evil.com' }); // 403
    expect(audit().map((r) => r.action)).toEqual(['app.create']);
  });
  it('el log nunca contiene la clave ni su hash (D1, pantalla ni console.warn)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const k1 = await keyOf(await post('/admin/apps', { slug: 'sec', display_name: 'Sec' }));
    const k2 = await keyOf(await post('/admin/app/sec/key'));
    const secrets = [k1, k2, await sha256Hex(k1), await sha256Hex(k2)];
    const dump = JSON.stringify(db.raw.prepare('SELECT * FROM admin_audit').all());
    const html = await (await get('/admin/auditoria')).text();
    db.raw.exec('DROP TABLE admin_audit');
    await post('/admin/app/sec/key');
    const logged = JSON.stringify(warn.mock.calls);
    expect(warn).toHaveBeenCalled();
    for (const s of secrets) {
      expect(dump).not.toContain(s);
      expect(html).not.toContain(s);
      expect(logged).not.toContain(s);
    }
    expect(logged).not.toContain(EMAIL);
  });
  it('con la tabla de auditoria ausente las cuatro acciones siguen (303) y avisan por consola', async () => {
    db.raw.exec('DROP TABLE admin_audit');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await post('/admin/apps', { slug: 'sin', display_name: 'Sin' })).status).toBe(303);
    expect((await post('/admin/app/sin/key')).status).toBe(303);
    expect((await post('/admin/app/sin/origins', { origins: 'https://a.com' })).status).toBe(303);
    expect(JSON.parse((db.raw.prepare("SELECT allowed_origins FROM apps WHERE slug='sin'").get() as { allowed_origins: string }).allowed_origins)).toEqual(['https://a.com']);
    const del = await post('/admin/app/sin/delete', { confirm: 'sin' });
    expect(del.status).toBe(303);
    expect(del.headers.get('Location')).toBe('/admin');
    expect(appsCount()).toBe(1); // solo la web
    expect(warn).toHaveBeenCalledTimes(4);
  });
});
