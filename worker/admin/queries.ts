/**
 * queries.ts - SQL del panel. Solo acceso a D1; nada de HTML aqui.
 */
import { type D1Like, WEB_SLUG } from '../db';
import { fmt } from './components';
import { escapeLike, type ListFilters, TYPE_FILTER_RE } from './params';
import { madridDay } from './time';

export interface AppSummary {
  id: number;
  slug: string;
  display_name: string;
  has_key: number;
  c24: number;
  c7: number;
  c30: number;
  last_at: number | null;
  allowed_origins: string;
  created_at: number;
}
export interface AppRow {
  id: number;
  slug: string;
  display_name: string;
  has_key: number;
  allowed_origins: string;
  key_rotated_at: number | null;
  created_at: number;
}
export type TypeCount = { type: string; n: number };

/**
 * Todas las apps con sus recuentos. Orden: la web primero y luego por ultimo
 * evento descendente (las que nunca han enviado nada, al final por slug).
 * `q` busca en slug y nombre con LIKE escapado; `clave` separa activas de sin
 * generar (la web no tiene clave pero es interna: no entra en ninguna de las dos).
 */
export async function listApps(db: D1Like, t: number, f: ListFilters = { q: null, clave: null }): Promise<AppSummary[]> {
  const where: string[] = [];
  const params: unknown[] = [t - 86400, t - 7 * 86400, t - 30 * 86400];
  if (f.q) {
    const like = `%${escapeLike(f.q)}%`;
    where.push("(a.slug LIKE ? ESCAPE '\\' OR a.display_name LIKE ? ESCAPE '\\')");
    params.push(like, like);
  }
  if (f.clave) {
    where.push(f.clave === 'activa' ? 'a.key_hash IS NOT NULL' : 'a.key_hash IS NULL AND a.slug <> ?');
    if (f.clave === 'sin') params.push(WEB_SLUG);
  }
  params.push(WEB_SLUG);
  const { results } = await db
    .prepare(
      `SELECT a.id, a.slug, a.display_name, (a.key_hash IS NOT NULL) AS has_key, a.allowed_origins, a.created_at,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c24,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c7,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c30,
          (SELECT MAX(created_at) FROM app_events e WHERE e.app_id = a.id) AS last_at
         FROM apps a${where.length ? ` WHERE ${where.join(' AND ')}` : ''}
         ORDER BY (a.slug = ?) DESC, last_at DESC, a.slug`,
    )
    .bind(...params)
    .all<AppSummary>();
  return results;
}

/** Numero de origenes guardados (JSON corrupto cuenta como 0, nunca revienta). */
export function originCount(json: string | null | undefined): number {
  try {
    const v = JSON.parse(json || '[]');
    return Array.isArray(v) ? v.length : 0;
  } catch {
    return 0;
  }
}

/** Recuento y ultima vez de los eventos contact* de la web en los ultimos 30 dias. */
export async function contactCounts(db: D1Like, t: number): Promise<(TypeCount & { last: number })[]> {
  const { results } = await db
    .prepare(
      `SELECT e.type, COUNT(*) AS n, MAX(e.created_at) AS last FROM app_events e JOIN apps a ON a.id = e.app_id
       WHERE a.slug = ? AND e.created_at >= ? AND e.type LIKE 'contact%' GROUP BY e.type`,
    )
    .bind(WEB_SLUG, t - 30 * 86400)
    .all<TypeCount & { last: number }>();
  return results;
}

export function getApp(db: D1Like, slug: string): Promise<AppRow | null> {
  return db
    .prepare('SELECT id, slug, display_name, key_hash IS NOT NULL AS has_key, allowed_origins, key_rotated_at, created_at FROM apps WHERE slug = ?')
    .bind(slug)
    .first<AppRow>();
}

/**
 * Recuento por tipo y por dia de Madrid. SQLite no sabe de zonas horarias: agrupa
 * por hora (el desfase de Madrid es de horas enteras) y los dias se suman aqui.
 */
export async function appStats(db: D1Like, appId: number, since: number) {
  const [types, daily] = await Promise.all([
    db.prepare('SELECT type, COUNT(*) AS n, MAX(created_at) AS last_at FROM app_events WHERE app_id = ? AND created_at >= ? GROUP BY type ORDER BY n DESC LIMIT 30').bind(appId, since).all<{ type: string; n: number; last_at: number }>(),
    db.prepare('SELECT created_at / 3600 AS h, COUNT(*) AS n FROM app_events WHERE app_id = ? AND created_at >= ? GROUP BY h').bind(appId, since).all<{ h: number; n: number }>(),
  ]);
  const days = new Map<string, number>();
  for (const { h, n } of daily.results) {
    const d = madridDay(h * 3600);
    days.set(d, (days.get(d) ?? 0) + n);
  }
  return { types: types.results, daily: [...days].map(([d, n]) => ({ d, n })) };
}

export interface AppTotals {
  c24: number;
  c7: number;
  /** Los 7 dias anteriores a esos 7. */
  p7: number;
  c30: number;
  /** Los 30 dias anteriores a esos 30. */
  p30: number;
}

/** Eventos de una app en 24 h, 7 y 30 dias, con el periodo anterior. Una sola pasada por 60 dias. */
export async function appTotals(db: D1Like, appId: number, t: number): Promise<AppTotals> {
  const ago = (days: number) => t - days * 86400;
  const row = await db
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS c24,
          COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS c7,
          COALESCE(SUM(CASE WHEN created_at >= ? AND created_at < ? THEN 1 ELSE 0 END), 0) AS p7,
          COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS c30,
          COALESCE(SUM(CASE WHEN created_at < ? THEN 1 ELSE 0 END), 0) AS p30
         FROM app_events WHERE app_id = ? AND created_at >= ?`,
    )
    .bind(ago(1), ago(7), ago(14), ago(7), ago(30), ago(30), appId, ago(60))
    .first<AppTotals>();
  return { c24: row?.c24 ?? 0, c7: row?.c7 ?? 0, p7: row?.p7 ?? 0, c30: row?.c30 ?? 0, p30: row?.p30 ?? 0 };
}

/** «8 % más» / «15 % menos» frente al periodo anterior; sin porcentaje si no hay con que comparar. */
export function compareText(now: number, prev: number, days: 7 | 30, createdAt: number, t: number): string {
  if (createdAt > t - 2 * days * 86400) return 'aún no hay con qué comparar';
  if (prev === 0) return 'sin datos antes';
  const pct = Math.round(((now - prev) / prev) * 100);
  if (pct === 0) return 'igual que antes';
  return `${fmt(Math.abs(pct))} % ${pct > 0 ? 'más' : 'menos'}`;
}

/** Ultimo evento de una app, en segundos; null si no ha enviado ninguno. */
export async function lastEvent(db: D1Like, appId: number): Promise<number | null> {
  const row = await db.prepare('SELECT MAX(created_at) AS last_at FROM app_events WHERE app_id = ?').bind(appId).first<{ last_at: number | null }>();
  return row?.last_at ?? null;
}

/** Tipos de evento de una app con su recuento, para el desplegable del filtro. Solo los que el filtro admite. */
export async function eventTypes(db: D1Like, appId: number): Promise<TypeCount[]> {
  const { results } = await db
    .prepare("SELECT type, COUNT(*) AS n FROM app_events WHERE app_id = ? AND type NOT GLOB '*[^a-z0-9_.:-]*' GROUP BY type ORDER BY n DESC, type LIMIT 100")
    .bind(appId)
    .all<TypeCount>();
  return results.filter((r) => TYPE_FILTER_RE.test(r.type));
}

export interface EventQuery {
  tipo: string | null;
  since: number | null;
  /** Limite exclusivo. */
  until: number | null;
}
export type EventRow = { type: string; payload: string | null; created_at: number };

function eventWhere(appId: number, q: EventQuery): { sql: string; params: unknown[] } {
  const parts = ['app_id = ?'];
  const params: unknown[] = [appId];
  if (q.tipo) {
    parts.push('type = ?');
    params.push(q.tipo);
  }
  if (q.since !== null) {
    parts.push('created_at >= ?');
    params.push(q.since);
  }
  if (q.until !== null) {
    parts.push('created_at < ?');
    params.push(q.until);
  }
  return { sql: parts.join(' AND '), params };
}

export async function countEvents(db: D1Like, appId: number, q: EventQuery): Promise<number> {
  const w = eventWhere(appId, q);
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM app_events WHERE ${w.sql}`).bind(...w.params).first<{ n: number }>();
  return row?.n ?? 0;
}

/** Eventos filtrados, del mas reciente al mas antiguo. */
export async function listEvents(db: D1Like, appId: number, q: EventQuery, limit: number, offset: number): Promise<EventRow[]> {
  const w = eventWhere(appId, q);
  const { results } = await db
    .prepare(`SELECT type, payload, created_at FROM app_events WHERE ${w.sql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
    .bind(...w.params, limit, offset)
    .all<EventRow>();
  return results;
}

/** Devuelve las filas cambiadas (0 si el slug no existe). */
export async function setKeyHash(db: D1Like, slug: string, hash: string, t: number): Promise<number> {
  const res = await db.prepare('UPDATE apps SET key_hash = ?, key_rotated_at = ? WHERE slug = ?').bind(hash, t, slug).run();
  return res.meta?.changes ?? 0;
}

/** Devuelve las filas cambiadas (0 si el slug no existe). */
export async function setOrigins(db: D1Like, slug: string, origins: string[]): Promise<number> {
  const res = await db.prepare('UPDATE apps SET allowed_origins = ? WHERE slug = ?').bind(JSON.stringify(origins), slug).run();
  return res.meta?.changes ?? 0;
}

/** Borra la app y sus eventos. Devuelve cuantas apps (0 si no existia) y cuantos eventos se borraron. */
export async function deleteApp(db: D1Like, slug: string): Promise<{ apps: number; events: number }> {
  const ev = await db.prepare('DELETE FROM app_events WHERE app_id = (SELECT id FROM apps WHERE slug = ?)').bind(slug).run();
  const res = await db.prepare('DELETE FROM apps WHERE slug = ?').bind(slug).run();
  return { apps: res.meta?.changes ?? 0, events: ev.meta?.changes ?? 0 };
}

/** Devuelve las filas insertadas (0 si el slug ya existe). */
export async function insertApp(db: D1Like, slug: string, name: string, hash: string, origins: string[], t: number): Promise<number> {
  const res = await db
    .prepare('INSERT OR IGNORE INTO apps (slug, display_name, key_hash, allowed_origins, key_rotated_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(slug, name, hash, JSON.stringify(origins), t, t)
    .run();
  return res.meta?.changes ?? 0;
}

export interface NavApp {
  slug: string;
  name: string;
  /** ok: eventos en los ultimos 7 dias; quiet: mas antiguos; new: ninguno. */
  state: 'ok' | 'quiet' | 'new';
}

/** Una app sin eventos en este tiempo esta callada. */
export const QUIET_DAYS = 7;

export const appStateOf = (last: number | null, t: number): NavApp['state'] =>
  last === null ? 'new' : last >= t - QUIET_DAYS * 86400 ? 'ok' : 'quiet';

/** Apps del menu (sin la web), por nombre. `t` en segundos. */
export async function navApps(db: D1Like, t: number): Promise<NavApp[]> {
  const { results } = await db
    .prepare(
      `SELECT a.slug, a.display_name AS name,
          (SELECT MAX(created_at) FROM app_events e WHERE e.app_id = a.id) AS last_at
         FROM apps a WHERE a.slug <> ? ORDER BY lower(a.display_name), a.slug`,
    )
    .bind(WEB_SLUG)
    .all<{ slug: string; name: string; last_at: number | null }>();
  return results.map(({ slug, name, last_at }) => ({ slug, name, state: appStateOf(last_at, t) }));
}

export interface AppHealth extends NavApp {
  created_at: number;
  last_at: number | null;
  /** Eventos en las ultimas 24 horas. */
  c24: number;
  /** Media diaria en los 30 dias anteriores al ultimo evento. Solo se calcula en las calladas (0 en el resto). */
  perDay: number;
}

/** Media diaria en los 30 dias anteriores al ultimo evento de una app. */
async function pacePerDay(db: D1Like, appId: number, last: number): Promise<number> {
  const r = await db
    .prepare('SELECT COUNT(*) AS n, MIN(created_at) AS first FROM app_events WHERE app_id = ? AND created_at > ?')
    .bind(appId, last - 30 * 86400)
    .first<{ n: number; first: number | null }>();
  // Entre los dias que lleva enviando dentro de la ventana: una app joven no sale con la media hundida
  return !r || r.first === null ? 0 : r.n / (Math.floor((last - r.first) / 86400) + 1);
}

/** Estado de cada app (sin la web), por nombre. `t` en segundos. */
export async function appHealth(db: D1Like, t: number): Promise<AppHealth[]> {
  const { results } = await db
    .prepare(
      `SELECT a.id, a.slug, a.display_name AS name, a.created_at,
          (SELECT MAX(created_at) FROM app_events e WHERE e.app_id = a.id) AS last_at,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c24
         FROM apps a WHERE a.slug <> ? ORDER BY lower(a.display_name), a.slug`,
    )
    .bind(t - 86400, WEB_SLUG)
    .all<Omit<AppHealth, 'state' | 'perDay'> & { id: number }>();
  // La media va en consulta aparte: con el ultimo evento como subconsulta, SQLite lo recalcula en cada fila
  return Promise.all(
    results.map(async ({ id, ...a }) => {
      const state = appStateOf(a.last_at, t);
      return { ...a, state, perDay: state === 'quiet' && a.last_at !== null ? await pacePerDay(db, id, a.last_at) : 0 };
    }),
  );
}
