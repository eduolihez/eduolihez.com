/**
 * Agrupa puestos consecutivos de una misma empresa para mostrarlos como una
 * progresion. La lista va del puesto mas reciente al mas antiguo.
 */
import type { Experience } from '../data/experience';
import type { Lang } from '../i18n/ui';
import { pick } from '../i18n/utils';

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
  const latest = roles[0];
  const oldest = roles[roles.length - 1];
  if (!latest || !oldest) return '';
  const [start] = pick(oldest.period, lang).split(' - ');
  const [latestStart, end = latestStart] = pick(latest.period, lang).split(' - ');
  return `${start} - ${end}`;
}
