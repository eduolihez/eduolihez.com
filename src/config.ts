/**
 * Configuracion central del sitio.
 * ---------------------------------------------------------------------------
 * Edita aqui tus datos personales, enlaces y la URL del backend PHP.
 * Es el UNICO sitio donde deberias tocar estos valores.
 */
import certificationsData from '../public/data/certifications.json';
import projectsData from '../public/data/projects.es.json';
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
