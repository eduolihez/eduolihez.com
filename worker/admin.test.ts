// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetAccessCache } from './access';
import { bars, esc, handleAdmin } from './admin';
import { sha256Hex } from './db';
import { makeTestDb } from './test-db';

const HOST = 'edu.cloudflareaccess.com';
const AUD = 'aud-1';
const NOW = new Date('2026-12-02T10:00:00Z');
const ORIGIN = 'https://eduolihez.com';
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
let pair: CryptoKeyPair;
let jwk: JsonWebKey;
let token: string;
let db: ReturnType<typeof makeTestDb>;

const fetchFn = (async (u: string | URL | Request) =>
  String(u).includes('/cdn-cgi/access/certs')
    ? new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] }))
    : new Response(JSON.stringify({}), { status: 403 })) as typeof fetch;
const env = () => ({ DB: db, ACCESS_TEAM_DOMAIN: HOST, ACCESS_AUD: AUD, CF_API_TOKEN: undefined });
const get = (path: string, auth = true) =>
  handleAdmin(new Request(ORIGIN + path, { headers: auth ? { 'Cf-Access-Jwt-Assertion': token } : {} }), env(), { fetchFn, now: () => NOW });
const post = (path: string, fields: Record<string, string>, origin: string | null = ORIGIN) =>
  handleAdmin(
    new Request(ORIGIN + path, { method: 'POST', headers: { 'Cf-Access-Jwt-Assertion': token, ...(origin ? { Origin: origin } : {}) }, body: new URLSearchParams(fields) }),
    env(),
    { fetchFn, now: () => NOW },
  );

beforeAll(async () => {
  pair = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const h = b64({ alg: 'RS256', kid: 'k1' });
  const p = b64({ aud: [AUD], iss: `https://${HOST}`, exp: Math.floor(NOW.getTime() / 1000) + 3600, email: 'edu@example.com' });
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(`${h}.${p}`));
  token = `${h}.${p}.${Buffer.from(sig).toString('base64url')}`;
});
beforeEach(() => {
  resetAccessCache();
  db = makeTestDb();
});

describe('handleAdmin', () => {
  it('sin sesion de Access devuelve 401 y no toca la base', async () => {
    expect((await get('/admin', false)).status).toBe(401);
  });
  it('el resumen muestra la web, el aviso de trafico y las cabeceras de seguridad', async () => {
    const res = await get('/admin');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(res.headers.get('X-Robots-Tag')).toContain('noindex');
    const html = await res.text();
    expect(html).toContain('eduolihez.com');
    expect(html).toContain('Trafico no disponible');
  });
  it('crea un proyecto, enseña la clave una vez y solo guarda su hash', async () => {
    const res = await post('/admin/apps', { slug: 'bloomgram', display_name: 'BloomGram', origins: 'https://bloomgram.app' });
    expect(res.status).toBe(200);
    const key = /value="([a-f0-9]{64})"/.exec(await res.text())?.[1];
    expect(key).toBeTruthy();
    const row = db.raw.prepare("SELECT key_hash, allowed_origins FROM apps WHERE slug='bloomgram'").get() as { key_hash: string; allowed_origins: string };
    expect(row.key_hash).toBe(await sha256Hex(key!));
    expect(row.key_hash).not.toBe(key);
    expect(JSON.parse(row.allowed_origins)).toEqual(['https://bloomgram.app']);
    expect(await (await get('/admin/app/bloomgram')).text()).not.toContain(key!);
  });
  it('rechaza slugs invalidos, reservados y repetidos', async () => {
    expect((await post('/admin/apps', { slug: 'A B', display_name: 'x' })).status).toBe(422);
    expect((await post('/admin/apps', { slug: 'eduolihez-web', display_name: 'x' })).status).toBe(422);
    await post('/admin/apps', { slug: 'dup', display_name: 'Dup' });
    expect((await post('/admin/apps', { slug: 'dup', display_name: 'Dup' })).status).toBe(409);
  });
  it('bloquea POST con otro Origin o sin Origin (CSRF)', async () => {
    expect((await post('/admin/apps', { slug: 'csrf', display_name: 'x' }, 'https://evil.com')).status).toBe(403);
    expect((await post('/admin/apps', { slug: 'csrf', display_name: 'x' }, null)).status).toBe(403);
    expect(db.raw.prepare("SELECT 1 FROM apps WHERE slug='csrf'").get()).toBeUndefined();
  });
  it('rota la clave: la anterior deja de valer', async () => {
    const a = /value="([a-f0-9]{64})"/.exec(await (await post('/admin/apps', { slug: 'rot', display_name: 'Rot' })).text())![1];
    const b = /value="([a-f0-9]{64})"/.exec(await (await post('/admin/app/rot/key', {})).text())![1];
    expect(a).not.toBe(b);
    const h = (db.raw.prepare("SELECT key_hash FROM apps WHERE slug='rot'").get() as { key_hash: string }).key_hash;
    expect(h).toBe(await sha256Hex(b));
  });
  it('guarda origenes filtrando valores invalidos', async () => {
    await post('/admin/apps', { slug: 'org', display_name: 'Org' });
    await post('/admin/app/org/origins', { origins: 'https://a.com javascript:alert(1) https://b.com/ruta chrome-extension://abcd' });
    const v = JSON.parse((db.raw.prepare("SELECT allowed_origins FROM apps WHERE slug='org'").get() as { allowed_origins: string }).allowed_origins);
    expect(v).toEqual(['https://a.com', 'chrome-extension://abcd']);
  });
  it('borra solo con confirmacion y no toca la app de la web', async () => {
    await post('/admin/apps', { slug: 'del', display_name: 'Del' });
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type) SELECT id, 'evt-del-0001', 'x' FROM apps WHERE slug='del'").run();
    await post('/admin/app/del/delete', { confirm: 'nope' });
    expect(db.raw.prepare("SELECT 1 FROM apps WHERE slug='del'").get()).toBeTruthy();
    const res = await post('/admin/app/del/delete', { confirm: 'del' });
    expect(res.status).toBe(303);
    expect(db.raw.prepare("SELECT 1 FROM apps WHERE slug='del'").get()).toBeUndefined();
    expect((db.raw.prepare('SELECT COUNT(*) n FROM app_events').get() as { n: number }).n).toBe(0);
    expect((await post('/admin/app/eduolihez-web/delete', { confirm: 'eduolihez-web' })).status).toBe(403);
  });
  it('escapa el payload de los eventos (XSS)', async () => {
    await post('/admin/apps', { slug: 'xss', display_name: 'Xss' });
    db.raw.prepare(`INSERT INTO app_events (app_id, event_id, type, payload, created_at) SELECT id, 'evt-xss-0001', 'err', '{"m":"<script>alert(1)</script>"}', ${Math.floor(NOW.getTime() / 1000)} FROM apps WHERE slug='xss'`).run();
    const html = await (await get('/admin/app/xss')).text();
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });
  it('404 para proyecto o ruta inexistente', async () => {
    expect((await get('/admin/app/no-existe')).status).toBe(404);
    expect((await get('/admin/otra')).status).toBe(404);
  });
});

describe('barrel admin.ts', () => {
  it('reexporta handleAdmin, esc y bars de los modulos de admin/', async () => {
    const barrel = await import('./admin');
    const router = await import('./admin/router');
    const components = await import('./admin/components');
    expect(Object.keys(barrel).sort()).toEqual(['bars', 'esc', 'handleAdmin']);
    expect(barrel.handleAdmin).toBe(router.handleAdmin);
    expect(barrel.esc).toBe(components.esc);
    expect(barrel.bars).toBe(components.bars);
  });
});

describe('helpers', () => {
  it('esc escapa HTML y bars no revienta con ceros', () => {
    expect(esc('<a href="x">&\'')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
    expect(bars([0, 0], ['a', 'b'])).toContain('<svg');
    expect(bars([], [])).toContain('Sin datos');
  });
});
