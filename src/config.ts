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
  // Titular largo, el de LinkedIn (Cloud Security e IAM es el foco profesional
  // y SOC el trabajo de hoy). Si cambia en un sitio, cambialo en el otro
  // (Google cruza ambos perfiles via sameAs). El JSON-LD ya NO usa este texto:
  // lleva el jobTitle corto por idioma (jobTitleByLang en seo-graph.ts) y
  // "Cybersecurity Analyst" sale de los datos estructurados via knowsAbout.
  jobTitle:
    'SOC Analyst · Cloud Security & IAM · AI Security & LLM Red Teaming',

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
  // ya esta permitido en la CSP de public/_headers.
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

/** Familias de la tabla de pruebas (cada una con su color --fam-*). */
export const EVIDENCE_FAMILIES = ['experience', 'certification', 'project', 'tool'] as const;
export type EvidenceFamily = (typeof EVIDENCE_FAMILIES)[number];

/**
 * Anclas de seccion de la portada a las que puede apuntar una celda (las
 * mismas en ES/EN/CA). Un `#ancla` fuera de esta lista seria un enlace roto.
 */
export const EVIDENCE_ANCHORS = ['perfil', 'experiencia', 'habilidades', 'proyectos', 'certificaciones', 'contacto'] as const;

/** Fuente verificable que respalda una afirmacion (una celda de la tabla). */
export interface Evidence {
  id: string;
  /** `anchor`: enlace interno (#seccion o ruta local a una pagina del sitio). */
  kind: 'credential' | 'file' | 'repo' | 'anchor';
  label: string;
  href: string;
  year?: string;
  family: EvidenceFamily;
  /** Simbolo de la celda: 2 letras, unico y sin parecidos (I/l, O/0). */
  symbol: string;
  /** Nombre por idioma cuando cambia (puestos); si no, se usa `label`. */
  name?: Localized;
  /** Emisor de la credencial, empresa del puesto u organizador del premio. */
  issuer?: string;
  /**
   * Nombre corto de la celda de la tabla (<= 24 caracteres, 2 lineas como
   * mucho). Solo visual: /evidencias, la ficha y el aria-label usan `label`/`name`.
   * Sin `short`, la celda usa el nombre completo (ver `cellName`).
   */
  short?: string | Localized;
}

type CertRecord = (typeof certificationsData)[number];
type ProjectRecord = (typeof projectsData)[number];

function certById(id: number): CertRecord {
  const c = certificationsData.find((x) => x.id === id);
  if (!c) throw new Error(`certifications.json: falta la id ${id}`);
  return c;
}

function projectById(id: number): ProjectRecord {
  const p = projectsData.find((x) => x.id === id);
  if (!p) throw new Error(`projects.es.json: falta la id ${id}`);
  return p;
}

const credKind = (href: string): Evidence['kind'] => (href.startsWith('https://') ? 'credential' : 'file');

/** Certificacion de public/data/certifications.json (nombre, emisor, ano y enlace tal cual). */
function certEvidence(id: string, symbol: string, certId: number, short?: string): Evidence {
  const c = certById(certId);
  return {
    id,
    kind: credKind(c.credential_url),
    label: c.name,
    href: c.credential_url,
    ...(c.issue_date ? { year: c.issue_date } : {}),
    family: 'certification',
    symbol,
    issuer: c.issuer,
    ...(short ? { short } : {}),
  };
}

/** Puesto de src/data/experience.ts: la fuente es la seccion Experiencia. */
function experienceEvidence(id: string, symbol: string, index: number, short?: Localized): Evidence {
  const x = experiences[index];
  if (!x) throw new Error(`experience.ts: falta el puesto ${index}`);
  return {
    id,
    kind: 'anchor',
    label: `${x.role.es} · ${x.company}`,
    href: '#experiencia',
    year: x.startDateISO.slice(0, 4),
    family: 'experience',
    symbol,
    name: x.role,
    issuer: x.company,
    ...(short ? { short } : {}),
  };
}

/** Proyecto de public/data/projects.es.json con repositorio publico. */
function projectEvidence(id: string, symbol: string, projectId: number): Evidence {
  const p = projectById(projectId);
  if (!p.repo_url) throw new Error(`projects.es.json: ${p.title} no tiene repositorio`);
  return { id, kind: 'repo', label: p.title, href: p.repo_url, family: 'project', symbol };
}

/** Herramienta: el nombre es el de src/data/skills.ts (lo comprueba el test). */
function toolEvidence(id: string, symbol: string, label: string, short?: string): Evidence {
  return { id, kind: 'anchor', label, href: '#habilidades', family: 'tool', symbol, ...(short ? { short } : {}) };
}

const dewiAward = SITE.awards[0];

/**
 * Celdas de la tabla de pruebas de la portada. E-01..E-04 son permalinks ya
 * publicados (#e-01): conservan id, etiqueta y enlace. Las nuevas van de E-05
 * en adelante y no se renumeran. Los datos salen de sus fuentes (experience.ts,
 * certifications.json, projects.es.json, awards); `year` solo si consta.
 * El orden de pintado lo da `tableOrder` (puesto actual primero).
 * Lo comprueba src/test/evidence.test.ts.
 */
export const evidence: Evidence[] = [
  {
    id: 'E-01',
    kind: 'credential',
    label: 'Microsoft Azure AI Fundamentals',
    href: 'https://www.credly.com/badges/3010ded8-d149-438c-b041-0da42fc58d09',
    year: '2026',
    family: 'certification',
    symbol: 'Az',
    issuer: certById(2).issuer,
    short: 'Azure AI Fundamentals',
  },
  {
    id: 'E-02',
    kind: 'credential',
    label: 'Fortinet NSE',
    href: 'https://www.credly.com/users/eduolihez',
    year: '2026',
    family: 'certification',
    symbol: 'Fn',
    issuer: certById(1).issuer,
  },
  {
    id: 'E-03',
    kind: 'file',
    label: 'Trend Vision One Platform Advanced',
    href: '/certificaciones/TrendAI/TrendAI%20Vision%20One%20Platform%20Advanced.pdf',
    year: '2026',
    family: 'certification',
    symbol: 'Va',
    issuer: certById(3).issuer,
    short: 'Trend Vision One Advanced',
  },
  {
    id: 'E-04',
    kind: 'file',
    label: 'TryHackMe Pre-Security',
    href: '/certificaciones/THM-R3JSJHVXSI.pdf',
    year: '2023',
    family: 'certification',
    symbol: 'Th',
    issuer: certById(4).issuer,
  },
  experienceEvidence('E-05', 'An', 0),
  experienceEvidence('E-06', 'Tc', 1, {
    es: 'Técnico N1/N2 · Dagram',
    en: 'Technician L1/L2 · Dagram',
    ca: 'Tècnic N1/N2 · Dagram',
  }),
  experienceEvidence('E-07', 'Lt', 2, {
    es: 'Técnico IT · Laietània',
    en: 'IT Technician · Laietània',
    ca: 'Tècnic IT · Laietània',
  }),
  certEvidence('E-08', 'Fg', 34, 'FortiGate 7.6 Operator'),
  certEvidence('E-09', 'Vi', 25, 'Vision One Identity'),
  certEvidence('E-10', 'Cb', 11, 'First Certificate (B2)'),
  {
    ...projectEvidence('E-11', 'Dw', 2),
    year: dewiAward.year,
    issuer: dewiAward.name.replace(/^.*?(Hackathon .+)$/, '$1'),
  },
  projectEvidence('E-12', 'Cr', 8),
  projectEvidence('E-13', 'Lp', 16),
  projectEvidence('E-14', 'Pt', 10),
  projectEvidence('E-15', 'Kv', 9),
  projectEvidence('E-16', 'Bt', 7),
  toolEvidence('E-17', 'Tv', 'Trend Micro Vision One'),
  toolEvidence('E-18', 'Fa', 'Fortinet (FortiGate/FortiAnalyzer)', 'FortiGate/FortiAnalyzer'),
  toolEvidence('E-19', 'Py', 'Python'),
  toolEvidence('E-20', 'Ad', 'Active Directory'),
];

/**
 * Orden de pintado: por id ascendente (E-01..E-20), para que la tabla se lea
 * en orden. No reordena la lista original.
 */
export function tableOrder(list: readonly Evidence[]): Evidence[] {
  return [...list].sort((a, b) => a.id.localeCompare(b.id));
}

/** Celda ancha de la tabla: el puesto actual, caiga donde caiga en el orden. */
export const WIDE_EVIDENCE_ID = 'E-05';

/** Nombre completo en un idioma: `name` localizado (puestos, con empresa) o `label`. */
export function fullName(e: Evidence, lang: Lang): string {
  if (!e.name) return e.label;
  const n = pick(e.name, lang);
  return e.family === 'experience' && e.issuer ? `${n} · ${e.issuer}` : n;
}

/** Nombre que pinta la celda: `short` si lo hay; si no, el nombre completo. */
export function cellName(e: Evidence, lang: Lang): string {
  if (!e.short) return fullName(e, lang);
  return typeof e.short === 'string' ? e.short : pick(e.short, lang);
}

/**
 * Nombre accesible de la celda: "E-nn, nombre completo[, ano]" sin simbolo.
 * Si el nombre corto visible no esta dentro del completo, se anade (WCAG 2.5.3:
 * el nombre visible debe formar parte del accesible).
 */
export function cellAriaLabel(e: Evidence, lang: Lang): string {
  const full = fullName(e, lang);
  const short = cellName(e, lang);
  const name = full.includes(short) ? full : `${short} (${full})`;
  return [e.id, name, e.year].filter(Boolean).join(', ');
}

/** Clave de parecido de un simbolo: I, l y 1 cuentan igual; O y 0 tambien. */
export function symbolKey(symbol: string): string {
  return symbol.toLowerCase().replace(/[il1|]/g, 'l').replace(/[o0]/g, 'o');
}

/**
 * Valida una lista de evidencias. Devuelve los errores (vacio = valida).
 * `fileExists` recibe la ruta local ya decodificada (sin `%20`): un archivo de
 * /public o una pagina del sitio (`/apps/x/`), segun quien llame.
 */
export function validateEvidence(
  list: readonly Evidence[],
  fileExists: (path: string) => boolean,
): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  const symbols = new Map<string, string>();
  for (const e of list) {
    if (!/^E-\d\d$/.test(e.id)) errors.push(`${e.id}: id con formato invalido`);
    if (seen.has(e.id)) errors.push(`${e.id}: id duplicado`);
    seen.add(e.id);
    if (!e.label) errors.push(`${e.id}: falta label`);
    if (!(EVIDENCE_FAMILIES as readonly string[]).includes(e.family)) {
      errors.push(`${e.id}: familia invalida ${e.family}`);
    }
    if (!/^[A-Z][a-z]$/.test(e.symbol ?? '')) {
      errors.push(`${e.id}: simbolo invalido ${e.symbol}`);
    } else {
      const key = symbolKey(e.symbol);
      const other = symbols.get(key);
      if (other) errors.push(`${e.id}: simbolo ${e.symbol} repetido o parecido al de ${other}`);
      else symbols.set(key, e.id);
    }
    if (!e.href) {
      errors.push(`${e.id}: falta href`);
    } else if (e.href.startsWith('#')) {
      if (e.kind !== 'anchor') errors.push(`${e.id}: un #ancla debe ser kind anchor`);
      if (!(EVIDENCE_ANCHORS as readonly string[]).includes(e.href.slice(1))) {
        errors.push(`${e.id}: ancla desconocida ${e.href}`);
      }
    } else if (e.href.startsWith('/')) {
      if (!fileExists(decodeURIComponent(e.href))) errors.push(`${e.id}: no existe ${e.href}`);
    } else if (!e.href.startsWith('https://')) {
      errors.push(`${e.id}: href externo debe ser https`);
    } else if (e.kind === 'anchor') {
      errors.push(`${e.id}: kind anchor no puede ser externo`);
    }
  }
  return errors;
}

/* ---------------------------------------------------------------------------
 * Casos (sustituyen a `evidence` en la tarea 03; hasta entonces conviven).
 * Un caso se entiende sin abrirlo (titulo, alcance, resultado) y lleva al menos
 * una fuente enlazada. Los datos salen de las mismas fuentes que `evidence`
 * (experience.ts, certifications.json, projects.*.json, awards): no se duplican.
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

const cvSource: CaseSource = {
  label: L('Currículum (PDF)', 'Résumé (PDF)', 'Currículum (PDF)'),
  href: SITE.cv.es,
  kind: 'file',
};
const linkedinSource: CaseSource = {
  label: L('Perfil de LinkedIn', 'LinkedIn profile', 'Perfil de LinkedIn'),
  href: SITE.social.linkedin,
  kind: 'page',
};

function certCase(
  id: string,
  certId: number,
  scope: Localized,
  result: Localized,
  extra: Partial<Case> = {},
): Case {
  const c = certById(certId);
  return {
    id,
    kind: 'certification',
    title: sameAll(c.name),
    scope,
    result,
    ...(c.issue_date ? { year: c.issue_date } : {}),
    issuer: c.issuer,
    sources: [
      {
        label: c.credential_url.startsWith('https://')
          ? L('Credencial verificable', 'Verifiable credential', 'Credencial verificable')
          : L('Certificado (archivo)', 'Certificate (file)', 'Certificat (fitxer)'),
        href: c.credential_url,
        kind: srcKind(c.credential_url),
      },
    ],
    tags: [c.category],
    ...extra,
  };
}

function experienceCase(
  id: string,
  index: number,
  scope: Localized,
  result: Localized,
  extra: Partial<Case> = {},
): Case {
  const x = experiences[index];
  if (!x) throw new Error(`experience.ts: falta el puesto ${index}`);
  const start = x.startDateISO.slice(0, 4);
  const end = x.endDateISO?.slice(0, 4);
  const sources: CaseSource[] = [cvSource, linkedinSource];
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

function projectCase(
  id: string,
  projectId: number,
  result: Localized,
  extra: Partial<Case> = {},
): Case {
  const p = projectById(projectId);
  if (!p.repo_url) throw new Error(`projects.es.json: ${p.title} no tiene repositorio`);
  const en = projectsEn.find((x) => x.id === projectId);
  const ca = projectsCa.find((x) => x.id === projectId);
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

const dewiYear = SITE.awards[0].year;

/** Contenido sustantivo de E-01..E-16 (las herramientas E-17..E-20 viven en skills). */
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
      'Informes que portaven setmanes a mà, ara en menys d’1 hora.',
    ),
    { featured: true },
  ),
  experienceCase(
    'dagram-tecnico-n1-n2',
    1,
    L(
      'Firewalls FortiGate y FortiAnalyzer en entornos de cliente, con scripts Python para informes y logs.',
      'FortiGate firewalls and FortiAnalyzer in client environments, with Python scripts for reports and logs.',
      'Tallafocs FortiGate i FortiAnalyzer en entorns de client, amb scripts Python per a informes i logs.',
    ),
    L(
      'Pasé a Analista de Ciberseguridad a los cuatro meses.',
      'Moved up to Cybersecurity Analyst after four months.',
      "Vaig passar a Analista de Ciberseguretat als quatre mesos.",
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
  certCase(
    'azure-ai-fundamentals',
    2,
    L(
      'Conceptos de IA y aprendizaje automático y servicios de Azure AI.',
      'AI and machine learning concepts and Azure AI services.',
      "Conceptes d'IA i aprenentatge automàtic i serveis d'Azure AI.",
    ),
    L(
      'Insignia de Microsoft verificable en Credly.',
      'Microsoft badge verifiable on Credly.',
      'Insígnia de Microsoft verificable a Credly.',
    ),
  ),
  certCase(
    'fortinet-nse',
    1,
    L(
      'Programa de certificación en seguridad de red de Fortinet.',
      'Fortinet network security certification program.',
      'Programa de certificació en seguretat de xarxa de Fortinet.',
    ),
    L(
      'Insignias de Fortinet verificables en mi perfil público de Credly.',
      'Fortinet badges verifiable on my public Credly profile.',
      'Insígnies de Fortinet verificables al meu perfil públic de Credly.',
    ),
  ),
  certCase(
    'trend-vision-one-platform-advanced',
    3,
    L(
      'Uso avanzado de la plataforma Vision One (XDR) de TrendAI.',
      'Advanced use of the TrendAI Vision One (XDR) platform.',
      "Ús avançat de la plataforma Vision One (XDR) de TrendAI.",
    ),
    L(
      'Certificado de TrendAI en PDF; es la plataforma que uso a diario en el SOC.',
      'TrendAI certificate as a PDF; the platform I use daily in the SOC.',
      "Certificat de TrendAI en PDF; és la plataforma que faig servir cada dia al SOC.",
    ),
  ),
  certCase(
    'tryhackme-pre-security',
    4,
    L(
      'Ruta de introducción a la ciberseguridad de TryHackMe.',
      'TryHackMe introductory cybersecurity path.',
      "Ruta d'introducció a la ciberseguretat de TryHackMe.",
    ),
    L(
      'Certificado de TryHackMe en PDF, emitido en 2023.',
      'TryHackMe certificate as a PDF, issued in 2023.',
      'Certificat de TryHackMe en PDF, emès el 2023.',
    ),
  ),
  certCase(
    'fortigate-7-6-operator',
    34,
    L(
      'Operación de firewalls FortiGate 7.6.',
      'Operating FortiGate 7.6 firewalls.',
      'Operació de tallafocs FortiGate 7.6.',
    ),
    L(
      'Insignia de Fortinet verificable en Credly.',
      'Fortinet badge verifiable on Credly.',
      'Insígnia de Fortinet verificable a Credly.',
    ),
  ),
  certCase(
    'vision-one-identity-security',
    25,
    L(
      'Seguridad de identidades en la plataforma Vision One.',
      'Identity security on the Vision One platform.',
      "Seguretat d'identitats a la plataforma Vision One.",
    ),
    L(
      'Certificado de TrendAI en PDF.',
      'TrendAI certificate as a PDF.',
      'Certificat de TrendAI en PDF.',
    ),
  ),
  certCase(
    'cambridge-first-b2',
    11,
    L(
      'Inglés de nivel B2 del marco europeo.',
      'English at CEFR level B2.',
      "Anglès de nivell B2 del marc europeu.",
    ),
    L(
      'Certificado de Cambridge English (imagen), emitido en 2025.',
      'Cambridge English certificate (image), issued in 2025.',
      'Certificat de Cambridge English (imatge), emès el 2025.',
    ),
  ),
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
      year: dewiYear,
      issuer: 'Hackathon TecnoCampus',
      featured: true,
    },
  ),
  projectCase(
    'crem-report-generator',
    8,
    L(
      'Genera el informe mensual de seguridad que antes se hacía a mano.',
      'Generates the monthly security report that used to be built by hand.',
      "Genera l'informe mensual de seguretat que abans es feia a mà.",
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
      'Probado con 7.822 correos reales: el desacuerdo entre clasificadores pierde contra una señal más simple.',
      'Tested on 7,822 real emails: classifier disagreement loses to a simpler signal.',
      'Provat amb 7.822 correus reals: el desacord entre classificadors perd contra un senyal més simple.',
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
      'Portal en línia amb desarmador d’IOCs, generador YARA i playbooks de resposta.',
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
export function caseCounts(now: Date = new Date()): CaseCounts {
  const published = (postsEs as { published_at?: string }[]).filter((p) => {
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
