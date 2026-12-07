/**
 * casesPage.ts - Textos del indice de casos (ES/EN/CA) y grupos por tipo,
 * construidos solo con datos reales de config.ts (`cases`).
 */
import { CASE_KINDS, CASES_PATHS, cases, type Case, type CaseKind, type CaseSource } from '../config';
import type { Lang } from '../i18n/ui';
import { pick } from '../i18n/utils';

export interface CaseRow {
  id: string;
  kind: CaseKind;
  title: string;
  scope: string;
  result: string;
  year: string;
  issuer: string;
  sources: { label: string; href: string; kind: CaseSource['kind'] }[];
}

export interface CaseGroup {
  kind: CaseKind;
  heading: string;
  rows: CaseRow[];
}

/** Caso insignia (el de la Fig. 1): primero en la portada y siempre abierto. */
export const FLAGSHIP_CASE = 'phishing-triage';

/** Orden de los grupos en la pagina. */
export const caseGroupOrder: readonly CaseKind[] = ['experience', 'project', 'award', 'certification'];

/** Mas reciente primero; sin ano al final. Estable dentro del mismo ano. */
function yearOf(c: Case): number {
  const m = String(c.year ?? '').match(/\d{4}(?!.*\d{4})/);
  return m ? Number(m[0]) : 0;
}

export function caseRow(c: Case, lang: Lang): CaseRow {
  return {
    id: c.id,
    kind: c.kind,
    title: pick(c.title, lang),
    scope: pick(c.scope, lang),
    result: pick(c.result, lang),
    year: c.year === undefined ? '' : String(c.year),
    issuer: c.issuer ?? '',
    sources: c.sources.map((s) => ({ label: pick(s.label, lang), href: s.href, kind: s.kind })),
  };
}

/** Casos agrupados por tipo (sin grupos vacios), cada grupo del mas reciente al mas antiguo. */
export function caseGroups(lang: Lang, list: readonly Case[] = cases): CaseGroup[] {
  return caseGroupOrder
    .map((kind) => ({
      kind,
      heading: casesCopy[lang].kinds[kind],
      rows: list
        .filter((c) => c.kind === kind)
        .map((c, i) => ({ c, i }))
        .sort((a, b) => yearOf(b.c) - yearOf(a.c) || a.i - b.i)
        .map(({ c }) => caseRow(c, lang)),
    }))
    .filter((g) => g.rows.length > 0);
}

interface CasesCopy {
  title: string;
  description: string;
  h1: string;
  lede: string;
  kinds: Record<CaseKind, string>;
  scope: string;
  result: string;
  sources: string;
  back: string;
  crumb: string;
}

export const casesCopy: Record<Lang, CasesCopy> = {
  es: {
    title: 'Casos | Eduardo Olivares',
    description:
      'Casos de Eduardo Olivares: puestos, proyectos, premios y certificaciones, cada uno con su resultado y una fuente verificable.',
    h1: 'Casos',
    lede: 'Cada caso explica qué cubre y qué salió, y enlaza la fuente para comprobarlo.',
    kinds: { experience: 'Experiencia', project: 'Proyectos', award: 'Premios', certification: 'Certificaciones' },
    scope: 'Alcance',
    result: 'Resultado',
    sources: 'Fuentes',
    back: 'Volver al inicio',
    crumb: 'Casos',
  },
  en: {
    title: 'Cases | Eduardo Olivares',
    description:
      'Cases by Eduardo Olivares: roles, projects, awards and certifications, each with its result and a verifiable source.',
    h1: 'Cases',
    lede: 'Each case says what it covers and what came out of it, and links the source.',
    kinds: { experience: 'Experience', project: 'Projects', award: 'Awards', certification: 'Certifications' },
    scope: 'Scope',
    result: 'Result',
    sources: 'Sources',
    back: 'Back to home',
    crumb: 'Cases',
  },
  ca: {
    title: 'Casos | Eduardo Olivares',
    description:
      "Casos d'Eduardo Olivares: llocs de feina, projectes, premis i certificacions, cadascun amb el resultat i una font verificable.",
    h1: 'Casos',
    lede: "Cada cas explica què abasta i quin resultat va donar, i enllaça la font per comprovar-ho.",
    kinds: { experience: 'Experiència', project: 'Projectes', award: 'Premis', certification: 'Certificacions' },
    scope: 'Abast',
    result: 'Resultat',
    sources: 'Fonts',
    back: "Tornar a l'inici",
    crumb: 'Casos',
  },
};

export const casesPaths: Record<Lang, string> = CASES_PATHS;
export { CASE_KINDS };
