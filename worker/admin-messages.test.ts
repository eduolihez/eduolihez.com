// @vitest-environment node
// Buzon de mensajes del panel: pantallas, acciones, auditoria sin datos personales y huecos.
import { MAX_PAGES, MESSAGE_PAGE_SIZE } from './admin/params';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAccessCache } from './access';
import { handleAdmin } from './admin';
import { auditDetail } from './admin/audit-page';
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
  it('auditDetail de mensajes', () => {
    expect(auditDetail('message.read', '{"id":3,"status":"read"}')).toBe('Mensaje n.º 3: leído');
    expect(auditDetail('message.read', '{"id":3,"status":"new"}')).toBe('Mensaje n.º 3: no leído');
    expect(auditDetail('message.star', '{"id":3,"starred":0}')).toBe('Mensaje n.º 3: sin destacar');
    expect(auditDetail('message.archive', '{"id":3,"archived":1}')).toBe('Mensaje n.º 3: archivado');
    expect(auditDetail('message.archive', '{"id":3,"archived":0}')).toBe('Mensaje n.º 3: sacado del archivo');
    expect(auditDetail('message.delete', '{"id":3}')).toBe('Mensaje n.º 3: borrado definitivo');
    expect(auditDetail('message.read', '{"id":3,"status":"x"}')).toContain('<code>');
  });
});

/** Nombres de la columna de la lista, en orden. */
const names = (html: string) => [...html.matchAll(/<a class="msg[^>]*><b>(?:<span class="sr-only">[^<]*<\/span>)?([^<]*)<\/b>/g)].map((m) => m[1]);
/** El mensaje abierto (columna derecha), sin la lista. */
const reading = (html: string) => html.slice(html.indexOf('<article class="read"'), html.indexOf('</article>'));
/** Deja solo el texto: fuera las etiquetas (partir, no sustituir: CodeQL). */
const text = (html: string) => html.split(/<[^>]*>/).join('');
/** Texto de las pestanas, con la activa entre corchetes. */
const tabs = (html: string) => [...(/<nav class="tabs"[^>]*>(.*?)<\/nav>/s.exec(html)?.[1] ?? '').matchAll(/<a [^>]*?(aria-current="page")?>(.*?)<\/a>/gs)].map((m) => (m[1] ? `[${text(m[2]!)}]` : text(m[2]!)));

describe('GET /admin/mensajes', () => {
  it('lista con contador en la barra, enlace activo y el primer mensaje abierto al lado', async () => {
    addMsg();
    addMsg({ status: 'read', name: 'Bea' });
    addMsg({ status: 'archived', name: 'Carla' });
    const { res, html } = await get('/admin/mensajes');
    expect(res.status).toBe(200);
    expect(html).toContain('href="/admin/mensajes" aria-current="page"');
    expect(html).toContain('<span>Mensajes</span> <span class="count">1<span class="sr-only"> nuevo</span></span></a>');
    expect(names(html)).toEqual(['Bea', 'Ana']);
    expect(html).not.toContain('Carla');
    expect(html).toContain('<div class="split">');
    expect(reading(html)).toContain('<bdi>Bea</bdi><br>ana@example.com.');
  });
  it('filtros por estado, todos y destacados', async () => {
    addMsg({ name: 'Nuevo1' });
    addMsg({ status: 'archived', name: 'Archi', starred: 1 });
    addMsg({ status: 'read', name: 'Leido' });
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
    expect(names(p2.html)).toEqual(['P25', 'P26', 'P27', 'P28', 'P29']);
    const over = await handleAdmin(req('/admin/mensajes?estado=todos&pagina=9'), env(), deps);
    expect(over.status).toBe(303);
    expect(over.headers.get('Location')).toBe('/admin/mensajes?estado=todos&pagina=2');
  });
  it('vacio: cada pestana lo dice con sus palabras y sin exportar', async () => {
    expect((await get('/admin/mensajes')).html).toContain('No hay mensajes en la bandeja de entrada.');
    expect((await get('/admin/mensajes?estado=new')).html).toContain('No hay mensajes sin leer.');
    expect((await get('/admin/mensajes?estado=todos&destacados=1')).html).toContain('No hay mensajes destacados.');
    expect((await get('/admin/mensajes?estado=archived')).html).toContain('No hay mensajes archivados.');
    const other = (await get('/admin/mensajes?estado=read')).html;
    expect(other).toContain('No hay mensajes en esta vista.');
    expect(other).not.toContain('class="split');
    expect(other).not.toContain('Exportar CSV');
  });
  it('pestanas con su total; las vistas antiguas por URL siguen y salen como una pestana mas', async () => {
    addMsg();
    addMsg({ status: 'read' });
    addMsg({ status: 'archived', starred: 1 });
    expect(tabs((await get('/admin/mensajes')).html)).toEqual(['[Entrada 2]', 'Sin leer 1', 'Destacados 1', 'Archivados 1']);
    expect(tabs((await get('/admin/mensajes?estado=new')).html)[1]).toBe('[Sin leer 1]');
    expect(tabs((await get('/admin/mensajes?estado=todos&destacados=1')).html)[2]).toBe('[Destacados 1]');
    expect(tabs((await get('/admin/mensajes?estado=archived')).html)[3]).toBe('[Archivados 1]');
    expect(tabs((await get('/admin/mensajes?estado=read')).html)).toEqual(['Entrada 2', 'Sin leer 1', 'Destacados 1', 'Archivados 1', '[Leídos 1]']);
    expect(tabs((await get('/admin/mensajes?estado=todos')).html)[4]).toBe('[Todos 3]');
    expect(tabs((await get('/admin/mensajes?estado=archived&destacados=1')).html)[4]).toBe('[Archivados, solo destacados 1]');
  });
  it('fila: hora, asunto o extracto, y los no leidos tambien se dicen con palabras', async () => {
    addMsg({ status: 'read', name: 'Bea', subject: '', message: 'Solo   cuerpo\ncon salto', created_at: T - 86400 });
    addMsg({ created_at: T - 3600 });
    const { html } = await get('/admin/mensajes');
    expect(html).toMatch(/<a class="msg new" href="\/admin\/mensaje\/\d+" aria-current="true"><b><span class="sr-only">Sin leer: <\/span>Ana<\/b><span>10:00<\/span><p>Hola<\/p><\/a>/);
    expect(html).toMatch(/<a class="msg" href="\/admin\/mensaje\/\d+"><b>Bea<\/b><span>ayer<\/span><p>Solo cuerpo con salto<\/p><\/a>/);
  });
  it('los enlaces a mensajes conservan la pestana, sin datos personales en la URL', async () => {
    const id = addMsg({ starred: 1 });
    const { html } = await get('/admin/mensajes?estado=todos&destacados=1');
    expect(html).toContain(`href="/admin/mensaje/${id}?estado=todos&amp;destacados=1"`);
    expect(html).toContain(`action="/admin/mensaje/${id}/estado?estado=todos&amp;destacados=1"`);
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
    expect(html).toContain('ana@example.com. Hoy a las 10:59, en catalán.');
    expect(html).toContain('<div class="split det">');
    expect(html).toContain('Marcar como leído');
    expect(html).not.toContain('style=');
  });
  it('Responder: mailto codificado; sin direccion valida, se dice', async () => {
    const id = addMsg({ subject: 'Hola & "adios"', message: 'a\nb?bcc=otro@example.com&cc=x' });
    const { html } = await get(`/admin/mensaje/${id}`);
    const href = /<a class="button" href="(mailto:[^"]*)">Responder<\/a>/.exec(html)![1]!;
    expect(href).toMatch(/^mailto:ana@example\.com\?subject=[^&?]*&amp;body=[^&?]*$/);
    expect(href.length).toBeLessThanOrEqual(1800);
    const bad = addMsg({ email: 'a"b@x.com' });
    const page = (await get(`/admin/mensaje/${bad}`)).html;
    expect(page).not.toContain('mailto:');
    expect(page).toContain('La dirección no tiene un formato válido');
  });
  it('las acciones van antes del texto: no cambian de sitio al ir archivando', async () => {
    const { html } = await get(`/admin/mensaje/${addMsg()}`);
    expect(html.indexOf('class="row-actions"')).toBeGreaterThan(html.indexOf('class="meta"'));
    expect(html.indexOf('class="row-actions"')).toBeLessThan(html.indexOf('class="msg-body"'));
  });
  it('sin asunto y sin idioma conocido', async () => {
    const id = addMsg({ subject: '', lang: '' });
    const { html } = await get(`/admin/mensaje/${id}`);
    expect(html).toContain('<h2>Sin asunto</h2>');
    expect(html).toContain('Hoy a las 10:59.</p>');
  });
  it('anterior y siguiente: primero, en medio, ultimo y unico', async () => {
    const c = addMsg({ name: 'Cruz', created_at: T - 300 });
    const only = await get(`/admin/mensaje/${c}`);
    expect(only.html).toContain('<nav class="msg-nav" aria-label="Otros mensajes"><span>No hay anterior</span><span>No hay siguiente</span></nav>');
    const b = addMsg({ name: 'Bea', created_at: T - 200 });
    const a = addMsg({ name: 'Ana', created_at: T - 100 });
    expect((await get(`/admin/mensaje/${a}`)).html).toContain(`<span>No hay anterior</span><a href="/admin/mensaje/${b}">Siguiente: Bea</a>`);
    expect((await get(`/admin/mensaje/${b}?estado=new`)).html).toContain(`<a href="/admin/mensaje/${a}?estado=new">Anterior: Ana</a><a href="/admin/mensaje/${c}?estado=new">Siguiente: Cruz</a>`);
    expect((await get(`/admin/mensaje/${c}`)).html).toContain(`<a href="/admin/mensaje/${b}">Anterior: Bea</a><span>No hay siguiente</span>`);
  });
  it('la lista del detalle es la pagina donde esta el mensaje, y «Volver» lleva a ella', async () => {
    const ids = Array.from({ length: 30 }, (_, i) => addMsg({ created_at: T - i * 60, name: `P${i}` }));
    const { html } = await get(`/admin/mensaje/${ids[27]}`);
    expect(names(html)).toEqual(['P25', 'P26', 'P27', 'P28', 'P29']);
    expect(html).toContain(`<a class="msg new" href="/admin/mensaje/${ids[27]}" aria-current="true">`);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toContain('<a class="back" href="/admin/mensajes?pagina=2">Volver a la lista</a>');
  });
  it('un archivado abierto sin pestana sale en Archivados', async () => {
    const id = addMsg({ status: 'archived' });
    const { html } = await get(`/admin/mensaje/${id}`);
    expect(tabs(html)[3]).toBe('[Archivados 1]');
    expect(html).toContain('Sacar del archivo');
    expect(html).not.toContain('Marcar como');
  });
  it('un mensaje que ya no esta en la pestana sigue abierto, y la lista vacia lo dice', async () => {
    const id = addMsg({ status: 'read' });
    const { html } = await get(`/admin/mensaje/${id}?estado=new`);
    expect(html).toContain('No hay mensajes sin leer.');
    expect(html).not.toContain('aria-current="true"');
    expect(reading(html)).toContain('Marcar como no leído');
  });
  it('dice la fecha tope de borrado y ofrece saltar la lista con el teclado', async () => {
    const { html } = await get(`/admin/mensaje/${addMsg()}`);
    expect(html).toContain('como máximo el 2 de marzo');
    expect(html).toContain('<a class="skip" href="#mensaje">Saltar la lista</a>');
    expect(html).toContain('<article class="read" id="mensaje" tabindex="-1">');
    expect(html).toContain('<details class="del">');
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
  it('archivar pasa al siguiente de la pestana y «Deshacer» devuelve el estado que tenia', async () => {
    const c = addMsg({ name: 'Cruz', created_at: T - 300 });
    addMsg({ name: 'Leida', status: 'read', created_at: T - 250 });
    const b = addMsg({ name: 'Bea Secreta', created_at: T - 200 });
    const res = await post(`/admin/mensaje/${b}/estado?estado=new`, { estado: 'archived' });
    expect(res.headers.get('Location')).toBe(`/admin/mensaje/${c}?estado=new`);
    const { html } = await get(`/admin/mensaje/${c}?estado=new`, { Cookie: cookieOf(res) });
    expect(html).toContain(`<div class="ok undo" role="status"><span>Mensaje archivado.</span><form method="post" action="/admin/mensaje/${b}/estado?estado=new"><input type="hidden" name="estado" value="new"><button class="linklike">Deshacer</button></form></div>`);
    const undo = await post(`/admin/mensaje/${b}/estado?estado=new`, { estado: 'new' });
    expect(undo.headers.get('Location')).toBe(`/admin/mensaje/${b}?estado=new`);
    expect(msg(b)!.status).toBe('new');
    expect(audit().at(-1)).toMatchObject({ actor: EMAIL, action: 'message.archive', detail: JSON.stringify({ id: b, archived: 0 }) });
  });
  it('archivar el ultimo vuelve a la lista de la pestana, y ahi tambien se deshace', async () => {
    const id = addMsg({ status: 'read' });
    const res = await post(`/admin/mensaje/${id}/estado?estado=read`, { estado: 'archived' });
    expect(res.headers.get('Location')).toBe('/admin/mensajes?estado=read');
    const { html } = await get('/admin/mensajes?estado=read', { Cookie: cookieOf(res) });
    expect(html).toContain('<input type="hidden" name="estado" value="read"><button class="linklike">Deshacer</button>');
  });
  it('archivar lo ya archivado no ofrece deshacer', async () => {
    const id = addMsg({ status: 'archived' });
    const res = await post(`/admin/mensaje/${id}/estado`, { estado: 'archived' });
    const { html } = await get('/admin/mensajes', { Cookie: cookieOf(res) });
    expect(html).toContain('Mensaje archivado.');
    expect(html).not.toContain('Deshacer');
  });
  it('doble clic en Archivar: el segundo envío sigue ofreciendo deshacer y no audita dos veces', async () => {
    const id = addMsg({ status: 'read' });
    const form = /<input type="hidden" name="estado" value="archived">(?:<input type="hidden" name="([a-z]+)" value="([a-z]+)">)?/.exec((await get(`/admin/mensaje/${id}`)).html)!;
    const fields = { estado: 'archived', [form[1]!]: form[2]! };
    await post(`/admin/mensaje/${id}/estado`, fields);
    const second = await post(`/admin/mensaje/${id}/estado`, fields);
    const { html } = await get('/admin/mensajes', { Cookie: cookieOf(second) });
    expect(html).toContain('<input type="hidden" name="estado" value="read"><button class="linklike">Deshacer</button>');
    expect(audit()).toHaveLength(1);
  });
  it('el nombre no puede pasar por la dirección: va aislado y en su línea', async () => {
    const id = addMsg({ name: 'Soporte, soporte@banco.example\u202E', email: 'otro@example.com' });
    expect(reading((await get(`/admin/mensaje/${id}`)).html)).toContain('<bdi>Soporte, soporte@banco.example\u202E</bdi><br>otro@example.com.');
  });
  it('deshacer cuando el mensaje ya se ha borrado: 404', async () => {
    const id = addMsg();
    await post(`/admin/mensaje/${id}/estado`, { estado: 'archived' });
    db.raw.exec('DELETE FROM contact_messages');
    expect((await post(`/admin/mensaje/${id}/estado`, { estado: 'new' })).status).toBe(404);
  });
  it('borrar desde una pestana vuelve a ella; sin confirmar, el mensaje se abre con el formulario a la vista', async () => {
    const id = addMsg();
    const no = await post(`/admin/mensaje/${id}/borrar?estado=new`, { confirm: 'no' });
    expect(no.headers.get('Location')).toBe(`/admin/mensaje/${id}?estado=new`);
    expect((await get(`/admin/mensaje/${id}?estado=new`, { Cookie: cookieOf(no) })).html).toContain('<details class="del" open>');
    expect((await post(`/admin/mensaje/${id}/borrar?estado=new`, { confirm: ' Borrar ' })).headers.get('Location')).toBe('/admin/mensajes?estado=new');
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

describe('Hoy: fila del formulario', () => {
  it('sin tabla de mensajes: avisa de que no se pueden leer y la pagina sigue', async () => {
    db.raw.exec('DROP TABLE contact_messages');
    const { res, html } = await get('/admin');
    expect(res.status).toBe(200);
    expect(html).toContain('No se han podido leer los mensajes');
    expect(html).toContain('>Estado</h2>');
  });
});

describe('filtros por clic', () => {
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

describe('D1 en error (no es la tabla ausente)', () => {
  /** Hace fallar las consultas que casen; el resto va a la base de verdad. */
  function breakDb(match: RegExp) {
    const real = db.prepare.bind(db);
    vi.spyOn(db, 'prepare').mockImplementation((sql: string) => {
      if (match.test(sql)) throw new Error('D1_ERROR: secreta@example.com');
      return real(sql);
    });
    return vi.spyOn(console, 'warn').mockImplementation(() => {});
  }
  for (const [name, match] of [['la primera consulta', /contact_messages/], ['una consulta posterior', /ORDER BY/]] as const) {
    it(`lista y mensaje avisan con el menú del panel si falla ${name}`, async () => {
      const id = addMsg();
      const warn = breakDb(match);
      for (const path of ['/admin/mensajes', `/admin/mensaje/${id}`]) {
        const { res, html } = await get(path);
        expect(res.status).toBe(503);
        expect(html).toContain('href="/admin/mensajes" aria-current="page"');
        expect(html).toContain('No se han podido leer los mensajes');
        expect(html).not.toContain('secreta@');
      }
      expect(warn).toHaveBeenCalledWith('[admin] mensajes no disponibles: error de D1');
    });
  }
  it('una acción que falla lo dice y enlaza al mensaje, sin confirmar nada', async () => {
    const id = addMsg();
    breakDb(/UPDATE contact_messages|DELETE FROM contact_messages/);
    for (const [action, fields] of [['estado', { estado: 'archived' }], ['destacar', { valor: '1' }], ['borrar', { confirm: 'borrar' }]] as const) {
      const res = await post(`/admin/mensaje/${id}/${action}?estado=new`, fields);
      expect(res.status).toBe(503);
      expect(res.headers.get('Set-Cookie')).toBeNull();
      const html = await res.text();
      expect(html).toContain('No se ha podido guardar');
      expect(html).toContain(`href="/admin/mensaje/${id}?estado=new"`);
      expect(html).not.toContain('secreta@');
    }
  });
});

describe('lo que no debe perderse por el camino', () => {
  it('destacar conserva la pestaña en el 303', async () => {
    const id = addMsg();
    const res = await post(`/admin/mensaje/${id}/destacar?estado=todos&destacados=1`, { valor: '1' });
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe(`/admin/mensaje/${id}?estado=todos&destacados=1`);
  });
  it('los 422 de estado y destacar vuelven a la pestaña', async () => {
    const id = addMsg();
    for (const [action, fields] of [['estado', { estado: 'x' }], ['destacar', { valor: 'x' }]] as const) {
      const res = await post(`/admin/mensaje/${id}/${action}?estado=new`, fields);
      expect(res.status).toBe(422);
      expect(await res.text()).toContain(`href="/admin/mensaje/${id}?estado=new"`);
    }
  });
  it('archivar con dos mensajes de la misma hora pasa al otro, sin saltárselo ni repetirse', async () => {
    const first = addMsg({ created_at: T - 100 });
    const second = addMsg({ created_at: T - 100 });
    addMsg({ created_at: T - 500 });
    const res = await post(`/admin/mensaje/${second}/estado?estado=new`, { estado: 'archived' });
    expect(res.headers.get('Location')).toBe(`/admin/mensaje/${first}?estado=new`);
  });
  // Del más reciente (índice 0) al más antiguo; 25 por página.
  const fill = (n: number) => Array.from({ length: n }, (_, i) => addMsg({ created_at: T - i * 60, name: `P${i}` }));
  it('borrar vuelve a la página de la lista donde estaba el mensaje, con su pestaña', async () => {
    const ids = fill(60);
    const last = await post(`/admin/mensaje/${ids[55]}/borrar?estado=new`, { confirm: 'borrar' });
    expect(last.headers.get('Location')).toBe('/admin/mensajes?estado=new&pagina=3');
    // El primero de la página 2: su hueco lo ocupa el siguiente, en la misma página.
    const middle = await post(`/admin/mensaje/${ids[25]}/borrar`, { confirm: 'borrar' });
    expect(middle.headers.get('Location')).toBe('/admin/mensajes?pagina=2');
    const first = await post(`/admin/mensaje/${ids[0]}/borrar`, { confirm: 'borrar' });
    expect(first.headers.get('Location')).toBe('/admin/mensajes');
  });
  it('borrar el único de la última página lleva a la anterior, y el aviso se ve', async () => {
    const ids = fill(51);
    const res = await post(`/admin/mensaje/${ids[50]}/borrar`, { confirm: 'borrar' });
    const to = res.headers.get('Location')!;
    expect(to).toBe('/admin/mensajes?pagina=2');
    const { res: list, html } = await get(to, { Cookie: cookieOf(res) });
    // 200 y no otra redirección: el router borra el aviso en cuanto lo lee.
    expect(list.status).toBe(200);
    expect(html).toContain(`Mensaje n.º ${ids[50]} borrado definitivamente.`);
  });
  it('archivar el último de la pestaña vuelve a la última página que queda, y ahí se deshace', async () => {
    const ids = fill(52);
    const same = await post(`/admin/mensaje/${ids[51]}/estado?estado=new`, { estado: 'archived' });
    expect(same.headers.get('Location')).toBe('/admin/mensajes?estado=new&pagina=3');
    const res = await post(`/admin/mensaje/${ids[50]}/estado?estado=new`, { estado: 'archived' });
    const to = res.headers.get('Location')!;
    expect(to).toBe('/admin/mensajes?estado=new&pagina=2');
    const { res: list, html } = await get(to, { Cookie: cookieOf(res) });
    expect(list.status).toBe(200);
    expect(html).toContain('<button class="linklike">Deshacer</button>');
  });
  it('archivar donde el archivado sigue en la lista vuelve a su misma página', async () => {
    const ids = fill(26);
    db.raw.exec('UPDATE contact_messages SET starred = 1');
    const last = ids[25];
    const go = async (qs: string) => (await post(`/admin/mensaje/${last}/estado?${qs}`, { estado: 'archived' })).headers.get('Location');
    expect(await go('estado=todos&destacados=1')).toBe('/admin/mensajes?estado=todos&destacados=1&pagina=2');
    expect(await go('estado=todos')).toBe('/admin/mensajes?estado=todos&pagina=2');
    // Segundo envío desde Archivados: ya estaba archivado y ahí se queda.
    db.raw.exec("UPDATE contact_messages SET status = 'archived'");
    expect(await go('estado=archived')).toBe('/admin/mensajes?estado=archived&pagina=2');
    // Si no está destacado no sale en Destacados: su página se queda sin nada.
    db.raw.exec(`UPDATE contact_messages SET starred = 0 WHERE id = ${last}`);
    expect(await go('estado=todos&destacados=1')).toBe('/admin/mensajes?estado=todos&destacados=1');
  });
  it('borrar en Destacados el único de la última página lleva a la anterior', async () => {
    const ids = fill(26);
    db.raw.exec('UPDATE contact_messages SET starred = 1');
    const res = await post(`/admin/mensaje/${ids[25]}/borrar?estado=todos&destacados=1`, { confirm: 'borrar' });
    expect(res.headers.get('Location')).toBe('/admin/mensajes?estado=todos&destacados=1');
  });
  it('doble clic en Borrar: si el otro envío ya lo ha borrado, 404 y sin auditar', async () => {
    const id = addMsg();
    const prepare = db.prepare.bind(db);
    // El primer envío gana justo entre la lectura y el borrado del segundo.
    vi.spyOn(db, 'prepare').mockImplementation((sql) => {
      if (sql.startsWith('DELETE FROM contact_messages')) db.raw.exec('DELETE FROM contact_messages');
      return prepare(sql);
    });
    expect((await post(`/admin/mensaje/${id}/borrar`, { confirm: 'borrar' })).status).toBe(404);
    expect(audit()).toEqual([]);
  });
  it('borrar más allá del tope de páginas vuelve a la última a la que se puede llegar', async () => {
    const old = addMsg({ created_at: T - 90000 });
    addMsg({ created_at: T - 90060 });
    for (let i = 0; i < MAX_PAGES * MESSAGE_PAGE_SIZE; i++) addMsg({ created_at: T - 60 });
    const res = await post(`/admin/mensaje/${old}/borrar`, { confirm: 'borrar' });
    expect(res.headers.get('Location')).toBe(`/admin/mensajes?pagina=${MAX_PAGES}`);
  });
  it('un mensaje más allá del tope de páginas se abre con la última página a la que se puede llegar', async () => {
    const old = addMsg({ name: 'Vieja', created_at: T - 90000 });
    for (let i = 0; i < MAX_PAGES * MESSAGE_PAGE_SIZE; i++) addMsg({ created_at: T - 60 });
    const { res, html } = await get(`/admin/mensaje/${old}`);
    expect(res.status).toBe(200);
    expect(reading(html)).toContain('Vieja');
    expect(html).toContain(`Página ${MAX_PAGES} de ${MAX_PAGES}`);
  });
});
