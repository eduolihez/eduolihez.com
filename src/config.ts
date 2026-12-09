/**
 * Configuracion central del sitio.
 * ---------------------------------------------------------------------------
 * Edita aqui tus datos personales, enlaces y la URL del backend PHP.
 * Es el UNICO sitio donde deberias tocar estos valores.
 */
import certificationsData from '../public/data/certifications.json';
import projectsData from '../public/data/projects.es.json';
import projectsEn from '../public/data/projects.en.json';
import projectsCa from '../public/data/projects.ca.json';
import postsEs from './data/snapshot/posts.es.json';
import { experiences } from './data/experience';
import { pick, type Localized } from './i18n/utils';
import type { Lang } from './i18n/ui';

export const SITE = {
  // Dominio de produccion (tambien configurado en astro.config.mjs -> site).
  domain: 'https://eduolihez.com',

  // Nombre y titulares.
  name: 'Eduardo Olivares Hernández',
  shortName: 'Edu Olivares',
  // Version corta del titular de LinkedIn (SOC como trabajo de hoy, Cloud
  // Security e IAM como foco, y gobernanza y automatizacion con IA). El de
  // LinkedIn anade Microsoft Defender y TrendAI Vision One. Si cambia el foco
  // en un sitio, cambialo en el otro (Google cruza ambos perfiles via sameAs). El JSON-LD ya NO usa este texto:
  // lleva el jobTitle corto por idioma (jobTitleByLang en seo-graph.ts) y
  // "Cybersecurity Analyst" sale de los datos estructurados via knowsAbout.
  jobTitle:
    'SOC Analyst focused on Cloud Security · IAM · AI governance & automation',

  /**
   * Ubicacion. Alimenta el SEO local (que te encuentren buscando
   * "analista SOC Badalona" o "ciberseguridad Barcelona"), los datos
   * estructurados de Google y las etiquetas geo.
   */
  location: {
    city: 'Badalona',
    region: 'Barcelona',
    regionCode: 'ES-CT', // Cataluña (ISO 3166-2)
    country: 'ES',
    countryName: 'España',
    postalCode: '08911',
    // Coordenadas aproximadas de Badalona (centro). No es tu direccion:
    // solo situa el municipio para las busquedas locales.
    lat: 41.4500,
    lon: 2.2474,
    // Zonas donde trabajas o te desplazas (Google las usa para el SEO local).
    areaServed: [
      'Badalona',
      'Barcelona',
      'Área Metropolitana de Barcelona',
      'Cataluña',
      'España',
      'Remoto / Teletrabajo',
    ],
  },

  /** Empresa actual (para el dato estructurado worksFor). */
  worksFor: {
    name: 'Dagram',
    url: '',
  },

  /**
   * Temas en los que eres experto. Google (knowsAbout) y las IAs lo usan
   * para saber sobre que te pueden citar. Manten la lista concreta.
   */
  knowsAbout: [
    'Cybersecurity',
    'Cloud Security',
    'Microsoft 365',
    'Gestión de identidades y accesos (IAM)',
    'Seguridad del correo y la colaboración (Email & Collaboration Security)',
    'Security Operations Center (SOC)',
    'Blue Team',
    'Detección de amenazas',
    'Respuesta a incidentes',
    'SIEM y XDR',
    'Trend Micro Vision One',
    'Fortinet FortiGate y FortiAnalyzer',
    'Simulación de phishing y concienciación en seguridad (SAT)',
    'Threat Intelligence',
    'Seguridad de la IA (AI Security)',
    'Gobernanza de la IA',
    'Automatización con IA',
    'Red teaming de chatbots LLM',
    'OWASP Top 10 para aplicaciones LLM',
    'MITRE ATLAS y NIST AI RMF',
    'Pentesting y OWASP',
    'Automatización de seguridad con Python',
    'Inteligencia artificial aplicada a ciberseguridad',
    'Active Directory y Windows Server',
  ],

  /** Idiomas que hablas (codigo BCP-47 + nivel legible). */
  languages: [
    { code: 'es', name: 'Español', level: 'Nativo' },
    { code: 'ca', name: 'Catalán', level: 'Nativo' },
    { code: 'en', name: 'Inglés', level: 'B2 (profesional)' },
  ],

  /** Formacion reglada (LinkedIn). Alimenta alumniOf en Schema.org y /llms.txt. */
  education: [
    {
      school: 'Col·legi Cultural',
      degree: 'Técnico Superior en Administración de Sistemas Informáticos en Red (itinerario Ciberseguridad)',
      period: '2025 - 2027',
    },
    {
      school: 'Col·legi Cultural',
      degree: 'Técnico en Sistemas Microinformáticos y Redes',
      period: '2023 - 2025',
    },
  ],

  /**
   * Certificaciones DESTACADAS.
   *
   * El listado completo y verificable vive en la base de datos y se pinta en
   * /#certificaciones. Estas son las de mas peso, y estan aqui porque las
   * necesitan dos consumidores que no pueden leer la base de datos al compilar:
   * el bloque hasCredential de Schema.org y el resumen de /llms.txt.
   *
   * Manten la lista CORTA. Su valor es decir "esto es lo importante"; si crece
   * hasta replicar la tabla entera, deja de responder a esa pregunta.
   */
  // Las tres primeras son las que respaldan el foco Cloud Security & IAM;
  // van delante a proposito (es el orden en que las leen Schema.org y llms.txt).
  // `year` es opcional: solo se pone cuando se conoce con certeza (no se inventa).
  credentials: [
    { name: 'TrendAI Vision One Cloud Security Foundation', issuer: 'TrendAI', year: '2026' },
    { name: 'TrendAI Vision One Identity Security Foundation', issuer: 'TrendAI', year: '2026' },
    {
      name: 'TrendAI Vision One Email & Collaboration Security Foundation',
      issuer: 'TrendAI',
      year: '2026',
    },
    {
      name: 'TrendAI Vision One Security Operations (SecOps) Foundation',
      issuer: 'TrendAI',
      year: '2026',
    },
    {
      name: 'TrendAI Vision One Platform — Advanced',
      issuer: 'TrendAI',
      year: '2026',
    },
    { name: 'TrendAI Vision One AI Security Foundation', issuer: 'TrendAI' },
    { name: 'TrendAI Vision One Threat Intelligence Foundation', issuer: 'TrendAI' },
    { name: 'Fortinet NSE 3 Certified in Cybersecurity', issuer: 'Fortinet', year: '2026' },
    { name: 'Fortinet Certified Associate Cybersecurity', issuer: 'Fortinet' },
    { name: 'Fortinet FortiGate 7.6 Operator', issuer: 'Fortinet', year: '2026' },
    { name: 'Microsoft Certified: Azure AI Fundamentals', issuer: 'Microsoft', year: '2026' },
    { name: 'IT Specialist - Python', issuer: 'Certiport' },
    { name: 'First Certificate in English (B2)', issuer: 'Cambridge English', year: '2025' },
  ] as { name: string; issuer: string; year?: string }[],

  /** Reconocimientos. Alimentan la propiedad `award` de Schema.org. */
  awards: [
    {
      name: 'Ganador de la 8a Hackathon TecnoCampus',
      year: '2025',
      description:
        'Primer premio con Dewi, un prototipo web para monitorizar el consumo de agua en tiempo real.',
    },
  ],

  // CV en PDF, uno por idioma (en /public/cv). El boton del hero baja el del
  // idioma de la pagina; el selector de src/components/CvModal.astro ofrece los tres.
  cv: {
    es: '/cv/eduardo-olivares-cv-es.pdf',
    en: '/cv/eduardo-olivares-cv-en.pdf',
    ca: '/cv/eduardo-olivares-cv-ca.pdf',
  },
  // Foto de perfil (en /public, se sirve desde la raiz).
  avatar: '/img/eduardo.webp',
  // Miniatura 144x144 (2x de los 72 px del hero) para las vistas pequenas:
  // la de 800 px pesa 30 KB y queda solo para Schema.org y redes.
  avatarThumb: '/img/eduardo-144.webp',
  // Portada para redes (1200x630). Las paginas usan la tarjeta generada en el
  // build por idioma (/og/<lang>.png, ver src/pages/og/[lang].png.ts), con
  // nombre, puesto y ubicacion. Este placeholder sin texto (`npm run icons`)
  // queda solo como respaldo.
  ogImage: '/img/og-cover.png',

  // Tarjeta de contacto descargable (vCard). Se genera en /public.
  vcard: '/eduardo-olivares.vcf',

  // Enlaces sociales.
  social: {
    linkedin: 'https://www.linkedin.com/in/eduolihez/',
    github: 'https://github.com/eduolihez',
    email: 'hola@eduolihez.com',
  },

  // Repositorio de ESTA web (distinto del perfil de github.eduolihez de
  // arriba). Enlazado desde la cabecera: la web es la demostracion, el
  // repositorio es la prueba (ver PRODUCT.md, seccion Positioning).
  githubRepo: 'https://github.com/eduolihez/eduolihez.com',

  /**
   * Base del backend PHP en CDMON.
   * - En LOCAL (npm run dev) no hay PHP, asi que las llamadas fallaran de forma
   *   controlada (las secciones muestran su mensaje de error). Es normal.
   * - En PRODUCCION las rutas /api/*.php estaran junto al sitio, por eso
   *   dejamos la base vacia => se usan rutas relativas ("/api/projects.php").
   *
   * Si algun dia sirves el backend desde otro subdominio, pon aqui la URL
   * completa, p.ej. 'https://api.eduolihez.com'.
   */
  apiBase: '',

  // Endpoint de respaldo Formspree (red de seguridad del formulario).
  formspree: 'https://formspree.io/f/mnnebybn',

  // Cloudflare Turnstile (captcha invisible del formulario). OPCIONAL.
  // Deja '' para desactivarlo. Si lo activas, pon aqui la CLAVE PUBLICA y la
  // secreta (TURNSTILE_SECRET) como Secret del Worker. challenges.cloudflare.com
  // ya esta permitido en la CSP (se define en astro.config.mjs).
  turnstileSiteKey: '0x4AAAAAAFm2qQAg_JPRQW2A',

  // Cloudflare Web Analytics. Cookieless, sin banner de consentimiento. Deja el placeholder para desactivarlo -- BaseLayout.astro
  // solo inyecta el <script> del beacon si esto NO es el placeholder.
  // Sustituyelo por el token real de Cloudflare Dashboard > Analytics & Logs
  // > Web Analytics > Add a site. Ver CLOUDFLARE.md.
  cfBeaconToken: 'CLOUDFLARE_WEB_ANALYTICS_TOKEN',
} as const;

/** Construye la URL de un endpoint del API PHP. */
export function api(path: string): string {
  const base = SITE.apiBase.replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

type CertRecord = (typeof certificationsData)[number];
type ProjectRecord = (typeof projectsData)[number];

const dewiAward = SITE.awards[0];

/* ---------------------------------------------------------------------------
 * Casos. Un caso se entiende sin abrirlo (titulo, alcance, resultado) y lleva
 * al menos una fuente enlazada. Los datos salen de sus fuentes (experience.ts,
 * certifications.json, projects.*.json, awards): no se duplican.
 * Lo comprueba src/test/cases.test.ts.
 * ------------------------------------------------------------------------- */

export type CaseKind = 'experience' | 'project' | 'certification' | 'award';
export const CASE_KINDS: readonly CaseKind[] = ['experience', 'project', 'certification', 'award'];

export interface CaseSource {
  label: Localized;
  /** `https://...` o ruta de un fichero de /public. */
  href: string;
  kind: 'credential' | 'repo' | 'file' | 'page';
}

export interface Case {
  /** Slug estable en kebab-case; nunca E-nn. */
  id: string;
  kind: CaseKind;
  title: Localized;
  /** Alcance en una frase. */
  scope: Localized;
  /** Resultado verificable en una frase. */
  result: Localized;
  /** Solo si consta en los datos de origen (no se inventa). */
  year?: number | string;
  /** Empresa o emisor, si lo hay. */
  issuer?: string;
  /** Al menos una, todas con href real. */
  sources: CaseSource[];
  tags: string[];
  /** Entra en la portada. */
  featured?: boolean;
  /** Declarado: algun texto en catalan sigue siendo el castellano (pendiente de traducir). */
  caFromEs?: boolean;
}

/** Rutas del indice de casos por idioma. Las fichas se enlazan con #id. */
export const CASES_PATHS: Record<Lang, string> = { es: '/casos/', en: '/en/cases/', ca: '/ca/casos/' };

const L = (es: string, en: string, ca: string): Localized => ({ es, en, ca });
const srcKind = (href: string): CaseSource['kind'] => (href.startsWith('https://') ? 'credential' : 'file');
const sameAll = (s: string): Localized => ({ es: s, en: s, ca: s });

/** Un CV por idioma (public/cv); solo los que SITE.cv declara. */
const cvSources: CaseSource[] = (['es', 'en', 'ca'] as const)
  .filter((l) => SITE.cv[l])
  .map((l) => ({
    label: {
      es: `Currículum (PDF, ${{ es: 'castellano', en: 'inglés', ca: 'catalán' }[l]})`,
      en: `Résumé (PDF, ${{ es: 'Spanish', en: 'English', ca: 'Catalan' }[l]})`,
      ca: `Currículum (PDF, ${{ es: 'castellà', en: 'anglès', ca: 'català' }[l]})`,
    },
    href: SITE.cv[l],
    kind: 'file' as const,
  }));
const linkedinSource: CaseSource = {
  label: L('Perfil de LinkedIn', 'LinkedIn profile', 'Perfil de LinkedIn'),
  href: SITE.social.linkedin,
  kind: 'page',
};

/** Alcance y resultado salen solo de name, issuer, category e issue_date del JSON. */
export function certCase(
  id: string,
  certId: number,
  extra: Partial<Case> = {},
  list: readonly CertRecord[] = certificationsData,
): Case {
  const c = list.find((x) => x.id === certId);
  if (!c) throw new Error(`certifications.json: falta la id ${certId}`);
  const web = c.credential_url.startsWith('https://');
  // «Verificable» solo si la URL apunta a una insignia concreta, no al perfil de Credly.
  const isCredlyProfile = /^https:\/\/(www\.)?credly\.com\/users\//.test(c.credential_url);
  const verifiable = web && !isCredlyProfile;
  const when = c.issue_date ? { es: ` en ${c.issue_date}`, en: ` in ${c.issue_date}`, ca: ` el ${c.issue_date}` } : { es: '', en: '', ca: '' };
  return {
    id,
    kind: 'certification',
    title: sameAll(c.name),
    scope: L(
      `Certificación de ${c.issuer}.`,
      `${c.issuer} certification.`,
      `Certificació de ${c.issuer}.`,
    ),
    result: L(
      `Emitida por ${c.issuer}${when.es}; ${verifiable ? 'verificable en línea' : web || !c.credential_url ? 'emisor en línea' : 'certificado en PDF'}.`,
      `Issued by ${c.issuer}${when.en}; ${verifiable ? 'verifiable online' : web || !c.credential_url ? 'issuer online' : 'certificate as PDF'}.`,
      `Emesa per ${c.issuer}${when.ca}; ${verifiable ? 'verificable en línia' : web || !c.credential_url ? 'emissor en línia' : 'certificat en PDF'}.`,
    ),
    ...(c.issue_date ? { year: c.issue_date } : {}),
    issuer: c.issuer,
    sources: [
      {
        label: verifiable
          ? L('Credencial verificable', 'Verifiable credential', 'Credencial verificable')
          : web || !c.credential_url
          ? L('Ver perfil en Credly', 'View Credly profile', 'Veure el perfil de Credly')
          : L('Certificado (PDF)', 'Certificate (PDF)', 'Certificat (PDF)'),
        href: c.credential_url,
        kind: srcKind(c.credential_url),
      },
    ],
    tags: [c.category],
    ...extra,
  };
}

export function experienceCase(
  id: string,
  index: number,
  scope: Localized,
  result: Localized,
  extra: Partial<Case> = {},
  list: readonly (typeof experiences)[number][] = experiences,
): Case {
  const x = list[index];
  if (!x) throw new Error(`experience.ts: falta el puesto ${index}`);
  const start = x.startDateISO.slice(0, 4);
  const end = x.endDateISO?.slice(0, 4);
  const sources: CaseSource[] = [...cvSources, linkedinSource];
  if (x.link) sources.unshift({ label: x.link.label, href: x.link.url, kind: 'repo' });
  const title: Localized = {
    es: `${x.role.es} · ${x.company}`,
    en: `${x.role.en ?? x.role.es} · ${x.company}`,
    ca: `${x.role.ca ?? x.role.es} · ${x.company}`,
  };
  return {
    id,
    kind: 'experience',
    title,
    scope,
    result,
    year: end && end !== start ? `${start}-${end}` : Number(start),
    issuer: x.company,
    sources,
    tags: x.tech.slice(0, 4),
    ...extra,
  };
}

export function projectCase(
  id: string,
  projectId: number,
  result: Localized,
  extra: Partial<Case> = {},
  data: { es: readonly ProjectRecord[]; en: readonly { id: number; summary: string }[]; ca: readonly { id: number; summary: string }[] } = {
    es: projectsData,
    en: projectsEn,
    ca: projectsCa,
  },
): Case {
  const p = data.es.find((x) => x.id === projectId);
  if (!p) throw new Error(`projects.es.json: falta la id ${projectId}`);
  if (!p.repo_url) throw new Error(`projects.es.json: ${p.title} no tiene repositorio`);
  const en = data.en.find((x) => x.id === projectId);
  const ca = data.ca.find((x) => x.id === projectId);
  const scope: Localized = { es: p.summary, en: en?.summary ?? p.summary, ca: ca?.summary ?? p.summary };
  const sources: CaseSource[] = [
    { label: L('Repositorio en GitHub', 'GitHub repository', 'Repositori a GitHub'), href: p.repo_url, kind: 'repo' },
  ];
  if (p.demo_url) {
    sources.push({ label: L('Versión en línea', 'Live version', 'Versió en línia'), href: p.demo_url, kind: 'page' });
  }
  return {
    id,
    kind: 'project',
    title: sameAll(p.title),
    scope,
    result,
    sources,
    tags: p.stack.slice(0, 4),
    ...(scope.ca === scope.es ? { caFromEs: true } : {}),
    ...extra,
  };
}

/** Puestos, certificaciones, proyectos y premio del sitio, con datos de sus fuentes. */
export const cases: Case[] = [
  experienceCase(
    'dagram-analista-ciberseguridad',
    0,
    L(
      'Triaje diario de alertas de Trend Vision One, informes con Python, phishing simulado y soporte de identidades.',
      'Daily Trend Vision One alert triage, Python reporting, phishing simulation and identity support.',
      "Triatge diari d'alertes de Trend Vision One, informes amb Python, phishing simulat i suport d'identitats.",
    ),
    L(
      'Informes que llevaban semanas a mano, ahora en menos de 1 hora.',
      'Reports that took weeks by hand now take under 1 hour.',
      'Informes que costaven setmanes de feina manual, ara en menys d’1 hora.',
    ),
    { featured: true },
  ),
  experienceCase(
    'dagram-tecnico-n1-n2',
    1,
    L(
      'Firewalls FortiGate y logs en FortiAnalyzer, en entornos de cliente, con scripts Python para informes y logs.',
      'FortiGate firewalls and FortiAnalyzer logs in client environments, with Python scripts for reports and logs.',
      'Tallafocs FortiGate i logs a FortiAnalyzer en entorns de client, amb scripts Python per a informes i logs.',
    ),
    L(
      'Después pasé a Analista de Ciberseguridad.',
      'Later moved up to Cybersecurity Analyst.',
      "Després vaig passar a Analista de Ciberseguretat.",
    ),
  ),
  experienceCase(
    'laietania-tecnico-it',
    2,
    L(
      'Soporte a más de 100 usuarios, Active Directory y red local.',
      'Support for 100+ users, Active Directory and the LAN.',
      'Suport a més de 100 usuaris, Active Directory i xarxa local.',
    ),
    L(
      'La mayoría de incidencias resueltas en menos de 24 horas.',
      'Most issues resolved in under 24 hours.',
      "La majoria d'incidències resoltes en menys de 24 hores.",
    ),
  ),
  certCase('azure-ai-fundamentals', 2),
  certCase('fortinet-nse', 1),
  certCase('trend-vision-one-platform-advanced', 3),
  certCase('tryhackme-pre-security', 4),
  certCase('fortigate-7-6-operator', 34),
  certCase('vision-one-identity-security', 25),
  certCase('cambridge-first-b2', 11),
  projectCase(
    'dewi-app',
    2,
    L(
      'Primer premio de la 8a Hackathon TecnoCampus.',
      'First prize at the 8th TecnoCampus Hackathon.',
      'Primer premi de la 8a Hackathon TecnoCampus.',
    ),
    {
      kind: 'award',
      year: dewiAward.year,
      issuer: dewiAward.name.replace(/^.*?(Hackathon .+)$/, '$1'),
      featured: true,
    },
  ),
  projectCase(
    'crem-report-generator',
    8,
    L(
      'Enriquece los CVE con NVD, CISA KEV y EPSS y los muestra en un dashboard de escritorio.',
      'Enriches CVEs with NVD, CISA KEV and EPSS and shows them in a desktop dashboard.',
      'Enriqueix els CVE amb NVD, CISA KEV i EPSS i els mostra en un dashboard d’escriptori.',
    ),
    { featured: true },
  ),
  projectCase(
    'llm-chatbot-pentest',
    16,
    L(
      'Puntúa cada payload con un modelo juez independiente y se niega a ejecutarse sin autorización y alcance.',
      'Scores every payload with an independent judge model and refuses to run without authorization and scope.',
      "Puntua cada payload amb un model jutge independent i es nega a executar-se sense autorització i abast.",
    ),
    { featured: true },
  ),
  projectCase(
    'phishing-triage',
    10,
    L(
      'Para cazar el 95 % de los errores basta revisar el 14,10 % del correo, mirando la incertidumbre media. Con el desacuerdo por desviación hace falta el 22,62 %.',
      'To catch 95% of the errors you only need to review 14.10% of the mail, looking at mean uncertainty. With disagreement by deviation it takes 22.62%.',
      "Per capturar el 95 % dels errors n'hi ha prou de revisar el 14,10 % del correu, mirant la incertesa mitjana. Amb el desacord per desviació cal el 22,62 %.",
    ),
    { featured: true },
  ),
  projectCase(
    'kev-digest',
    9,
    L(
      'Revisa el catálogo cada tres horas y deja un registro versionado en Markdown.',
      'Checks the catalog every three hours and keeps a versioned Markdown log.',
      'Revisa el catàleg cada tres hores i deixa un registre versionat en Markdown.',
    ),
  ),
  projectCase(
    'blue-team-hub',
    7,
    L(
      'Portal en línea con desarmador de IOCs, generador YARA y playbooks de respuesta.',
      'Live portal with an IOC defanger, YARA generator and response playbooks.',
      'Portal en línia amb neutralitzador d’IOCs, generador YARA i playbooks de resposta.',
    ),
  ),
];

export function casesByKind(kind: CaseKind, list: readonly Case[] = cases): Case[] {
  return list.filter((c) => c.kind === kind);
}

export function featuredCases(list: readonly Case[] = cases): Case[] {
  return list.filter((c) => c.featured);
}

/** Enlace a un caso dentro del indice de casos del idioma. */
export function caseHref(id: string, lang: Lang): string {
  return `${CASES_PATHS[lang]}#${id}`;
}

export interface CaseCounts {
  certifications: number;
  /** Proyectos con repositorio publico. */
  projects: number;
  /** Articulos publicados en espanol (snapshot del repo, sin red). */
  posts: number;
}

/** Cifras de la portada, calculadas de los datos reales. `now` solo para tests. */
export function caseCounts(
  now: Date = new Date(),
  posts: readonly { published_at?: string }[] = postsEs,
): CaseCounts {
  const published = posts.filter((p) => {
    if (!p.published_at) return false;
    const t = Date.parse(p.published_at.replace(' ', 'T') + 'Z');
    return Number.isFinite(t) && t <= now.getTime();
  });
  return {
    certifications: certificationsData.length,
    projects: projectsData.filter((p) => p.repo_url).length,
    posts: published.length,
  };
}

/**
 * «Para empezar» de la portada: tres lecturas guia por idioma (slugs del
 * snapshot). ES son las que mas trafico traen en Search Console; CA, sus
 * equivalentes; EN solo tiene la de KQL y `startHere` completa con las mas
 * recientes. Lo comprueba src/test/start-here.test.ts (los slugs existen).
 */
export const START_HERE: Record<Lang, readonly string[]> = {
  es: [
    'certificaciones-para-empezar-como-analista-soc',
    'he-hecho-clic-en-un-phishing-que-hacer-ahora',
    'kql-para-analistas-soc-consultas-base-defender',
  ],
  en: ['kql-for-soc-analysts-base-queries-in-defender'],
  ca: [
    'certificacions-per-comencar-com-a-analista-soc-quines-valen-la-pena',
    'he-fet-clic-a-un-phishing-que-fer-ara-mateix',
    'kql-per-a-analistes-soc-consultes-base-a-defender',
  ],
};

/**
 * Resuelve las lecturas guia: primero los slugs elegidos que existan; si no
 * llegan a `n`, completa con los posts mas recientes, sin repetir y sin el
 * que ya sale como «Lo ultimo» (`latestSlug`).
 */
export function startHere<T extends { slug: string; published_at: string }>(
  slugs: readonly string[],
  posts: readonly T[],
  latestSlug?: string,
  n = 3,
): T[] {
  const picked: T[] = [];
  for (const s of slugs) {
    const p = posts.find((x) => x.slug === s);
    if (p && !picked.includes(p)) picked.push(p);
  }
  const recent = [...posts].sort((a, b) => (a.published_at < b.published_at ? 1 : -1));
  for (const p of recent) {
    if (picked.length >= n) break;
    if (p.slug !== latestSlug && !picked.includes(p)) picked.push(p);
  }
  return picked.slice(0, n);
}
