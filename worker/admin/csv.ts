/**
 * csv.ts - GET /admin/mensajes.csv: exporta el buzon con los filtros actuales
 * (?estado=, ?destacados=1; la pagina se ignora), como mucho CSV_MAX_ROWS filas.
 * DATOS PERSONALES: el fichero lleva nombre, email y mensaje (es su proposito);
 * la auditoria solo guarda cuantas filas y con que filtros, nunca el contenido.
 * Anti inyeccion de formulas: un campo que empieza por = + - @ tabulador o
 * retorno de carro se prefija con ' antes de entrecomillarlo.
 */
import { type D1Like, isMissingTable } from '../db';
import { recordAudit } from './audit';
import { esc } from './components';
import { exportMessages } from './inbox';
import { MISSING_MESSAGES_MSG } from './inbox-page';
import { errorPage } from './pages';
import { parseMessageFilters } from './params';
import type { AdminDeps } from './router';

export const CSV_PATH = '/admin/mensajes.csv';
export const CSV_MAX_ROWS = 5000;
const FORMULA_RE = /^\s*[=+\-@\t\r＝＋－＠]/;

/** Un campo CSV: anti formulas y siempre entre comillas (las internas, dobladas). */
export function csvField(v: unknown): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (FORMULA_RE.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Filas a CSV con CRLF (RFC 4180); los saltos de linea dentro de un campo se conservan entre comillas. */
export function toCsv(rows: unknown[][]): string {
  return rows.map((r) => r.map(csvField).join(',')).join('\r\n') + '\r\n';
}

const HEAD = ['id', 'fecha_utc', 'nombre', 'email', 'asunto', 'mensaje', 'idioma', 'estado', 'destacado'];

/** `write`: false en HEAD (mismas cabeceras, sin registrar en la auditoria). */
export async function messagesCsv(db: D1Like, url: URL, deps: AdminDeps, actor: string, write = true): Promise<Response> {
  const f = parseMessageFilters(url.searchParams);
  const q = { estado: f.estado, destacados: f.destacados };
  let rows;
  try {
    rows = await exportMessages(db, q, CSV_MAX_ROWS);
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return errorPage(503, 'Buzón no disponible', esc(MISSING_MESSAGES_MSG));
  }
  const body = toCsv([
    HEAD,
    ...rows.map((m) => [m.id, new Date(m.created_at * 1000).toISOString(), m.name, m.email, m.subject, m.message, m.lang, m.status, m.starred ? 'si' : 'no']),
  ]);
  if (write) {
    await recordAudit(db, { actor, action: 'message.export', app_slug: null, detail: { rows: rows.length, estado: f.estado, destacados: f.destacados ? 1 : 0 } }, deps.now);
  }
  const day = (deps.now?.() ?? new Date()).toISOString().slice(0, 10);
  return new Response('﻿' + body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="mensajes-${day}.csv"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
