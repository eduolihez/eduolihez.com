/**
 * Mapas de traduccion de articulos: ES -> CA y ES -> EN (el mismo contenido).
 * ---------------------------------------------------------------------------
 * Los articulos viven en MySQL y cada idioma tiene sus propias filas con su
 * propio slug, asi que nada en la base de datos dice que dos filas son el
 * mismo articulo. Este mapa lo declara, y de el salen los hreflang de los
 * articulos (sin hreflang, Google puede tomar la version catalana por una
 * copia de la castellana en vez de por su traduccion).
 *
 * Las filas se crean en database/schema.sql (bloque "Blog: SEO local y
 * catalan"). Si cambias un slug alli, cambialo aqui: postTranslations.test.ts
 * vigila que la relacion siga siendo 1 a 1.
 */
import type { Lang } from '../i18n/ui';

export const POST_TRANSLATIONS_CA: Readonly<Record<string, string>> = {
  'nis2-en-espana-estado-octubre-2026': 'nis2-a-espanya-estat-octubre-2026',
  'joiner-mover-leaver-cuentas-huerfanas': 'joiner-mover-leaver-comptes-orfes',
  'acceso-condicional-microsoft-365-politicas-base': 'acces-condicional-microsoft-365-politiques-base',
  'business-email-compromise-senales-en-microsoft-365': 'business-email-compromise-senyals-a-microsoft-365',
  'secretos-en-repositorios-como-se-filtran-y-como-evitarlo': 'secrets-en-repositoris-com-es-filtren-i-com-evitar-ho',
  'errores-de-configuracion-cloud-mas-comunes': 'errors-de-configuracio-al-cloud-mes-repetits',
  'xdr-vs-siem-vs-edr-diferencias-en-un-soc': 'xdr-siem-i-edr-diferencies-en-un-soc',
  'minimo-privilegio-en-microsoft-entra-id': 'minim-privilegi-a-microsoft-entra-id',
  'spf-dkim-dmarc-de-p-none-a-p-reject': 'spf-dkim-i-dmarc-de-p-none-a-p-reject',
  'mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta': 'mfa-resistent-al-phishing-per-que-sms-ja-no-basta',
  'el-desacuerdo-entre-clasificadores-pierde-contra-algo-mas-simple': 'el-desacord-entre-classificadors-perd-contra-alguna-cosa-mes-simple',
  'lo-que-da-tiempo-a-aprender-en-24-horas-de-hackathon': 'el-que-dona-temps-a-aprendre-en-24-hores-de-hackathon',
  'revocar-un-token-sin-derribar-la-sesion-entera': 'revocar-un-token-sense-enderrocar-la-sessio-sencera',
  'blue-team-hub-por-que-quite-el-cristal-esmerilado': 'blue-team-hub-per-que-vaig-treure-el-vidre-esmerilat',
  'vigilar-el-catalogo-kev-de-cisa-sin-servidor': 'vigilar-el-cataleg-kev-de-cisa-sense-servidor',
  'active-directory-los-primeros-diez-cambios-en-cualquier-dominio-nuevo': 'active-directory-els-deu-primers-canvis-en-qualsevol-domini-nou',
  'de-soporte-tecnico-a-soc-lo-que-cambio-no-fue-el-puesto': 'de-suport-tecnic-a-soc-el-que-va-canviar-no-va-ser-el-lloc',
  'hardening-fortigate-antes-de-dar-un-despliegue-por-bueno': 'hardening-de-fortigate-abans-de-donar-un-desplegament-per-bo',
  'priorizar-cves-sin-fiarse-solo-del-cvss': 'prioritzar-cve-sense-refiar-se-nomes-del-cvss',
  'automatizar-el-informe-semanal-del-soc-con-python': 'automatitzar-informe-setmanal-del-soc-amb-python',
  'clasificar-phishing-en-el-navegador-sin-mandar-la-url': 'classificar-phishing-al-navegador-sense-enviar-la-url',
  'triaje-de-alertas-en-un-soc-en-que-orden-mirar': 'triatge-alertes-en-un-soc-en-quin-ordre-mirar',
  'comprobar-si-una-contrasena-esta-filtrada-sin-enviarsela-a-nadie': 'comprovar-si-una-contrasenya-esta-filtrada-sense-enviar-la-a-ningu',
  'que-hace-un-analista-soc-un-dia-de-trabajo-real': 'que-fa-un-analista-soc-un-dia-de-feina-real',
  'ciberseguridad-para-pymes-en-barcelona-diez-medidas': 'ciberseguretat-per-a-pimes-a-barcelona-i-badalona-deu-mesures',
  'he-hecho-clic-en-un-phishing-que-hacer-ahora': 'he-fet-clic-a-un-phishing-que-fer-ara-mateix',
  'ransomware-que-hacer-en-las-primeras-24-horas': 'ransomware-que-fer-en-les-primeres-24-hores',
  'certificaciones-para-empezar-como-analista-soc': 'certificacions-per-comencar-com-a-analista-soc-quines-valen-la-pena',
  'auditar-permisos-de-microsoft-365-en-una-tarde': 'auditar-els-permisos-de-microsoft-365-en-una-tarda',
  'ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano': 'ia-al-soc-que-automatitza-avui-i-que-continua-sent-huma',
  'eventos-de-windows-para-triaje-soc-4624-4625-4688': 'esdeveniments-de-windows-per-al-triatge-soc-4624-4625-4688',
  'kql-para-analistas-soc-consultas-base-defender': 'kql-per-a-analistes-soc-consultes-base-a-defender',
  'ciberataque-o-ciberestafa-en-badalona-a-quien-llamar-y-que-hacer': 'ciberatac-o-ciberestafa-a-badalona-a-qui-trucar-i-que-fer',
};

/**
 * Mapa articulo ES -> articulo EN. Misma fuente de verdad que el de CA: la
 * clave es siempre el slug espanol, el articulo "ancla" del grupo. Solo hay
 * 11 articulos en ingles (posts.en.json); el resto no tiene version EN y no
 * declara hreflang a ella.
 */
export const POST_TRANSLATIONS_EN: Readonly<Record<string, string>> = {
  'ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano': 'ai-in-the-soc-what-it-automates-today-and-what-stays-human',
  'eventos-de-windows-para-triaje-soc-4624-4625-4688': 'windows-events-for-soc-triage-4624-4625-4688',
  'kql-para-analistas-soc-consultas-base-defender': 'kql-for-soc-analysts-base-queries-in-defender',
  'active-directory-los-primeros-diez-cambios-en-cualquier-dominio-nuevo': 'active-directory-first-ten-changes-on-any-new-domain',
  'comprobar-si-una-contrasena-esta-filtrada-sin-enviarsela-a-nadie': 'check-if-a-password-leaked-without-sending-it-to-anyone',
  'xdr-vs-siem-vs-edr-diferencias-en-un-soc': 'xdr-vs-siem-vs-edr-differences-in-a-soc',
  'mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta': 'phishing-resistant-mfa-why-sms-is-no-longer-enough',
  'que-hace-un-analista-soc-un-dia-de-trabajo-real': 'what-does-a-soc-analyst-do-a-real-workday',
  'he-hecho-clic-en-un-phishing-que-hacer-ahora': 'clicked-a-phishing-link-what-to-do-now',
  'ciberseguridad-para-pymes-en-barcelona-diez-medidas': 'cybersecurity-for-small-businesses-in-barcelona-ten-measures',
  'ciberataque-o-ciberestafa-en-badalona-a-quien-llamar-y-que-hacer': 'cyberattack-or-online-scam-in-badalona-who-to-call-and-what-to-do',
};

const ES_BY_CA: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(POST_TRANSLATIONS_CA).map(([es, ca]) => [ca, es]),
);

const ES_BY_EN: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(POST_TRANSLATIONS_EN).map(([es, en]) => [en, es]),
);

export function enSlugFor(esSlug: string): string | undefined {
  return POST_TRANSLATIONS_EN[esSlug];
}

export function caSlugFor(esSlug: string): string | undefined {
  return POST_TRANSLATIONS_CA[esSlug];
}

export function esSlugFor(caSlug: string): string | undefined {
  return ES_BY_CA[caSlug];
}

export type PostLang = 'es' | 'ca' | 'en';

/**
 * Slugs de un articulo en cada idioma (solo los PUBLICADOS en este build),
 * o undefined si no tiene ninguna traduccion publicada. La version espanola
 * es el ancla, pero tambien se exige que este publicada. `published` son los
 * slugs que la API devuelve de verdad por idioma: si el mapa dice que existe
 * una version pero todavia no se ha importado a la base de datos, no se
 * anuncia (un hreflang a una pagina que no existe es peor que no ponerlo).
 */
export function postGroup(
  lang: PostLang,
  slug: string,
  published: { es: ReadonlySet<string>; ca?: ReadonlySet<string>; en?: ReadonlySet<string> },
): Partial<Record<PostLang, string>> | undefined {
  const es = lang === 'es' ? slug : lang === 'ca' ? esSlugFor(slug) : ES_BY_EN[slug];
  if (!es || !published.es.has(es)) return undefined;
  const ca = caSlugFor(es);
  const en = enSlugFor(es);
  const group: Partial<Record<PostLang, string>> = { es };
  if (ca && published.ca?.has(ca)) group.ca = ca;
  if (en && published.en?.has(en)) group.en = en;
  return Object.keys(group).length > 1 ? group : undefined;
}

const POST_PREFIX: Record<PostLang, string> = { es: '/blog/post/', ca: '/ca/blog/post/', en: '/en/blog/post/' };

/**
 * Alternos hreflang de un articulo, o undefined si no tiene traduccion
 * publicada. Es RECIPROCO: las paginas ES, CA y EN de un mismo articulo
 * obtienen exactamente el mismo conjunto (cada una se lista a si misma y a
 * las demas), porque todas pasan por postGroup con los mismos publicados.
 */
export function postAlternates(
  lang: PostLang,
  slug: string,
  publishedCa: ReadonlySet<string>,
  publishedEn: ReadonlySet<string> = new Set(),
  // Por defecto, todos los slugs ES del mapa; las paginas pasan los publicados de verdad.
  publishedEs: ReadonlySet<string> = new Set(Object.keys(POST_TRANSLATIONS_CA)),
): Partial<Record<Lang, string>> | undefined {
  const group = postGroup(lang, slug, { es: publishedEs, ca: publishedCa, en: publishedEn });
  if (!group) return undefined;
  const out: Partial<Record<Lang, string>> = {};
  for (const l of ['es', 'ca', 'en'] as const) {
    if (group[l]) out[l] = `${POST_PREFIX[l]}${group[l]}/`;
  }
  return out;
}
