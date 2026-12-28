// @vitest-environment node
// Certificaciones fijadas: clave, consultas, endpoint publico y panel (/admin/certificaciones).
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetAccessCache } from './access';
import { handleAdmin } from './admin';
import { auditDetail } from './admin/audit-page';
import { addPin, certKey, handleCertPins, listPins, MAX_PINS, movePin, removePin } from './cert-pins';
import { makeTestDb } from './test-db';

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
const req = (path: string, method = 'GET', headers: Record<string, string> = {}, body?: Record<string, string>) =>
  new Request(ORIGIN + path, { method, headers: { 'Cf-Access-Jwt-Assertion': token, ...headers }, body: body ? new URLSearchParams(body) : undefined });
const get = async (path: string, e = env()) => {
  const res = await handleAdmin(req(path), e as never, deps);
  return { res, html: await res.text() };
};
const post = (path: string, fields: Record<string, string> = {}, headers: Record<string, string> = { Origin: ORIGIN }, e = env()) => handleAdmin(req(path, 'POST', headers, fields), e as never, deps);
const pins = () => db.raw.prepare('SELECT cert_key, position FROM cert_pins ORDER BY position').all() as { cert_key: string; position: number }[];
const audit = () => db.raw.prepare('SELECT actor, action, detail FROM admin_audit ORDER BY id').all() as { actor: string; action: string; detail: string | null }[];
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
  it('movePin intercambia y respeta los extremos', async () => {
    expect(await movePin(db, AI, -1)).toBe(false);
    expect(await movePin(db, PY, 1)).toBe(false);
    expect(await movePin(db, 'no-esta', 1)).toBe(false);
    expect(await movePin(db, PY, -1)).toBe(true);
    expect(await listPins(db)).toEqual([PY, AI]);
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
    expect(html).toContain('Fijadas (2 de 6)');
    expect(html.indexOf('Azure AI Fundamentals')).toBeLessThan(html.indexOf('IT Specialist - Python'));
    expect(html).toContain('action="/admin/certificaciones/fijar"');
    expect(html).toContain('action="/admin/certificaciones/soltar"');
    expect(html).toContain('Resto (6)');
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
  it('subir en la primera y bajar en la ultima salen desactivados', async () => {
    const { html } = await get('/admin/certificaciones');
    const rows = html.split(/<tr[ >]/).filter((r) => r.includes('/subir'));
    expect(rows[0]).toMatch(/action="\/admin\/certificaciones\/subir">[^]*?<button class="button-ghost" disabled>/);
    expect(rows[1]).toMatch(/action="\/admin\/certificaciones\/bajar">[^]*?<button class="button-ghost" disabled>/);
  });
  it('con el maximo, Fijar sale desactivado y se avisa', async () => {
    for (const n of ['cert uno', 'cert dos', 'cert tres', 'cert cuatro']) await addPin(db, n);
    const { html } = await get('/admin/certificaciones');
    expect(html).toContain(`Fijadas (${MAX_PINS} de ${MAX_PINS})`);
    expect(html).toContain('Has llegado al máximo');
    expect(html).toMatch(/action="\/admin\/certificaciones\/fijar">[^]*?<button disabled>/);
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
      expect(html).toContain('action="/admin/certificaciones/soltar"');
      expect(html).toContain('Resto (?)');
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
    const res = await post('/admin/certificaciones/fijar', { clave: 'Fortinet NSE' });
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe('/admin/certificaciones');
    expect((await listPins(db)).at(-1)).toBe('fortinet nse');
    expect(audit()).toEqual([{ actor: 'edu@example.com', action: 'cert.pin', detail: '{"cert":"fortinet nse"}' }]);
  });
  it('fijar una que no existe en la web: 422 y nada cambia', async () => {
    const res = await post('/admin/certificaciones/fijar', { clave: 'Inventada' });
    expect(res.status).toBe(422);
    expect(pins()).toHaveLength(2);
    expect(audit()).toEqual([]);
  });
  it('fijar sin poder leer la lista: 422, no se fija a ciegas', async () => {
    assetsBody = () => new Response('x', { status: 500 });
    expect((await post('/admin/certificaciones/fijar', { clave: 'Fortinet NSE' })).status).toBe(422);
    expect(pins()).toHaveLength(2);
  });
  it('fijar de mas: se rechaza con aviso al llegar al maximo', async () => {
    for (const n of ['cert uno', 'cert dos', 'cert tres', 'cert cuatro']) await addPin(db, n);
    const res = await post('/admin/certificaciones/fijar', { clave: 'Fortinet NSE' });
    expect(res.status).toBe(303);
    expect(pins()).toHaveLength(MAX_PINS);
    expect(audit()).toEqual([]);
  });
  it('fijar una ya fijada: aviso, sin duplicar ni auditar', async () => {
    const res = await post('/admin/certificaciones/fijar', { clave: AI });
    expect(res.status).toBe(303);
    expect(pins()).toHaveLength(2);
    expect(audit()).toEqual([]);
  });
  it('soltar y reordenar dejan auditoria', async () => {
    expect((await post('/admin/certificaciones/bajar', { clave: AI })).status).toBe(303);
    expect(await listPins(db)).toEqual([PY, AI]);
    expect((await post('/admin/certificaciones/subir', { clave: AI })).status).toBe(303);
    expect(await listPins(db)).toEqual([AI, PY]);
    expect((await post('/admin/certificaciones/soltar', { clave: PY })).status).toBe(303);
    expect(await listPins(db)).toEqual([AI]);
    expect(audit().map((a) => a.action)).toEqual(['cert.reorder', 'cert.reorder', 'cert.unpin']);
    expect(audit()[0].detail).toBe(`{"cert":"${AI}","dir":1}`);
  });
  it('mover en el extremo o soltar una no fijada: aviso sin auditar', async () => {
    await post('/admin/certificaciones/subir', { clave: AI });
    await post('/admin/certificaciones/soltar', { clave: 'otra' });
    expect(audit()).toEqual([]);
    expect(await listPins(db)).toEqual([AI, PY]);
  });
  it('sin clave: 422; accion desconocida: 404', async () => {
    expect((await post('/admin/certificaciones/fijar', {})).status).toBe(422);
    expect((await post('/admin/certificaciones/borrar', { clave: AI })).status).toBe(404);
  });
  it('exige el Origin de este sitio (anti CSRF)', async () => {
    expect((await post('/admin/certificaciones/soltar', { clave: AI }, { Origin: 'https://evil.example' })).status).toBe(403);
    expect((await post('/admin/certificaciones/soltar', { clave: AI }, {})).status).toBe(403);
    expect(pins()).toHaveLength(2);
  });
  it('sin la migracion 0004: 503 con aviso', async () => {
    db.raw.exec('DROP TABLE cert_pins');
    const res = await post('/admin/certificaciones/soltar', { clave: AI });
    expect(res.status).toBe(503);
    expect(await res.text()).toContain('migración 0004');
  });
});

describe('auditoria de fijadas', () => {
  it('se lee en claro', () => {
    expect(auditDetail('cert.pin', '{"cert":"it specialist - python"}')).toBe('it specialist - python');
    expect(auditDetail('cert.reorder', '{"cert":"x","dir":-1}')).toBe('x · subida');
    expect(auditDetail('cert.reorder', '{"cert":"x","dir":1}')).toBe('x · bajada');
  });
  it('aparece en el registro con su etiqueta', async () => {
    await post('/admin/certificaciones/soltar', { clave: PY });
    const { html } = await get('/admin/auditoria');
    expect(html).toContain('Certificación soltada');
  });
});
