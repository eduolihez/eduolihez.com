/**
 * event-data.ts - datos de un evento para leer: un objeto JSON plano sale como
 * «pedido: 1042, canal: web»; todo lo demas (anidado, listas, JSON roto, textos
 * largos) se enseña tal cual en <pre>, sin inventar nada.
 */
import { esc, fmt } from './components';

export const PAYLOAD_PREVIEW = 600;

/** Payload en <pre>; si pasa de 600 caracteres, recortado y con <details> para verlo entero (sin JS). */
export function payloadCell(payload: string | null): string {
  const p = payload ?? '';
  if (p.length <= PAYLOAD_PREVIEW) return `<pre>${esc(p)}</pre>`;
  return `<pre>${esc(p.slice(0, PAYLOAD_PREVIEW))}…</pre><details><summary>Ver completo (${fmt(p.length)} caracteres)</summary><pre>${esc(p)}</pre></details>`;
}

/** Entradas de un objeto JSON plano y no vacio; null si no lo es o si leerlo cambiaria alguna cifra. */
function flatEntries(raw: string): [string, unknown][] | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return null;
  const entries = Object.entries(data);
  // JSON.parse redondea los numeros largos (ids de Discord, por ejemplo): si el texto no trae esa misma cifra, se deja el original.
  const faithful = ([, v]: [string, unknown]) => (v !== null && typeof v === 'object' ? false : typeof v !== 'number' || raw.includes(String(v)));
  return entries.length && entries.every(faithful) ? entries : null;
}

export function eventData(payload: string | null): string {
  const entries = payload !== null && payload.length <= PAYLOAD_PREVIEW ? flatEntries(payload) : null;
  if (!entries) return payloadCell(payload);
  return `<p class="data">${entries.map(([k, v]) => `<span class="k">${esc(k)}</span>: ${esc(v === null ? 'null' : v)}`).join(', ')}</p>`;
}
