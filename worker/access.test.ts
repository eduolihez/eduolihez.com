// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetAccessCache, verifyAccess, type AccessEnv } from './access';

const HOST = 'edu.cloudflareaccess.com';
const AUD = 'aud-123';
const NOW = new Date('2026-12-02T10:00:00Z');
const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
let pair: CryptoKeyPair;
let jwk: JsonWebKey;

async function sign(payload: Record<string, unknown>, kid = 'k1', priv = pair.privateKey) {
  const h = enc({ alg: 'RS256', kid });
  const p = enc(payload);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', priv, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${Buffer.from(sig).toString('base64url')}`;
}
const good = (over: Record<string, unknown> = {}) => ({
  aud: [AUD], iss: `https://${HOST}`, exp: Math.floor(NOW.getTime() / 1000) + 600, email: 'Edu@Example.com', ...over,
});
const req = (t?: string) => new Request('https://eduolihez.com/admin', { headers: t ? { 'Cf-Access-Jwt-Assertion': t } : {} });
const fetchOk = (async () => new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] }))) as typeof fetch;
const env = { ACCESS_TEAM_DOMAIN: HOST, ACCESS_AUD: AUD };
const run = (t?: string, e: AccessEnv = env, f = fetchOk) => verifyAccess(req(t), e, f, () => NOW);

beforeAll(async () => {
  pair = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
});
beforeEach(() => resetAccessCache());

describe('verifyAccess', () => {
  it('acepta un token valido y normaliza el email', async () => {
    expect(await run(await sign(good()))).toEqual({ ok: true, email: 'edu@example.com' });
  });
  it('falla cerrado sin configuracion', async () => {
    expect(await run(await sign(good()), {})).toMatchObject({ ok: false, status: 503 });
  });
  it('rechaza sin token, caducado, audiencia o issuer ajenos', async () => {
    expect(await run()).toMatchObject({ ok: false, status: 401 });
    expect(await run(await sign(good({ exp: 1 })))).toMatchObject({ ok: false, status: 401 });
    expect(await run(await sign(good({ aud: ['otra'] })))).toMatchObject({ ok: false, status: 403 });
    expect(await run(await sign(good({ iss: 'https://evil.com' })))).toMatchObject({ ok: false, status: 403 });
  });
  it('rechaza firma de otra clave y kid desconocido', async () => {
    const other = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    expect(await run(await sign(good(), 'k1', other.privateKey))).toMatchObject({ ok: false, status: 401 });
    expect(await run(await sign(good(), 'zzz'))).toMatchObject({ ok: false, status: 401 });
  });
  it('rechaza alg none y basura', async () => {
    const t = `${enc({ alg: 'none' })}.${enc(good())}.`;
    expect(await run(t)).toMatchObject({ ok: false });
    expect(await run('a.b.c')).toMatchObject({ ok: false });
  });
  it('restringe por ACCESS_EMAIL', async () => {
    const t = await sign(good());
    expect(await run(t, { ...env, ACCESS_EMAIL: 'otro@example.com' })).toMatchObject({ ok: false, status: 403 });
    expect(await run(t, { ...env, ACCESS_EMAIL: 'edu@example.com' })).toMatchObject({ ok: true });
  });
});
