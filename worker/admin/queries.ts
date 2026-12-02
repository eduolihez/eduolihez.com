/**
 * queries.ts - SQL del panel. Solo acceso a D1; nada de HTML aqui.
 */
import { type D1Like, WEB_SLUG } from '../db';

export interface AppSummary {
  id: number;
  slug: string;
  display_name: string;
  has_key: number;
  c24: number;
  c7: number;
  c30: number;
  last_at: number | null;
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

export async function listApps(db: D1Like, t: number): Promise<AppSummary[]> {
  const { results } = await db
    .prepare(
      `SELECT a.id, a.slug, a.display_name, (a.key_hash IS NOT NULL) AS has_key,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c24,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c7,
          (SELECT COUNT(*) FROM app_events e WHERE e.app_id = a.id AND e.created_at >= ?) AS c30,
          (SELECT MAX(created_at) FROM app_events e WHERE e.app_id = a.id) AS last_at
         FROM apps a ORDER BY (a.slug = ?) DESC, a.slug`,
    )
    .bind(t - 86400, t - 7 * 86400, t - 30 * 86400, WEB_SLUG)
    .all<AppSummary>();
  return results;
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
  const [types, daily, recent] = await Promise.all([
    db.prepare('SELECT type, COUNT(*) AS n, MAX(created_at) AS last_at FROM app_events WHERE app_id = ? AND created_at >= ? GROUP BY type ORDER BY n DESC LIMIT 30').bind(appId, since).all<{ type: string; n: number; last_at: number }>(),
    db.prepare("SELECT date(created_at, 'unixepoch') AS d, COUNT(*) AS n FROM app_events WHERE app_id = ? AND created_at >= ? GROUP BY d").bind(appId, since).all<{ d: string; n: number }>(),
    db.prepare('SELECT type, payload, created_at FROM app_events WHERE app_id = ? ORDER BY id DESC LIMIT 50').bind(appId).all<{ type: string; payload: string | null; created_at: number }>(),
  ]);
  return { types: types.results, daily: daily.results, recent: recent.results };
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

/** Borra la app y sus eventos. Devuelve las apps borradas (0 si no existia). */
export async function deleteApp(db: D1Like, slug: string): Promise<number> {
  await db.prepare('DELETE FROM app_events WHERE app_id = (SELECT id FROM apps WHERE slug = ?)').bind(slug).run();
  const res = await db.prepare('DELETE FROM apps WHERE slug = ?').bind(slug).run();
  return res.meta?.changes ?? 0;
}

/** Devuelve las filas insertadas (0 si el slug ya existe). */
export async function insertApp(db: D1Like, slug: string, name: string, hash: string, origins: string[], t: number): Promise<number> {
  const res = await db
    .prepare('INSERT OR IGNORE INTO apps (slug, display_name, key_hash, allowed_origins, key_rotated_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(slug, name, hash, JSON.stringify(origins), t, t)
    .run();
  return res.meta?.changes ?? 0;
}
