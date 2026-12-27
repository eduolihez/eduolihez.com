/**
 * Datos de EXPERIENCIA (timeline).
 * ---------------------------------------------------------------------------
 * Esta seccion es estatica (se compila con el sitio). Para anadir/editar un
 * puesto, edita este array y recompila (npm run build). El orden del array
 * es el orden de aparicion (mas reciente arriba).
 *
 * Los proyectos y certificaciones salen de los JSON de public/data/.
 */
import type { Localized } from '../i18n/utils';

export interface Experience {
  company: string;
  role: Localized;
  period: Localized;
  /** Fecha de inicio en ISO 8601 (YYYY-MM-DD), para OrganizationRole.startDate
   * en el schema JSON-LD (ver Seo.astro). `period` es el texto que se
   * muestra; esto es lo que exige Schema.org y valida Rich Results Test. */
  startDateISO: string;
  /** Igual que startDateISO pero de fin. Se omite (no `current: true`) para
   * el puesto en curso: Schema.org no lleva endDate cuando no ha terminado. */
  endDateISO?: string;
  current?: boolean;
  /** Texto completo: va al JSON-LD y a /llms.txt. */
  description: Localized;
  /** Lo que se ve en la portada: 3-5 logros de una linea. Solo cosas que ya dice `description`. */
  highlights: Record<keyof Localized, string[]>;
  tech: string[];
  /** Enlace opcional a un proyecto/repo que respalda esta entrada (ej. el
   * generador de informes mencionado en la descripcion). */
  link?: { url: string; label: Localized };
}

export const experiences: Experience[] = [
  {
    company: 'Dagram',
    // Mismo titulo que en LinkedIn, traducido en cada idioma.
    role: {
      es: 'Analista de Ciberseguridad (L1/L2)',
      en: 'Cybersecurity Analyst (L1/L2)',
      ca: 'Analista de Ciberseguretat (L1/L2)',
    },
    period: { es: 'Abr 2026 - Presente', en: 'Apr 2026 - Present', ca: 'Abr 2026 - Actualitat' },
    startDateISO: '2026-04-01',
    current: true,
    // La cifra (semanas -> menos de 1 hora) la ha dado Eduardo: es el dato
    // que mas pesa para un reclutador. No la cambies sin preguntarle.
    description: {
      es: 'Triaje diario de alertas de Trend Micro Vision One (TrendAI), con IA para acelerar la investigación. Automaticé con Python los informes de amenazas, vulnerabilidades y el informe mensual: lo que antes llevaba semanas de trabajo manual se genera ahora en menos de 1 hora. Respondo a las alertas e incidencias en menos de 24 horas en el 90 % de los casos. Diseño y ejecuto las campañas de phishing simulado y el programa de concienciación (SAT), doy soporte en gestión de identidades y accesos (altas, bajas y revisiones de permisos) y contengo y remedio las amenazas confirmadas, con SOPs y documentación de cumplimiento para auditorías. He participado en proyectos de implantación de SentinelOne y Microsoft Defender.',
      en: 'Daily triage of Trend Micro Vision One (TrendAI) alerts, using AI to speed up investigations. I automated the threat, vulnerability and monthly reports in Python: work that used to take weeks by hand now runs in under 1 hour. I respond to alerts and incidents in under 24 hours 90% of the time. I design and run the phishing simulation campaigns and the security awareness training (SAT) program, support identity and access management (onboarding, offboarding and access reviews), and contain and remediate confirmed threats, with SOPs and compliance documentation ready for audits. I have worked on SentinelOne and Microsoft Defender deployment projects.',
      ca: "Triatge diari d'alertes de Trend Micro Vision One (TrendAI), amb IA per accelerar la investigació. Vaig automatitzar amb Python els informes d'amenaces, de vulnerabilitats i l'informe mensual: el que abans costava setmanes de feina manual ara es genera en menys d'1 hora. Responc a les alertes i incidències en menys de 24 hores en el 90 % dels casos. Dissenyo i executo les campanyes de phishing simulat i el programa de conscienciació (SAT), dono suport en gestió d'identitats i accessos (altes, baixes i revisions de permisos) i continc i corregeixo les amenaces confirmades, amb SOPs i documentació de compliment per a auditories. He participat en projectes d'implantació de SentinelOne i Microsoft Defender.",
    },
    highlights: {
      es: [
        'Triaje diario de alertas en Trend Micro Vision One, con IA para acelerar la investigación.',
        'Informes automatizados con Python: de semanas de trabajo manual a menos de 1\u00a0hora.',
        'Respuesta a alertas e incidencias en menos de 24 horas en el 90 % de los casos.',
        'Contención de amenazas confirmadas, con SOPs y documentación para auditorías.',
        'Campañas de phishing simulado, concienciación (SAT) y revisiones de accesos.',
      ],
      en: [
        'Daily alert triage in Trend Micro Vision One, using AI to speed up investigations.',
        'Reports automated in Python: from weeks of manual work to under 1\u00a0hour.',
        'Response to alerts and incidents in under 24 hours 90% of the time.',
        'Containment of confirmed threats, with SOPs and audit-ready documentation.',
        'Phishing simulations, security awareness training (SAT) and access reviews.',
      ],
      ca: [
        "Triatge diari d'alertes a Trend Micro Vision One, amb IA per accelerar la investigació.",
        "Informes automatitzats amb Python: de setmanes de feina manual a menys d'1\u00a0hora.",
        'Resposta a alertes i incidències en menys de 24 hores en el 90 % dels casos.',
        "Contenció d'amenaces confirmades, amb SOPs i documentació per a auditories.",
        "Campanyes de phishing simulat, conscienciació (SAT) i revisions d'accessos.",
      ],
    },
    tech: [
      'Trend Micro Vision One',
      'XDR/SIEM',
      'Python',
      'IAM',
      'Email Security',
      'Phishing Simulation / SAT',
      'Threat Intelligence',
      'SentinelOne',
      'Microsoft Defender',
    ],
    link: {
      url: 'https://github.com/eduolihez/vision-one-crem-report-generator',
      label: {
        es: 'Ver el generador de informes en GitHub',
        en: 'View the report generator on GitHub',
        ca: 'Veure el generador d’informes a GitHub',
      },
    },
  },
  {
    company: 'Dagram',
    role: {
      es: 'Técnico de Ciberseguridad (N1/N2)',
      en: 'Cybersecurity Technician (L1/L2)',
      ca: 'Tècnic de Ciberseguretat (N1/N2)',
    },
    period: { es: 'Ene 2026 - Abr 2026', en: 'Jan 2026 - Apr 2026', ca: 'Gen 2026 - Abr 2026' },
    startDateISO: '2026-01-01',
    endDateISO: '2026-04-01',
    description: {
      es: 'Configuración y gestión de firewalls FortiGate y FortiAnalyzer para la seguridad de red centralizada en distintos entornos de cliente. Scripts en Python a medida para informes de seguridad y análisis de logs. Implantación de políticas de seguridad y ejecución de protocolos de respuesta a incidentes en entornos corporativos. Este trabajo me llevó después al puesto de Analista de Ciberseguridad.',
      en: 'Configured and managed FortiGate firewalls and FortiAnalyzer for centralized network security across client environments. Built custom Python scripts for automated security reporting and log analysis. Implemented security policies and executed incident response protocols in corporate environments. That work later got me moved up to Cybersecurity Analyst.',
      ca: "Configuració i gestió de tallafocs FortiGate i FortiAnalyzer per a la seguretat de xarxa centralitzada en diferents entorns de client. Scripts en Python a mida per a informes de seguretat i anàlisi de logs. Implantació de polítiques de seguretat i execució de protocols de resposta a incidents en entorns corporatius. Aquesta feina em va portar després al lloc d'Analista de Ciberseguretat.",
    },
    highlights: {
      es: [
        'Gestión de firewalls FortiGate y FortiAnalyzer en distintos entornos de cliente.',
        'Scripts en Python para informes de seguridad y análisis de logs.',
        'Políticas de seguridad y protocolos de respuesta a incidentes.',
      ],
      en: [
        'FortiGate firewall and FortiAnalyzer management across client environments.',
        'Python scripts for security reporting and log analysis.',
        'Security policies and incident response protocols.',
      ],
      ca: [
        'Gestió de tallafocs FortiGate i FortiAnalyzer en diferents entorns de client.',
        'Scripts en Python per a informes de seguretat i anàlisi de logs.',
        'Polítiques de seguretat i protocols de resposta a incidents.',
      ],
    },
    tech: ['FortiGate', 'FortiAnalyzer', 'Python', 'Incident Response', 'Log Analysis'],
  },
  {
    company: 'Institució Cultural Laietània',
    role: { es: 'Técnico IT', en: 'IT Technician', ca: 'Tècnic IT' },
    period: { es: 'Oct 2024 - Abr 2025', en: 'Oct 2024 - Apr 2025', ca: 'Oct 2024 - Abr 2025' },
    startDateISO: '2024-10-01',
    endDateISO: '2025-04-01',
    description: {
      es: 'Soporte técnico a más de 100 usuarios, resolviendo la mayoría de incidencias en menos de 24 horas. Administración de Active Directory y de la red local (LAN). Scripts en Python para quitarme de encima las tareas repetitivas.',
      en: 'Technical support for 100+ users, resolving most issues in under 24 hours. Managed Active Directory and the LAN. Wrote Python scripts to get repetitive tasks off my plate.',
      ca: "Suport tècnic a més de 100 usuaris, resolent la majoria d'incidències en menys de 24 hores. Administració d'Active Directory i de la xarxa local (LAN). Scripts en Python per treure'm de sobre les tasques repetitives.",
    },
    highlights: {
      es: [
        'Soporte a más de 100 usuarios, con la mayoría de incidencias resueltas en menos de 24 horas.',
        'Administración de Active Directory y de la red local.',
        'Scripts en Python para las tareas repetitivas.',
      ],
      en: [
        'Support for 100+ users, with most issues resolved in under 24 hours.',
        'Active Directory and LAN administration.',
        'Python scripts for repetitive tasks.',
      ],
      ca: [
        "Suport a més de 100 usuaris, amb la majoria d'incidències resoltes en menys de 24 hores.",
        "Administració d'Active Directory i de la xarxa local.",
        'Scripts en Python per a les tasques repetitives.',
      ],
    },
    tech: ['Active Directory', 'Python', 'Windows Server', 'Help Desk'],
  },
];
