// @vitest-environment node
// Certificaciones fijadas: clave, consultas, endpoint publico y panel (/admin/certificaciones).
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetAccessCache } from './access';
import { handleAdmin } from './admin';
import { auditDetail } from './admin/audit-page';
import { addPin, certKey, handleCertPins, listPins, MAX_PINS, removePin, reorder, saveOrder } from './cert-pins';
import { makeTestDb } from './test-db';
import { decodeFlash } from './admin/flash';

const HOST = 'edu.cloudflareaccess.com';
const AUD = 'aud-1';
const NOW = new Date('2026-12-07T10:00:00Z');
const T = Math.floor(NOW.getTime() / 1000);
const ORIGIN = 'https://eduolihez.com';
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64 = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
let token: string;
let jwk: JsonWebKey;
let db: ReturnType<typeof makeTestDb>;

const CERTS = [
  { id: 1, name: 'Fortinet NSE', issuer: 'Fortinet', issue_date: '2026' },
  { id: 2, name: 'Microsoft Certified: Azure AI Fundamentals', issuer: 'Microsoft', issue_date: '2026' },
  { id: 3, name: 'IT Specialist - Python', issuer: 'Certiport', issue_date: '2025' },
  { id: 4, name: `<script>alert("x")</script> O'Brien`, issuer: 'Evil & Co', issue_date: null },
  { id: 5, name: 'Cert Uno', issuer: 'A', issue_date: '2024' },
  { id: 6, name: 'Cert Dos', issuer: 'A', issue_date: '2024' },
  { id: 7, name: 'Cert Tres', issuer: 'A', issue_date: '2024' },
  { id: 8, name: 'Cert Cuatro', issuer: 'A', issue_date: '2024' },
  { id: 9, name: 'fortinet nse', issuer: 'Duplicada', issue_date: '2020' },
];
const fetchFn = (async (u: string | URL | Request) =>
  String(u).includes('/cdn-cgi/access/certs') ? new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] })) : new Response('{}', { status: 403 })) as typeof fetch;
let assetsBody: () => Response;
const ASSETS = { fetch: async (r: Request) => (new URL(r.url).pathname === '/data/certifications.json' ? assetsBody() : new Response('nope', { status: 404 })) };
const env = (o: Record<string, unknown> = {}) => ({ DB: db, ASSETS, ACCESS_TEAM_DOMAIN: HOST, ACCESS_AUD: AUD, CF_API_TOKEN: undefined, ...o });
const deps = { fetchFn, now: () => NOW };
type Fields = Record<string, string> | [string, string][];
const req = (path: string, method = 'GET', headers: Record<string, string> = {}, body?: Fields) =>
  new Request(ORIGIN + path, { method, headers: { 'Cf-Access-Jwt-Assertion': token, ...headers }, body: body ? new URLSearchParams(body) : undefined });
const get = async (path: string, e = env()) => {
  const res = await handleAdmin(req(path), e as never, deps);
  return { res, html: await res.text() };
};
const post = (path: string, fields: Fields = {}, headers: Record<string, string> = { Origin: ORIGIN }, e = env()) => handleAdmin(req(path, 'POST', headers, fields), e as never, deps);
const pins = () => db.raw.prepare('SELECT cert_key, position FROM cert_pins ORDER BY position').all() as { cert_key: string; position: number }[];
const audit = () => db.raw.prepare('SELECT actor, action, detail FROM admin_audit ORDER BY id').all() as { actor: string; action: string; detail: string | null }[];
/** Lo que manda el formulario: una clave y un numero por fila, en el orden en que se abrio. */
const aviso = (res: Response) => decodeFlash(/=([^;]*)/.exec(res.headers.get('set-cookie') ?? '')?.[1] ?? '');
const orden = (...rows: [string, string][]): Fields => rows.flatMap(([k, n]) => [['clave', k], ['pos', n]] as [string, string][]);
const AI = certKey('Microsoft Certified: Azure AI Fundamentals');
const PY = certKey('IT Specialist - Python');

beforeAll(async () => {
  const pair = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const h = b64({ alg: 'RS256', kid: 'k1' });
  const p = b64({ aud: [AUD], iss: `https://${HOST}`, exp: T + 3600, email: 'edu@example.com' });
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(`${h}.${p}`));
  token = `${h}.${p}.${b64url(new Uint8Array(sig))}`;
});
beforeEach(() => {
  resetAccessCache();
  db = makeTestDb();
  assetsBody = () => new Response(JSON.stringify(CERTS), { headers: { 'Content-Type': 'application/json' } });
});

// Mismos casos que src/data/cert-pins.test.ts (rama rediseno-a).
describe('certKey (igual que la web)', () => {
  it.each([
    ['Microsoft Certified: Azure AI Fundamentals', 'microsoft certified: azure ai fundamentals'],
    ['  IT Specialist  -   Python ', 'it specialist - python'],
    ['Certificació d’Anglès', 'certificacio d’angles'],
    ['', ''],
  ])('%j -> %j', (input, key) => {
    expect(certKey(input)).toBe(key);
  });
  it('handles undefined', () => {
    expect(certKey(undefined)).toBe('');
  });
});

describe('consultas', () => {
  it('la migracion deja fijadas AI-900 y Python, en ese orden', async () => {
    expect(await listPins(db)).toEqual([AI, PY]);
  });
  it('addPin pone al final y no duplica', async () => {
    expect(await addPin(db, 'otra', () => NOW)).toBe(1);
    expect(await addPin(db, 'otra', () => NOW)).toBe(0);
    expect(await listPins(db)).toEqual([AI, PY, 'otra']);
  });
  it('removePin compacta las posiciones', async () => {
    await addPin(db, 'otra');
    expect(await removePin(db, AI)).toBe(1);
    expect(await removePin(db, AI)).toBe(0);
    expect(pins()).toEqual([{ cert_key: PY, position: 0 }, { cert_key: 'otra', position: 1 }]);
  });
  it('saveOrder guarda el orden nuevo de una vez', async () => {
    await addPin(db, 'otra');
    expect(await saveOrder(db, [AI, PY, 'otra'], ['otra', AI, PY])).toBe(true);
    expect(pins()).toEqual([{ cert_key: 'otra', position: 0 }, { cert_key: AI, position: 1 }, { cert_key: PY, position: 2 }]);
  });
  it('saveOrder usa una sola sentencia', async () => {
    let n = 0;
    const spy = { prepare: (q: string) => (n++, db.prepare(q)) };
    await saveOrder(spy as never, [AI, PY], [PY, AI]);
    expect(n).toBe(1);
  });
  it.each<[string, string[]]>([
    ['otro orden', [PY, AI]],
    ['falta una', [AI]],
    ['sobra una', [AI, PY, 'otra']],
    ['una no esta fijada', [AI, 'otra']],
  ])('saveOrder no toca nada si lo fijado ya no es lo que se abrio: %s', async (_n, antes) => {
    const before = pins();
    expect(await saveOrder(db, antes, [...antes].reverse())).toBe(false);
    expect(pins()).toEqual(before);
  });
  it('saveOrder respeta los empates de posicion igual que listPins', async () => {
    db.raw.exec('UPDATE cert_pins SET position = 3');
    const now = await listPins(db);
    expect(await saveOrder(db, now, [...now].reverse())).toBe(true);
    expect(await listPins(db)).toEqual([...now].reverse());
  });
});

describe('reorder', () => {
  it.each<[string, string, number[], string]>([
    ['sin cambios', 'ABC', [1, 2, 3], 'ABC'],
    ['la ultima a la primera: gana el empate la cambiada', 'ABC', [1, 2, 1], 'CAB'],
    ['la primera a la ultima', 'ABC', [3, 2, 3], 'BCA'],
    ['una posicion', 'ABC', [2, 2, 3], 'BAC'],
    ['todas de una vez', 'ABCD', [4, 3, 2, 1], 'DCBA'],
    ['dos al mismo numero: van seguidas en su orden', 'ABCD', [1, 2, 1, 1], 'CDAB'],
    ['numeros fuera de rango: al final, por numero', 'ABCD', [9, 8, 3, 4], 'CDBA'],
    ['cero va la primera', 'ABC', [1, 2, 0], 'CAB'],
    ['huecos', 'ABC', [10, 20, 30], 'ABC'],
    ['una sola', 'A', [5], 'A'],
    ['ninguna', '', [], ''],
  ])('%s', (_n, claves, pos, out) => {
    expect(reorder([...claves], pos).join('')).toBe(out);
  });
  it('con cualquier numero sale una permutacion, y la unica cambiada queda donde se pide', () => {
    const k = [...'ABCD'];
    for (let n = 0; n < 6 ** 4; n++) {
      const pos = [0, 1, 2, 3].map((i) => Math.floor(n / 6 ** i) % 6);
      const out = reorder(k, pos);
      expect([...out].sort()).toEqual(k);
      const ch = pos.flatMap((v, i) => (v === i + 1 ? [] : [i]));
      if (ch.length === 1) expect(out.indexOf(k[ch[0]])).toBe(Math.min(Math.max(pos[ch[0]], 1), 4) - 1);
    }
  });
});

describe('GET /api/cert-pins', () => {
  const call = (method = 'GET', d: unknown = db) => handleCertPins(new Request('https://eduolihez.com/api/cert-pins', { method }), (d ?? undefined) as never);
  it('devuelve solo las claves, con cache corta y sin sniffing', async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=60');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(await res.json()).toEqual({ pins: [AI, PY] });
  });
  it('lista vacia = 200 con []: la web suelta todo', async () => {
    db.raw.exec('DELETE FROM cert_pins');
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ pins: [] });
  });
  it('HEAD sin cuerpo; otros metodos 405', async () => {
    const h = await call('HEAD');
    expect(h.status).toBe(200);
    expect(await h.text()).toBe('');
    const p = await call('POST');
    expect(p.status).toBe(405);
    expect(p.headers.get('Allow')).toBe('GET, HEAD');
  });
  it('sin D1 o sin tabla: 404 (la web conserva su orden)', async () => {
    expect((await call('GET', null)).status).toBe(404);
    db.raw.exec('DROP TABLE cert_pins');
    expect((await call()).status).toBe(404);
  });
  it('un fallo real de D1: 503 sin detalles', async () => {
    const broken = { prepare: () => { throw new Error('secreto interno'); } };
    const res = await call('GET', broken);
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain('secreto');
  });
});

describe('GET /admin/certificaciones', () => {
  it('lista fijadas con su orden y el resto, sin la duplicada por clave', async () => {
    const { res, html } = await get('/admin/certificaciones');
    expect(res.status).toBe(200);
    expect(html).toContain('Fijadas, 2 de 6');
    expect(html.indexOf('Azure AI Fundamentals')).toBeLessThan(html.indexOf('IT Specialist - Python'));
    expect(html).toContain('formaction="/admin/certificaciones/fijar"');
    expect(html).toContain('formaction="/admin/certificaciones/soltar"');
    expect(html).toContain('Añadir otra');
    expect(html.match(/formaction="\/admin\/certificaciones\/fijar"/g)).toHaveLength(6);
    expect(html).not.toContain('Duplicada');
    expect(html).toContain('href="/admin/certificaciones" aria-current="page"');
  });
  it('escapa nombres y emisores', async () => {
    const { html } = await get('/admin/certificaciones');
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; O&#39;Brien');
    expect(html).toContain('Evil &amp; Co');
    expect(html).not.toMatch(/\son\w+=/i);
    expect(html).not.toMatch(/\sstyle=/i);
  });
  it('un solo formulario guarda el orden: clave y numero por fila, en orden', async () => {
    const { html } = await get('/admin/certificaciones');
    const form = html.match(/<form[^>]*action="\/admin\/certificaciones\/orden"[^]*?<\/form>/)?.[0] ?? '';
    expect([...form.matchAll(/name="clave" value="([^"]*)"><input[^>]*name="pos" value="(\d+)"/g)].map((m) => [m[1], m[2]])).toEqual([[AI, '1'], [PY, '2']]);
    expect(form).toContain('aria-label="Posición de IT Specialist - Python"');
    expect(form).toContain('Guardar orden');
    expect(html).not.toMatch(/certificaciones\/(subir|bajar)/);
  });
  it('un solo formulario: Fijar y Quitar envian tambien los numeros escritos', async () => {
    const { html } = await get('/admin/certificaciones');
    expect(html.match(/<form[^>]*certificaciones[^>]*>/g)).toEqual(['<form id="orden" method="post" action="/admin/certificaciones/orden" autocomplete="off">']);
    const buttons = html.match(/<button[^>]*formaction="\/admin\/certificaciones\/(fijar|soltar)"[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(8);
    for (const b of buttons) expect(b).toMatch(/form="orden".* name="objetivo" value="[^"]+"/);
    expect(html).toContain(`name="objetivo" value="${PY}" aria-label="Quitar IT Specialist - Python"`);
  });
  it('Enter en un numero guarda el orden y nunca quita: el primer boton es el de guardar, oculto', async () => {
    const { html } = await get('/admin/certificaciones');
    const first = html.match(/<form id="orden"[^>]*>(<button[^>]*>)/)?.[1];
    expect(first).toBe('<button class="sr-only" tabindex="-1" aria-hidden="true">');
  });
  it('el resto va por emisor, de mas a menos, con su recuento y sin las fijadas', async () => {
    const { html } = await get('/admin/certificaciones');
    const groups = [...html.matchAll(/<summary>([^]*?)<\/summary>/g)].map((m) => m[1].split(/<[^>]+>/).join('').replace(/\s+/g, ' ').trim());
    expect(groups).toEqual(['A 4', 'Evil &amp; Co 1', 'Fortinet 1']);
  });
  it('sin emisor: grupo propio; todas fijadas o ninguna: se dice', async () => {
    assetsBody = () => new Response(JSON.stringify([{ name: 'Suelta' }]));
    expect((await get('/admin/certificaciones')).html).toContain('Sin emisor');
    await addPin(db, 'suelta');
    expect((await get('/admin/certificaciones')).html).toContain('Todas están fijadas.');
    db.raw.exec('DELETE FROM cert_pins');
    const { html } = await get('/admin/certificaciones');
    expect(html).toContain('Ninguna fijada');
    expect(html).not.toContain('Guardar orden');
    expect(html).toContain('<form id="orden"');
  });
  it('con el maximo, Fijar sale desactivado y se avisa', async () => {
    for (const n of ['cert uno', 'cert dos', 'cert tres', 'cert cuatro']) await addPin(db, n);
    const { html } = await get('/admin/certificaciones');
    expect(html).toContain(`Fijadas, ${MAX_PINS} de ${MAX_PINS}`);
    expect(html).toContain('Has llegado al máximo');
    expect(html).toMatch(/formaction="\/admin\/certificaciones\/fijar"[^>]* disabled>/);
  });
  it('una fijada que ya no existe en la web se marca y se puede soltar', async () => {
    await addPin(db, 'borrada de la web');
    const { html } = await get('/admin/certificaciones');
    expect(html).toContain('borrada de la web');
    expect(html).toContain('no está en la web');
  });
  it('sin lista de certificaciones: aviso y se pueden gestionar las fijadas', async () => {
    for (const bad of [() => new Response('x', { status: 500 }), () => new Response('{"a":1}'), () => new Response('no json')]) {
      assetsBody = bad;
      const { html } = await get('/admin/certificaciones');
      expect(html).toContain('No se pudo leer la lista');
      expect(html).toContain('formaction="/admin/certificaciones/soltar"');
      expect(html).toContain('action="/admin/certificaciones/orden"');
    }
    const { html } = await get('/admin/certificaciones', env({ ASSETS: undefined }));
    expect(html).toContain('No se pudo leer la lista');
  });
  it('sin la migracion 0004: aviso, sin romper', async () => {
    db.raw.exec('DROP TABLE cert_pins');
    const { res, html } = await get('/admin/certificaciones');
    expect(res.status).toBe(200);
    expect(html).toContain('migración 0004');
  });
  it('sin sesion de Access: 401/403, sin datos', async () => {
    const res = await handleAdmin(new Request(`${ORIGIN}/admin/certificaciones`), env() as never, deps);
    expect(res.status).toBeGreaterThanOrEqual(401);
    expect(await res.text()).not.toContain('Azure');
  });
});

describe('acciones POST', () => {
  it('fijar: añade al final, deja auditoria con la clave y avisa', async () => {
    const res = await post('/admin/certificaciones/fijar', { objetivo: 'Fortinet NSE' });
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe('/admin/certificaciones');
    expect((await listPins(db)).at(-1)).toBe('fortinet nse');
    expect(audit()).toEqual([{ actor: 'edu@example.com', action: 'cert.pin', detail: '{"cert":"fortinet nse"}' }]);
  });
  it('fijar una que no existe en la web: 422 y nada cambia', async () => {
    const res = await post('/admin/certificaciones/fijar', { objetivo: 'Inventada' });
    expect(res.status).toBe(422);
    expect(pins()).toHaveLength(2);
    expect(audit()).toEqual([]);
  });
  it('fijar sin poder leer la lista: 422, no se fija a ciegas', async () => {
    assetsBody = () => new Response('x', { status: 500 });
    expect((await post('/admin/certificaciones/fijar', { objetivo: 'Fortinet NSE' })).status).toBe(422);
    expect(pins()).toHaveLength(2);
  });
  it('fijar de mas: se rechaza con aviso al llegar al maximo', async () => {
    for (const n of ['cert uno', 'cert dos', 'cert tres', 'cert cuatro']) await addPin(db, n);
    const res = await post('/admin/certificaciones/fijar', { objetivo: 'Fortinet NSE' });
    expect(res.status).toBe(303);
    expect(pins()).toHaveLength(MAX_PINS);
    expect(audit()).toEqual([]);
  });
  it('fijar una ya fijada: aviso, sin duplicar ni auditar', async () => {
    const res = await post('/admin/certificaciones/fijar', { objetivo: AI });
    expect(res.status).toBe(303);
    expect(pins()).toHaveLength(2);
    expect(audit()).toEqual([]);
  });
  it('orden: guarda varios cambios de una vez y deja una sola linea de auditoria', async () => {
    await addPin(db, 'cert uno');
    const res = await post('/admin/certificaciones/orden', orden([AI, '3'], [PY, '2'], ['cert uno', '1']));
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe('/admin/certificaciones');
    expect(await listPins(db)).toEqual(['cert uno', PY, AI]);
    expect(audit()).toEqual([{ actor: 'edu@example.com', action: 'cert.reorder', detail: JSON.stringify({ orden: `cert uno · ${PY} · ${AI}` }) }]);
    expect(await (await handleCertPins(new Request(`${ORIGIN}/api/cert-pins`), db)).json()).toEqual({ pins: ['cert uno', PY, AI] });
  });
  it('orden: repetidos y huecos se recolocan solos', async () => {
    await post('/admin/certificaciones/orden', orden([AI, '1'], [PY, ' 1 ']));
    expect(pins()).toEqual([{ cert_key: PY, position: 0 }, { cert_key: AI, position: 1 }]);
  });
  it('orden igual: se avisa, sin auditar', async () => {
    const res = await post('/admin/certificaciones/orden', orden([AI, '1'], [PY, '2']));
    expect(res.status).toBe(303);
    expect(aviso(res)).toEqual({ kind: 'ok', msg: 'El orden no ha cambiado.' });
    expect(audit()).toEqual([]);
  });
  it('el mismo orden enviado dos veces (doble clic): los dos avisan de guardado y se audita una vez', async () => {
    for (let i = 0; i < 2; i++) {
      const res = await post('/admin/certificaciones/orden', orden([AI, '2'], [PY, '1']));
      expect(res.status).toBe(303);
      expect(aviso(res)).toEqual({ kind: 'ok', msg: 'Orden guardado.' });
    }
    expect(await listPins(db)).toEqual([PY, AI]);
    expect(audit()).toHaveLength(1);
  });
  it('orden con demasiadas filas: 422 sin llegar a la base', async () => {
    const res = await post('/admin/certificaciones/orden', orden(...Array.from({ length: 51 }, (_, i): [string, string] => ['cert ' + i, '1'])));
    expect(res.status).toBe(422);
    expect(await listPins(db)).toEqual([AI, PY]);
    expect(audit()).toEqual([]);
  });
  it.each(['', 'x', '-1', '1.5', '1e1', '100', '٣'])('orden con %j como numero: 422 y nada cambia', async (bad) => {
    const res = await post('/admin/certificaciones/orden', orden([AI, '2'], [PY, bad]));
    expect(res.status).toBe(422);
    expect(await listPins(db)).toEqual([AI, PY]);
    expect(audit()).toEqual([]);
  });
  it('orden incompleto o con una clave repetida: 422 y nada cambia', async () => {
    const bad: Fields[] = [{}, { clave: AI }, [['clave', AI], ['clave', PY], ['pos', '2']], orden([AI, '2'], [AI, '1']), orden([AI, '2'], [' ', '1'])];
    for (const f of bad) expect((await post('/admin/certificaciones/orden', f)).status).toBe(422);
    expect(await listPins(db)).toEqual([AI, PY]);
    expect(audit()).toEqual([]);
  });
  it('orden con lo fijado cambiado desde que se abrio, o con una no fijada: se rechaza sin tocar nada', async () => {
    await addPin(db, 'cert uno');
    for (const f of [orden([AI, '2'], [PY, '1']), orden([PY, '1'], [AI, '2'], ['cert uno', '3']), orden([AI, '1'], [PY, '2'], ['fortinet nse', '1'])]) {
      const res = await post('/admin/certificaciones/orden', f);
      expect(res.status).toBe(303);
      expect(aviso(res)).toMatchObject({ kind: 'error', msg: expect.stringContaining('No se ha guardado nada') });
      expect(await listPins(db)).toEqual([AI, PY, 'cert uno']);
    }
    expect(audit()).toEqual([]);
  });
  it('soltar quita la fila y lo audita; una no fijada, solo aviso', async () => {
    expect((await post('/admin/certificaciones/soltar', { objetivo: PY })).status).toBe(303);
    expect(await listPins(db)).toEqual([AI]);
    await post('/admin/certificaciones/soltar', { objetivo: 'otra' });
    expect(audit()).toEqual([{ actor: 'edu@example.com', action: 'cert.unpin', detail: JSON.stringify({ cert: PY }) }]);
  });
  it('subir y bajar ya no existen: 404 y nada cambia', async () => {
    for (const a of ['subir', 'bajar']) expect((await post(`/admin/certificaciones/${a}`, { objetivo: AI })).status).toBe(404);
    expect(await listPins(db)).toEqual([AI, PY]);
  });
  it('sin clave: 422; accion desconocida: 404', async () => {
    expect((await post('/admin/certificaciones/fijar', {})).status).toBe(422);
    expect((await post('/admin/certificaciones/borrar', { objetivo: AI })).status).toBe(404);
  });
  it('exige el Origin de este sitio (anti CSRF)', async () => {
    expect((await post('/admin/certificaciones/soltar', { objetivo: AI }, { Origin: 'https://evil.example' })).status).toBe(403);
    expect((await post('/admin/certificaciones/soltar', { objetivo: AI }, {})).status).toBe(403);
    expect((await post('/admin/certificaciones/orden', orden([AI, '2'], [PY, '1']), { Origin: 'https://evil.example' })).status).toBe(403);
    expect((await post('/admin/certificaciones/orden', orden([AI, '2'], [PY, '1']), {})).status).toBe(403);
    expect(await listPins(db)).toEqual([AI, PY]);
  });
  it('sin la migracion 0004: 503 con aviso', async () => {
    db.raw.exec('DROP TABLE cert_pins');
    const res = await post('/admin/certificaciones/soltar', { objetivo: AI });
    expect(res.status).toBe(503);
    expect(await res.text()).toContain('migración 0004');
    expect((await post('/admin/certificaciones/orden', orden([AI, '1']))).status).toBe(503);
  });
});

describe('Fijar y Quitar con numeros cambiados sin guardar', () => {
  const con = (objetivo: string, ...rows: [string, string][]): Fields => [...(orden(...rows) as [string, string][]), ['objetivo', objetivo]];
  const acciones = () => audit().map((r) => (r as { action: string }).action);

  it('fijar: guarda el orden y añade al final', async () => {
    const res = await post('/admin/certificaciones/fijar', con('fortinet nse', [AI, '2'], [PY, '1']));
    expect(res.status).toBe(303);
    expect(await listPins(db)).toEqual([PY, AI, 'fortinet nse']);
    expect(acciones()).toEqual(['cert.reorder', 'cert.pin']);
    expect(aviso(res)?.msg).toBe('Certificación fijada. También se ha guardado el orden.');
  });
  it('quitar: guarda el orden de las que quedan', async () => {
    await addPin(db, 'cert uno');
    const res = await post('/admin/certificaciones/soltar', con(AI, [AI, '1'], [PY, '3'], ['cert uno', '2']));
    expect(await listPins(db)).toEqual(['cert uno', PY]);
    expect(acciones()).toEqual(['cert.reorder', 'cert.unpin']);
    expect(aviso(res)?.msg).toBe('Certificación quitada. También se ha guardado el orden.');
  });
  it('sin cambiar numeros: solo fija', async () => {
    const res = await post('/admin/certificaciones/fijar', con('fortinet nse', [AI, '1'], [PY, '2']));
    expect(acciones()).toEqual(['cert.pin']);
    expect(aviso(res)?.msg).toBe('Certificación fijada.');
  });
  it('numero no valido: 422 y no se fija ni se quita', async () => {
    for (const [a, objetivo] of [['fijar', 'fortinet nse'], ['soltar', AI]]) {
      const res = await post(`/admin/certificaciones/${a}`, con(objetivo, [AI, 'x'], [PY, '1']));
      expect(res.status).toBe(422);
    }
    expect(await listPins(db)).toEqual([AI, PY]);
    expect(audit()).toEqual([]);
  });
  it('las fijadas han cambiado desde que se abrio: error y nada cambia', async () => {
    await addPin(db, 'cert uno');
    const res = await post('/admin/certificaciones/fijar', con('fortinet nse', [AI, '2'], [PY, '1']));
    expect(aviso(res)?.msg).toContain('No se ha guardado nada');
    expect(await listPins(db)).toEqual([AI, PY, 'cert uno']);
    expect(audit()).toEqual([]);
  });
  it('si no se puede fijar o quitar, el orden tampoco se toca', async () => {
    await post('/admin/certificaciones/fijar', con(AI, [AI, '2'], [PY, '1']));
    await post('/admin/certificaciones/soltar', con('cert uno', [AI, '2'], [PY, '1']));
    expect(await listPins(db)).toEqual([AI, PY]);
    for (const n of ['cert uno', 'cert dos', 'cert tres', 'cert cuatro']) await addPin(db, n);
    const full = await listPins(db);
    await post('/admin/certificaciones/fijar', con('fortinet nse', ...full.map((k, i): [string, string] => [k, String(full.length - i)])));
    expect(await listPins(db)).toEqual(full);
    expect(audit()).toEqual([]);
  });
  it('si otra pestaña se adelanta al fijar o quitar, el aviso dice que el orden si se guardo', async () => {
    /** D1 en la que la sentencia que empieza por `sql` no cambia ninguna fila, como si otra pestaña ya lo hubiera hecho. */
    const adelantada = (sql: string) => {
      const nada: Record<string, unknown> = { run: async () => ({ success: true, meta: { changes: 0 }, results: [] }) };
      nada.bind = () => nada;
      return new Proxy(db, {
        get: (t, k) => {
          if (k === 'prepare') return (q: string) => (q.trim().startsWith(sql) ? nada : t.prepare(q));
          const v = Reflect.get(t, k);
          return typeof v === 'function' ? v.bind(t) : v;
        },
      });
    };
    const fijar = await post('/admin/certificaciones/fijar', con('fortinet nse', [AI, '2'], [PY, '1']), undefined, env({ DB: adelantada('INSERT OR IGNORE INTO cert_pins') }));
    expect(aviso(fijar)?.msg).toMatch(/ya estaba fijada.*También se ha guardado el orden\.$/);
    expect(await listPins(db)).toEqual([PY, AI]);
    const quitar = await post('/admin/certificaciones/soltar', con(AI, [PY, '2'], [AI, '1']), undefined, env({ DB: adelantada('DELETE FROM cert_pins') }));
    expect(aviso(quitar)?.msg).toMatch(/no estaba fijada.*También se ha guardado el orden\.$/);
    expect(await listPins(db)).toEqual([AI, PY]);
    expect(acciones()).toEqual(['cert.reorder', 'cert.reorder']);
  });
});

describe('auditoria de fijadas', () => {
  it('se lee en claro', () => {
    expect(auditDetail('cert.pin', '{"cert":"it specialist - python"}')).toBe('it specialist - python');
    expect(auditDetail('cert.reorder', '{"cert":"x","dir":-1}')).toBe('x · subida');
    expect(auditDetail('cert.reorder', '{"cert":"x","dir":1}')).toBe('x · bajada');
    expect(auditDetail('cert.reorder', '{"orden":"a · <b>"}')).toBe('a · &lt;b&gt;');
  });
  it('aparece en el registro con su etiqueta', async () => {
    await post('/admin/certificaciones/soltar', { objetivo: PY });
    const { html } = await get('/admin/auditoria');
    expect(html).toContain('Certificación quitada');
  });
});
