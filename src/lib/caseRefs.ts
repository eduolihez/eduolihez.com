/**
 * caseRefs.ts - Enlaza las secciones de la portada con su caso. Si una entrada
 * (puesto, repo, credencial) ya es un caso, la seccion enlaza a su ficha; si no,
 * devuelve null y no se inventa nada. Solo lee `cases` (config.ts).
 */
import { caseHref, cases, type Case } from '../config';
import type { Lang } from '../i18n/ui';
import { pick } from '../i18n/utils';

export interface CaseRef {
  id: string;
  href: string;
  title: string;
}

function toRef(c: Case | undefined, lang: Lang): CaseRef | null {
  return c ? { id: c.id, href: caseHref(c.id, lang), title: pick(c.title, lang) } : null;
}

/** Puesto (experience.ts): misma empresa y mismo nombre de puesto en ES. */
export function experienceCaseRef(
  roleEs: string,
  company: string,
  lang: Lang,
  list: readonly Case[] = cases,
): CaseRef | null {
  return toRef(
    list.find((c) => c.kind === 'experience' && c.issuer === company && c.title.es === `${roleEs} · ${company}`),
    lang,
  );
}

/** Proyecto, premio o certificacion: el caso que cita esa URL (repo o credencial) como fuente. */
export function caseRefBySource(href: string, lang: Lang, list: readonly Case[] = cases): CaseRef | null {
  return toRef(
    list.find((c) => c.kind !== 'experience' && c.sources.some((s) => s.href === href)),
    lang,
  );
}
