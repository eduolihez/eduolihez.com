/**
 * flash.ts - Mensaje de un solo uso entre un POST (303) y el GET siguiente.
 * ---------------------------------------------------------------------------
 * Cookie `__Host-flash` (en http local, `flash` sin Secure): HttpOnly,
 * SameSite=Strict, Path=/, Max-Age=30. Valor: JSON {kind, msg, key?, undo?} en
 * base64url (UTF-8). El GET que la lee la borra con Max-Age=0, asi que
 * recargar la pagina ya no repite la accion ni vuelve a ensenar la clave.
 */

export type FlashKind = 'ok' | 'error';
export interface Flash {
  kind: FlashKind;
  msg: string;
  /** Clave de API nueva: solo al crear o rotar. */
  key?: string;
  /** «Deshacer» tras archivar: solo el id y el estado previo, nunca texto del mensaje. */
  undo?: FlashUndo;
}
export interface FlashUndo {
  id: number;
  estado: 'new' | 'read';
}

const KEY_RE = /^[a-f0-9]{64}$/;

function parseUndo(v: unknown): FlashUndo | null {
  const { id, estado } = (v ?? {}) as Record<string, unknown>;
  if (!Number.isInteger(id) || (id as number) < 1 || (id as number) >= 1e12) return null;
  return estado === 'new' || estado === 'read' ? { id: id as number, estado } : null;
}

export function flashName(url: URL): string {
  return url.protocol === 'https:' ? '__Host-flash' : 'flash';
}

function attrs(url: URL): string {
  return `HttpOnly; ${url.protocol === 'https:' ? 'Secure; ' : ''}SameSite=Strict; Path=/`;
}

export function encodeFlash(f: Flash): string {
  const bytes = new TextEncoder().encode(JSON.stringify(f));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Devuelve null si el valor no es un flash valido (base64url, JSON o campos). */
export function decodeFlash(value: string): Flash | null {
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
    const bin = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as Record<string, unknown>;
    if ((data.kind !== 'ok' && data.kind !== 'error') || typeof data.msg !== 'string') return null;
    const out: Flash = { kind: data.kind, msg: data.msg.slice(0, 300) };
    if (typeof data.key === 'string' && KEY_RE.test(data.key)) out.key = data.key;
    const undo = parseUndo(data.undo);
    if (undo) out.undo = undo;
    return out;
  } catch {
    return null;
  }
}

export function setFlashCookie(url: URL, f: Flash): string {
  return `${flashName(url)}=${encodeFlash(f)}; ${attrs(url)}; Max-Age=30`;
}

export function clearFlashCookie(url: URL): string {
  return `${flashName(url)}=; ${attrs(url)}; Max-Age=0`;
}

/** Lee la cookie flash de la peticion. `present` indica si hay que borrarla. */
export function readFlash(request: Request, url: URL): { present: boolean; flash: Flash | null } {
  const name = flashName(url);
  for (const part of (request.headers.get('Cookie') ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i < 0 || part.slice(0, i).trim() !== name) continue;
    return { present: true, flash: decodeFlash(part.slice(i + 1).trim()) };
  }
  return { present: false, flash: null };
}

/** 303 a `location` (ruta del panel), con flash opcional. */
export function redirect(url: URL, location: string, flash?: Flash): Response {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  if (flash) headers.append('Set-Cookie', setFlashCookie(url, flash));
  return new Response(null, { status: 303, headers });
}
