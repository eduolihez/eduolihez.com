/**
 * Agrupa puestos consecutivos de una misma empresa para mostrarlos como una
 * progresion (ascenso). La lista va del puesto mas reciente al mas antiguo.
 */
import type { Experience } from '../data/experience';
import type { Lang } from '../i18n/ui';

export interface CompanyGroup {
  company: string;
  roles: Experience[];
}

export function groupByCompany(list: Experience[]): CompanyGroup[] {
  const groups: CompanyGroup[] = [];
  for (const exp of list) {
    const last = groups[groups.length - 1];
    if (last?.company === exp.company) last.roles.push(exp);
    else groups.push({ company: exp.company, roles: [exp] });
  }
  return groups;
}

/** Periodo total: inicio del puesto mas antiguo - fin del mas reciente. */
export function groupPeriod(roles: Experience[], lang: Lang): string {
  const [start] = roles[roles.length - 1].period[lang].split(' - ');
  const [latestStart, end = latestStart] = roles[0].period[lang].split(' - ');
  return `${start} - ${end}`;
}
