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
  if (changes) await writeOrder(db, await listPins(db));
  return changes;
}

/** Sube (-1) o baja (+1) una posicion. false = no esta fijada o ya esta en el extremo. */
export async function movePin(db: D1Like, key: string, delta: -1 | 1): Promise<boolean> {
  const keys = await listPins(db);
  const i = keys.indexOf(key);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= keys.length) return false;
  [keys[i], keys[j]] = [keys[j], keys[i]];
  await writeOrder(db, keys);
  return true;
}

async function writeOrder(db: D1Like, keys: string[]): Promise<void> {
  for (const [i, k] of keys.entries()) await db.prepare('UPDATE cert_pins SET position = ? WHERE cert_key = ?').bind(i, k).run();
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
