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
  EVENTS_LIMITER?: RateLimitLike;
}

/** Vistas previas de enlaces, rastreadores y clientes que no son una persona. */
const BOT_RE = /bot|crawl|spider|preview|externalhit|curl|wget|python|headless/i;

export async function handleSource(
  request: Request,
  env: SourceEnv,
  now: () => Date = () => new Date(),
  ctx?: { waitUntil(promise: Promise<unknown>): void },
): Promise<Response> {
  const url = new URL(request.url);
  const source = url.pathname.slice('/desde/'.length).replace(/\/$/, '');
  const ua = request.headers.get('User-Agent') ?? '';
  if ((SOURCES as readonly string[]).includes(source) && request.method === 'GET' && ua && !BOT_RE.test(ua)) {
    // Con ctx se apunta despues de responder: la redireccion no espera a D1.
    const counted = count(request, env, source, now);
    if (ctx) ctx.waitUntil(counted);
    else await counted;
  }
  return new Response(null, {
    status: 302,
    headers: { Location: `${url.origin}/`, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  });
}

/** Apunta la entrada; un fallo del limite o de D1 no puede romper el enlace. */
async function count(request: Request, env: SourceEnv, source: string, now: () => Date): Promise<void> {
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  try {
    const allowed = env.EVENTS_LIMITER ? (await env.EVENTS_LIMITER.limit({ key: `source:${ip}` })).success : true;
    if (allowed) await recordWebEvent(env.DB, `source:${source}`, {}, now);
  } catch {
    // Se pierde el recuento de esta visita, nada mas.
  }
}

/** Entradas por canal en los ultimos 30 dias; null si no hay base de datos. */
export async function sourceStats(
  db: D1Like | undefined,
  now: () => Date = () => new Date(),
): Promise<{ source: Source; n: number }[] | null> {
  if (!db) return null;
  try {
    const since = Math.floor(now().getTime() / 1000) - 30 * 86400;
    const { results } = await db
      .prepare(
        "SELECT type, COUNT(*) AS n FROM app_events WHERE type LIKE 'source:%' AND created_at >= ? GROUP BY type",
      )
      .bind(since)
      .all<{ type: string; n: number }>();
    return SOURCES.map((source) => ({ source, n: results.find((r) => r.type === `source:${source}`)?.n ?? 0 }));
  } catch {
    return null;
  }
}
