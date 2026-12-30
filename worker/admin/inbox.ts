/**
 * inbox.ts - SQL del buzon (tabla contact_messages, migracion 0003). Sin HTML.
 * Las consultas LANZAN si la tabla no existe: quien llama decide el aviso
 * (isMissingTable). Solo countNewSafe, contactMessagesSince y messageStats no lanzan nunca.
 */
import { type D1Like, isMissingTable } from '../db';
import type { MessageEstado } from './params';

export const MESSAGE_STATUSES = ['new', 'read', 'archived'] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export interface MessageRow {
  id: number;
  created_at: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  lang: string;
  status: MessageStatus;
  starred: number;
}
export type MessageListRow = Omit<MessageRow, 'message'> & { preview: string };

export interface MessageQuery {
  estado: MessageEstado;
  destacados: boolean;
}

export type TabCounts = Record<'entrada' | 'new' | 'destacados' | 'archived', number>;
export type Neighbour = Pick<MessageRow, 'id' | 'name'>;
export interface Neighbours {
  prev: Neighbour | null;
  next: Neighbour | null;
  newer: number;
}

function where(q: MessageQuery): { sql: string; params: unknown[] } {
  const parts: string[] = [];
  const params: unknown[] = [];
  if (q.estado === 'entrada') parts.push("status <> 'archived'");
  else if (q.estado !== 'todos') {
    parts.push('status = ?');
    params.push(q.estado);
  }
  if (q.destacados) parts.push('starred = 1');
  return { sql: parts.length ? ` WHERE ${parts.join(' AND ')}` : '', params };
}

export async function countMessages(db: D1Like, q: MessageQuery): Promise<number> {
  const w = where(q);
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM contact_messages${w.sql}`).bind(...w.params).first<{ n: number }>();
  return row?.n ?? 0;
}

/** Del mas reciente al mas antiguo; el mensaje, solo un extracto de 120 caracteres. */
export async function listMessages(db: D1Like, q: MessageQuery, limit: number, offset: number): Promise<MessageListRow[]> {
  const w = where(q);
  const { results } = await db
    .prepare(
      `SELECT id, created_at, name, email, subject, substr(message, 1, 120) AS preview, lang, status, starred
         FROM contact_messages${w.sql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    )
    .bind(...w.params, limit, offset)
    .all<MessageListRow>();
  return results;
}

/** Contadores de las pestanas, en una sola consulta. Destacados incluye los archivados. */
export async function countTabs(db: D1Like): Promise<TabCounts> {
  const row = await db
    .prepare(
      `SELECT SUM(status <> 'archived') AS entrada, SUM(status = 'new') AS new, SUM(starred = 1) AS destacados, SUM(status = 'archived') AS archived
         FROM contact_messages`,
    )
    .first<Record<keyof TabCounts, number | null>>();
  return { entrada: row?.entrada ?? 0, new: row?.new ?? 0, destacados: row?.destacados ?? 0, archived: row?.archived ?? 0 };
}

/**
 * Vecinos de un mensaje en la lista filtrada: `prev` es el inmediatamente mas
 * nuevo y `next` el inmediatamente mas antiguo. Van por posicion (created_at, id),
 * asi que sirven aunque el mensaje ya no este en esa pestana. `newer`: cuantos
 * hay por delante, para saber en que pagina de la lista cae.
 */
export async function neighbours(db: D1Like, q: MessageQuery, at: Pick<MessageRow, 'id' | 'created_at'>): Promise<Neighbours> {
  const w = where(q);
  const and = w.sql ? `${w.sql} AND` : ' WHERE';
  const pos = [at.created_at, at.created_at, at.id];
  const one = (op: '<' | '>', order: 'ASC' | 'DESC') =>
    db
      .prepare(`SELECT id, name FROM contact_messages${and} (created_at ${op} ? OR (created_at = ? AND id ${op} ?)) ORDER BY created_at ${order}, id ${order} LIMIT 1`)
      .bind(...w.params, ...pos)
      .first<Neighbour>();
  const count = db
    .prepare(`SELECT COUNT(*) AS n FROM contact_messages${and} (created_at > ? OR (created_at = ? AND id > ?))`)
    .bind(...w.params, ...pos)
    .first<{ n: number }>();
  const [prev, next, newer] = await Promise.all([one('>', 'ASC'), one('<', 'DESC'), count]);
  return { prev, next, newer: newer?.n ?? 0 };
}

/** Exportacion: mensajes completos con los mismos filtros, del mas reciente, como mucho `limit`. */
export async function exportMessages(db: D1Like, q: MessageQuery, limit: number): Promise<MessageRow[]> {
  const w = where(q);
  const { results } = await db
    .prepare(`SELECT id, created_at, name, email, subject, message, lang, status, starred FROM contact_messages${w.sql} ORDER BY created_at DESC, id DESC LIMIT ?`)
    .bind(...w.params, limit)
    .all<MessageRow>();
  return results;
}

export function getMessage(db: D1Like, id: number): Promise<MessageRow | null> {
  return db.prepare('SELECT id, created_at, name, email, subject, message, lang, status, starred FROM contact_messages WHERE id = ?').bind(id).first<MessageRow>();
}

/** Devuelve las filas cambiadas (0 si el id no existe). */
export async function setMessageStatus(db: D1Like, id: number, status: MessageStatus): Promise<number> {
  const res = await db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').bind(status, id).run();
  return res.meta?.changes ?? 0;
}

export async function setMessageStarred(db: D1Like, id: number, starred: boolean): Promise<number> {
  const res = await db.prepare('UPDATE contact_messages SET starred = ? WHERE id = ?').bind(starred ? 1 : 0, id).run();
  return res.meta?.changes ?? 0;
}

export async function deleteMessage(db: D1Like, id: number): Promise<number> {
  const res = await db.prepare('DELETE FROM contact_messages WHERE id = ?').bind(id).run();
  return res.meta?.changes ?? 0;
}

/** Mensajes nuevos para la barra lateral; null si la tabla no existe o falla. */
export async function countNewSafe(db: D1Like): Promise<number | null> {
  try {
    const row = await db.prepare("SELECT COUNT(*) AS n FROM contact_messages WHERE status = 'new'").first<{ n: number }>();
    return row?.n ?? 0;
  } catch {
    return null;
  }
}

/**
 * Mensajes recibidos desde `since`. null si la tabla no existe (Hoy cae
 * a los eventos) o si D1 falla (aviso fijo, sin el texto del error): un fallo
 * aqui no tumba Hoy con un 500.
 */
export async function contactMessagesSince(db: D1Like, since: number): Promise<number | null> {
  try {
    const row = await db.prepare('SELECT COUNT(*) AS n FROM contact_messages WHERE created_at >= ?').bind(since).first<{ n: number }>();
    return row?.n ?? 0;
  } catch (e) {
    if (!isMissingTable(e)) console.warn('[admin] recuento de mensajes omitido: error de D1');
    return null;
  }
}

export interface MessageStats {
  n: number;
  prev: number;
}

/**
 * Desde cuando se guardan los mensajes (salida del buzon a produccion). Va fijo:
 * el mas antiguo que queda no sirve, porque se borran a mano y a los 90 dias.
 */
export const INBOX_SINCE = Date.UTC(2026, 11, 2, 17) / 1000;

/**
 * Mensajes del buzon en los ultimos `days` dias y en los `days` anteriores, sin
 * leer nada de quien escribe. Cuenta el buzon y no los eventos contact_sent:
 * estos incluyen los bots que caen en la trampa del formulario.
 */
export async function messageStats(db: D1Like, t: number, days: number): Promise<MessageStats | null> {
  const since = t - days * 86400;
  try {
    const row = await db
      .prepare('SELECT SUM(created_at >= ?) AS n, SUM(created_at >= ? AND created_at < ?) AS prev FROM contact_messages')
      .bind(since, since - days * 86400, since)
      .first<{ n: number | null; prev: number | null }>();
    return { n: row?.n ?? 0, prev: row?.prev ?? 0 };
  } catch (e) {
    if (!isMissingTable(e)) console.warn('[admin] recuento de mensajes omitido: error de D1');
    return null;
  }
}
