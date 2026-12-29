/**
 * cert-pins.ts - Certificaciones fijadas en la web (tabla cert_pins, migracion 0004).
 * Solo acceso a D1 y el endpoint publico GET /api/cert-pins; la pagina del panel
 * esta en admin/cert-pins-page.ts. La web (src/scripts/certPins.ts) pide la lista
 * al cargar y reordena la rejilla: el sitio es estatico y no se recompila.
 */
import { type D1Like, isMissingTable, nowSec } from './db';
import { json } from './respond';

/** Maximo de fijadas: mas de seis dejarian de ser «destacadas» en una rejilla de 4 columnas. */
export const MAX_PINS = 6;

/**
 * Clave estable de una certificacion (nombre sin acentos, minusculas, espacios
 * colapsados). IGUAL que certKey de src/data/cert-pins.ts (rama rediseno-a):
 * los dos tests comparten los mismos casos; si una diverge, las fijadas no coinciden.
 */
export const certKey = (s: string | undefined): string =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** Claves fijadas, en orden de pantalla. Lanza si la tabla no existe (quien llama decide). */
export async function listPins(db: D1Like): Promise<string[]> {
  const { results } = await db.prepare('SELECT cert_key FROM cert_pins ORDER BY position ASC, pinned_at ASC, cert_key ASC').all<{ cert_key: string }>();
  return results.map((r) => r.cert_key);
}

/** Fija al final de la lista. 0 = ya estaba fijada. */
export async function addPin(db: D1Like, key: string, now?: () => Date): Promise<number> {
  const pos = (await listPins(db)).length;
  const r = await db.prepare('INSERT OR IGNORE INTO cert_pins (cert_key, position, pinned_at) VALUES (?, ?, ?)').bind(key, pos, nowSec(now)).run();
  return r.meta?.changes ?? 0;
}

/** Suelta una y deja las posiciones seguidas (0..n-1). 0 = no estaba fijada. */
export async function removePin(db: D1Like, key: string): Promise<number> {
  const r = await db.prepare('DELETE FROM cert_pins WHERE cert_key = ?').bind(key).run();
  const changes = r.meta?.changes ?? 0;
  if (changes) {
    const left = await listPins(db);
    await saveOrder(db, left, left);
  }
  return changes;
}

/**
 * Orden que resulta de escribir un numero en cada fila (pos[i] = posicion pedida, desde 1).
 * Cada fila cambiada va al sitio que pide y las demas rellenan los huecos sin cambiar su
 * orden: asi un empate lo gana la fila cambiada, y repetidos, huecos y numeros fuera de
 * rango se recolocan solos.
 */
export function reorder(claves: string[], pos: number[]): string[] {
  const n = claves.length;
  const moved = claves
    .map((key, i) => ({ key, i, want: pos[i] }))
    .filter((r) => r.want !== r.i + 1)
    .sort((a, b) => a.want - b.want || a.i - b.i);
  const out: (string | undefined)[] = Array.from({ length: n });
  let last = 0;
  moved.forEach((r, k) => {
    last = Math.max(r.want, last + 1);
    // Tope por la derecha: deja sitio a las cambiadas que faltan por colocar.
    out[Math.min(last, n - moved.length + 1 + k) - 1] = r.key;
  });
  const movedKeys = new Set(moved.map((r) => r.key));
  const still = claves.filter((k) => !movedKeys.has(k));
  return out.map((k) => k ?? (still.shift() as string));
}

/**
 * Guarda el orden entero en una sola sentencia: nunca queda a medias.
 * Solo escribe si lo fijado sigue siendo `antes`, en ese orden; si no, false y no toca nada.
 * `despues` tiene que ser una permutacion de `antes`. El ORDER BY es el mismo de listPins.
 */
export async function saveOrder(db: D1Like, antes: string[], despues: string[]): Promise<boolean> {
  const old = JSON.stringify(antes);
  const r = await db
    .prepare(
      `UPDATE cert_pins SET position = (SELECT key FROM json_each(?) WHERE value = cert_key)
       WHERE (SELECT COUNT(*) FROM cert_pins) = json_array_length(?)
         AND NOT EXISTS (
           SELECT 1 FROM (SELECT cert_key, ROW_NUMBER() OVER (ORDER BY position ASC, pinned_at ASC, cert_key ASC) - 1 AS i FROM cert_pins) a
           LEFT JOIN json_each(?) o ON o.key = a.i AND o.value = a.cert_key
           WHERE o.key IS NULL)`,
    )
    .bind(JSON.stringify(despues), old, old)
    .run();
  return (r.meta?.changes ?? 0) > 0;
}

/**
 * GET /api/cert-pins -> {"pins":["clave", ...]} (solo claves, publicas: son nombres de la web).
 * 200 con lista (vacia = nada fijado, la web suelta todo); 404 si la tabla aun no existe
 * o no hay D1 (la web conserva su orden de compilacion); 503 ante un fallo real de D1.
 */
export async function handleCertPins(request: Request, db: D1Like | undefined): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'Method not allowed' }, 405, { Allow: 'GET, HEAD' });
  if (!db) return json({ error: 'Not found' }, 404);
  let pins: string[];
  try {
    pins = await listPins(db);
  } catch (e) {
    if (isMissingTable(e)) return json({ error: 'Not found' }, 404);
    console.warn('[cert-pins] error de D1');
    return json({ error: 'Unavailable' }, 503);
  }
  const res = json({ pins }, 200, { 'Cache-Control': 'public, max-age=60' });
  return request.method === 'HEAD' ? new Response(null, { status: 200, headers: res.headers }) : res;
}
