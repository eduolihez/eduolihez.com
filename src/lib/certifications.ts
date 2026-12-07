/**
 * certifications.ts - Trae las certificaciones desde /api/certifications.php
 * EN BUILD TIME (snapshot public/data/certifications.json). <Certifications />
 * pinta con ellas la tira y el listado completo en el HTML estatico, sin JS.
 * Fallo en build = array vacio, nunca build roto.
 */
import type { Lang } from '../i18n/ui';

export interface CertificationSummary {
  name?: string;
  issuer?: string;
  category?: string;
  credential_url?: string;
  logo_url?: string;
  issue_date?: string;
}

const certFile = import.meta.glob<CertificationSummary[]>('../../public/data/certifications.json', {
  eager: true,
  import: 'default',
});

/** Mismas certificaciones en los tres idiomas: un solo JSON (/data/certifications.json). */
export async function fetchCertificationSummaries(_lang: Lang): Promise<CertificationSummary[]> {
  return certFile['../../public/data/certifications.json'] ?? [];
}

/** Convierte la URL remota de un logo en la de su version optimizada. */
export type LogoOptimizer = (url: string) => Promise<string>;

/**
 * Las insignias de Credly son PNG de hasta 200 KB que se pintan a 64 px. En el
 * build se puede generar una version WebP pequena de cada una (getImage de
 * astro:assets) con este mapa original -> optimizada. La tira actual no pinta
 * logos, asi que hoy no lo usa ningun componente. Un logo que falla se queda
 * sin entrada (se sigue sirviendo el original): nunca rompe el build.
 */
export async function buildLogoMap(
  certs: CertificationSummary[],
  optimize: LogoOptimizer,
): Promise<Record<string, string>> {
  const urls = [...new Set(certs.map((c) => c.logo_url ?? ''))].filter((url) => /^https:\/\//i.test(url));
  const entries = await Promise.all(
    urls.map(async (url) => {
      try {
        return [url, await optimize(url)] as const;
      } catch {
        return null;
      }
    }),
  );
  return Object.fromEntries(entries.filter((e): e is readonly [string, string] => e !== null));
}
