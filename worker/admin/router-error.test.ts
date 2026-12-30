// @vitest-environment node
// Fallo no previsto (D1 caida): pagina propia del panel, sin menu ni texto del error.
// @ts-expect-error jsdom no trae tipos y no se añade @types/jsdom solo para esto
import { JSDOM } from 'jsdom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAccessCache } from '../access';
import type { D1Like } from '../db';
import { handleAdmin } from './router';

const HOST = 'edu.cloudflareaccess.com';
const AUD = 'aud-1';
const NOW = new Date('2026-12-02T10:00:00Z');
const ORIGIN = 'https://eduolihez.com';
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64 = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
let token: string;
let jwk: JsonWebKey;

const fetchFn = (async (u: string | URL | Request) =>
  String(u).includes('/cdn-cgi/access/certs') ? new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] })) : new Response('{}', { status: 403 })) as typeof fetch;
const brokenDb = {
  prepare() {
    throw new Error('D1_ERROR secreto@example.com');
  },
  batch() {
    throw new Error('D1_ERROR secreto@example.com');
  },
} as unknown as D1Like;
const env = { DB: brokenDb, ACCESS_TEAM_DOMAIN: HOST, ACCESS_AUD: AUD, CF_API_TOKEN: undefined };
const call = (path: string, method = 'GET', session = true, body?: Record<string, string>) =>
  handleAdmin(
    new Request(ORIGIN + path, {
      method,
      headers: { Origin: ORIGIN, ...(session ? { 'Cf-Access-Jwt-Assertion': token } : {}) },
      body: body ? new URLSearchParams(body) : undefined,
    }),
    env,
    { fetchFn, now: () => NOW },
  );

beforeAll(async () => {
  const pair = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const h = b64({ alg: 'RS256', kid: 'k1' });
  const p = b64({ aud: [AUD], iss: `https://${HOST}`, exp: Math.floor(NOW.getTime() / 1000) + 3600, email: 'edu@example.com' });
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(`${h}.${p}`));
  token = `${h}.${p}.${b64url(new Uint8Array(sig))}`;
});
let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetAccessCache();
  log = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('fallo no previsto en el panel', () => {
  it('500 con pagina propia, sin el texto del error ni menu', async () => {
    const res = await call('/admin/apps');
    expect(res.status).toBe(500);
    expect(res.headers.get('Content-Type')).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('No se ha podido cargar');
    expect(html).toContain('Vuelve a intentarlo en un momento.');
    expect(html).not.toContain('secreto@example.com');
    expect(html).not.toContain('D1_ERROR');
    const d = new JSDOM(html).window.document;
    expect(d.querySelector('.side, nav.bot, a[href^="/admin/app/"]')).toBeNull();
    expect(d.querySelector('a[href="/admin"]')?.textContent).toBe('Volver al panel');
  });
  it('en un guardado pide comprobarlo antes de repetir', async () => {
    const res = await call('/admin/apps', 'POST', true, { slug: 'una-app', display_name: 'Una app' });
    expect(res.status).toBe(500);
    expect(await res.text()).toContain('Comprueba si el cambio se ha guardado antes de repetirlo.');
  });
  it('HEAD: 500 sin cuerpo', async () => {
    const res = await call('/admin/apps', 'HEAD');
    expect(res.status).toBe(500);
    expect(await res.text()).toBe('');
  });
  it('queda rastro en el registro, solo metodo y tipo de error', async () => {
    await call('/admin/apps');
    expect(log.mock.calls).toEqual([['[admin]', 'GET', 'Error']]);
  });
  it('si lo lanzado no es un Error, se anota su tipo y no su contenido', async () => {
    vi.spyOn(brokenDb, 'prepare').mockImplementation(() => {
      throw 'secreto@example.com';
    });
    expect((await call('/admin/apps')).status).toBe(500);
    expect(log.mock.calls).toEqual([['[admin]', 'GET', 'string']]);
  });
  it('sin sesion se sigue rechazando antes', async () => {
    expect([401, 403]).toContain((await call('/admin/apps', 'GET', false)).status);
    expect(log).not.toHaveBeenCalled();
  });
  it('lo que ya se recuperaba solo sigue en 200', async () => {
    expect((await call('/admin/web')).status).toBe(200);
  });
});
