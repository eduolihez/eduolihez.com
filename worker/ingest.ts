/**
 * ingest.ts - POST /api/events: los proyectos reportan telemetria al panel.
 * ---------------------------------------------------------------------------
 *   POST /api/events   cabecera X-API-Key: <clave de la app>
 *   { "event_id": "<id unico del cliente>", "type": "install", "payload": {...} }
 *   200 {ok:true} | 400 JSON/campos | 401 clave | 403 origen | 413 tamano | 429 limite
 *
 * La clave se compara por SHA-256 contra apps.key_hash (nunca se guarda en claro).
 * El Origin, si llega, debe estar en apps.allowed_origins (defensa extra: un
 * programa sin navegador no manda Origin y no se rechaza por eso). Un event_id
 * repetido es un reintento y se responde 200 sin duplicar la fila.
 *
 * Los numeros del payload mayores que Number.MAX_SAFE_INTEGER (en valor absoluto)
 * se rechazan con 400 unsafe_integer: JSON.parse los redondearia y se guardarian
 * alterados. Los ids largos (Discord, por ejemplo) se envian como texto.
 */
import { json } from './respond';
import { type D1Like, nowSec, safeEqual, sha256Hex } from './db';

export interface RateLimitLike {
  limit(opts: { key: string }): Promise<{ success: boolean }>;
}
export interface IngestEnv {
  DB?: D1Like;
  /** Limite por IP, antes de identificar la clave (frena fuerza bruta). */
  EVENTS_LIMITER?: RateLimitLike;
}
export interface IngestDeps {
  now?: () => Date;
}

export const MAX_BODY = 16_384;
export const MAX_PAYLOAD = 8_192;
const TYPE_RE = /^[a-z0-9][a-z0-9_.:-]{0,59}$/;
const EVENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

interface AppRow {
  id: number;
  slug: string;
  key_hash: string | null;
  allowed_origins: string;
}

function originsOf(app: Pick<AppRow, 'allowed_origins'>): string[] {
  try {
    const v = JSON.parse(app.allowed_origins || '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function corsHeaders(origin: string, allowed: boolean): Record<string, string> {
  const h: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'X-API-Key, Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
  // Nunca comodin: solo el valor exacto que coincidio.
  if (origin && allowed) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

/** Algun numero, a cualquier nivel, pasa del rango exacto. Con pila y no recursivo: el anidado lo decide el cliente. */
function hasUnsafeNumber(root: unknown): boolean {
  const pending = [root];
  while (pending.length) {
    const v = pending.pop();
    // Incluye Infinity (1e400), que JSON.stringify guardaria como null.
    if (typeof v === 'number' && Math.abs(v) > Number.MAX_SAFE_INTEGER) return true;
    if (v && typeof v === 'object') for (const child of Object.values(v)) pending.push(child);
  }
  return false;
}

export async function handleIngest(request: Request, env: IngestEnv, deps: IngestDeps = {}): Promise<Response> {
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'not_configured' }, 503);
  const origin = request.headers.get('Origin') ?? '';

  // Antes que nada: tambien el preflight consulta D1.
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (env.EVENTS_LIMITER) {
    const r = await env.EVENTS_LIMITER.limit({ key: `${request.method === 'OPTIONS' ? 'preflight' : 'ip'}:${ip}` });
    if (!r.success) return json({ ok: false, error: 'rate_limited' }, 429, { 'Retry-After': '60' });
  }

  // Preflight: no lleva clave, asi que se responde si ALGUNA app declara ese origen.
  if (request.method === 'OPTIONS') {
    let allowed = false;
    if (origin) {
      const { results } = await db.prepare('SELECT allowed_origins FROM apps WHERE key_hash IS NOT NULL').all<AppRow>();
      allowed = results.some((a) => originsOf(a).includes(origin.toLowerCase()));
    }
    return new Response(null, { status: 204, headers: corsHeaders(origin, allowed) });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, { Allow: 'POST, OPTIONS' });

  const key = request.headers.get('X-API-Key') ?? '';
  if (!/^[a-f0-9]{64}$/.test(key)) return json({ ok: false, error: 'unauthorized' }, 401);
  const hash = await sha256Hex(key);
  const app = await db
    .prepare('SELECT id, slug, key_hash, allowed_origins FROM apps WHERE key_hash = ?')
    .bind(hash)
    .first<AppRow>();
  if (!app || !app.key_hash || !safeEqual(app.key_hash, hash)) return json({ ok: false, error: 'unauthorized' }, 401);

  const allowedOrigin = !origin || originsOf(app).includes(origin.toLowerCase());
  if (!allowedOrigin) return json({ ok: false, error: 'origin' }, 403);
  const cors = corsHeaders(origin, allowedOrigin);

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ ok: false, error: 'too_large' }, 413, cors);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'bad_json' }, 400, cors);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ ok: false, error: 'bad_body' }, 400, cors);
  const { event_id: eventId, type, payload } = body as Record<string, unknown>;
  if (typeof eventId !== 'string' || !EVENT_ID_RE.test(eventId)) return json({ ok: false, error: 'bad_event_id' }, 400, cors);
  if (typeof type !== 'string' || !TYPE_RE.test(type)) return json({ ok: false, error: 'bad_type' }, 400, cors);
  let payloadText: string | null = null;
  if (payload !== undefined && payload !== null) {
    if (typeof payload !== 'object' || Array.isArray(payload)) return json({ ok: false, error: 'bad_payload' }, 400, cors);
    if (hasUnsafeNumber(payload)) {
      const hint = `send integers beyond +/-${Number.MAX_SAFE_INTEGER} as strings`;
      return json({ ok: false, error: 'unsafe_integer', hint }, 400, cors);
    }
    payloadText = JSON.stringify(payload);
    if (payloadText.length > MAX_PAYLOAD) return json({ ok: false, error: 'payload_too_large' }, 413, cors);
  }

  const res = await db
    .prepare('INSERT OR IGNORE INTO app_events (app_id, event_id, type, payload, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(app.id, eventId, type, payloadText, nowSec(deps.now))
    .run();
  return json({ ok: true, duplicate: (res.meta?.changes ?? 1) === 0 }, 200, cors);
}

/** Evento interno de la propia web (formulario de contacto...). Nunca debe romper la peticion. */
export async function recordWebEvent(
  db: D1Like | undefined,
  type: string,
  payload: Record<string, unknown> = {},
  now: () => Date = () => new Date(),
): Promise<void> {
  if (!db || !TYPE_RE.test(type)) return;
  try {
    const id = crypto.randomUUID();
    await db
      .prepare(
        "INSERT OR IGNORE INTO app_events (app_id, event_id, type, payload, created_at) SELECT id, ?, ?, ?, ? FROM apps WHERE slug = 'eduolihez-web'",
      )
      .bind(id, type, JSON.stringify(payload), nowSec(now))
      .run();
  } catch {
    // La telemetria es opcional: un fallo de D1 no afecta al visitante.
  }
}

/** Plazo que promete la politica de privacidad de NoWait (src/data/apps.ts). */
export const EVENT_RETENTION = 400 * 86400;

/** Borra eventos de mas de 400 dias (cron diario). */
export async function purgeOldEvents(db: D1Like, now: () => Date = () => new Date()): Promise<void> {
  await db.prepare('DELETE FROM app_events WHERE created_at < ?').bind(nowSec(now) - EVENT_RETENTION).run();
}
