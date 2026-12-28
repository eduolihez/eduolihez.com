// @vitest-environment node
// Buzon de mensajes del panel: pantallas, acciones, auditoria sin datos personales y huecos.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAccessCache } from './access';
import { handleAdmin } from './admin';
import { auditDetail } from './admin/audit-page';
import { statusTag } from './admin/inbox-page';
import { messagesQuery, parseMessageFilters, parseMessageId } from './admin/params';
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
const get = async (path: string, headers: Record<string, string> = {}, withDb = true) => {
  const res = await handleAdmin(req(path, 'GET', headers), env(withDb), deps);
  return { res, html: await res.text() };
};
const post = (path: string, fields: Record<string, string> = {}, headers: Record<string, string> = { Origin: ORIGIN }, withDb = true) =>
  handleAdmin(req(path, 'POST', headers, fields), env(withDb), deps);
const cookieOf = (res: Response) => (res.headers.get('Set-Cookie') ?? '').split(';')[0];

const XSS_NAME = `<script>alert("n")</script> O'Brien`;
const XSS_MSG = `Linea 1 <img src=x onerror=alert(1)>\n"comillas" y 'simples'\n</div><b>fin</b>`;
function addMsg(o: Partial<{ created_at: number; name: string; email: string; subject: string; message: string; lang: string; status: string; starred: number }> = {}): number {
  const m = { created_at: T - 60, name: 'Ana', email: 'ana@example.com', subject: 'Hola', message: 'Cuerpo del mensaje', lang: 'es', status: 'new', starred: 0, ...o };
  const r = db.raw
    .prepare('INSERT INTO contact_messages (created_at, name, email, subject, message, lang, status, starred) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(m.created_at, m.name, m.email, m.subject, m.message, m.lang, m.status, m.starred);
  return Number(r.lastInsertRowid);
}
const msg = (id: number) => db.raw.prepare('SELECT status, starred FROM contact_messages WHERE id = ?').get(id) as { status: string; starred: number } | undefined;
const audit = () => db.raw.prepare('SELECT actor, action, app_slug, detail FROM admin_audit ORDER BY id').all() as { actor: string; action: string; app_slug: string | null; detail: string | null }[];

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

describe('params del buzon', () => {
  it('estado y destacados: lo desconocido o inyectado vale entrada', () => {
    expect(parseMessageFilters(new URLSearchParams('estado=archived&destacados=1&pagina=2'))).toEqual({ estado: 'archived', destacados: true, pagina: 2 });
    for (const bad of ["new' OR 1=1--", 'ARCHIVED', '<x>', '']) expect(parseMessageFilters(new URLSearchParams({ estado: bad })).estado).toBe('entrada');
    expect(parseMessageFilters(new URLSearchParams('destacados=true')).destacados).toBe(false);
    expect(messagesQuery({ estado: 'entrada', destacados: false })).toBe('');
    expect(messagesQuery({ estado: 'todos', destacados: true }, 3)).toBe('?estado=todos&destacados=1&pagina=3');
  });
  it('parseMessageId solo acepta enteros positivos', () => {
    expect(parseMessageId('42')).toBe(42);
    for (const bad of ['0', '-1', '01', 'abc', '1e3', '1.5', '9999999999999', '']) expect(parseMessageId(bad)).toBeNull();
  });
  it('statusTag y auditDetail de mensajes', () => {
    expect(statusTag('new')).toContain('tag-ok');
    expect(statusTag('<x>')).toBe('<code>&lt;x&gt;</code>');
    expect(auditDetail('message.read', '{"id":3,"status":"read"}')).toBe('Mensaje n.º 3: leído');
    expect(auditDetail('message.read', '{"id":3,"status":"new"}')).toBe('Mensaje n.º 3: no leído');
    expect(auditDetail('message.star', '{"id":3,"starred":0}')).toBe('Mensaje n.º 3: sin destacar');
    expect(auditDetail('message.archive', '{"id":3,"archived":1}')).toBe('Mensaje n.º 3: archivado');
    expect(auditDetail('message.archive', '{"id":3,"archived":0}')).toBe('Mensaje n.º 3: sacado del archivo');
    expect(auditDetail('message.delete', '{"id":3}')).toBe('Mensaje n.º 3: borrado definitivo');
    expect(auditDetail('message.read', '{"id":3,"status":"x"}')).toContain('<code>');
  });
});

describe('GET /admin/mensajes', () => {
  it('lista con contador en la barra, enlace activo y sin mailto', async () => {
    addMsg();
    addMsg({ status: 'read', name: 'Bea' });
    addMsg({ status: 'archived', name: 'Carla' });
    const { res, html } = await get('/admin/mensajes');
    expect(res.status).toBe(200);
    expect(html).toContain('href="/admin/mensajes" aria-current="page"');
    expect(html).toContain('<span>Mensajes</span> <span class="count">1<span class="sr-only"> nuevo</span></span></a>');
    expect(html).toContain('>Ana</a>');
    expect(html).toContain('>Bea</a>');
    expect(html).not.toContain('Carla');
    expect(html).not.toContain('mailto:');
    expect(html).toContain('se borran a los 90 días');
  });
  it('filtros por estado, todos y destacados', async () => {
    addMsg({ name: 'Nuevo1' });
    addMsg({ status: 'archived', name: 'Archi', starred: 1 });
    addMsg({ status: 'read', name: 'Leido' });
    const names = (html: string) => [...html.matchAll(/class="unread">([^<]+)<|href="\/admin\/mensaje\/\d+">([^<]+)</g)].map((m) => m[1] ?? m[2]);
    expect(names((await get('/admin/mensajes?estado=archived')).html)).toEqual(['Archi']);
    expect(names((await get('/admin/mensajes?estado=new')).html)).toEqual(['Nuevo1']);
    expect(names((await get('/admin/mensajes?estado=read')).html)).toEqual(['Leido']);
    expect(names((await get('/admin/mensajes?estado=todos')).html).sort()).toEqual(['Archi', 'Leido', 'Nuevo1']);
    expect(names((await get('/admin/mensajes?estado=todos&destacados=1')).html)).toEqual(['Archi']);
    const inj = await get(`/admin/mensajes?estado=${encodeURIComponent("new' OR 1=1--")}&destacados=${encodeURIComponent('<x>')}`);
    expect(inj.res.status).toBe(200);
    expect(names(inj.html).sort()).toEqual(['Leido', 'Nuevo1']);
    expect(inj.html).not.toContain("OR 1=1");
  });
  it('paginacion de 25 y pagina fuera de rango redirige a la ultima', async () => {
    for (let i = 0; i < 30; i++) addMsg({ created_at: T - i * 60, name: `P${i}` });
    const p1 = await get('/admin/mensajes');
    expect(p1.html).toContain('Página 1 de 2');
    expect(p1.html).toContain('href="/admin/mensajes?pagina=2"');
    const p2 = await get('/admin/mensajes?pagina=2');
    expect(p2.html).toContain('>P29</a>');
    expect(p2.html).not.toContain('>P0</a>');
    const over = await handleAdmin(req('/admin/mensajes?estado=todos&pagina=9'), env(), deps);
    expect(over.status).toBe(303);
    expect(over.headers.get('Location')).toBe('/admin/mensajes?estado=todos&pagina=2');
  });
  it('vacio y vacio con filtros', async () => {
    expect((await get('/admin/mensajes')).html).toContain('No hay mensajes en la bandeja de entrada.');
    expect((await get('/admin/mensajes?estado=archived')).html).toContain('Ningún mensaje coincide con los filtros.');
  });
  it('escapa HTML y comillas en nombre, asunto, email y extracto', async () => {
    addMsg({ name: XSS_NAME, subject: `"><svg onload=x>`, message: XSS_MSG, email: 'a"b@x.com' });
    const { html } = await get('/admin/mensajes');
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<svg onload');
    expect(html).toContain('&lt;script&gt;alert(&quot;n&quot;)&lt;/script&gt; O&#39;Brien');
    expect(html).toContain('a&quot;b@x.com');
  });
  it('tabla ausente: aviso de la 0003, sin contador, y el resto del panel funciona', async () => {
    db.raw.exec('DROP TABLE contact_messages');
    const list = await get('/admin/mensajes');
    expect(list.res.status).toBe(200);
    expect(list.html).toContain('Falta aplicar la migración 0003');
    expect(list.html).not.toContain('class="count"');
    expect((await get('/admin/mensaje/1')).html).toContain('Falta aplicar la migración 0003');
    for (const p of ['/admin', '/admin/apps', '/admin/auditoria']) expect((await get(p)).res.status).toBe(200);
    const act = await post('/admin/mensaje/1/estado', { estado: 'read' });
    expect(act.status).toBe(503);
    expect(await act.text()).toContain('Falta aplicar la migración 0003');
  });
});

describe('GET /admin/mensaje/:id', () => {
  it('detalle con todos los campos escapados; abrirlo no lo marca leido', async () => {
    const id = addMsg({ name: XSS_NAME, message: XSS_MSG, lang: 'ca' });
    const { res, html } = await get(`/admin/mensaje/${id}`);
    expect(res.status).toBe(200);
    expect(msg(id)!.status).toBe('new');
    expect(html).toContain('<div class="msg-body">Linea 1 &lt;img src=x onerror=alert(1)&gt;\n&quot;comillas&quot; y &#39;simples&#39;\n&lt;/div&gt;&lt;b&gt;fin&lt;/b&gt;</div>');
    expect(html).toContain('<span class="mono">ana@example.com</span>');
    expect(html).not.toContain('mailto:');
    expect(html).toContain('Catalán');
    expect(html).toContain('Marcar como leído');
    expect(html).not.toContain('style=');
  });
  it('404 con id inexistente o no numerico', async () => {
    expect((await get('/admin/mensaje/999')).res.status).toBe(404);
    for (const p of ['/admin/mensaje/abc', '/admin/mensaje/0', '/admin/mensaje/1%27%20OR%201=1', '/admin/mensaje/-1']) expect((await get(p)).res.status).toBe(404);
  });
});

describe('acciones POST', () => {
  it('leido, no leido, destacar, archivar, desarchivar y borrar: 303 con flash y auditoria sin datos personales', async () => {
    const id = addMsg({ name: 'Persona Secreta', email: 'secreta@example.com', subject: 'Asunto privado', message: 'Texto privado' });
    const steps: [string, Record<string, string>, string, string][] = [
      ['estado', { estado: 'read' }, `/admin/mensaje/${id}`, 'read'],
      ['estado', { estado: 'new' }, `/admin/mensaje/${id}`, 'new'],
      ['destacar', { valor: '1' }, `/admin/mensaje/${id}`, 'new'],
      ['estado', { estado: 'archived' }, '/admin/mensajes', 'archived'],
      ['estado', { estado: 'read' }, `/admin/mensaje/${id}`, 'read'],
    ];
    const cookies: string[] = [];
    for (const [a, f, loc, st] of steps) {
      const res = await post(`/admin/mensaje/${id}/${a}`, f);
      expect(res.status).toBe(303);
      expect(res.headers.get('Location')).toBe(loc);
      cookies.push(res.headers.get('Set-Cookie') ?? '');
      expect(msg(id)!.status).toBe(st);
    }
    expect(msg(id)!.starred).toBe(1);
    const flashPage = await get(`/admin/mensaje/${id}`, { Cookie: cookieOf(await post(`/admin/mensaje/${id}/destacar`, { valor: '0' })) });
    expect(flashPage.html).toContain('Destacado quitado.');
    const del = await post(`/admin/mensaje/${id}/borrar`, { confirm: 'borrar' });
    expect(del.status).toBe(303);
    expect(del.headers.get('Location')).toBe('/admin/mensajes');
    cookies.push(del.headers.get('Set-Cookie') ?? '');
    expect(msg(id)).toBeUndefined();
    expect(audit()).toEqual([
      { actor: EMAIL, action: 'message.read', app_slug: null, detail: `{"id":${id},"status":"read"}` },
      { actor: EMAIL, action: 'message.read', app_slug: null, detail: `{"id":${id},"status":"new"}` },
      { actor: EMAIL, action: 'message.star', app_slug: null, detail: `{"id":${id},"starred":1}` },
      { actor: EMAIL, action: 'message.archive', app_slug: null, detail: `{"id":${id},"archived":1}` },
      { actor: EMAIL, action: 'message.archive', app_slug: null, detail: `{"id":${id},"archived":0}` },
      { actor: EMAIL, action: 'message.star', app_slug: null, detail: `{"id":${id},"starred":0}` },
      { actor: EMAIL, action: 'message.delete', app_slug: null, detail: `{"id":${id}}` },
    ]);
    const decoded = cookies.map((c) => {
      const v = c.split(';')[0]!.split('=')[1]!;
      return v ? new TextDecoder().decode(Uint8Array.from(atob(v.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0))) : '';
    });
    const dump = JSON.stringify(audit()) + cookies.join('') + decoded.join('');
    for (const s of ['Persona', 'secreta@', 'Asunto privado', 'Texto privado']) expect(dump).not.toContain(s);
    const auditHtml = (await get('/admin/auditoria?accion=message.delete')).html;
    expect(auditHtml).toContain(`Mensaje n.º ${id}: borrado definitivo`);
  });
  it('borrar sin escribir «borrar» no borra ni audita', async () => {
    const id = addMsg();
    for (const confirm of ['', 'si', 'borra']) {
      const res = await post(`/admin/mensaje/${id}/borrar`, { confirm });
      expect(res.status).toBe(303);
      expect(res.headers.get('Location')).toBe(`/admin/mensaje/${id}`);
    }
    expect(msg(id)).toBeDefined();
    expect(audit()).toEqual([]);
  });
  it('valores no validos 422, id inexistente o no numerico 404, sin auditar', async () => {
    const id = addMsg();
    expect((await post(`/admin/mensaje/${id}/estado`, { estado: 'borrado' })).status).toBe(422);
    expect((await post(`/admin/mensaje/${id}/destacar`, { valor: 'si' })).status).toBe(422);
    expect((await post('/admin/mensaje/999/estado', { estado: 'read' })).status).toBe(404);
    expect((await post('/admin/mensaje/999/destacar', { valor: '1' })).status).toBe(404);
    expect((await post('/admin/mensaje/999/borrar', { confirm: 'borrar' })).status).toBe(404);
    expect((await post('/admin/mensaje/999/borrar', { confirm: 'no' })).status).toBe(404);
    expect((await post('/admin/mensaje/abc/estado', { estado: 'read' })).status).toBe(404);
    expect((await post(`/admin/mensaje/${id}/otra`, {})).status).toBe(404);
    expect(msg(id)!.status).toBe('new');
    expect(audit()).toEqual([]);
  });
  it('CSRF: Origin ajeno o null sin Sec-Fetch-Site same-origin: 403 y nada cambia', async () => {
    const id = addMsg();
    for (const h of [{ Origin: 'https://evil.example' }, { Origin: 'null' }, {} as Record<string, string>]) {
      expect((await post(`/admin/mensaje/${id}/borrar`, { confirm: 'borrar' }, h)).status).toBe(403);
      expect((await post(`/admin/mensaje/${id}/estado`, { estado: 'read' }, h)).status).toBe(403);
    }
    expect(msg(id)!.status).toBe('new');
    expect(audit()).toEqual([]);
  });
  it('405 con otros metodos y 503 sin D1', async () => {
    expect((await handleAdmin(req('/admin/mensajes', 'PUT', { Origin: ORIGIN }), env(), deps)).status).toBe(405);
    expect((await handleAdmin(req('/admin/mensaje/1', 'DELETE', { Origin: ORIGIN }), env(), deps)).status).toBe(405);
    expect((await get('/admin/mensajes', {}, false)).res.status).toBe(503);
    expect((await get('/admin/mensaje/1', {}, false)).res.status).toBe(503);
    expect((await post('/admin/mensaje/1/estado', { estado: 'read' }, { Origin: ORIGIN }, false)).status).toBe(503);
  });
});

describe('resumen: tarjeta de mensajes', () => {
  it('con tabla: cuenta los mensajes de 30 d del buzon y enlaza al buzon', async () => {
    addMsg({ created_at: T - 5 * 86400 });
    addMsg({ created_at: T - 29 * 86400 });
    addMsg({ created_at: T - 31 * 86400 });
    const { html } = await get('/admin');
    expect(html).toContain('<b><a href="/admin/mensajes?estado=todos">2</a></b><span>Mensajes de contacto (30 d)</span>');
  });
  it('sin tabla: sigue leyendo los eventos contact_sent', async () => {
    db.raw.exec('DROP TABLE contact_messages');
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) SELECT id, 'evt-contact-1', 'contact_sent', ? FROM apps WHERE slug = 'eduolihez-web'").run(T - 60);
    const { html } = await get('/admin');
    expect(html).toContain('<b>1</b><span>Mensajes de contacto (30 d)</span>');
    expect(html).not.toContain('href="/admin/mensajes?estado=todos"');
  });
});

describe('filtros por clic', () => {
  it('mensajes: el estado y el destacado filtran; «Limpiar filtros» con filtro activo', async () => {
    addMsg({ status: 'read', starred: 1 });
    const { html } = await get('/admin/mensajes');
    expect(html).toContain('<a class="filter" href="/admin/mensajes?estado=read"><span class="tag">leído</span></a>');
    expect(html).toContain('<a class="filter" href="/admin/mensajes?destacados=1"><span class="tag tag-warn">destacado</span></a>');
    const f = await get('/admin/mensajes?estado=read');
    expect(f.html).toContain('href="/admin/mensajes?estado=read" aria-current="true"');
    expect(f.html).toContain('>Limpiar filtros</a>');
  });
  it('auditoria: la accion y el proyecto filtran, conservando el otro filtro', async () => {
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action, app_slug, detail) VALUES (?, 'x@y.z', 'app.create', 'demo', NULL)").run(T);
    const { html } = await get('/admin/auditoria');
    expect(html).toContain('href="/admin/auditoria?accion=app.create"');
    expect(html).toContain('href="/admin/auditoria?proyecto=demo"');
    const f = await get('/admin/auditoria?proyecto=demo');
    expect(f.html).toContain('href="/admin/auditoria?accion=app.create&amp;proyecto=demo"');
    expect(f.html).toContain('>Limpiar filtros</a>');
  });
  it('proyectos: la clave filtra la lista', async () => {
    db.raw.prepare("INSERT INTO apps (slug, display_name, created_at) VALUES ('demo', 'Demo', ?)").run(T);
    const { html } = await get('/admin/apps');
    expect(html).toContain('<a class="filter" href="/admin/apps?clave=sin"><span class="tag tag-warn">sin generar</span></a>');
    expect((await get('/admin/apps?clave=sin')).html).toContain('>Limpiar filtros</a>');
  });
});

describe('GET /admin/mensajes.csv', () => {
  const csv = async (path: string, method = 'GET') => {
    const res = await handleAdmin(req(path, method), env(), deps);
    // text() quita el BOM al decodificar: se lee a mano para comprobarlo.
    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await res.arrayBuffer());
    return { res, text };
  };
  it('cabeceras, filtros, escapado y registro en la auditoria sin datos personales', async () => {
    addMsg({ name: '=HYPERLINK("http://x","y")', message: 'linea 1\nlinea "2"', status: 'new' });
    addMsg({ name: 'Bea', status: 'archived' });
    const { res, text } = await csv('/admin/mensajes.csv?pagina=3');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('Content-Disposition')).toBe('attachment; filename="mensajes-2026-12-02.csv"');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('Content-Security-Policy')).toBeNull();
    expect(text.startsWith('\uFEFF"id","fecha_utc","nombre"')).toBe(true);
    expect(text).toContain(`"'=HYPERLINK(""http://x"",""y"")"`);
    expect(text).toContain('"linea 1\nlinea ""2"""');
    expect(text).not.toContain('Bea');
    const a = audit();
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ actor: EMAIL, action: 'message.export', app_slug: null });
    expect(JSON.parse(a[0].detail!)).toEqual({ rows: 1, estado: 'entrada', destacados: 0 });
    expect(a[0].detail).not.toMatch(/HYPERLINK|ana@example/);
    expect((await get('/admin/auditoria')).html).toContain('Buzón exportado');
  });
  it('estado=todos incluye archivados; vacio: solo cabecera', async () => {
    expect((await csv('/admin/mensajes.csv')).text).toBe('\uFEFF"id","fecha_utc","nombre","email","asunto","mensaje","idioma","estado","destacado"\r\n');
    addMsg({ name: 'Bea', status: 'archived' });
    expect((await csv('/admin/mensajes.csv?estado=todos')).text).toContain('"Bea"');
  });
  it('limite de filas', async () => {
    const { CSV_MAX_ROWS } = await import('./admin/csv');
    const ins = db.raw.prepare("INSERT INTO contact_messages (created_at, name, email, subject, message, lang, status, starred) VALUES (?, 'n', 'e@x.y', '', 'm', 'es', 'new', 0)");
    for (let i = 0; i < CSV_MAX_ROWS + 3; i++) ins.run(T - i);
    const { text } = await csv('/admin/mensajes.csv');
    expect(text.split('\r\n').length - 2).toBe(CSV_MAX_ROWS);
  });
  it('Sec-Fetch-Site cruzado: 403 y sin auditoria; same-origin, none o ausente: 200', async () => {
    for (const site of ['cross-site', 'same-site']) {
      const r = await handleAdmin(req('/admin/mensajes.csv', 'GET', { 'Sec-Fetch-Site': site }), env(), deps);
      expect(r.status).toBe(403);
    }
    expect(audit()).toHaveLength(0);
    for (const site of ['same-origin', 'none']) {
      expect((await handleAdmin(req('/admin/mensajes.csv', 'GET', { 'Sec-Fetch-Site': site }), env(), deps)).status).toBe(200);
    }
  });
  it('HEAD no registra; sin Access 401; no consume el flash; enlace en la lista', async () => {
    addMsg({ starred: 1 });
    const h = await csv('/admin/mensajes.csv', 'HEAD');
    expect(h.res.headers.get('Content-Type')).toBe('text/csv; charset=utf-8');
    expect(audit()).toHaveLength(0);
    expect((await handleAdmin(new Request(ORIGIN + '/admin/mensajes.csv'), env(), deps)).status).toBe(401);
    const withFlash = await handleAdmin(req('/admin/mensajes.csv', 'GET', { Cookie: '__Host-flash=abc' }), env(), deps);
    expect(withFlash.headers.get('Set-Cookie')).toBeNull();
    expect((await get('/admin/mensajes?destacados=1&estado=todos')).html).toContain('href="/admin/mensajes.csv?estado=todos&amp;destacados=1" download>Exportar CSV</a>');
  });
});
