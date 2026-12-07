import type { Lang } from '../i18n/ui';

/**
 * Fechas de ProfilePage en ISO 8601 completo (fecha + hora + zona).
 * Google Search Console marca "Invalid datetime value" si solo llevan la fecha
 * (2026-11-14), asi que dateCreated se fija con su zona horaria y dateModified
 * sale del instante del build en UTC.
 */
export function profileDates(now: Date = new Date()): { dateCreated: string; dateModified: string } {
  return {
    // Primer commit del repositorio (verano: CEST, +02:00).
    dateCreated: '2026-07-25T00:00:00+02:00',
    dateModified: now.toISOString(),
  };
}

/**
 * Decide si una pagina lleva el nodo ProfilePage en su JSON-LD.
 *
 * Google reserva ProfilePage para paginas cuyo tema principal es una persona.
 * Por defecto solo las portadas (es/en/ca); cualquier otra pagina (posts,
 * proyectos, "sobre esta web") no debe declararlo. Una pagina de perfil
 * concreta, como la de analista SOC, lo activa con `profile: true`.
 */
export function shouldEmitProfilePage(
  profile: boolean | undefined,
  path: string,
  homePath: string,
): boolean {
  return profile ?? path === homePath;
}

/**
 * jobTitle del JSON-LD por idioma: corto y en el idioma de la pagina, igual que
 * el H1 de la pagina SOC ("Analista SOC en Barcelona..."). Las especialidades
 * (Cloud Security, IAM, correo, IA) van en knowsAbout, no en el puesto.
 */
export const jobTitleByLang = { es: 'Analista SOC', ca: 'Analista SOC', en: 'SOC Analyst' } satisfies Record<Lang, string>;

/**
 * knowsAbout del Person completo: temas + habilidades sin repetidos (antes
 * 'Cloud Security' salia dos veces). Los temas de SITE.knowsAbout recogen lo que
 * el jobTitle largo nombraba (Cybersecurity, Microsoft 365...), que el JSON-LD ya
 * no usa.
 */
export function buildKnowsAbout(...lists: string[][]): string[] {
  return [...new Set(lists.flat())];
}

/** Referencia minima a la persona: lo que Google necesita sin resolver el @id. */
export interface PersonRef {
  '@type': 'Person';
  '@id': string;
  name: string;
  url: string;
}

/**
 * Referencia a la persona para author/publisher/about/mainEntity. Google solo
 * resuelve @id dentro del mismo documento, asi que no basta con `{ '@id' }`:
 * lleva tipo, nombre y URL para que el nodo se entienda por si solo.
 */
export function personRef(id: string, name: string, url: string): PersonRef {
  return { '@type': 'Person', '@id': id, name, url };
}

/**
 * Nodo Person reducido para paginas que no son de perfil (posts, indices,
 * apps, proyectos, legales, errores). El Person completo (direccion, Place,
 * credenciales, trayectoria...) solo va donde hay ProfilePage; repetirlo en
 * cada post pesaba ~13 KB y mezclaba datos que no son el tema de la pagina.
 * Mismo @id que el completo, asi que es la misma entidad.
 */
export function buildLightPerson(p: {
  id: string;
  name: string;
  url: string;
  image: string;
  sameAs: string[];
  jobTitle: string;
}): PersonRef & { image: string; sameAs: string[]; jobTitle: string } {
  return {
    ...personRef(p.id, p.name, p.url),
    image: p.image,
    sameAs: p.sameAs,
    jobTitle: p.jobTitle,
  };
}

/**
 * Nodo FAQPage de JSON-LD a partir de preguntas ya resueltas a un idioma.
 * Devuelve null si no hay preguntas (un FAQPage vacio es invalido).
 */
export function buildFaqPage(
  canonical: string,
  siteId: string,
  lang: string,
  items: { q: string; a: string }[],
): Record<string, unknown> | null {
  if (items.length === 0) return null;
  return {
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    inLanguage: lang,
    isPartOf: { '@id': siteId },
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: i.a },
    })),
  };
}

const FAQ_HEADING = /<h2[^>]*>\s*(preguntas frecuentes|preguntes freq[uü]ents|frequently asked questions|faq)\s*<\/h2>/i;

function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&') // el ultimo: si no, &amp;lt; acabaria como < (doble decodificacion)
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Saca las preguntas del bloque "Preguntas frecuentes" de un articulo (HTML
 * del cuerpo): tras ese <h2>, cada <h3> es una pregunta y los parrafos/listas
 * hasta el siguiente <h3>/<h2> son su respuesta. Solo devuelve pares completos,
 * es decir, lo que el lector ve en la pagina.
 */
export function extractFaqFromHtml(html: string): { q: string; a: string }[] {
  const m = FAQ_HEADING.exec(html);
  if (!m) return [];
  let rest = html.slice(m.index + m[0].length);
  const nextH2 = rest.search(/<h2[\s>]/i);
  if (nextH2 >= 0) rest = rest.slice(0, nextH2);
  const out: { q: string; a: string }[] = [];
  const parts = rest.split(/<h3[^>]*>/i).slice(1);
  for (const part of parts) {
    const end = part.search(/<\/h3>/i);
    if (end < 0) continue;
    const q = plainText(part.slice(0, end));
    const a = plainText(part.slice(end + 5));
    if (q && a) out.push({ q, a });
  }
  return out;
}

/**
 * Nodo Blog de JSON-LD para el indice de articulos: lista los posts que el
 * HTML ya muestra (blogPost) con su URL canonica. Devuelve null sin posts, ya
 * que un Blog vacio no aporta nada.
 */
export function buildBlogNode(
  canonical: string,
  siteId: string,
  person: PersonRef,
  lang: string,
  name: string,
  description: string,
  posts: { headline: string; url: string; datePublished: string }[],
): Record<string, unknown> | null {
  if (posts.length === 0) return null;
  return {
    '@type': 'Blog',
    '@id': `${canonical}#blog`,
    name,
    description,
    url: canonical,
    inLanguage: lang,
    isPartOf: { '@id': siteId },
    author: person,
    publisher: person,
    blogPost: posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.headline,
      url: p.url,
      datePublished: p.datePublished,
      author: person,
    })),
  };
}

/** Nodo Person de la pagina: completo en paginas de perfil, ligero en el resto. */
export function pickPersonNode<F, L>(isProfile: boolean, full: F, light: L): F | L {
  return isProfile ? full : light;
}
