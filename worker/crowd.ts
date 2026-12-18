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
 * Del contribuyente solo se guarda un hash (nunca la IP).
 */
import { json } from './respond';
import { type D1Like, nowSec, sha256Hex } from './db';
import type { RateLimitLike } from './ingest';

export interface CrowdEnv {
  DB?: D1Like;
  CROWD_LIMITER?: RateLimitLike;
  /** Secreto opcional que se mezcla en el hash del contribuyente. */
  CROWD_PEPPER?: string;
}
export interface CrowdDeps {
  now?: () => Date;
}

/** Contribuyentes distintos necesarios para servir un destino. */
export const QUORUM = 2;
const MAX_BODY = 4096;
const MAX_TARGET = 2048;
const EXT_ORIGIN_RE = /^(?:chrome|moz)-extension:\/\/[a-z0-9-]{8,64}$/i;
const DOMAIN_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const PATH_RE = /^[\x21-\x7e]{1,512}$/;
const IPV4_RE = /^\d+(?:\.\d+){0,3}$/;

/** https publico: sin credenciales, sin IP ni nombres internos. */
export function cleanTarget(value: string): string | null {
  if (value.length > MAX_TARGET) return null;
  let u: URL;
  try {
    u = new URL(value);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  if (host.startsWith('[') || IPV4_RE.test(host) || !host.includes('.')) return null;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return null;
  return u.href;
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
  if (!db) return json({ ok: false, error: 'not_configured' }, 503);
  const action = new URL(request.url).pathname.replace(/^\/api\/crowd\//, '');
  if (action !== 'query' && action !== 'contribute' && action !== 'report') return json({ ok: false, error: 'not_found' }, 404);

  const origin = request.headers.get('Origin') ?? '';
  if (!EXT_ORIGIN_RE.test(origin)) return json({ ok: false, error: 'origin' }, 403);
  const headers = cors(origin);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, { ...headers, Allow: 'POST, OPTIONS' });

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (env.CROWD_LIMITER) {
    const r = await env.CROWD_LIMITER.limit({ key: `crowd:${ip}` });
    if (!r.success) return json({ ok: false, error: 'rate_limited' }, 429, { ...headers, 'Retry-After': '60' });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ ok: false, error: 'too_large' }, 413, headers);
  const form = new URLSearchParams(raw);
  const domain = (form.get('domain') ?? '').toLowerCase();
  const path = form.get('path') ?? '';
  const voter = await sha256Hex(`crowd:${env.CROWD_PEPPER ?? ''}:${ip}`);

  if (action === 'report') {
    const kind = form.get('kind') ?? '';
    if (!DOMAIN_RE.test(domain) || (kind !== 'broken' && kind !== 'missing')) return json({ ok: false, error: 'bad_report' }, 400, headers);
    await db
      .prepare('INSERT OR IGNORE INTO crowd_reports (domain, kind, reporter, created_at) VALUES (?, ?, ?, ?)')
      .bind(domain, kind, voter, nowSec(deps.now))
      .run();
    return json({ ok: true }, 200, headers);
  }

  if (!DOMAIN_RE.test(domain) || !PATH_RE.test(path)) return json({ ok: false, error: 'bad_link' }, 400, headers);

  if (action === 'query') {
    const row = await db
      .prepare(
        'SELECT target, COUNT(*) AS n, MAX(created_at) AS last FROM crowd_votes WHERE domain = ? AND path = ? GROUP BY target HAVING n >= ? ORDER BY n DESC, last DESC LIMIT 1',
      )
      .bind(domain, path, QUORUM)
      .first<{ target: string }>();
    return new Response(row?.target ?? '', {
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
  if (!target) return json({ ok: false, error: 'bad_target' }, 400, headers);
  await db
    .prepare('INSERT OR IGNORE INTO crowd_votes (domain, path, target, voter, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(domain, path, target, voter, nowSec(deps.now))
    .run();
  return json({ ok: true }, 200, headers);
}
