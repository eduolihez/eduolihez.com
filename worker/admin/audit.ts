/**
 * audit.ts - Registro de auditoria del panel (tabla admin_audit, migracion 0002).
 * Solo acceso a D1, sin HTML. Todo es tolerante a que la tabla aun no exista:
 * registrar y purgar nunca lanzan (best effort con console.warn sin datos sensibles).
 * `detail` es un JSON corto SIN secretos: nunca la clave de API ni su hash.
 */
import { type D1Like, isMissingTable, nowSec } from '../db';
import { AUDIT_RETENTION_DAYS } from '../retention';

/** Las de mensajes solo guardan el id y el cambio (la exportacion, filas y filtros): nunca el contenido ni el email. */
export const AUDIT_ACTIONS = [
  'app.create',
  'app.key_rotate',
  'app.origins_update',
  'app.delete',
  'message.read',
  'message.star',
  'message.archive',
  'message.delete',
  'message.export',
  'cert.pin',
  'cert.unpin',
  'cert.reorder',
  'cron.ok',
  'cron.fail',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
/** Las apunta la limpieza diaria (cron.ts), no una persona: solo se listan al filtrar por ellas. */
const CRON_IN = "('cron.ok', 'cron.fail')";
/** Quien firma lo que hace el Worker solo (la columna `actor` no admite NULL). */
export const SYSTEM_ACTOR = 'sistema';
export const isAuditAction = (v: string | null): v is AuditAction => (AUDIT_ACTIONS as readonly string[]).includes(v ?? '');

/** Retencion: igual que los eventos (constante en ../retention.ts). */
export { AUDIT_RETENTION_DAYS };

export interface AuditEntry {
  actor: string;
  action: AuditAction;
  app_slug: string | null;
  /** Solo recuentos y datos no sensibles. */
  detail?: Record<string, number | string | boolean> | null;
}

/**
 * Guarda una fila de auditoria. Best effort: si falla (tabla ausente o lo que
 * sea) devuelve false y deja un console.warn fijo con la accion y el tipo de
 * fallo, nunca el actor, el detalle ni el texto del error. `prepare` va dentro del try (en local lanza al instante).
 */
export async function recordAudit(db: D1Like, entry: AuditEntry, now?: () => Date): Promise<boolean> {
  try {
    await db
      .prepare('INSERT INTO admin_audit (at, actor, action, app_slug, detail) VALUES (?, ?, ?, ?, ?)')
      .bind(nowSec(now), entry.actor, entry.action, entry.app_slug, entry.detail ? JSON.stringify(entry.detail) : null)
      .run();
    return true;
  } catch (e) {
    // Texto fijo: nunca el mensaje del error (podria llevar valores).
    console.warn(`[admin] auditoria no registrada (${entry.action}): ${isMissingTable(e) ? 'falta la tabla admin_audit (migracion 0002)' : 'error de D1'}`);
    return false;
  }
}

/** Purga las filas de mas de 400 dias (cron diario). Nunca lanza: la tabla puede no existir. */
export async function purgeOldAudit(db: D1Like, now?: () => Date): Promise<boolean> {
  try {
    await db.prepare('DELETE FROM admin_audit WHERE at < ?').bind(nowSec(now) - AUDIT_RETENTION_DAYS * 86400).run();
    return true;
  } catch (e) {
    console.warn(`[admin] purga de auditoria omitida: ${isMissingTable(e) ? 'falta la tabla admin_audit' : 'error de D1'}`);
    return false;
  }
}

export interface AuditQuery {
  accion: AuditAction | null;
  proyecto: string | null;
}
export interface AuditRow {
  at: number;
  actor: string;
  action: string;
  app_slug: string | null;
  detail: string | null;
  /** 1 si el proyecto sigue existiendo (para enlazarlo). */
  app_exists: number;
}

function auditWhere(q: AuditQuery): { sql: string; params: unknown[] } {
  const parts: string[] = [];
  const params: unknown[] = [];
  if (q.accion) {
    parts.push('au.action = ?');
    params.push(q.accion);
  } else {
    // En el WHERE, no al pintar: el total y las paginas tienen que cuadrar con la lista.
    parts.push(`au.action NOT IN ${CRON_IN}`);
  }
  if (q.proyecto) {
    parts.push('au.app_slug = ?');
    params.push(q.proyecto);
  }
  return { sql: ` WHERE ${parts.join(' AND ')}`, params };
}

/** Lanza si la tabla no existe (quien llama decide el aviso). */
export async function countAudit(db: D1Like, q: AuditQuery): Promise<number> {
  const w = auditWhere(q);
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM admin_audit au${w.sql}`).bind(...w.params).first<{ n: number }>();
  return row?.n ?? 0;
}

/** Filas de la mas reciente a la mas antigua. */
export async function listAudit(db: D1Like, q: AuditQuery, limit: number, offset: number): Promise<AuditRow[]> {
  const w = auditWhere(q);
  const { results } = await db
    .prepare(
      `SELECT au.at, au.actor, au.action, au.app_slug, au.detail, (a.id IS NOT NULL) AS app_exists
         FROM admin_audit au LEFT JOIN apps a ON a.slug = au.app_slug${w.sql}
        ORDER BY au.at DESC, au.id DESC LIMIT ? OFFSET ?`,
    )
    .bind(...w.params, limit, offset)
    .all<AuditRow>();
  return results;
}

export interface LastPurge {
  at: number;
  /** null = fue bien; si fallo, los nombres de las purgas (vacio si el detalle no se puede leer). */
  failed: string[] | null;
}

/** Nombres internos de las purgas, escritos para leerlos en pantalla. */
export const stepNames = (steps: string) => steps.replace('auditoria', 'auditoría');

function failedSteps(detail: string | null): string[] {
  try {
    const { fallos } = JSON.parse(detail ?? '{}') as { fallos?: unknown };
    return typeof fallos === 'string' ? fallos.split(', ').filter(Boolean) : [];
  } catch {
    return [];
  }
}

/** Ultima limpieza diaria apuntada, o null si no hay ninguna (o falta la tabla). Otro error de D1 lanza. */
export async function lastPurge(db: D1Like): Promise<LastPurge | null> {
  try {
    const row = await db
      .prepare(`SELECT at, action, detail FROM admin_audit WHERE action IN ${CRON_IN} ORDER BY at DESC, id DESC LIMIT 1`)
      .first<{ at: number; action: AuditAction; detail: string | null }>();
    if (!row) return null;
    return { at: row.at, failed: row.action === 'cron.ok' ? null : failedSteps(row.detail) };
  } catch (e) {
    if (isMissingTable(e)) return null;
    throw e;
  }
}
