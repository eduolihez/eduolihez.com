/**
 * crowd.ts - /api/crowd/query y /api/crowd/contribute: crowd bypass de NoWait.
 * ---------------------------------------------------------------------------
 *   POST /api/crowd/query       domain, path           -> text/plain: destino o vacio
 *   POST /api/crowd/contribute  domain, path, target   -> {ok:true}
 *   POST /api/crowd/report      domain, kind           -> {ok:true}  (kind: broken|missing)
 * Cuerpo application/x-www-form-urlencoded, como lo manda la extension.
 *
 * Es un servicio publico (la extension no puede guardar secretos), asi que la
 * defensa es en capas: solo origenes de extension, limite por IP, destinos solo
 * https publicos y quorum de contribuyentes distintos antes de servir nada.
 * El Origin de extension solo frena a webs dentro de un navegador: cualquier
 * cliente fuera de el puede falsificarlo, asi que la defensa real es el limite
 * por IP, el tope diario por contribuyente y el quorum.
 * Del contribuyente solo se guarda un hash con sal secreta (CROWD_PEPPER), nunca la IP.
 */
import { json } from './respond';
import { type D1Like, nowSec, sha256Hex } from './db';
import type { RateLimitLike } from './ingest';

export interface CrowdEnv {
  DB?: D1Like;
  CROWD_LIMITER?: RateLimitLike;
  /** Secreto que se mezcla en el hash del contribuyente. Sin el, el endpoint responde 503. */
  CROWD_PEPPER?: string;
}
export interface CrowdDeps {
  now?: () => Date;
}

/** Contribuyentes distintos necesarios para servir un destino. */
export const QUORUM = 3;
const MAX_BODY = 4096;
const MAX_TARGET = 2048;
const EXT_ORIGIN_RE = /^(?:chrome|moz)-extension:\/\/[a-z0-9-]{8,64}$/i;
const DOMAIN_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const PATH_RE = /^[\x21-\x7e]{1,512}$/;
const IPV4_RE = /^\d+(?:\.\d+){0,3}$/;
/** Los votos cuentan 30 dias; votos y reportes se purgan a los 90 (ver purgeOldCrowd). */
export const VOTE_TTL = 30 * 86400;
export const RETENTION = 90 * 86400;
/** Topes diarios por contribuyente. */
const MAX_VOTES_PER_DAY = 100;
const MAX_REPORTS_PER_DAY = 30;

/** IPv6 agrupada por /48 (es lo que se asigna a un solo cliente); IPv4 tal cual. */
export function voterKey(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [head, tail = ''] = ip.toLowerCase().split('::');
  const a = head ? head.split(':') : [];
  const b = tail ? tail.split(':') : [];
  const groups = ip.includes('::') ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a;
  return groups.slice(0, 3).map((g) => g.padStart(4, '0')).join(':');
}

/** Borra votos y reportes antiguos (los llama el cron diario). */
export async function purgeOldCrowd(db: D1Like, now: () => Date = () => new Date()): Promise<void> {
  const cutoff = nowSec(now) - RETENTION;
  await db.prepare('DELETE FROM crowd_votes WHERE created_at < ?').bind(cutoff).run();
  await db.prepare('DELETE FROM crowd_reports WHERE created_at < ?').bind(cutoff).run();
}

/** https publico: sin credenciales, sin IP ni nombres internos. */
export function cleanTarget(value: string): string | null {
  if (value.length > MAX_TARGET) return null;
  let u: URL;
  try {
    u = new URL(value);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/\.+$/, '');
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  if (host.startsWith('[') || IPV4_RE.test(host) || !host.includes('.')) return null;
  if (host === 'localhost' || /\.(?:localhost|local|internal|lan|corp|home|intranet|arpa)$/.test(host)) return null;
  if (hasSensitiveParam(u.search) || hasSensitiveParam(u.hash)) return null;
  return u.href;
}

/** El destino es el propio acortador (o un subdominio suyo): servirlo dejaria al usuario dando vueltas. */
function isSameSite(target: string, domain: string): boolean {
  const site = domain.replace(/^www\./, '');
  const host = new URL(target).hostname.replace(/\.+$/, '');
  return host === site || host.endsWith(`.${site}`);
}

/** Parametros que identifican a una persona o dan acceso: ese destino no se comparte con nadie. */
const SENSITIVE_PARAM_RE = /(?:^|[-_])(?:token|sig|signature|e?mail|password|passwd|pwd|secret|session|sessionid|sid|auth|jwt|api[-_]?key)$/i;

function hasSensitiveParam(part: string): boolean {
  for (const name of new URLSearchParams(part.replace(/^[?#]/, '')).keys()) {
    // accessToken -> access_Token
    if (SENSITIVE_PARAM_RE.test(name.replace(/([a-z])([A-Z])/g, '$1_$2'))) return true;
  }
  return false;
}

/** Cuerpo como texto, o null si pasa de `max` bytes. Corta la lectura en cuanto se pasa. */
async function readCapped(request: Request, max: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

function cors(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export async function handleCrowd(request: Request, env: CrowdEnv, deps: CrowdDeps = {}): Promise<Response> {
  const db = env.DB;
  // Sin pepper el hash de una IPv4 se revierte por fuerza bruta: mejor no servir.
  if (!db || !env.CROWD_PEPPER) return json({ ok: false, error: 'not_configured' }, 503);
  const action = new URL(request.url).pathname.replace(/^\/api\/crowd\//, '');
  if (action !== 'query' && action !== 'contribute' && action !== 'report') return json({ ok: false, error: 'not_found' }, 404);

  const origin = request.headers.get('Origin') ?? '';
  if (!EXT_ORIGIN_RE.test(origin)) return json({ ok: false, error: 'origin' }, 403);
  const headers = cors(origin);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, { ...headers, Allow: 'POST, OPTIONS' });

  const source = voterKey(request.headers.get('CF-Connecting-IP') ?? 'unknown');
  if (env.CROWD_LIMITER) {
    const r = await env.CROWD_LIMITER.limit({ key: `crowd:${source}` });
    if (!r.success) return json({ ok: false, error: 'rate_limited' }, 429, { ...headers, 'Retry-After': '60' });
  }

  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) return json({ ok: false, error: 'too_large' }, 413, headers);
  const raw = await readCapped(request, MAX_BODY);
  if (raw === null) return json({ ok: false, error: 'too_large' }, 413, headers);
  const form = new URLSearchParams(raw);
  const domain = (form.get('domain') ?? '').toLowerCase();
  const path = form.get('path') ?? '';
  const now = nowSec(deps.now);
  const voter = await sha256Hex(`crowd:${env.CROWD_PEPPER}:${source}`);

  if (action === 'report') {
    const kind = form.get('kind') ?? '';
    if (!DOMAIN_RE.test(domain) || (kind !== 'broken' && kind !== 'missing')) return json({ ok: false, error: 'bad_report' }, 400, headers);
    // El tope va dentro del INSERT: contar antes en otra consulta deja pasar peticiones simultaneas.
    const saved = await db
      .prepare(
        'INSERT INTO crowd_reports (domain, kind, reporter, created_at) SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM crowd_reports WHERE reporter = ? AND created_at > ?) < ? ON CONFLICT (domain, kind, reporter) DO UPDATE SET created_at = excluded.created_at',
      )
      .bind(domain, kind, voter, now, voter, now - 86400, MAX_REPORTS_PER_DAY)
      .run();
    if (!saved.meta?.changes) return json({ ok: false, error: 'rate_limited' }, 429, headers);
    return json({ ok: true }, 200, headers);
  }

  if (!DOMAIN_RE.test(domain) || !PATH_RE.test(path)) return json({ ok: false, error: 'bad_link' }, 400, headers);

  if (action === 'query') {
    const { results } = await db
      .prepare(
        'SELECT target, COUNT(*) AS n FROM crowd_votes WHERE domain = ? AND path = ? AND created_at > ? GROUP BY target HAVING n >= ? ORDER BY n DESC LIMIT 2',
      )
      .bind(domain, path, now - VOTE_TTL, QUORUM)
      .all<{ target: string; n: number }>();
    // Un empate en cabeza no es consenso: no se sirve nada.
    const win = results.length === 1 || (results.length === 2 && results[0].n > results[1].n) ? results[0] : undefined;
    return new Response(win?.target ?? '', {
      status: 200,
      headers: {
        ...headers,
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  const target = cleanTarget(form.get('target') ?? '');
  if (!target || isSameSite(target, domain)) return json({ ok: false, error: 'bad_target' }, 400, headers);
  // Un voto por enlace: si repite, cuenta el ultimo destino y se renueva la fecha.
  const saved = await db
    .prepare(
      'INSERT INTO crowd_votes (domain, path, target, voter, created_at) SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM crowd_votes WHERE voter = ? AND created_at > ?) < ? ON CONFLICT (domain, path, voter) DO UPDATE SET target = excluded.target, created_at = excluded.created_at',
    )
    .bind(domain, path, target, voter, now, voter, now - 86400, MAX_VOTES_PER_DAY)
    .run();
  if (!saved.meta?.changes) return json({ ok: false, error: 'rate_limited' }, 429, headers);
  return json({ ok: true }, 200, headers);
}
