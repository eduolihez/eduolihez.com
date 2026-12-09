/**
 * Datos de HABILIDADES (skills), agrupadas por categoria.
 * ---------------------------------------------------------------------------
 * Estatico: para anadir/editar una skill, edita este archivo y recompila.
 * Los nombres de las tecnologias no se traducen; solo el titulo de la categoria.
 */
import type { Localized } from '../i18n/utils';
import type { Lang } from '../i18n/ui';
import { caseHref } from '../config';

export interface SkillGroup {
  category: Localized;
  /** Nombre de icono de src/components/Icon.astro. */
  icon: string;
  items: string[];
  /** Respaldo real del grupo: caso del sitio, repo publicado o app/proyecto de esta web. */
  refs?: SkillRef[];
  /** Habilidades del grupo SIN respaldo en datos existentes (se muestran sin enlace). */
  unbacked?: string[];
}

export type SkillRef =
  | { kind: 'case'; id: string; label: string }
  | { kind: 'repo'; repo: string; label: string }
  | { kind: 'page'; path: string; enPath?: string; label: string };

/** Enlace final de un respaldo, segun el idioma (las paginas sin version CA caen a ES). */
export function skillRefHref(ref: SkillRef, lang: Lang): string {
  if (ref.kind === 'case') return caseHref(ref.id, lang);
  if (ref.kind === 'repo') return `https://github.com/eduolihez/${ref.repo}`;
  return lang === 'en' && ref.enPath ? ref.enPath : ref.path;
}

export const skillGroups: SkillGroup[] = [
  // Primero el foco profesional (mismo orden que las "Top skills" de LinkedIn).
  {
    icon: 'cloud',
    category: {
      es: 'Cloud, Identidad & Correo',
      en: 'Cloud, Identity & Email',
      ca: 'Cloud, Identitat & Correu',
    },
    items: [
      'Cloud Security',
      'Identity & Access Management (IAM)',
      'Email & Collaboration Security',
      'Security Awareness (SAT)',
      'Phishing Simulation',
    ],
    refs: [
      { kind: 'case', id: 'trend-vision-one-platform-advanced', label: 'Trend Vision One Advanced' },
      // Repo y no /projects/phishlab/: esa pagina esta en noindex.
      { kind: 'repo', repo: 'phishlab', label: 'PhishLab' },
    ],
  },
  {
    icon: 'robot',
    category: {
      es: 'IA: gobernanza, seguridad y automatización',
      en: 'AI: governance, security & automation',
      ca: 'IA: governança, seguretat i automatització',
    },
    items: [
      'AI Security',
      'AI Governance',
      'AI Automation',
      'LLM Red Teaming',
      'Prompt Injection',
      'OWASP Top 10 for LLM Apps',
      'MITRE ATLAS',
      'NIST AI RMF',
      'OWASP',
      'Penetration Testing',
      'Red Teaming',
      'Web Application Security',
    ],
    refs: [
      { kind: 'repo', repo: 'llm-chatbot-pentest', label: 'llm-chatbot-pentest' },
      { kind: 'repo', repo: 'vigia', label: 'Vigia' },
    ],
    unbacked: ['AI Governance', 'Penetration Testing', 'Red Teaming'],
  },
  {
    icon: 'shield',
    category: {
      es: 'Seguridad & Blue Team',
      en: 'Security & Blue Team',
      ca: 'Seguretat & Blue Team',
    },
    items: [
      'Threat Detection',
      'Incident Response',
      'XDR / SIEM',
      'Threat Intelligence',
      'Trend Micro Vision One',
      'SentinelOne (EDR)',
      'Microsoft Defender',
      'Fortinet (FortiGate/FortiAnalyzer)',
      'Vulnerability Management',
      'Criptografía',
      'Análisis de Phishing',
    ],
    refs: [
      { kind: 'case', id: 'trend-vision-one-platform-advanced', label: 'Trend Vision One Advanced' },
      { kind: 'repo', repo: 'vigia', label: 'Vigia' },
    ],
    unbacked: ['SentinelOne (EDR)', 'Microsoft Defender'],
  },
  {
    icon: 'code',
    category: {
      es: 'Lenguajes & Desarrollo',
      en: 'Languages & Development',
      ca: 'Llenguatges & Desenvolupament',
    },
    items: ['Python', 'JavaScript', 'TypeScript', 'Rust', 'SQL', 'Bash'],
    refs: [{ kind: 'page', path: '/projects/followguard/', label: 'FollowGuard' }],
  },
  {
    icon: 'database',
    category: {
      es: 'IA & Datos',
      en: 'AI & Data',
      ca: 'IA & Dades',
    },
    items: ['Machine Learning', 'Prompt Engineering', 'ONNX', 'Azure AI'],
    refs: [{ kind: 'case', id: 'azure-ai-fundamentals', label: 'Azure AI Fundamentals' }],
  },
  {
    icon: 'server',
    category: {
      es: 'Sistemas & Redes',
      en: 'Systems & Networking',
      ca: 'Sistemes & Xarxes',
    },
    items: ['Active Directory', 'Windows Server', 'Linux', 'Redes', 'Firewalls'],
    refs: [{ kind: 'case', id: 'fortinet-nse', label: 'Fortinet NSE' }],
  },
  {
    icon: 'globe',
    category: {
      es: 'Web & Herramientas',
      en: 'Web & Tooling',
      ca: 'Web & Eines',
    },
    items: ['Next.js', 'Tailwind CSS', 'SQLite', 'Git', 'Chrome Extensions'],
    refs: [{ kind: 'page', path: '/apps/nowait/', enPath: '/en/apps/nowait/', label: 'NoWait' }],
    unbacked: ['Next.js'],
  },
];

