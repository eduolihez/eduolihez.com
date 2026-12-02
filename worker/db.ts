/**
 * db.ts - Tipos minimos de D1 (los que usamos) y utilidades comunes del panel.
 * Se tipa a mano para que el codigo y los tests no dependan de @cloudflare/workers-types.
 */
export interface D1Stmt {
  bind(...values: unknown[]): D1Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta?: { changes?: number } }>;
}
export interface D1Like {
  prepare(sql: string): D1Stmt;
}

/** true si el error es «la tabla no existe» (migracion sin aplicar). Solo mira el texto, nunca lo devuelve. */
export function isMissingTable(e: unknown): boolean {
  return /no such table/i.test(e instanceof Error ? e.message : String(e));
}

/** Slug de app: minusculas, digitos y guiones. */
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
/** Slug reservado de la propia web. */
export const WEB_SLUG = 'eduolihez-web';

export function nowSec(now: () => Date = () => new Date()): number {
  return Math.floor(now().getTime() / 1000);
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Clave de API nueva: 32 bytes aleatorios en hex (64 caracteres). */
export function generateApiKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Comparacion en tiempo constante de dos cadenas hex del mismo largo. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Normaliza una lista de origenes (https://host, chrome-extension://id...). */
export function parseOrigins(input: string): string[] {
  const out = new Set<string>();
  for (const raw of input.split(/[\s,]+/)) {
    const v = raw.trim();
    if (!v) continue;
    if (!/^(https?|chrome-extension|moz-extension):\/\/[A-Za-z0-9.\-:]+$/.test(v)) continue;
    out.add(v.toLowerCase());
  }
  return [...out].slice(0, 20);
}
