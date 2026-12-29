/**
 * params.ts - Lectura de los parametros GET del panel (filtros y paginacion).
 * Todo lo mal formado se ignora (nunca 500); las fechas no validas dejan un aviso.
 * Funciones puras: sin D1 ni HTML.
 */

import { addDays, dayStart } from './time';

export const PAGE_SIZE = 25;
export const MAX_PAGES = 200;
/** Tipos de evento que se pueden filtrar (mismo alfabeto que la ingesta). */
export const TYPE_FILTER_RE = /^[a-z0-9_.:-]{1,60}$/;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const PAGE_RE = /^\d{1,9}$/;
const Q_MAX = 60;

/** Escapa `\`, `%` y `_` para un LIKE con `ESCAPE '\'`. */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** YYYY-MM-DD valido (2026-02-30 no lo es) a epoch en segundos a las 00:00 de Madrid; si no, null. */
export function parseDay(v: string | null): number | null {
  const m = DAY_RE.exec(v ?? '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y === 9999) return null; // el dia siguiente al ultimo ya no cabe en AAAA-MM-DD
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return dayStart(m[0]);
}

/** Numero de pagina entero >= 1; cualquier otra cosa se ignora (null). */
export function parsePage(v: string | null): number | null {
  if (!v || !PAGE_RE.test(v)) return null;
  const n = Number(v);
  return n >= 1 ? n : null;
}

/** Paginas totales para `total` filas de `size` en `size`: al menos 1 y como mucho MAX_PAGES. */
export function pageCount(total: number, size = PAGE_SIZE): number {
  return Math.min(MAX_PAGES, Math.max(1, Math.ceil(total / size)));
}

export interface EventFilters {
  tipo: string | null;
  desde: string | null;
  hasta: string | null;
  pagina: number | null;
  /** Avisos en texto plano (se escapan al pintarlos). */
  warnings: string[];
}

export function parseEventFilters(sp: URLSearchParams): EventFilters {
  const warnings: string[] = [];
  const tipoRaw = (sp.get('tipo') ?? '').trim();
  const tipo = TYPE_FILTER_RE.test(tipoRaw) ? tipoRaw : null;
  const day = (name: 'desde' | 'hasta'): string | null => {
    const raw = (sp.get(name) ?? '').trim();
    if (!raw) return null;
    if (parseDay(raw) !== null) return raw;
    warnings.push(`La fecha «${name}» no es válida (${raw.slice(0, 20)}); se ignora. Usa el formato AAAA-MM-DD.`);
    return null;
  };
  const desde = day('desde');
  const hasta = day('hasta');
  return { tipo, desde, hasta, pagina: parsePage(sp.get('pagina')), warnings };
}

/** Rango de fechas en epoch: `hasta` incluye el dia entero (limite exclusivo al dia siguiente). */
export function eventRange(f: Pick<EventFilters, 'desde' | 'hasta'>): { since: number | null; until: number | null } {
  const since = parseDay(f.desde);
  // El dia siguiente, no +24 h: con el cambio de hora hay dias de 23 y de 25.
  const until = parseDay(f.hasta) === null ? null : dayStart(addDays(f.hasta as string, 1));
  return { since, until };
}

export type AppTab = 'actividad' | 'eventos' | 'ajustes';

/**
 * Pestaña de la ficha de una app. Sin `ver` valido, un filtro abre Eventos: los
 * enlaces de antes de las pestañas solo llevaban `tipo`, `desde`, `hasta` o `pagina`.
 * La web no tiene ajustes.
 */
export function parseAppTab(sp: URLSearchParams, isWeb: boolean): AppTab {
  const ver = sp.get('ver');
  if (ver === 'ajustes') return isWeb ? 'actividad' : 'ajustes';
  if (ver === 'actividad' || ver === 'eventos') return ver;
  return ['tipo', 'desde', 'hasta', 'pagina'].some((k) => (sp.get(k) ?? '').trim()) ? 'eventos' : 'actividad';
}

/** Query string de la pestaña Eventos con sus filtros; la pagina 1 no se escribe. */
export function eventsQuery(f: Pick<EventFilters, 'tipo' | 'desde' | 'hasta'>, pagina = 1): string {
  const sp = new URLSearchParams({ ver: 'eventos' });
  if (f.tipo) sp.set('tipo', f.tipo);
  if (f.desde) sp.set('desde', f.desde);
  if (f.hasta) sp.set('hasta', f.hasta);
  if (pagina > 1) sp.set('pagina', String(pagina));
  return `?${sp}`;
}

export type KeyFilter = 'activa' | 'sin';
export interface ListFilters {
  q: string | null;
  clave: KeyFilter | null;
}

export function parseListFilters(sp: URLSearchParams): ListFilters {
  const q = (sp.get('q') ?? '').trim().slice(0, Q_MAX);
  const c = sp.get('clave');
  return { q: q || null, clave: c === 'activa' || c === 'sin' ? c : null };
}

/** Query string (con `?` o vacia) de la lista de proyectos. */
export function listQuery(f: ListFilters): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set('q', f.q);
  if (f.clave) sp.set('clave', f.clave);
  const s = sp.toString();
  return s ? `?${s}` : '';
}

/** Auditoria: 50 filas por pagina (mismo tope de paginas que los eventos). */
export const AUDIT_PAGE_SIZE = 50;
export const SLUG_FILTER_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;

export interface AuditFilters {
  /** Solo acciones conocidas (quien llama valida con isAuditAction). */
  accion: string | null;
  proyecto: string | null;
  pagina: number | null;
}

/** `?accion=` se valida contra `known`; `?proyecto=` con el formato de slug. Lo demas se ignora. */
export function parseAuditFilters(sp: URLSearchParams, known: readonly string[]): AuditFilters {
  const a = (sp.get('accion') ?? '').trim();
  const p = (sp.get('proyecto') ?? '').trim();
  return { accion: known.includes(a) ? a : null, proyecto: SLUG_FILTER_RE.test(p) ? p : null, pagina: parsePage(sp.get('pagina')) };
}

/** Query string (con `?` o vacia) de la auditoria; la pagina 1 no se escribe. */
export function auditQuery(f: Pick<AuditFilters, 'accion' | 'proyecto'>, pagina = 1): string {
  const sp = new URLSearchParams();
  if (f.accion) sp.set('accion', f.accion);
  if (f.proyecto) sp.set('proyecto', f.proyecto);
  if (pagina > 1) sp.set('pagina', String(pagina));
  const s = sp.toString();
  return s ? `?${s}` : '';
}

/** Buzon: 25 mensajes por pagina. */
export const MESSAGE_PAGE_SIZE = 25;
/** `entrada` (sin parametro): nuevos y leidos, sin los archivados. */
export type MessageEstado = 'entrada' | 'new' | 'read' | 'archived' | 'todos';
export interface MessageFilters {
  estado: MessageEstado;
  destacados: boolean;
  pagina: number | null;
}

/** `?estado=` fuera de la lista (o inyectado) vale `entrada`; `?destacados=` solo con 1. */
export function parseMessageFilters(sp: URLSearchParams): MessageFilters {
  const e = (sp.get('estado') ?? '').trim();
  const estado: MessageEstado = e === 'new' || e === 'read' || e === 'archived' || e === 'todos' ? e : 'entrada';
  return { estado, destacados: sp.get('destacados') === '1', pagina: parsePage(sp.get('pagina')) };
}

/** Query string (con `?` o vacia) del buzon; `entrada` y la pagina 1 no se escriben. */
export function messagesQuery(f: Pick<MessageFilters, 'estado' | 'destacados'>, pagina = 1): string {
  const sp = new URLSearchParams();
  if (f.estado !== 'entrada') sp.set('estado', f.estado);
  if (f.destacados) sp.set('destacados', '1');
  if (pagina > 1) sp.set('pagina', String(pagina));
  const s = sp.toString();
  return s ? `?${s}` : '';
}

/** Id de mensaje: entero positivo de hasta 12 cifras; lo demas, null (404). */
export function parseMessageId(v: string): number | null {
  if (!/^[1-9]\d{0,11}$/.test(v)) return null;
  return Number(v);
}
