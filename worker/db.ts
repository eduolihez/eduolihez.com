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

export const MAX_ORIGINS = 20;

/** El origen tal como lo envia el navegador (sin puerto por defecto), o null si no lo es. */
function toOrigin(v: string): string | null {
  if (!/^(https?|chrome-extension|moz-extension):\/\/[A-Za-z0-9.\-:]+$/i.test(v)) return null;
  if (!/^https?:/i.test(v)) return v.toLowerCase();
  // URL da por buenos los hosts con etiquetas vacias (a..com).
  if (/\/\.|\.\./.test(v)) return null;
  try {
    return new URL(v).origin;
  } catch {
    return null;
  }
}

/**
 * Normaliza una lista de origenes (https://host, chrome-extension://id...). Lo que
 * no lo es vuelve en `invalid`, tal como se escribio, para que quien guarda lo diga
 * en vez de descartarlo. La barra final se quita: sale al copiar del navegador.
 */
export function parseOrigins(input: string): { origins: string[]; invalid: string[] } {
  const origins = new Set<string>();
  const invalid: string[] = [];
  for (const raw of input.split(/[\s,]+/)) {
    if (!raw) continue;
    const origin = toOrigin(raw.replace(/\/$/, ''));
    if (origin) origins.add(origin);
    else invalid.push(raw);
  }
  return { origins: [...origins], invalid };
}

/** Por que no se puede guardar una lista de origenes, o null si vale. Texto sin escapar. */
export function originsError({ origins, invalid }: { origins: string[]; invalid: string[] }): string | null {
  if (invalid.length) return `Revisa ${invalid.map((v) => `«${v}»`).join(', ')}. Cada origen es como https://dominio.com, sin ruta.`;
  if (origins.length > MAX_ORIGINS) return `Hay ${origins.length} orígenes y el máximo son ${MAX_ORIGINS}.`;
  return null;
}
