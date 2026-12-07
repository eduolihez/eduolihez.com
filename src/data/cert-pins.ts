/**
 * Certificaciones fijadas: salen las primeras en la pestaña «Todas» (y en su
 * emisor) de #certificaciones, con la etiqueta «Fijada».
 *
 * Para fijar o soltar una, añade o quita su NOMBRE tal como figura en
 * public/data/certifications.json (no distingue mayúsculas ni acentos). El
 * orden de esta lista es el orden en pantalla. Un nombre que no existe se
 * ignora sin romper el build.
 */
export const PINNED_CERTS: string[] = [
  'Microsoft Certified: Azure AI Fundamentals', // AI-900
  'IT Specialist - Python',
];

/**
 * Clave estable de una certificacion: su nombre sin acentos, en minusculas y con
 * los espacios colapsados. El Worker (worker/admin/cert-pins.ts) usa EXACTAMENTE
 * la misma funcion y los mismos casos de prueba: si una diverge, las fijadas
 * del panel dejan de coincidir sin avisar.
 */
export const certKey = (s: string | undefined): string =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
const norm = certKey;

/** Posición en la lista de fijadas (0 = la primera) o -1 si no está fijada. */
export function pinIndex(name: string | undefined, pins: readonly string[] = PINNED_CERTS): number {
  const n = norm(name);
  return n ? pins.findIndex((p) => norm(p) === n) : -1;
}

/**
 * Ordena con las fijadas delante (en el orden de `pins`) y el resto como
 * estaba. No modifica el array recibido.
 */
export function pinFirst<T extends { name?: string }>(items: readonly T[], pins: readonly string[] = PINNED_CERTS): (T & { pinned: boolean })[] {
  const tagged = items.map((it, i) => ({ it, i, p: pinIndex(it.name, pins) }));
  tagged.sort((a, b) => {
    if (a.p >= 0 && b.p >= 0) return a.p - b.p;
    if (a.p >= 0) return -1;
    if (b.p >= 0) return 1;
    return a.i - b.i;
  });
  return tagged.map(({ it, p }) => ({ ...it, pinned: p >= 0 }));
}
