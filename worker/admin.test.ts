// @vitest-environment node
// @ts-expect-error jsdom no trae tipos y no se añade @types/jsdom solo para esto
import { JSDOM } from 'jsdom';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetAccessCache } from './access';
import { bars, esc, handleAdmin } from './admin';
import { notice, section, table } from './admin/components';
import { postOnlyHome } from './admin/router';
import { shortHash } from './admin/styles';
import { sha256Hex } from './db';
import { makeTestDb } from './test-db';
import { clearWebStatsCache } from './webstats';

const HOST = 'edu.cloudflareaccess.com';
const AUD = 'aud-1';
const NOW = new Date('2026-12-02T10:00:00Z');
const ORIGIN = 'https://eduolihez.com';
/** base64url sin Buffer (tsc del Worker no tiene tipos de Node). */
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64 = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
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
  token = `${h}.${p}.${b64url(new Uint8Array(sig))}`;
});
beforeEach(() => {
  resetAccessCache();
  clearWebStatsCache();
  db = makeTestDb();
});

describe('handleAdmin', () => {
  it('sin sesion de Access devuelve 401 y no toca la base', async () => {
    expect((await get('/admin', false)).status).toBe(401);
  });
  it('Hoy muestra pendiente y estado, con las cabeceras de seguridad', async () => {
    const res = await get('/admin');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(res.headers.get('X-Robots-Tag')).toContain('noindex');
    const html = await res.text();
    expect(html).toContain('>Pendiente</h2>');
    expect(html).toContain('>Estado</h2>');
  });
  it('crea un proyecto, enseña la clave una vez y solo guarda su hash', async () => {
    const res = await post('/admin/apps', { slug: 'bloomgram', display_name: 'BloomGram', origins: 'https://bloomgram.app' });
    expect(res.headers.get('Location')).toBe('/admin/app/bloomgram?ver=ajustes');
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
    const evil = await post('/admin/apps', { slug: 'csrf', display_name: 'x' }, 'https://evil.com');
    expect(evil.status).toBe(403);
    const body = await evil.text();
    expect(body).toContain('Origen no válido.');
    expect(body).not.toContain('evil.com');
    expect(body).not.toContain('esperado');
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
  it('regenerar vuelve a Clave y ajustes y enseña la clave solo en el primer GET', async () => {
    const created = (await follow(await post('/admin/apps', { slug: 'una', display_name: 'Una' }))).html;
    expect(created).toContain('>Clave nueva</h2>');
    expect(created).toContain('Cópiala ahora: al salir de esta página no se vuelve a enseñar.');
    expect(created).not.toContain('La anterior ya no funciona.');
    const res = await post('/admin/app/una/key', {});
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe('/admin/app/una?ver=ajustes');
    const first = (await follow(res)).html;
    const key = KEY_RE.exec(first)![1];
    for (const t of ['>Clave nueva</h2>', 'Cópiala ahora: al salir de esta página no se vuelve a enseñar. La anterior ya no funciona.', 'POST /api/events', 'X-API-Key']) expect(first).toContain(t);
    const second = await (await get('/admin/app/una?ver=ajustes')).text();
    expect(second).not.toContain(key!);
    expect(second).not.toContain('>Clave nueva</h2>');
    const audit = db.raw.prepare("SELECT action, detail FROM admin_audit WHERE app_slug='una' ORDER BY id").all() as { action: string }[];
    expect(audit.map((a) => a.action)).toEqual(['app.create', 'app.key_rotate']);
    expect(JSON.stringify(audit)).not.toContain(key!);
  });
  it('generar la primera clave no habla de una anterior', async () => {
    await post('/admin/apps', { slug: 'sin', display_name: 'Sin' });
    db.raw.prepare("UPDATE apps SET key_hash = NULL WHERE slug='sin'").run();
    const { html } = await follow(await post('/admin/app/sin/key', {}));
    expect(html).toMatch(KEY_RE);
    expect(html).toContain('La app ya puede enviar eventos.');
    expect(html).not.toContain('La anterior ya no funciona.');
  });
  it('los origenes se pintan uno por linea y se guardan con saltos, espacios o comas', async () => {
    await post('/admin/apps', { slug: 'lin', display_name: 'Lin' });
    const res = await post('/admin/app/lin/origins', { origins: 'https://a.com\r\nhttps://b.com, https://c.com https://d.com' });
    expect((await follow(res)).html).toMatch(/<textarea[^>]*>https:\/\/a\.com\nhttps:\/\/b\.com\nhttps:\/\/c\.com\nhttps:\/\/d\.com<\/textarea>/);
  });
  const origenes = (slug: string) => JSON.parse((db.raw.prepare('SELECT allowed_origins FROM apps WHERE slug=?').get(slug) as { allowed_origins: string }).allowed_origins);
  const auditados = () => (db.raw.prepare("SELECT COUNT(*) n FROM admin_audit WHERE action='app.origins_update'").get() as { n: number }).n;
  it('con un origen mal escrito no guarda nada, dice cual es y conserva lo escrito', async () => {
    await post('/admin/apps', { slug: 'org', display_name: 'Org', origins: 'https://vieja.com' });
    const escrito = 'https://a.com\njavascript:alert(1)\nhttps://b.com/ruta\n<b>x</b>';
    const res = await post('/admin/app/org/origins', { origins: escrito });
    expect(res.status).toBe(422);
    const html = await res.text();
    expect(html).toContain('No se ha guardado nada');
    expect(html).toContain('«javascript:alert(1)», «https://b.com/ruta», «&lt;b&gt;x&lt;/b&gt;»');
    expect(html).not.toContain('<b>x</b>');
    expect(html).toContain('https://a.com\njavascript:alert(1)\nhttps://b.com/ruta\n&lt;b&gt;x&lt;/b&gt;</textarea>');
    expect(origenes('org')).toEqual(['https://vieja.com']);
    expect(auditados()).toBe(0);
  });
  it('mas de 20 origenes no se recortan en silencio', async () => {
    await post('/admin/apps', { slug: 'muchos', display_name: 'Muchos' });
    const lista = Array.from({ length: 21 }, (_, i) => `https://a${i}.com`).join('\n');
    const res = await post('/admin/app/muchos/origins', { origins: lista });
    expect(res.status).toBe(422);
    expect(await res.text()).toContain('máximo son 20');
    expect(origenes('muchos')).toEqual([]);
  });
  it('acepta la barra final que se cuela al copiar del navegador', async () => {
    await post('/admin/apps', { slug: 'barra', display_name: 'Barra' });
    await post('/admin/app/barra/origins', { origins: 'https://A.com/ chrome-extension://abcd' });
    expect(origenes('barra')).toEqual(['https://a.com', 'chrome-extension://abcd']);
  });
  it('rechaza direcciones que ningun navegador enviaria', async () => {
    await post('/admin/apps', { slug: 'raras', display_name: 'Raras' });
    for (const mala of ['https://:::', 'https://a..com', 'https://.a.com', 'https://a.com:99999']) {
      const res = await post('/admin/app/raras/origins', { origins: mala });
      expect(res.status, mala).toBe(422);
      expect(await res.text()).toContain(`«${mala}»`);
    }
    expect(origenes('raras')).toEqual([]);
  });
  it('guarda el origen como lo envia el navegador: sin el puerto por defecto', async () => {
    await post('/admin/apps', { slug: 'puerto', display_name: 'Puerto' });
    await post('/admin/app/puerto/origins', { origins: 'https://a.com:443 http://b.com:80 http://localhost:4321 https://a.com' });
    expect(origenes('puerto')).toEqual(['https://a.com', 'http://b.com', 'http://localhost:4321']);
  });
  it('no crea una app con un origen mal escrito', async () => {
    const res = await post('/admin/apps', { slug: 'mal', display_name: 'Mal', origins: 'https://a.com <i>mal</i>' });
    expect(res.status).toBe(422);
    const html = await res.text();
    expect(html).toContain('«&lt;i&gt;mal&lt;/i&gt;»');
    expect(html).not.toContain('<i>mal</i>');
    expect(db.raw.prepare("SELECT 1 FROM apps WHERE slug='mal'").get()).toBeUndefined();
  });
  it('borra solo con confirmacion y no toca la app de la web', async () => {
    await post('/admin/apps', { slug: 'del', display_name: 'Del' });
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type) SELECT id, 'evt-del-0001', 'x' FROM apps WHERE slug='del'").run();
    const bad = await post('/admin/app/del/delete', { confirm: 'nope' });
    expect(bad.headers.get('Location')).toBe('/admin/app/del?ver=ajustes');
    expect((await follow(bad)).html).toContain('no coincide');
    expect(db.raw.prepare("SELECT 1 FROM apps WHERE slug='del'").get()).toBeTruthy();
    const res = await post('/admin/app/del/delete', { confirm: 'del' });
    expect(res.headers.get('Location')).toBe('/admin');
    expect((await follow(res)).html).toContain('App del borrada');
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
    expect(res.headers.get('Set-Cookie')).toMatch(/^__Host-flash=[A-Za-z0-9_-]+; HttpOnly; Secure; SameSite=Strict; Path=\/; Max-Age=30$/);
    const { page, html } = await follow(res);
    const key = KEY_RE.exec(html)![1];
    expect(html).toContain('App creada.');
    expect(page.headers.get('Set-Cookie')).toBe('__Host-flash=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');
    const again = await get('/admin/app/once');
    expect(again.headers.get('Set-Cookie')).toBeNull();
    const html2 = await again.text();
    expect(html2).not.toContain(key);
    expect(html2).not.toContain('App creada.');
  });
  it('recargar el detalle tras rotar no vuelve a rotar la clave', async () => {
    await post('/admin/apps', { slug: 'rel', display_name: 'Rel' });
    const rot = await post('/admin/app/rel/key', {});
    const hash = () => (db.raw.prepare("SELECT key_hash FROM apps WHERE slug='rel'").get() as { key_hash: string }).key_hash;
    const h1 = hash();
    expect((await follow(rot)).html).toContain('La anterior ya no funciona');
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
    expect(res.headers.get('Set-Cookie')).toMatch(/^flash=[A-Za-z0-9_-]+; HttpOnly; SameSite=Strict; Path=\/; Max-Age=30$/);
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
    expect(res.headers.get('Location')).toBe('/admin/app/ori?ver=ajustes');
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
  it('405 antes de exigir D1: PUT, DELETE y PATCH sin base de datos no dan 503', async () => {
    for (const method of ['PUT', 'DELETE', 'PATCH']) {
      for (const p of ['/admin', '/admin/apps', '/admin/app/x1/key']) {
        const res = await handleAdmin(new Request(ORIGIN + p, { method, headers: { 'Cf-Access-Jwt-Assertion': token, Origin: ORIGIN } }), { ...env(), DB: undefined }, { fetchFn, now: () => NOW });
        expect(res.status, `${method} ${p}`).toBe(405);
      }
    }
  });
});

describe('abrir con GET una ruta que solo admite POST (volver tras la sesion caducada)', () => {
  const RUTAS: [string, string][] = [
    ['/admin/tema', '/admin/ajustes'],
    ['/admin/certificaciones/fijar', '/admin/certificaciones'],
    ['/admin/certificaciones/soltar', '/admin/certificaciones'],
    ['/admin/certificaciones/orden', '/admin/certificaciones'],
    ['/admin/mensaje/7/estado', '/admin/mensaje/7'],
    ['/admin/mensaje/7/destacar', '/admin/mensaje/7'],
    ['/admin/mensaje/7/borrar', '/admin/mensaje/7'],
    ['/admin/app/demo/key', '/admin/app/demo?ver=ajustes'],
    ['/admin/app/demo/origins', '/admin/app/demo?ver=ajustes'],
    ['/admin/app/demo/delete', '/admin/app/demo?ver=ajustes'],
  ];
  it('lleva a la pagina de donde sale el formulario, con GET y HEAD', async () => {
    for (const method of ['GET', 'HEAD']) {
      for (const [de, a] of RUTAS) {
        const res = await get(de, true, undefined, ORIGIN, method);
        expect(res.status, `${method} ${de}`).toBe(303);
        expect(new URL(res.headers.get('Location')!, ORIGIN).href).toBe(ORIGIN + a);
      }
    }
  });
  it('id, slug o accion no validos siguen dando 404', async () => {
    for (const p of ['/admin/mensaje/abc/estado', '/admin/mensaje/7/otra', '/admin/app/A_B/key', '/admin/app/demo/otra', '/admin/certificaciones/otra']) {
      expect((await get(p)).status, p).toBe(404);
      expect(postOnlyHome(p), p).toBeNull();
    }
  });
  it('sin sesion da 401, no redirige', async () => {
    for (const [de] of RUTAS) expect((await get(de, false)).status, de).toBe(401);
  });
  it('no se come el aviso pendiente', async () => {
    const creada = await post('/admin/apps', { slug: 'demo', display_name: 'Demo' });
    const res = await get('/admin/tema', true, cookieOf(creada));
    expect(res.status).toBe(303);
    expect(res.headers.get('Set-Cookie')).toBeNull();
  });
});

const CSP_EXACT = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
const noInlineStyle = (html: string) => {
  expect(html).not.toMatch(/\sstyle\s*=/i);
  expect(html).not.toMatch(/<style[\s>]/i);
};
const GROUPS = [
  { dimensions: { date: '2026-12-01' }, sum: { requests: 10, pageViews: 4, bytes: 1000, countryMap: [{ clientCountryName: 'ES', requests: 8 }], responseStatusMap: [{ edgeResponseStatus: 200, requests: 9 }] }, uniq: { uniques: 3 } },
];
const fetchStats = (async (u: string | URL | Request) =>
  String(u).includes('/cdn-cgi/access/certs')
    ? new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] }))
    : new Response(JSON.stringify({ data: { viewer: { zones: [{ httpRequests1dGroups: GROUPS }] } } }))) as typeof fetch;

describe('layout, CSS y CSP', () => {
  it('el CSS se sirve tras Access con su tipo, cache privada y el hash del enlace', async () => {
    const html = await (await get('/admin')).text();
    const href = /<link rel="stylesheet" href="(\/admin\/_\/admin\.css\?v=([0-9a-f]{8}))">/.exec(html);
    expect(href).toBeTruthy();
    const res = await get(href![1]);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/css; charset=utf-8');
    expect(res.headers.get('Cache-Control')).toBe('private, max-age=3600');
    expect(res.headers.get('Set-Cookie')).toBeNull();
    const css = await res.text();
    expect(shortHash(css)).toBe(href![2]);
    expect(css).toContain('prefers-color-scheme:dark');
    // Sin degradados: el panel es plano (DESIGN.md).
    expect(css).not.toMatch(/gradient/);
    expect((await get('/admin/_/admin.css', true, undefined, ORIGIN, 'HEAD')).headers.get('Content-Type')).toContain('text/css');
  });
  it('el CSS sin Access da 401 y con otra audiencia 403', async () => {
    expect((await get('/admin/_/admin.css', false)).status).toBe(401);
    const res = await handleAdmin(new Request(ORIGIN + '/admin/_/admin.css', { headers: { 'Cf-Access-Jwt-Assertion': token } }), { ...env(), ACCESS_AUD: 'otra' }, { fetchFn, now: () => NOW });
    expect(res.status).toBe(403);
    expect(res.headers.get('Content-Type')).toContain('text/html');
  });
  it('el CSS no necesita D1; las paginas sin D1 dan 503', async () => {
    const noDb = { ...env(), DB: undefined };
    const req = (p: string) => new Request(ORIGIN + p, { headers: { 'Cf-Access-Jwt-Assertion': token } });
    expect((await handleAdmin(req('/admin/_/admin.css'), noDb, { fetchFn, now: () => NOW })).status).toBe(200);
    expect((await handleAdmin(req('/admin'), noDb, { fetchFn, now: () => NOW })).status).toBe(503);
  });
  it('CSP exacta y sin style= ni <style> en ninguna pagina', async () => {
    await post('/admin/apps', { slug: 'sty', display_name: 'Sty' });
    db.raw.prepare(`INSERT INTO app_events (app_id, event_id, type, payload, created_at) SELECT id, 'evt-sty-0001', 'x', '{}', ${Math.floor(NOW.getTime() / 1000)} FROM apps WHERE slug='sty'`).run();
    const flashed = await post('/admin/app/sty/key', {});
    const pages = [
      await get('/admin'),
      await get('/admin/app/sty', true, cookieOf(flashed)),
      await get('/admin/app/eduolihez-web'),
      await get('/admin/app/no-existe'),
      await get('/admin/otra'),
      await get('/admin', false),
      await get('/admin', true, undefined, ORIGIN, 'PUT'),
      await post('/admin/apps', { slug: 'A B', display_name: 'x' }),
      await post('/admin/apps', { slug: 'sty', display_name: 'x' }),
      await post('/admin/apps', { slug: 'x1', display_name: 'x' }, 'https://evil.com'),
      await handleAdmin(new Request(ORIGIN + '/admin', { headers: { 'Cf-Access-Jwt-Assertion': token } }), { ...env(), DB: undefined }, { fetchFn, now: () => NOW }),
      await handleAdmin(new Request(ORIGIN + '/admin', { headers: { 'Cf-Access-Jwt-Assertion': token } }), { ...env(), CF_API_TOKEN: 't', CF_ZONE_ID: 'z' }, { fetchFn: fetchStats, now: () => NOW }),
    ];
    expect(pages.map((p) => p.status)).toEqual([200, 200, 200, 404, 404, 401, 405, 422, 409, 403, 503, 200]);
    for (const p of pages) {
      expect(p.headers.get('Content-Security-Policy')).toBe(CSP_EXACT);
      const html = await p.text();
      noInlineStyle(html);
      // Tarea 9: la 401 de Access enlaza la hoja minima publica; el resto, la completa.
      expect(html).toContain(p.status === 401 ? '<link rel="stylesheet" href="/admin/_/min.css?v=' : '<link rel="stylesheet" href="/admin/_/admin.css?v=');
    }
  });
  it('barra lateral con la seccion activa y Web con trafico', async () => {
    const res = await handleAdmin(new Request(ORIGIN + '/admin/web', { headers: { 'Cf-Access-Jwt-Assertion': token } }), { ...env(), CF_API_TOKEN: 't', CF_ZONE_ID: 'z' }, { fetchFn: fetchStats, now: () => NOW });
    const html = await res.text();
    expect(html).toContain('href="/admin/web" aria-current="page"');
    expect(html).toContain('Páginas vistas');
    // La sesión de Access ya no va en el menú: se muestra en Ajustes.
    const ajustes = await handleAdmin(new Request(ORIGIN + '/admin/ajustes', { headers: { 'Cf-Access-Jwt-Assertion': token } }), env(), { fetchFn: fetchStats, now: () => NOW });
    expect(await ajustes.text()).toContain('edu@example.com');
    expect(html).toContain('<figure class="chart">');
    const det = await (await get('/admin/app/eduolihez-web')).text();
    // Tarea 9: Proyectos ya es una pantalla propia (/admin/apps), no un ancla del resumen.
    expect(det).toContain('href="/admin/apps" aria-current="true"');
    expect(det).not.toContain('/delete');
  });
});

const T0 = Math.floor(NOW.getTime() / 1000);
let seq = 0;
/** Inserta una app (con o sin clave) directamente en D1. */
const addApp = (slug: string, name: string, key = true, origins = '[]') =>
  db.raw.prepare('INSERT INTO apps (slug, display_name, key_hash, allowed_origins) VALUES (?, ?, ?, ?)').run(slug, name, key ? 'h'.repeat(64) : null, origins);
/** Inserta `n` eventos de `type` en la app, separados `step` segundos hacia atras desde `from`. */
const addEvents = (slug: string, n: number, type = 'x', from = T0, step = 60, payload: string | null = '{}') => {
  const id = (db.raw.prepare('SELECT id FROM apps WHERE slug = ?').get(slug) as { id: number }).id;
  const ins = db.raw.prepare('INSERT INTO app_events (app_id, event_id, type, payload, created_at) VALUES (?, ?, ?, ?, ?)');
  for (let i = 0; i < n; i++) ins.run(id, `evt-${++seq}`, type, payload, from - i * step);
};
const textOf = async (path: string) => {
  const res = await get(path);
  return { res, html: await res.text() };
};
/** Slugs de las apps en el orden en que salen en la lista. */
const slugsIn = (html: string) => [...html.matchAll(/<a class="row st" href="\/admin\/app\/([^"]+)"/g)].map((m) => m[1]);

describe('lista de apps (GET /admin/apps)', () => {
  it('una fila por app, la ultima con eventos primero; la web no sale', async () => {
    addApp('vieja', 'Vieja');
    addApp('nueva', 'Nueva');
    addApp('muda', 'Muda');
    addApp('sinclave', 'Sin llave', false);
    addEvents('vieja', 2, 'x', T0 - 9 * 86400);
    addEvents('nueva', 3, 'x', T0 - 600);
    const { res, html } = await textOf('/admin/apps');
    expect(res.status).toBe(200);
    expect(slugsIn(html)).toEqual(['nueva', 'vieja', 'muda', 'sinclave']);
    const d = new JSDOM(html).window.document;
    const row = (slug: string) => {
      const a = d.querySelector(`main a[href="/admin/app/${slug}"]`)!;
      return [a.querySelector('b')!.textContent, a.querySelector('p')!.textContent, a.lastElementChild!.textContent];
    };
    expect(row('nueva')).toEqual(['Nueva', '3 eventos en 24 horas', 'Activa']);
    expect(row('vieja')[1]).toMatch(/^Último evento el /);
    expect(row('vieja')[2]).toBe('Callada');
    expect(row('muda')[1]).toMatch(/^Creada el .*, ningún evento todavía$/);
    expect(row('muda')[2]).toBe('Sin estrenar');
    expect(row('sinclave')[1]).toBe('Sin clave: todavía no puede enviar eventos');
    expect(d.querySelector('h1')!.textContent).toBe('Apps');
    expect(d.querySelector('main a[href="#nuevo"]')!.textContent).toBe('Añadir app');
    expect(d.querySelector('main a[href="#nuevo"]')!.className).toBe('button-ghost');
    expect(d.querySelector('main table')).toBeNull();
    expect(html).toContain('href="/admin/apps" aria-current="page"');
    expect(html).toContain('id="nuevo"');
    expect(html).toContain('action="/admin/apps"');
    noInlineStyle(html);
  });
  it('los filtros solo salen con un filtro activo o con mas de 8 apps', async () => {
    const filters = async (p: string) => (await textOf(p)).html.includes('aria-label="Filtrar apps"');
    for (let n = 1; n <= 8; n++) addApp(`app-${n}`, `App ${n}`);
    expect(await filters('/admin/apps')).toBe(false);
    expect(await filters('/admin/apps?q=app-1')).toBe(true);
    addApp('app-9', 'App 9');
    expect(await filters('/admin/apps')).toBe(true);
  });
  it('sin ninguna app: lo dice y deja crear la primera', async () => {
    const { html } = await textOf('/admin/apps');
    expect(html).toContain('Todavía no hay apps. Crea la primera abajo.');
    expect(html).not.toContain('Limpiar filtros');
  });
  it('el nombre de la app sale escapado en la lista', async () => {
    addApp('rara', '<b>x</b> $& $1');
    const { html } = await textOf('/admin/apps');
    expect(html).not.toContain('<b>x</b>');
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt; $&amp; $1');
  });
  it('filtra por texto en slug o nombre y por estado de la clave', async () => {
    addApp('bloom', 'BloomGram');
    addApp('otra', 'Floral', false);
    expect(slugsIn((await textOf('/admin/apps?q=BLOOM')).html)).toEqual(['bloom']);
    expect(slugsIn((await textOf('/admin/apps?q=flor')).html)).toEqual(['otra']);
    expect(slugsIn((await textOf('/admin/apps?clave=activa')).html)).toEqual(['bloom']);
    expect(slugsIn((await textOf('/admin/apps?clave=sin')).html)).toEqual(['otra']);
    const both = await textOf('/admin/apps?q=o&clave=sin');
    expect(slugsIn(both.html)).toEqual(['otra']);
    expect(both.html).toContain('<option value="sin" selected>');
    expect(both.html).toContain('Limpiar filtros');
    // Valor de clave desconocido: se ignora y salen todas.
    expect(slugsIn((await textOf('/admin/apps?clave=%27%20OR%201%3D1')).html)).toHaveLength(2);
  });
  it('el filtro escapa %, _, comillas y barras (LIKE literal, sin inyeccion)', async () => {
    addApp('ab-c', 'Cien por cien');
    addApp('a1c', 'Otra');
    expect(slugsIn((await textOf('/admin/apps?q=%25')).html)).toEqual([]);
    expect(slugsIn((await textOf('/admin/apps?q=a_c')).html)).toEqual([]);
    expect(slugsIn((await textOf('/admin/apps?q=%5C')).html)).toEqual([]);
    const quote = await textOf(`/admin/apps?q=${encodeURIComponent(`' OR 1=1 --"<b>`)}`);
    expect(quote.res.status).toBe(200);
    expect(slugsIn(quote.html)).toEqual([]);
    expect(quote.html).toContain('value="&#39; OR 1=1 --&quot;&lt;b&gt;"');
    expect(quote.html).not.toContain('<b>"');
  });
  it('estado vacio con filtro: aviso y enlace para quitarlo', async () => {
    const { res, html } = await textOf('/admin/apps?q=nadie');
    expect(res.status).toBe(200);
    expect(html).toContain('Ninguna app coincide con el filtro.');
    expect(html).toContain('0 apps con el filtro actual');
    expect(html).not.toContain('<table>');
  });
  it('HEAD de la lista: cabeceras sin cuerpo', async () => {
    const res = await get('/admin/apps', true, undefined, ORIGIN, 'HEAD');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Security-Policy')).toBe(CSP_EXACT);
    expect(await res.text()).toBe('');
  });
  it('Hoy no lleva el formulario de alta', async () => {
    const html = (await textOf('/admin')).html;
    expect(html).not.toContain('action="/admin/apps"');
  });
  it('Ajustes responde por el router, con tema y menu de apps', async () => {
    const { res, html } = await textOf('/admin/ajustes');
    expect(res.status).toBe(200);
    expect(html).toContain('<h1>Ajustes</h1>');
    expect(html).not.toContain('<!--apps-->');
  });
  it('los errores del alta repintan el formulario con lo escrito y marcan su campo', async () => {
    await post('/admin/apps', { slug: 'ya-existe', display_name: 'Primera' });
    const casos: [Record<string, string>, number, string, string][] = [
      [{ slug: 'A "B"', display_name: 'Mi <b>app</b>', origins: 'https://a.example' }, 422, 'slug', 'el slug no es válido'],
      [{ slug: 'nueva', display_name: '   ', origins: 'https://a.example' }, 422, 'display_name', 'falta el nombre'],
      [{ slug: 'nueva', display_name: 'Nueva', origins: 'no-es-un-origen' }, 422, 'origins', 'No se ha creado la app.'],
      [{ slug: 'ya-existe', display_name: 'Segunda', origins: 'https://a.example' }, 409, 'slug', 'ya hay una con ese slug'],
    ];
    for (const [fields, status, campo, msg] of casos) {
      const res = await post('/admin/apps', fields);
      expect(res.status, msg).toBe(status);
      const doc = new JSDOM(await res.text()).window.document;
      const campos = (n: string) => doc.querySelector<HTMLInputElement>(`form[action="/admin/apps"] [name="${n}"]`)!;
      for (const n of ['slug', 'display_name', 'origins']) {
        expect(campos(n).value, `${msg}: ${n}`).toBe(n === 'origins' ? fields[n] : fields[n].trim());
        expect(campos(n).getAttribute('aria-invalid'), `${msg}: ${n}`).toBe(n === campo ? 'true' : null);
      }
      expect(campos(campo).hasAttribute('autofocus')).toBe(true);
      const error = doc.getElementById(campos(campo).getAttribute('aria-describedby')!)!;
      expect(error.textContent).toContain(msg);
      expect(error.querySelector('[role="alert"]')).not.toBeNull();
      expect(doc.querySelector('b')?.textContent).not.toBe('app');
    }
    expect(db.raw.prepare("SELECT slug, display_name FROM apps WHERE slug IN ('nueva', 'ya-existe')").all()).toEqual([{ slug: 'ya-existe', display_name: 'Primera' }]);
  });
  it('sin error, el formulario de alta sale vacio', async () => {
    const { html } = await textOf('/admin/apps');
    const form = html.slice(html.indexOf('action="/admin/apps"'));
    const alta = form.slice(0, form.indexOf('</form>'));
    expect(alta).toContain('name="slug"');
    expect(alta).not.toMatch(/ value=|aria-invalid|autofocus/);
  });
});

/** fetch de prueba: certificados de Access y, para Cloudflare, la respuesta `cf`. */
const fetchWith = (cf: () => Response) =>
  (async (u: string | URL | Request) =>
    String(u).includes('/cdn-cgi/access/certs') ? new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] })) : cf()) as typeof fetch;
const SECRET_TOKEN = 'cf-token-secreto-123';
/** Pide una ruta del panel con trafico de Cloudflare simulado. */
const withCf = (path: string, cf: () => Response, e: Record<string, unknown> = {}, init: RequestInit = {}) =>
  handleAdmin(
    new Request(ORIGIN + path, { ...init, headers: { 'Cf-Access-Jwt-Assertion': token, ...(init.headers as Record<string, string>) } }),
    { ...env(), CF_API_TOKEN: SECRET_TOKEN, CF_ZONE_ID: 'z', ...e },
    { fetchFn: fetchWith(cf), now: () => NOW },
  );
const okStats = () => new Response(JSON.stringify({ data: { viewer: { zones: [{ httpRequests1dGroups: GROUPS }] } } }));
/** D1 configurada pero caida: distinto de que falte el binding. */
const brokenDb = { prepare: () => { throw new Error('D1_ERROR: interno-secreto'); } };
const CLEAR = '__Host-flash=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0';

describe('Hoy (GET /admin)', () => {
  it('no llama a Cloudflare ni enseña trafico', async () => {
    let calls = 0;
    const res = await withCf('/admin', () => { calls++; return okStats(); });
    expect(res.status).toBe(200);
    expect(calls).toBe(0);
    expect(await res.text()).not.toContain('Páginas vistas');
  });
  it('sin D1: aviso y 503; HEAD igual sin cuerpo; la lista tambien 503', async () => {
    const res = await withCf('/admin', okStats, { DB: undefined });
    expect(res.status).toBe(503);
    const html = await res.text();
    expect(html).toContain('Sin base de datos: falta el binding D1 (DB)');
    noInlineStyle(html);
    const head = await withCf('/admin', okStats, { DB: undefined }, { method: 'HEAD' });
    expect(head.status).toBe(503);
    expect(await head.text()).toBe('');
    const list = await withCf('/admin/apps', okStats, { DB: undefined });
    expect(list.status).toBe(503);
    expect(list.headers.get('Set-Cookie')).toBeNull();
  });
  it('D1 con error: 200, avisos por bloque y sin el texto interno', async () => {
    const res = await withCf('/admin', okStats, { DB: brokenDb });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('No se han podido leer los mensajes');
    expect(html).toContain('No se han podido leer las apps');
    expect(html).not.toContain('interno-secreto');
  });
  it('sin D1: un GET con flash pendiente lo borra (Hoy y otras paginas); HEAD no', async () => {
    const h = { Cookie: '__Host-flash=abc' };
    for (const p of ['/admin', '/admin/apps', '/admin/ajustes']) {
      const res = await withCf(p, okStats, { DB: undefined }, { headers: h });
      expect(res.status, p).toBe(503);
      expect(res.headers.get('Set-Cookie'), p).toBe(CLEAR);
    }
    for (const p of ['/admin', '/admin/apps', '/admin/ajustes']) {
      const head = await withCf(p, okStats, { DB: undefined }, { headers: h, method: 'HEAD' });
      expect(head.status, p).toBe(503);
      expect(head.headers.get('Set-Cookie'), p).toBeNull();
    }
  });
});

describe('Web (GET /admin/web)', () => {
  it('error de la API de Cloudflare: aviso con la razon escapada y sin el token', async () => {
    const res = await withCf('/admin/web', () => new Response(JSON.stringify({ errors: [{ message: '<img src=x onerror=alert(1)>' }] })));
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('GraphQL: &lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img');
    expect(html).not.toContain(SECRET_TOKEN);
    expect(html).toContain('href="/admin/certificaciones"');
  });
  it('Cloudflare responde sin trafico: estado sin datos', async () => {
    const html = await (await withCf('/admin/web', () => new Response(JSON.stringify({ data: { viewer: { zones: [{ httpRequests1dGroups: [] }] } } })))).text();
    expect(html).toContain('Cloudflare no tiene tráfico registrado');
    expect(html).not.toContain('<figure class="chart">');
  });
  it('con trafico: cifras, grafico y tablas con caption; sin el token en la pagina', async () => {
    const html = await (await withCf('/admin/web', okStats)).text();
    expect(html).toContain('Páginas vistas');
    expect(html).toContain('<svg class="flag"'); // bandera dibujada, no emoji
    expect(html).not.toMatch(/[\u{1F1E6}-\u{1F1FF}]/u);
    expect(html).not.toContain(SECRET_TOKEN);
  });
  it.each([['sin D1', undefined], ['con D1 en error', brokenDb]])('%s: el trafico sale igual, con 200', async (_n, DB) => {
    const res = await withCf('/admin/web', okStats, { DB });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('Páginas vistas');
    expect(html).not.toContain('class="count"');
    noInlineStyle(html);
  });
  it('con D1: el menu lleva el contador de mensajes nuevos', async () => {
    db.raw.prepare("INSERT INTO contact_messages (created_at, name, email, message, status) VALUES (?, 'A', 'a@example.com', 'hola', 'new')").run(T0);
    expect(await (await withCf('/admin/web', okStats)).text()).toContain('<span class="count">1<span class="sr-only"> nuevo</span></span>');
  });
  it('sin sesion de Access: 401 y no se llama a Cloudflare', async () => {
    let calls = 0;
    const res = await handleAdmin(new Request(ORIGIN + '/admin/web'), { ...env(), CF_API_TOKEN: 't', CF_ZONE_ID: 'z' }, { fetchFn: fetchWith(() => { calls++; return okStats(); }), now: () => NOW });
    expect(res.status).toBe(401);
    expect(calls).toBe(0);
  });
  it('un GET gasta el flash pendiente; HEAD no lo toca y va sin cuerpo', async () => {
    const headers = { Cookie: '__Host-flash=abc' };
    expect((await withCf('/admin/web', okStats, {}, { headers })).headers.get('Set-Cookie')).toBe(CLEAR);
    const head = await withCf('/admin/web', okStats, {}, { headers, method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(head.headers.get('Set-Cookie')).toBeNull();
    expect(await head.text()).toBe('');
  });
  it('POST no sirve la pagina', async () => {
    const res = await post('/admin/web', {});
    expect(res.status).toBe(404);
    expect((await post('/admin/web', {}, 'https://otro.example')).status).toBe(403);
  });
});

/** Numero de filas de evento en la pagina. */
const eventRows = (html: string) => (html.match(/<li class="ev">/g) ?? []).length;

describe('detalle de app: eventos paginados y filtros', () => {
  beforeEach(() => addApp('pag', 'Pag'));
  it('primera pagina: 25 eventos, enlace siguiente y "Página 1 de M"', async () => {
    addEvents('pag', 60);
    const { res, html } = await textOf('/admin/app/pag?ver=eventos');
    expect(res.status).toBe(200);
    expect(eventRows(html)).toBe(25);
    expect(html).toContain('Página 1 de 3');
    expect(html).toContain('<a rel="next" href="/admin/app/pag?ver=eventos&amp;pagina=2">Siguiente</a>');
    expect(html).toContain('<span class="off" aria-disabled="true">Anterior</span>');
    noInlineStyle(html);
  });
  it('ultima pagina: el resto de eventos y sin siguiente', async () => {
    addEvents('pag', 60);
    const html = (await textOf('/admin/app/pag?pagina=3')).html;
    expect(eventRows(html)).toBe(10);
    expect(html).toContain('<a rel="prev" href="/admin/app/pag?ver=eventos&amp;pagina=2">Anterior</a>');
    expect(html).toContain('<span class="off" aria-disabled="true">Siguiente</span>');
  });
  it('fuera de rango: 303 a la ultima pagina valida, con filtros; sin eventos va a la 1', async () => {
    addEvents('pag', 30, 'a');
    addEvents('pag', 5, 'b');
    const res = await get('/admin/app/pag?tipo=a&pagina=99');
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe('/admin/app/pag?ver=eventos&tipo=a&pagina=2');
    const none = await get('/admin/app/pag?tipo=zz&pagina=5');
    expect(none.headers.get('Location')).toBe('/admin/app/pag?ver=eventos&tipo=zz');
    expect((await get('/admin/app/pag?pagina=99', true, undefined, ORIGIN, 'HEAD')).status).toBe(303);
  });
  it('pagina mal formada se ignora (pagina 1, nunca 500)', async () => {
    addEvents('pag', 30);
    for (const p of ['0', '-2', 'abc', '1.5', '%27', '99999999999']) {
      const { res, html } = await textOf(`/admin/app/pag?pagina=${p}`);
      expect(res.status).toBe(200);
      expect(html).toContain('Página 1 de 2');
    }
  });
  it('filtros por tipo y fechas; se mantienen al paginar', async () => {
    addEvents('pag', 40, 'app.error', T0, 3600); // 40 horas hacia atras
    addEvents('pag', 10, 'install', T0 - 5 * 86400);
    const tipo = await textOf('/admin/app/pag?tipo=app.error');
    expect(tipo.html).toContain('40 eventos con los filtros actuales');
    expect(tipo.html).toContain('href="/admin/app/pag?ver=eventos&amp;tipo=app.error&amp;pagina=2"');
    expect(tipo.html).toContain('value="app.error"');
    const day = new Date((T0 - 5 * 86400) * 1000).toISOString().slice(0, 10);
    const fechas = await textOf(`/admin/app/pag?desde=${day}&hasta=${day}`);
    expect(fechas.html).toContain('10 eventos con los filtros actuales');
    const p2 = await textOf(`/admin/app/pag?tipo=app.error&desde=2026-11-01&pagina=2`);
    expect(eventRows(p2.html)).toBe(15);
    expect(p2.html).toContain('href="/admin/app/pag?ver=eventos&amp;tipo=app.error&amp;desde=2026-11-01">Anterior');
  });
  it('filtros invalidos: tipo ignorado sin aviso, fechas ignoradas con aviso, inyeccion inofensiva', async () => {
    addEvents('pag', 3);
    const { res, html } = await textOf(`/admin/app/pag?tipo=${encodeURIComponent("x' OR '1'='1")}&desde=2026-02-30&hasta=${encodeURIComponent('<b>')}`);
    expect(res.status).toBe(200);
    expect(html).toContain('3 eventos');
    expect(html).toContain('La fecha «desde» no es válida (2026-02-30)');
    expect(html).toContain('La fecha «hasta» no es válida (&lt;b&gt;)');
    expect(html).not.toContain('(<b>)');
    const like = await textOf('/admin/app/pag?tipo=%25');
    expect(like.html).toContain('3 eventos');
  });
  it('el desplegable de tipos lleva el recuento; vacio sin eventos y vacio con filtros', async () => {
    addEvents('pag', 2, 'install');
    const html = (await textOf('/admin/app/pag?ver=eventos')).html;
    expect(html).toContain('<option value="install">install (2)</option>');
    expect((await textOf('/admin/app/pag?tipo=otro')).html).toContain('Ningún evento coincide con los filtros.');
    addApp('vacia', 'Vacia');
    const v = (await textOf('/admin/app/vacia?ver=eventos')).html;
    expect(v).toContain('Esta app todavía no ha enviado eventos.');
    expect(v).not.toContain('class="pager"');
  });
  it('payload largo recortado a 600 con <details>; corto sin details; escapado', async () => {
    const long = JSON.stringify({ m: '<i>' + 'x'.repeat(700) });
    addEvents('pag', 1, 'big', T0, 60, long);
    addEvents('pag', 1, 'small', T0 - 10, 60, '{"a":1}');
    const html = (await textOf('/admin/app/pag?ver=eventos')).html;
    expect(html).toContain('<details><summary>Ver completo');
    expect(html.match(/<details>/g)).toHaveLength(1);
    expect(html).not.toContain('<i>');
    expect(html).toContain('<span class="k">a</span>: 1');
  });
  it('mas de 200 paginas: tope y aviso', async () => {
    addEvents('pag', 5001, 'x', T0, 1);
    const { html } = await textOf('/admin/app/pag?pagina=200');
    expect(html).toContain('Página 200 de 200');
    expect(html).toContain('Solo se pueden recorrer los 5000 más recientes');
    expect((await get('/admin/app/pag?pagina=201')).headers.get('Location')).toBe('/admin/app/pag?ver=eventos&pagina=200');
  });
  it('ninguna pantalla con datos muestra la clave ni su hash', async () => {
    const res = await post('/admin/apps', { slug: 'sec', display_name: 'Sec' });
    const key = KEY_RE.exec((await follow(res)).html)![1];
    const hash = await sha256Hex(key);
    for (const p of ['/admin', '/admin/apps', '/admin/app/sec', '/admin/app/sec?pagina=1', '/admin/app/sec?ver=eventos', '/admin/app/sec?ver=ajustes']) {
      const html = (await textOf(p)).html;
      expect(html).not.toContain(key);
      expect(html).not.toContain(hash);
    }
  });
});

describe('errores y paginas 401/403 con estilo', () => {
  it('401 y 403 de Access enlazan la hoja minima, que se sirve sin Access; la completa sigue cerrada', async () => {
    const r401 = await get('/admin/apps', false);
    expect(r401.status).toBe(401);
    const html = await r401.text();
    const href = /<link rel="stylesheet" href="(\/admin\/_\/min\.css\?v=([0-9a-f]{8}))">/.exec(html);
    expect(href).toBeTruthy();
    expect(html).not.toContain('class="side"');
    expect(r401.headers.get('Content-Security-Policy')).toBe(CSP_EXACT);
    const css = await get(href![1], false);
    expect(css.status).toBe(200);
    expect(css.headers.get('Content-Type')).toBe('text/css; charset=utf-8');
    expect(css.headers.get('Set-Cookie')).toBeNull();
    const body = await css.text();
    expect(shortHash(body)).toBe(href![2]);
    expect(body).toContain('prefers-color-scheme:dark');
    expect((await get('/admin/_/min.css', false, undefined, ORIGIN, 'HEAD')).status).toBe(200);
    expect((await get('/admin/_/admin.css', false)).status).toBe(401);
    const r403 = await handleAdmin(new Request(ORIGIN + '/admin', { headers: { 'Cf-Access-Jwt-Assertion': token } }), { ...env(), ACCESS_AUD: 'otra' }, { fetchFn, now: () => NOW });
    expect(r403.status).toBe(403);
    expect(await r403.text()).toContain('/admin/_/min.css?v=');
    // POST a la hoja minima no se sirve: pasa por Access como todo lo demas.
    expect((await handleAdmin(new Request(ORIGIN + '/admin/_/min.css', { method: 'POST' }), env(), { fetchFn, now: () => NOW })).status).toBe(401);
  });
  it('404 de slug inexistente o mal formado y de rutas desconocidas, sin 500', async () => {
    for (const p of ['/admin/app/no-existe', '/admin/app/MAYUS', '/admin/app/a', '/admin/app/x/y', '/admin/apps/extra', '/admin/app/no-existe?pagina=3']) {
      expect((await get(p)).status).toBe(404);
    }
    expect(await (await get('/admin/app/no-existe')).text()).toContain('<a href="/admin/apps">Volver a Apps</a>');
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
  it('bars con todo a cero no se inventa un maximo de 1', () => {
    const html = bars([0, 0], ['a', 'b']);
    expect(html).toContain('b · máx. 0');
    expect(html).toContain('aria-label="Gráfico de barras, máximo 0"');
  });
  it('bars no lleva colores, radios ni style= en atributos', () => {
    const svg = bars([1, 5, 0], ['a', 'b', '<c>']);
    expect(svg).not.toMatch(/\s(fill|stroke|rx|style|font-size)=/);
    expect(svg).toContain('&lt;c&gt; · máx. 5');
  });
  it('bars: los valores de cada barra tambien van en una tabla para el lector, con el titulo dado', () => {
    const html = bars([3, 0, 1200], ['a', '<b>', 'c'], 80, 'Eventos por día');
    expect(html).toContain('<div class="sr-only"><div class="table" role="region" aria-label="Eventos por día" tabindex="0">');
    expect(html).toContain('<caption class="sr-only">Eventos por día</caption>');
    expect(html).toContain('data-l="Día" role="rowheader">&lt;b&gt;</th><td class="num" data-l="Valor" role="cell">0</td>');
    expect(html).toContain('>1200</td>');
    expect(bars([1], ['a'])).toContain('aria-label="Valores del gráfico"');
  });
  it('table con titulo: zona con scroll como region con nombre y foco de teclado; sin titulo, sin ellos', () => {
    expect(table([{ label: 'A' }], [['x']], '', 'Mi tabla')).toContain('<div class="table" role="region" aria-label="Mi tabla" tabindex="0">');
    expect(table([{ label: 'A' }], [['x']])).toContain('<div class="table"><table');
  });
  it('table, section y notice escapan y marcan columnas numericas', () => {
    const t = table([{ label: '<A>' }, { label: 'N', num: true }], [['x', '1']]);
    expect(t).toContain('<th scope="col" role="columnheader">&lt;A&gt;</th><th scope="col" class="num" role="columnheader">N</th>');
    expect(t).toContain('<td class="num" data-l="N" role="cell">1</td>');
    // Roles explicitos: la tabla apilada (display:block en movil) conserva su semantica.
    expect(t).toContain('<table class="stack" role="table">');
    expect(t).toContain('<tr role="row">');
    expect(table([{ label: 'A' }], [], 'Vacío')).toContain('<td colspan="1" class="muted" role="cell">Vacío</td>');
    expect(section('T', 'x', 'id1')).toBe('<section id="id1"><h2>T</h2>x</section>');
    expect(section('T', 'x')).toBe('<section><h2>T</h2>x</section>');
    expect(notice('error', 'x')).toContain('role="alert"');
    expect(notice('ok', 'x')).toContain('role="status"');
  });
  it('shortHash es estable y de 8 hex', () => {
    expect(shortHash('a')).toBe(shortHash('a'));
    expect(shortHash('a')).not.toBe(shortHash('b'));
    expect(shortHash('')).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('tema persistente (cookie leida por el servidor)', () => {
  it('sin cookie: sin data-theme y «Sistema» activo', async () => {
    const html = await (await get('/admin/ajustes')).text();
    expect(html).toContain('<html lang="es">');
    expect(html).toContain('value="system" aria-pressed="true"');
  });
  it('con cookie dark: <html data-theme="dark"> en paginas y errores, boton activo', async () => {
    const html = await (await get('/admin/ajustes', true, '__Host-theme=dark')).text();
    expect(html).toContain('<html lang="es" data-theme="dark">');
    expect(html).toContain('value="dark" aria-pressed="true"');
    const r404 = await get('/admin/no-existe', true, '__Host-theme=light');
    expect(r404.status).toBe(404);
    expect(await r404.text()).toContain('data-theme="light"');
  });
  it('cookie manipulada: se ignora (sistema)', async () => {
    expect(await (await get('/admin/ajustes', true, '__Host-theme=dark"><script>')).text()).not.toContain('data-theme=');
  });
  it('POST /admin/tema: 303 con cookie; sin Origin valido 403; sin Access 401; sin D1 funciona', async () => {
    const ok = await post('/admin/tema', { tema: 'dark' });
    expect(ok.status).toBe(303);
    expect(ok.headers.get('Set-Cookie')).toContain('__Host-theme=dark; HttpOnly; Secure; SameSite=Strict; Path=/');
    expect((await post('/admin/tema', { tema: 'dark' }, 'https://evil.example')).status).toBe(403);
    expect((await post('/admin/tema', { tema: 'dark' }, null)).status).toBe(403);
    const anon = await handleAdmin(new Request(ORIGIN + '/admin/tema', { method: 'POST', headers: { Origin: ORIGIN }, body: new URLSearchParams({ tema: 'dark' }) }), env(), { fetchFn, now: () => NOW });
    expect(anon.status).toBe(401);
    const noDb = await handleAdmin(
      new Request(ORIGIN + '/admin/tema', { method: 'POST', headers: { 'Cf-Access-Jwt-Assertion': token, Origin: ORIGIN }, body: new URLSearchParams({ tema: 'system' }) }),
      { ...env(), DB: undefined },
      { fetchFn, now: () => NOW },
    );
    expect(noDb.status).toBe(303);
    expect(noDb.headers.get('Set-Cookie')).toContain('Max-Age=0');
  });
});
