/**
 * evidenceRefs.ts - Enlaza las secciones de la portada con su celda de la
 * tabla de pruebas (E-nn). Si una entrada ya es una celda, la seccion
 * muestra su E-nn como enlace a #e-nn; si no lo es, no se inventa numero.
 * Solo lee `evidence` (config.ts); no lo modifica.
 */
import { evidence, type Evidence } from '../config';
import { evidenceAnchor } from '../scripts/evidence';

export interface EvidenceRef {
  id: string;
  href: string;
}

function toRef(e: Evidence | undefined): EvidenceRef | null {
  return e ? { id: e.id, href: `#${evidenceAnchor(e.id)}` } : null;
}

/** Puesto (experience.ts): misma empresa y mismo nombre de puesto en ES. */
export function experienceRef(
  roleEs: string,
  company: string,
  list: readonly Evidence[] = evidence,
): EvidenceRef | null {
  return toRef(
    list.find((e) => e.family === 'experience' && e.issuer === company && e.name?.es === roleEs),
  );
}

/** Herramienta (skills.ts): etiqueta exacta del elemento. */
export function toolRef(label: string, list: readonly Evidence[] = evidence): EvidenceRef | null {
  return toRef(list.find((e) => e.family === 'tool' && e.label === label));
}
