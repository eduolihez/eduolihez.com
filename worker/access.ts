/**
 * access.ts - Verifica el JWT de Cloudflare Access en /admin.
 * ---------------------------------------------------------------------------
 * Access (Zero Trust, gratis) hace el login y el MFA; el Worker NO se fia de que
 * este bien configurado: comprueba firma RS256, caducidad, issuer y audiencia de
 * la cabecera Cf-Access-Jwt-Assertion. Si falta configuracion, falla cerrado.
 *
 * Variables (Settings > Variables and secrets):
 *   ACCESS_TEAM_DOMAIN   p.ej. "eduolihez.cloudflareaccess.com"
 *   ACCESS_AUD           "Application Audience (AUD) Tag" de la app de Access
 *   ACCESS_EMAIL         (opcional) unico email admitido
 */
export interface AccessEnv {
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  ACCESS_EMAIL?: string;
}
export type AccessResult = { ok: true; email: string } | { ok: false; status: number; reason: string };

interface Jwk extends JsonWebKey {
  kid?: string;
}
let jwksCache: { host: string; at: number; keys: Jwk[] } | null = null;
const JWKS_TTL_MS = 60 * 60 * 1000;

/** Solo para tests. */
export function resetAccessCache(): void {
  jwksCache = null;
}

function b64urlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function b64urlJson<T>(s: string): T {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(s))) as T;
}

async function getKeys(host: string, fetchFn: typeof fetch, now: number, force = false): Promise<Jwk[]> {
  if (!force && jwksCache && jwksCache.host === host && now - jwksCache.at < JWKS_TTL_MS) return jwksCache.keys;
  const res = await fetchFn(`https://${host}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`jwks ${res.status}`);
  const data = (await res.json()) as { keys?: Jwk[] };
  jwksCache = { host, at: now, keys: data.keys ?? [] };
  return jwksCache.keys;
}

export async function verifyAccess(
  request: Request,
  env: AccessEnv,
  fetchFn: typeof fetch = fetch,
  now: () => Date = () => new Date(),
): Promise<AccessResult> {
  const host = (env.ACCESS_TEAM_DOMAIN ?? '').trim();
  const aud = (env.ACCESS_AUD ?? '').trim();
  if (!host || !aud || !/^[a-z0-9.-]+$/i.test(host)) return { ok: false, status: 503, reason: 'admin no configurado' };

  const token = request.headers.get('Cf-Access-Jwt-Assertion') ?? '';
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, status: 401, reason: 'sin sesion de Access' };

  try {
    const header = b64urlJson<{ alg?: string; kid?: string }>(parts[0]);
    const payload = b64urlJson<{ aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string }>(parts[1]);
    if (header.alg !== 'RS256' || !header.kid) return { ok: false, status: 401, reason: 'token invalido' };

    const nowMs = now().getTime();
    let keys = await getKeys(host, fetchFn, nowMs);
    let jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      keys = await getKeys(host, fetchFn, nowMs, true); // rotacion de claves
      jwk = keys.find((k) => k.kid === header.kid);
    }
    if (!jwk) return { ok: false, status: 401, reason: 'clave desconocida' };

    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      b64urlToBytes(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
    );
    if (!valid) return { ok: false, status: 401, reason: 'firma invalida' };

    const sec = Math.floor(nowMs / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= sec) return { ok: false, status: 401, reason: 'token caducado' };
    if (typeof payload.nbf === 'number' && payload.nbf > sec + 60) return { ok: false, status: 401, reason: 'token aun no valido' };
    if (payload.iss !== `https://${host}`) return { ok: false, status: 403, reason: 'issuer' };
    const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes(aud)) return { ok: false, status: 403, reason: 'audiencia' };
    const email = String(payload.email ?? '').toLowerCase();
    if (!email) return { ok: false, status: 403, reason: 'sin email' };
    if (env.ACCESS_EMAIL && email !== env.ACCESS_EMAIL.trim().toLowerCase()) return { ok: false, status: 403, reason: 'usuario no admitido' };
    return { ok: true, email };
  } catch {
    return { ok: false, status: 401, reason: 'token invalido' };
  }
}
