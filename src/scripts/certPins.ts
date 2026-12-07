/**
 * Certificaciones fijadas desde el panel (/admin/certificaciones).
 *
 * La web es estatica: el HTML ya sale con las fijadas por defecto
 * (src/data/cert-pins.ts, ordenadas al compilar). Aqui se pide al Worker la
 * lista vigente (GET /api/cert-pins -> {"pins":["clave", ...]}) y, si difiere de
 * la que ya se ve, se reordenan las tarjetas y se avisa a certsFilter.
 *
 * - Fallo de red, 404, JSON raro: no se toca nada (queda el orden del HTML).
 * - Lista valida pero vacia: se suelta todo y cada tarjeta vuelve a su sitio
 *   (data-order = posicion original en el JSON).
 * - Claves que no existen en la rejilla se ignoran.
 */
import { certKey } from '../data/cert-pins';

export const PINS_URL = '/api/cert-pins';

/** Valida la respuesta: {"pins": string[]} -> claves normalizadas, sin repetir; si no, null. */
export function parsePins(body: unknown): string[] | null {
  const raw = (body as { pins?: unknown } | null)?.pins;
  if (!Array.isArray(raw) || !raw.every((p) => typeof p === 'string')) return null;
  return [...new Set((raw as string[]).map(certKey).filter(Boolean))];
}

/** Orden final de las tarjetas: primero las fijadas (en el orden de `pins`), luego el resto por `order`. */
export function sortCards<T extends { key: string; order: number }>(cards: T[], pins: string[]): T[] {
  const rank = (k: string) => {
    const i = pins.indexOf(k);
    return i < 0 ? Number.POSITIVE_INFINITY : i;
  };
  return [...cards].sort((a, b) => {
    const d = rank(a.key) - rank(b.key);
    return Number.isNaN(d) || d === 0 ? a.order - b.order : d;
  });
}

/** Aplica `pins` al DOM de la rejilla. Devuelve true si algo cambio. */
export function applyPins(root: HTMLElement, pins: string[]): boolean {
  const grid = root.querySelector<HTMLElement>('.certs__grid');
  if (!grid) return false;
  const lis = [...grid.querySelectorAll<HTMLElement>(':scope > .cert')];
  const cards = lis.map((el) => ({ el, key: el.dataset.certKey ?? '', order: Number(el.dataset.order) || 0 }));
  const sorted = sortCards(cards, pins);
  const same = sorted.every((c, i) => c.el === lis[i]);
  let flags = false;
  for (const c of cards) {
    const pinned = pins.includes(c.key);
    if (c.el.classList.contains('cert--pinned') !== pinned) flags = true;
    c.el.classList.toggle('cert--pinned', pinned);
    const tag = c.el.querySelector<HTMLElement>('.cert__pin');
    if (tag) tag.hidden = !pinned;
  }
  if (same) return flags;
  sorted.forEach((c) => grid.appendChild(c.el));
  return true;
}

export async function initCertPins(fetchFn: typeof fetch = fetch): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-certs]');
  if (!root || root.dataset.pinsReady) return;
  root.dataset.pinsReady = 'true';
  try {
    const res = await fetchFn(PINS_URL, { headers: { Accept: 'application/json' } });
    if (!res.ok) return;
    const pins = parsePins(await res.json());
    if (!pins) return;
    if (applyPins(root, pins)) root.dispatchEvent(new CustomEvent('certs:reorder'));
  } catch {
    // Sin red o sin Worker (npm run preview, previews): se queda el orden del HTML.
  }
}
