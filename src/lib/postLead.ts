/**
 * Entradilla de los articulos. Muchos resumenes del snapshot son el arranque
 * del propio texto recortado a unos 200 caracteres: salian cortados con «…» y
 * se leian dos veces seguidas.
 */

import { stripTags } from './stripTags';

/** Quita la frase a medias del final de un resumen recortado («…» o «...»). */
export function tidySummary(summary: string): string {
  const s = summary.trim();
  if (!/(…|\.\.\.)$/.test(s)) return s;
  const body = s.replace(/[\s.…]+$/, '');
  // Ultimo fin de frase seguido de espacio: lo que viene detras esta a medias.
  const ends = [...body.matchAll(/[.!?](?=\s)/g)];
  const cut = ends.length ? ends[ends.length - 1].index + 1 : 0;
  return cut >= 60 ? body.slice(0, cut) : s;
}

const plain = (html: string) =>
  stripTags(html)
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** ¿El primer parrafo del cuerpo empieza igual que la entradilla? */
export function leadRepeatsBody(summary: string, html: string): boolean {
  const lead = plain(summary).slice(0, 60);
  const first = /<p\b[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1];
  return lead.length >= 30 && !!first && plain(first).startsWith(lead);
}
