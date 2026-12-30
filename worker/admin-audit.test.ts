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
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64 = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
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
  token = `${h}.${p}.${b64url(new Uint8Array(sig))}`;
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

const seed = (n: number, action = 'app.key_rotate', slug: string | null = 'viva', actor = EMAIL) => {
  const ins = db.raw.prepare('INSERT INTO admin_audit (at, actor, action, app_slug, detail) VALUES (?, ?, ?, ?, ?)');
  for (let i = 0; i < n; i++) ins.run(T - 1000 + i, actor, action, slug, null);
};
const rowsIn = (html: string) => (html.match(/<tr[ >]/g) ?? []).length - 1; // menos la cabecera

describe('pantalla de auditoria (GET /admin/auditoria)', () => {
  it('lista con etiquetas en espanol, enlace al proyecto si existe, detalle legible y aria-current', async () => {
    await post('/admin/apps', { slug: 'viva', display_name: 'Viva', origins: 'https://a.com' });
    await post('/admin/apps', { slug: 'muerta', display_name: 'Muerta' });
    await post('/admin/app/viva/origins', { origins: 'https://a.com https://b.com' });
    await post('/admin/app/muerta/delete', { confirm: 'muerta' });
    const res = await get('/admin/auditoria');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<a href="/admin/ajustes" aria-current="true">');
    expect(html).toContain('App creada');
    expect(html).toContain('Orígenes cambiados');
    expect(html).toContain('<span class="tag tag-warn">App borrada</span>');
    expect(html.split('name="proyecto"').join('')).not.toMatch(/proyecto(?!=)/i); // el nombre viejo solo queda en el parametro
    expect(html).toContain('Orígenes: 1 → 2');
    expect(html).toContain('0 eventos borrados');
    expect(html).toContain('1 origen');
    expect(html).toContain('<a href="/admin/app/viva"><code>viva</code></a>');
    expect(html).not.toContain('href="/admin/app/muerta"');
    expect(html).toContain('(borrada)');
    expect(html).toContain(EMAIL);
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });
  it('vacia: estado vacio sin tabla', async () => {
    const html = await (await get('/admin/auditoria')).text();
    expect(html).toContain('Todavía no hay acciones registradas');
    expect(html).not.toContain('<table');
  });
  it('escapa actor, slug y detalle desconocido (XSS) y tolera JSON corrupto', async () => {
    db.raw.prepare('INSERT INTO admin_audit (at, actor, action, app_slug, detail) VALUES (?, ?, ?, ?, ?)').run(T, '<b>x</b>', 'app.<i>raro', null, '{"a":"<script>"}');
    db.raw.prepare('INSERT INTO admin_audit (at, actor, action, app_slug, detail) VALUES (?, ?, ?, ?, ?)').run(T, 'a', 'app.delete', 'x"y', '{nope');
    const html = await (await get('/admin/auditoria')).text();
    expect(html).not.toContain('<b>x</b>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).toContain('<code>app.&lt;i&gt;raro</code>');
    expect(html).toContain('{nope');
    expect(html).toContain('x&quot;y');
  });
  it('pagina de 50 en 50 con enlace siguiente; ultima pagina; fuera de rango 303 a la ultima con filtros', async () => {
    seed(120);
    const p1 = await (await get('/admin/auditoria')).text();
    expect(rowsIn(p1)).toBe(50);
    expect(p1).toContain('Página 1 de 3');
    expect(p1).toContain('aria-label="Paginación de la auditoría"');
    expect(p1).toContain('href="/admin/auditoria?pagina=2"');
    const p3 = await (await get('/admin/auditoria?pagina=3')).text();
    expect(rowsIn(p3)).toBe(20);
    expect(p3).not.toContain('rel="next"');
    const out = await get('/admin/auditoria?accion=app.key_rotate&proyecto=viva&pagina=9');
    expect(out.status).toBe(303);
    expect(out.headers.get('Location')).toBe('/admin/auditoria?accion=app.key_rotate&proyecto=viva&pagina=3');
    expect((await get('/admin/auditoria?pagina=abc')).status).toBe(200);
  });
  it('filtra por accion y por proyecto; los filtros se mantienen al paginar; valores raros se ignoran', async () => {
    seed(60, 'app.key_rotate', 'viva');
    seed(3, 'app.create', 'otra');
    seed(2, 'app.key_rotate', 'otra');
    const byAction = await (await get('/admin/auditoria?accion=app.create')).text();
    expect(rowsIn(byAction)).toBe(3);
    expect(byAction).toContain('<option value="app.create" selected>');
    expect(byAction).toContain('Limpiar filtros');
    const byProject = await (await get('/admin/auditoria?proyecto=otra')).text();
    expect(rowsIn(byProject)).toBe(5);
    const both = await (await get('/admin/auditoria?accion=app.key_rotate&proyecto=viva')).text();
    expect(both).toContain('href="/admin/auditoria?accion=app.key_rotate&amp;proyecto=viva&amp;pagina=2"');
    const junk = await (await get("/admin/auditoria?accion=drop'&proyecto=../x")).text();
    expect(rowsIn(junk)).toBe(50);
    expect(junk).not.toContain('Limpiar filtros');
    const none = await (await get('/admin/auditoria?proyecto=nadie')).text();
    expect(none).toContain('Ninguna acción coincide con los filtros');
  });
  describe('limpiezas diarias', () => {
    const HINT = 'Las limpiezas diarias no salen en esta lista';
    const cron = (action: string, detail: string | null = null) => db.raw.prepare('INSERT INTO admin_audit (at, actor, action, app_slug, detail) VALUES (?, ?, ?, ?, ?)').run(T, 'sistema', action, null, detail);
    it('sin filtro ni se listan ni cuentan, y una linea dice como verlas', async () => {
      seed(2);
      cron('cron.ok');
      cron('cron.fail', '{"fallos":"mensajes"}');
      const html = await (await get('/admin/auditoria')).text();
      expect(rowsIn(html)).toBe(2);
      expect(html).toContain('2 acciones · se conservan');
      expect(html).not.toContain('<td>sistema</td>');
      expect(html).toContain(HINT);
      expect(html).toContain('Acciones hechas desde el panel');
      expect(html).toContain('href="/admin/auditoria?accion=cron.ok"');
      expect(html).toContain('href="/admin/auditoria?accion=cron.fail"');
    });
    it('filtrando por ellas salen con su etiqueta, y la linea que lo explica sobra', async () => {
      seed(2);
      cron('cron.ok');
      cron('cron.fail', '{"fallos":"mensajes, auditoria"}');
      const ok = await (await get('/admin/auditoria?accion=cron.ok')).text();
      expect(rowsIn(ok)).toBe(1);
      expect(ok).toContain('<option value="cron.ok" selected>Limpieza diaria hecha</option>');
      expect(ok).toContain('<span class="tag">Limpieza diaria hecha</span>');
      expect(ok).not.toContain(HINT);
      expect(ok).toContain('Limpiezas que hace el sistema cada noche');
      expect(ok).not.toContain('Acciones hechas desde el panel');
      const fail = await (await get('/admin/auditoria?accion=cron.fail')).text();
      expect(rowsIn(fail)).toBe(1);
      expect(fail).toContain('<option value="cron.fail" selected>Limpieza diaria con fallos</option>');
      expect(fail).toContain('<span class="tag tag-warn">Limpieza diaria con fallos</span>');
      expect(fail).toContain('No se pudo limpiar: mensajes, auditoría');
      expect(fail).not.toContain(HINT);
      expect(fail).toContain('Limpiezas que hace el sistema cada noche');
    });
    it('el detalle de los fallos va escapado y, si no se entiende, sale el JSON tal cual', async () => {
      cron('cron.fail', '{"fallos":"<b>x</b>"}');
      cron('cron.fail', '{"otra":1}');
      const html = await (await get('/admin/auditoria?accion=cron.fail')).text();
      expect(html).toContain('No se pudo limpiar: &lt;b&gt;x&lt;/b&gt;');
      expect(html).not.toContain('<b>x</b>');
      expect(html).toContain('<code>{&quot;otra&quot;:1}</code>');
    });
    it('filtrando solo por app tampoco salen, y la linea sigue ahi', async () => {
      seed(1);
      cron('cron.ok');
      const html = await (await get('/admin/auditoria?proyecto=viva')).text();
      expect(rowsIn(html)).toBe(1);
      expect(html).toContain(HINT);
    });
  });
  it('mas de 200 paginas: tope y aviso', async () => {
    seed(200 * 50 + 1);
    const html = await (await get('/admin/auditoria')).text();
    expect(html).toContain('Página 1 de 200');
    expect(html).toContain('Solo se pueden recorrer las 10.000 más recientes');
  });
  it('tabla ausente: aviso claro con 200, y el resto del panel funciona', async () => {
    db.raw.exec('DROP TABLE admin_audit');
    const res = await get('/admin/auditoria');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('La auditoría aún no está activada: falta aplicar la migración 0002.');
    expect(html).toContain('<a href="/admin/ajustes" aria-current="true">');
    expect((await get('/admin')).status).toBe(200);
    expect((await get('/admin/apps')).status).toBe(200);
    expect((await get('/admin/app/eduolihez-web')).status).toBe(200);
  });
  it('otro error de D1 en la auditoria no se disfraza de tabla ausente', async () => {
    const broken = { prepare: () => { throw new Error('D1 caido'); } };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleAdmin(req('/admin/auditoria'), { ...env(), DB: broken as never }, deps);
    expect(res.status).toBe(500);
    const html = await res.text();
    expect(html).toContain('No se ha podido cargar');
    expect(html).not.toContain('falta aplicar la migración');
  });
  it('HEAD: cabeceras sin cuerpo', async () => {
    const res = await get('/admin/auditoria', 'HEAD');
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('');
  });
});

describe('huecos del router', () => {
  const PATHS = ['/admin', '/admin/web', '/admin/apps', '/admin/app/eduolihez-web', '/admin/auditoria', '/admin/app/x1/key', '/admin/otra'];
  it.each(['PUT', 'DELETE', 'PATCH'])('405 para %s en /admin y subrutas', async (method) => {
    for (const p of PATHS) expect((await handleAdmin(req(p, method, { Origin: ORIGIN }), env(), deps)).status, `${method} ${p}`).toBe(405);
  });
  it('503 sin D1 en todas las pantallas y en los POST (el resumen sale con aviso)', async () => {
    for (const p of ['/admin', '/admin/apps', '/admin/app/eduolihez-web', '/admin/auditoria']) expect((await get(p, 'GET', false)).status, p).toBe(503);
    for (const p of ['/admin/apps', '/admin/app/x1/key', '/admin/app/x1/origins', '/admin/app/x1/delete']) {
      expect((await post(p, { slug: 'x1', display_name: 'X' }, { Origin: ORIGIN }, false)).status, p).toBe(503);
    }
  });
  it('Origin: null solo vale con Sec-Fetch-Site: same-origin', async () => {
    expect((await post('/admin/apps', { slug: 'n1', display_name: 'N' }, { Origin: 'null' })).status).toBe(403);
    expect((await post('/admin/apps', { slug: 'n1', display_name: 'N' }, { Origin: 'null', 'Sec-Fetch-Site': 'cross-site' })).status).toBe(403);
    expect(appsCount()).toBe(1);
    expect((await post('/admin/apps', { slug: 'n1', display_name: 'N' }, { Origin: 'null', 'Sec-Fetch-Site': 'same-origin' })).status).toBe(303);
    expect(appsCount()).toBe(2);
  });
  it('CSRF en cada POST: Origin ajeno, sin Origin o con otro puerto/esquema da 403 y no cambia nada', async () => {
    await post('/admin/apps', { slug: 'csrf', display_name: 'Csrf', origins: 'https://a.com' });
    const before = JSON.stringify(db.raw.prepare('SELECT * FROM apps').all());
    const audits = audit().length;
    const bad: Record<string, string>[] = [{ Origin: 'https://evil.com' }, {}, { Origin: 'http://eduolihez.com' }, { Origin: 'https://eduolihez.com:8443' }, { Origin: 'https://eduolihez.com.evil.com' }];
    for (const h of bad) {
      for (const [p, f] of [
        ['/admin/apps', { slug: 'otra', display_name: 'Otra' }],
        ['/admin/app/csrf/key', {}],
        ['/admin/app/csrf/origins', { origins: '' }],
        ['/admin/app/csrf/delete', { confirm: 'csrf' }],
      ] as [string, Record<string, string>][]) {
        const res = await post(p, f, h);
        expect(res.status, `${p} ${JSON.stringify(h)}`).toBe(403);
        expect(res.headers.get('Set-Cookie')).toBeNull();
      }
    }
    expect(JSON.stringify(db.raw.prepare('SELECT * FROM apps').all())).toBe(before);
    expect(audit().length).toBe(audits);
  });
  it('la app de la web no se toca: key, origins y delete dan 403 sin registrar nada', async () => {
    const before = JSON.stringify(db.raw.prepare("SELECT * FROM apps WHERE slug='eduolihez-web'").get());
    expect((await post('/admin/app/eduolihez-web/key')).status).toBe(403);
    expect((await post('/admin/app/eduolihez-web/origins', { origins: 'https://evil.com' })).status).toBe(403);
    expect((await post('/admin/app/eduolihez-web/delete', { confirm: 'eduolihez-web' })).status).toBe(403);
    expect(JSON.stringify(db.raw.prepare("SELECT * FROM apps WHERE slug='eduolihez-web'").get())).toBe(before);
    expect(audit()).toEqual([]);
  });
  it('acciones sobre slug inexistente o mal formado dan 404', async () => {
    for (const a of ['key', 'origins', 'delete']) {
      expect((await post(`/admin/app/nadie/${a}`, { confirm: 'nadie' })).status).toBe(404);
      expect((await post(`/admin/app/A_B/${a}`, { confirm: 'A_B' })).status).toBe(404);
      expect((await post(`/admin/app/x/${a}`, { confirm: 'x' })).status).toBe(404); // slug de 1 caracter
    }
    expect((await post('/admin/otra', {})).status).toBe(404);
  });
  it('crear: slug invalido, reservado, largo, sin nombre o duplicado; nada se registra', async () => {
    for (const slug of ['', 'A B', '-abc', 'a', 'x'.repeat(41), 'eduolihez-web', 'a_b']) {
      expect((await post('/admin/apps', { slug, display_name: 'Nombre' })).status, slug).toBe(422);
    }
    expect((await post('/admin/apps', { slug: 'sin-nombre', display_name: '   ' })).status).toBe(422);
    expect((await post('/admin/apps', { slug: 'dup', display_name: 'Dup' })).status).toBe(303);
    const dup = await post('/admin/apps', { slug: 'dup', display_name: 'Otro' });
    expect(dup.status).toBe(409);
    expect(await dup.text()).toContain('Ya hay una app con ese slug');
    expect((db.raw.prepare("SELECT display_name FROM apps WHERE slug='dup'").get() as { display_name: string }).display_name).toBe('Dup');
    expect(audit().map((r) => r.action)).toEqual(['app.create']);
  });
});
