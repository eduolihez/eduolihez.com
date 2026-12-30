/**
 * Articulos relacionados, calculados en build: cuantas mas etiquetas en comun, y mas raras, antes;
 * a igualdad el mas reciente. Siempre devuelve hasta `max` (si hay otros
 * articulos), para que ningun post quede sin enlaces salientes.
 */
export interface RelatedCandidate {
  slug: string;
  tags: string[];
  published_at: string;
}

/** "Detección" y "deteccion", o "Active Directory" y "active-directory", son la misma etiqueta. */
const norm = (tag: string) =>
  tag.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, '-');

const tagSet = (p: RelatedCandidate) => new Set((p.tags ?? []).map(norm));

export function relatedPosts<T extends RelatedCandidate>(current: T, all: T[], max = 3): T[] {
  const mine = tagSet(current);
  const others = all.filter((p) => p.slug !== current.slug).map((p) => ({ p, tags: tagSet(p) }));

  // Cuantos artículos llevan cada etiqueta: compartir "kerberos" dice más que compartir "soc".
  const uses = new Map<string, number>();
  for (const { tags } of others) for (const t of tags) uses.set(t, (uses.get(t) ?? 0) + 1);

  return others
    .map(({ p, tags }) => ({ p, score: [...mine].reduce((sum, t) => sum + (tags.has(t) ? 1 / uses.get(t)! : 0), 0) }))
    .sort((a, b) => b.score - a.score || (a.p.published_at < b.p.published_at ? 1 : -1))
    .slice(0, max)
    .map((x) => x.p);
}
