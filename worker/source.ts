/**
 * source.ts - Enlaces cortos /desde/<canal> para saber de donde llega la gente.
 *
 * Las paginas son estaticas y nadie leeria unos parametros utm, asi que el
 * origen se apunta aqui: se suma una entrada al canal y se redirige a la
 * portada. De la visita solo queda el canal y la fecha (ni IP ni navegador).
 */
import type { D1Like } from './db';
import { recordWebEvent, type RateLimitLike } from './ingest';

export const SOURCES = ['linkedin', 'github', 'cv'] as const;
export type Source = (typeof SOURCES)[number];

export interface SourceEnv {
  DB?: D1Like;
  VISITS_LIMITER?: RateLimitLike;
}

/** Vistas previas de enlaces, rastreadores y clientes que no son una persona. */
const BOT_RE = /bot|crawl|spider|preview|externalhit|curl|wget|python|headless/i;

export interface WaitUntil {
  waitUntil(promise: Promise<unknown>): void;
}

/** GET de un navegador; fuera quedan los bots y los HEAD. */
export function isPerson(request: Request): boolean {
  const ua = request.headers.get('User-Agent') ?? '';
  return request.method === 'GET' && ua !== '' && !BOT_RE.test(ua);
}

export async function handleSource(
  request: Request,
  env: SourceEnv,
  now: () => Date = () => new Date(),
  ctx?: WaitUntil,
): Promise<Response> {
  const url = new URL(request.url);
  const source = url.pathname.slice('/desde/'.length).replace(/\/$/, '');
  if ((SOURCES as readonly string[]).includes(source) && isPerson(request)) {
    await countVisit(request, env, `source:${source}`, now, ctx);
  }
  return new Response(null, {
    status: 302,
    headers: { Location: `${url.origin}/`, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  });
}

/** Apunta la visita. Con ctx se hace despues de responder: la respuesta no espera a D1. */
export async function countVisit(
  request: Request,
  env: SourceEnv,
  type: `${string}:${string}`,
  now: () => Date,
  ctx?: WaitUntil,
): Promise<void> {
  const counted = count(request, env, type, now);
  if (ctx) ctx.waitUntil(counted);
  else await counted;
}

/** Un fallo del limite o de D1 no puede romper el enlace ni el PDF. */
async function count(request: Request, env: SourceEnv, type: string, now: () => Date): Promise<void> {
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  try {
    // Cupo por IP y clase de evento: source:<ip>, cv:<ip>.
    const key = `${type.slice(0, type.indexOf(':'))}:${ip}`;
    const allowed = env.VISITS_LIMITER ? (await env.VISITS_LIMITER.limit({ key })).success : true;
    if (allowed) await recordWebEvent(env.DB, type, {}, now);
  } catch {
    // Se pierde el recuento de esta visita, nada mas.
  }
}

export interface SourceStats {
  rows: { source: Source; n: number; prev: number }[];
  /** Primera entrada apuntada (segundos); null si no hay ninguna. */
  first: number | null;
}

/** Entradas por canal en los ultimos `days` dias y en los `days` anteriores; null si no hay base de datos. */
export async function sourceStats(
  db: D1Like | undefined,
  now: () => Date = () => new Date(),
  days = 30,
): Promise<SourceStats | null> {
  const stats = await countByName(db, 'source', SOURCES, now, days);
  return stats && { rows: stats.rows.map(({ name, n, prev }) => ({ source: name, n, prev })), first: stats.first };
}

/** Eventos `<clase>:<nombre>` de la web por nombre, con ceros para los que no tienen; null si no hay base de datos o falla. */
export async function countByName<T extends string>(
  db: D1Like | undefined,
  kind: string,
  names: readonly T[],
  now: () => Date,
  days: number,
): Promise<{ rows: { name: T; n: number; prev: number }[]; first: number | null } | null> {
  if (!db) return null;
  try {
    const since = Math.floor(now().getTime() / 1000) - days * 86400;
    const { results } = await db
      .prepare(
        // Por app y rango de tipo (';' va justo tras ':'): así usa el índice y no recorre los eventos de las demás apps.
        "SELECT type, SUM(created_at >= ?) AS n, SUM(created_at >= ? AND created_at < ?) AS prev, MIN(created_at) AS first FROM app_events WHERE app_id = (SELECT id FROM apps WHERE slug = 'eduolihez-web') AND type >= ? AND type < ? GROUP BY type",
      )
      .bind(since, since - days * 86400, since, `${kind}:`, `${kind};`)
      .all<{ type: string; n: number; prev: number; first: number }>();
    const rows = names.map((name) => {
      const r = results.find((x) => x.type === `${kind}:${name}`);
      return { name, n: r?.n ?? 0, prev: r?.prev ?? 0 };
    });
    return { rows, first: results.length ? Math.min(...results.map((r) => r.first)) : null };
  } catch {
    return null;
  }
}
