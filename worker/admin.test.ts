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
const get = (path: string, auth = true, cookie?: string, base = ORIGIN, method = 'GET') =>
  handleAdmin(
    new Request(base + path, { method, headers: { ...(auth ? { 'Cf-Access-Jwt-Assertion': token } : {}), ...(cookie ? { Cookie: cookie } : {}) } }),
    env(),
    { fetchFn, now: () => NOW },
  );
/** Cookie que hay que devolver en el GET siguiente (nombre=valor) a partir del Set-Cookie. */
const cookieOf = (res: Response) => (res.headers.get('Set-Cookie') ?? '').split(';')[0];
const KEY_RE = /value="([a-f0-9]{64})"/;
/** Sigue el 303 con la cookie flash y devuelve la pagina del GET. */
const follow = async (res: Response) => {
  expect(res.status).toBe(303);
  const page = await get(res.headers.get('Location')!, true, cookieOf(res));
  return { page, html: await page.text() };
};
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
    expect(res.headers.get('Location')).toBe('/admin/app/bloomgram');
    expect(await res.text()).toBe('');
    const key = KEY_RE.exec((await follow(res)).html)?.[1];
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
    const a = KEY_RE.exec((await follow(await post('/admin/apps', { slug: 'rot', display_name: 'Rot' }))).html)![1];
    const b = KEY_RE.exec((await follow(await post('/admin/app/rot/key', {}))).html)![1];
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
    const bad = await post('/admin/app/del/delete', { confirm: 'nope' });
    expect(bad.headers.get('Location')).toBe('/admin/app/del');
    expect((await follow(bad)).html).toContain('no coincide');
    expect(db.raw.prepare("SELECT 1 FROM apps WHERE slug='del'").get()).toBeTruthy();
    const res = await post('/admin/app/del/delete', { confirm: 'del' });
    expect(res.headers.get('Location')).toBe('/admin');
    expect((await follow(res)).html).toContain('Proyecto del borrado');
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

describe('flash (POST 303 a GET)', () => {
  it('la clave se ve una vez: el GET con cookie la ensena y la borra; el siguiente no', async () => {
    const res = await post('/admin/apps', { slug: 'once', display_name: 'Once' });
    expect(res.headers.get('Set-Cookie')).toMatch(/^__Host-flash=[A-Za-z0-9_-]+; HttpOnly; Secure; SameSite=Strict; Path=\/; Max-Age=60$/);
    const { page, html } = await follow(res);
    const key = KEY_RE.exec(html)![1];
    expect(html).toContain('Proyecto creado.');
    expect(page.headers.get('Set-Cookie')).toBe('__Host-flash=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');
    const again = await get('/admin/app/once');
    expect(again.headers.get('Set-Cookie')).toBeNull();
    const html2 = await again.text();
    expect(html2).not.toContain(key);
    expect(html2).not.toContain('Proyecto creado.');
  });
  it('recargar el detalle tras rotar no vuelve a rotar la clave', async () => {
    await post('/admin/apps', { slug: 'rel', display_name: 'Rel' });
    const rot = await post('/admin/app/rel/key', {});
    const hash = () => (db.raw.prepare("SELECT key_hash FROM apps WHERE slug='rel'").get() as { key_hash: string }).key_hash;
    const h1 = hash();
    expect((await follow(rot)).html).toContain('La anterior ya no vale');
    await get('/admin/app/rel');
    await get('/admin/app/rel');
    expect(hash()).toBe(h1);
  });
  it('en http usa la cookie flash sin Secure ni prefijo __Host-', async () => {
    const LOCAL = 'http://localhost:8787';
    const res = await handleAdmin(
      new Request(LOCAL + '/admin/apps', { method: 'POST', headers: { 'Cf-Access-Jwt-Assertion': token, Origin: LOCAL }, body: new URLSearchParams({ slug: 'loc', display_name: 'Loc' }) }),
      env(),
      { fetchFn, now: () => NOW },
    );
    expect(res.status).toBe(303);
    expect(res.headers.get('Set-Cookie')).toMatch(/^flash=[A-Za-z0-9_-]+; HttpOnly; SameSite=Strict; Path=\/; Max-Age=60$/);
    const page = await get('/admin/app/loc', true, cookieOf(res), LOCAL);
    expect(KEY_RE.test(await page.text())).toBe(true);
    expect(page.headers.get('Set-Cookie')).toBe('flash=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  });
  it('una cookie flash corrupta se borra y la pagina sale normal', async () => {
    const res = await get('/admin', true, '__Host-flash=%%%nope');
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie')).toContain('Max-Age=0');
    expect(await res.text()).not.toContain('class="key"');
  });
  it('guardar origenes redirige con aviso; acciones sobre un slug inexistente dan 404', async () => {
    await post('/admin/apps', { slug: 'ori', display_name: 'Ori' });
    const res = await post('/admin/app/ori/origins', { origins: 'https://a.com' });
    expect(res.headers.get('Location')).toBe('/admin/app/ori');
    expect((await follow(res)).html).toContain('Orígenes guardados.');
    expect((await post('/admin/app/nadie/key', {})).status).toBe(404);
    expect((await post('/admin/app/nadie/origins', { origins: '' })).status).toBe(404);
    expect((await post('/admin/app/nadie/delete', { confirm: 'nadie' })).status).toBe(404);
    expect((await post('/admin/app/nadie/otra', {})).status).toBe(404);
  });
  it('HEAD da las cabeceras sin cuerpo y no consume el flash', async () => {
    const res = await post('/admin/apps', { slug: 'hd', display_name: 'Hd' });
    const head = await get('/admin/app/hd', true, cookieOf(res), ORIGIN, 'HEAD');
    expect(head.status).toBe(200);
    expect(head.headers.get('Content-Type')).toContain('text/html');
    expect(head.headers.get('Set-Cookie')).toBeNull();
    expect(await head.text()).toBe('');
    expect(KEY_RE.test((await follow(res)).html)).toBe(true);
  });
  it('405 para otros metodos', async () => {
    expect((await get('/admin', true, undefined, ORIGIN, 'PUT')).status).toBe(405);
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
