/**
 * queries.ts - SQL del panel. Solo acceso a D1; nada de HTML aqui.
 */
import { type D1Like, WEB_SLUG } from '../db';
import { escapeLike, type ListFilters } from './params';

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
}
export interface AppRow {
  id: number;
  slug: string;
  display_name: string;
  has_key: number;
  allowed_origins: string;
  key_rotated_at: number | null;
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
      `SELECT a.id, a.slug, a.display_name, (a.key_hash IS NOT NULL) AS has_key, a.allowed_origins,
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

/** Recuento de eventos contact* de la web en los ultimos 30 dias. */
export async function contactCounts(db: D1Like, t: number): Promise<TypeCount[]> {
  const { results } = await db
    .prepare(
      `SELECT e.type, COUNT(*) AS n FROM app_events e JOIN apps a ON a.id = e.app_id
       WHERE a.slug = ? AND e.created_at >= ? AND e.type LIKE 'contact%' GROUP BY e.type`,
    )
    .bind(WEB_SLUG, t - 30 * 86400)
    .all<TypeCount>();
  return results;
}

export function getApp(db: D1Like, slug: string): Promise<AppRow | null> {
  return db
    .prepare('SELECT id, slug, display_name, key_hash IS NOT NULL AS has_key, allowed_origins, key_rotated_at FROM apps WHERE slug = ?')
    .bind(slug)
    .first<AppRow>();
}

export async function appStats(db: D1Like, appId: number, since: number) {
  const [types, daily] = await Promise.all([
    db.prepare('SELECT type, COUNT(*) AS n, MAX(created_at) AS last_at FROM app_events WHERE app_id = ? AND created_at >= ? GROUP BY type ORDER BY n DESC LIMIT 30').bind(appId, since).all<{ type: string; n: number; last_at: number }>(),
    db.prepare("SELECT date(created_at, 'unixepoch') AS d, COUNT(*) AS n FROM app_events WHERE app_id = ? AND created_at >= ? GROUP BY d").bind(appId, since).all<{ d: string; n: number }>(),
  ]);
  return { types: types.results, daily: daily.results };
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
  return results.map(({ slug, name, last_at }) => ({ slug, name, state: last_at === null ? 'new' : last_at >= t - 7 * 86400 ? 'ok' : 'quiet' }));
}
