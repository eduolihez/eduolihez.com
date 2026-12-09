/**
 * Contenido de la pagina "Analista SOC en Barcelona" (ES / EN / CA).
 *
 * Es una pagina de perfil, no de servicios: Edu trabaja en Dagram. Responde a
 * la busqueda "analista SOC Barcelona / Badalona" con una respuesta directa al
 * principio (lo que citan los asistentes de IA) y datos que ya estan en el
 * resto del sitio. No se inventan cifras: solo lo que consta en config.ts.
 */
import type { Lang } from '../i18n/ui';

export interface SocProfile {
  path: string;
  title: string;
  description: string;
  breadcrumb: string;
  kicker: string;
  h1: string;
  /** Respuesta directa, 2-3 frases. */
  answer: string;
  sections: { h: string; items: string[] }[];
  faqTitle: string;
  faq: { q: string; a: string }[];
  ctaContact: string;
  ctaHome: string;
  back: string;
}

export const socAlternates: Record<Lang, string> = {
  es: '/analista-soc-barcelona/',
  en: '/en/soc-analyst-barcelona/',
  ca: '/ca/analista-soc-barcelona/',
};

export const socProfile: Record<Lang, SocProfile> = {
  es: {
    path: socAlternates.es,
    title: 'Analista SOC en Barcelona y Badalona | Eduardo Olivares',
    description:
      'Analista SOC en Barcelona y Badalona centrado en seguridad cloud: triaje en TrendAI Vision One, Microsoft 365 y Defender, IAM y automatización con IA.',
    breadcrumb: 'Analista SOC en Barcelona',
    kicker: 'Perfil / SOC',
    h1: 'Analista SOC en Barcelona y Badalona',
    answer:
      'Soy Eduardo Olivares, analista de ciberseguridad en un SOC de Barcelona (Dagram) y vivo en Badalona. Mi foco es la seguridad cloud: hago triaje de alertas en TrendAI Vision One y trabajo con Microsoft 365 y Defender, que es donde empiezan casi todos los incidentes que veo. También doy soporte de IAM, automatizo los informes con Python y trabajo la gobernanza de la IA. Estoy certificado por TrendAI, Fortinet y Microsoft.',
    sections: [
      {
        h: 'Qué hago en el SOC',
        items: [
          'Triaje y priorización de alertas en TrendAI Vision One (XDR).',
          'Incidentes cloud en Microsoft 365 y Defender: una sesión robada, una app con demasiados permisos, una política que nadie endureció. Cuando el caso lo pide, investigo en Entra ID.',
          'Investigación de incidentes de correo, identidad y endpoint: qué pasó, a quién afecta y qué se contiene primero.',
          'Soporte de IAM: altas, bajas y revisiones de permisos.',
          'Informes de seguridad automatizados con Python, para que no dependan de copiar datos a mano.',
          'He participado en proyectos de implantación de SentinelOne y Microsoft Defender.',
        ],
      },
      {
        h: 'IA: gobernanza y automatización',
        items: [
          'Gobernanza: escribo sobre qué permisos reciben los agentes de IA, qué datos salen por los asistentes y qué pasa con la IA que nadie ha aprobado. Uso como referencia el OWASP Top 10 para aplicaciones de LLM, MITRE ATLAS y NIST AI RMF.',
          'Automatización: con Python, los informes de amenazas, de vulnerabilidades y el mensual pasaron de semanas de trabajo manual a menos de una hora. También uso IA para acelerar las investigaciones.',
          'Proyectos abiertos en GitHub: Vigía, un agente OSINT con un LLM local que prioriza la exposición con CISA KEV y EPSS, y un estudio de triaje de phishing sobre 7.822 correos reales.',
        ],
      },
      {
        h: 'Con qué herramientas',
        items: [
          'TrendAI Vision One: Security Operations, Cloud Security, Identity Security, Email & Collaboration Security, Threat Intelligence y AI Security.',
          'Microsoft 365, Microsoft Defender y Entra ID; SentinelOne.',
          'Fortinet: FortiGate y FortiAnalyzer.',
          'Python para automatización y análisis; Active Directory y Windows Server.',
        ],
      },
      {
        h: 'Certificaciones',
        items: [
          'Siete certificaciones TrendAI Vision One (Cloud, Identity, Email & Collaboration, SecOps, Threat Intelligence, AI Security y Platform Advanced).',
          'Fortinet NSE 3, Fortinet Certified Associate Cybersecurity y FortiGate 7.6 Operator.',
          'Microsoft Azure AI Fundamentals.',
          'La lista completa y verificable está en la sección de certificaciones de la portada.',
        ],
      },
      {
        h: 'L1 y L2 en un SOC',
        items: [
          'L1 es la primera revisión: mirar cada alerta, descartar los falsos positivos y escalar lo que es real con el contexto ya recogido.',
          'L2 es la investigación a fondo: línea de tiempo, alcance, cuentas y equipos afectados, y la propuesta de contención.',
          'Mi puesto cubre los dos niveles.',
        ],
      },
      {
        h: 'Badalona, Barcelona o en remoto',
        items: [
          'Vivo en Badalona y trabajo en Barcelona.',
          'Escucho ofertas de SOC y Blue Team en Barcelona (presencial o híbrido) o en remoto.',
          'En el blog publico guías prácticas para pymes y particulares del área de Barcelona: qué hacer tras un clic en un phishing, las primeras 24 horas de un ransomware y diez medidas básicas para una pyme.',
        ],
      },
    ],
    faqTitle: 'Preguntas frecuentes',
    faq: [
      {
        q: '¿Qué hace un analista SOC?',
        a: 'Vigila las alertas de seguridad de una organización, decide cuáles son incidentes reales, los investiga y propone cómo contenerlos. Trabaja con herramientas como XDR y SIEM y deja constancia de cada caso.',
      },
      {
        q: '¿Dónde trabajas?',
        a: 'En el SOC de Dagram, en Barcelona. Vivo en Badalona.',
      },
      {
        q: '¿Qué formación tienes?',
        a: 'Estudio el ciclo superior de Administración de Sistemas Informáticos en Red (itinerario Ciberseguridad) en el Col·legi Cultural, y tengo las certificaciones de TrendAI, Fortinet y Microsoft que se listan arriba.',
      },
      {
        q: '¿Ayudas a empresas de Badalona con un ciberataque?',
        a: 'No ofrezco servicios: esta es mi web personal. Si tu empresa ha sufrido un incidente, llama al 017 de INCIBE, que es gratuito y confidencial. En el blog explico qué hacer en la primera hora.',
      },
      {
        q: '¿Cómo contacto contigo?',
        a: 'Por LinkedIn o por el formulario de contacto de la portada.',
      },
    ],
    ctaContact: 'Contactar',
    ctaHome: 'Ver el portfolio completo',
    back: 'Volver al inicio',
  },
  en: {
    path: socAlternates.en,
    title: 'SOC Analyst in Barcelona & Badalona | Eduardo Olivares',
    description:
      'SOC analyst in Barcelona and Badalona, Spain, focused on cloud security: TrendAI Vision One triage, Microsoft 365 and Defender, IAM and AI automation.',
    breadcrumb: 'SOC analyst in Barcelona',
    kicker: 'Profile / SOC',
    h1: 'SOC Analyst in Barcelona and Badalona',
    answer:
      'I am Eduardo Olivares, a cybersecurity analyst in a SOC in Barcelona (Dagram), and I live in Badalona. My focus is cloud security: I triage alerts in TrendAI Vision One and work with Microsoft 365 and Defender, where most of the incidents I see begin. I also support identity and access management, automate security reporting with Python and work on AI governance. I hold certifications from TrendAI, Fortinet and Microsoft.',
    sections: [
      {
        h: 'What I do in the SOC',
        items: [
          'Alert triage and prioritisation in TrendAI Vision One (XDR).',
          'Cloud incidents in Microsoft 365 and Defender: a stolen session, an app with too many permissions, a policy nobody tightened. When a case needs it, I investigate in Entra ID.',
          'Investigating email, identity and endpoint incidents: what happened, who is affected and what to contain first.',
          'IAM support: onboarding, offboarding and access reviews.',
          'Security reports automated with Python, so they do not rely on copying data by hand.',
          'I have worked on SentinelOne and Microsoft Defender deployment projects.',
        ],
      },
      {
        h: 'AI: governance and automation',
        items: [
          'Governance: I write about what permissions AI agents get, what data leaves through AI assistants and what happens with AI nobody approved. My references are the OWASP Top 10 for LLM Applications, MITRE ATLAS and NIST AI RMF.',
          'Automation: with Python, our threat, vulnerability and monthly reports went from weeks of manual work to under an hour. I also use AI to speed up investigations.',
          'Open projects on GitHub: Vigía, an OSINT agent on a local LLM that prioritises exposure with CISA KEV and EPSS, and a phishing triage study on 7,822 real emails.',
        ],
      },
      {
        h: 'Tools',
        items: [
          'TrendAI Vision One: Security Operations, Cloud Security, Identity Security, Email & Collaboration Security, Threat Intelligence and AI Security.',
          'Microsoft 365, Microsoft Defender and Entra ID; SentinelOne.',
          'Fortinet: FortiGate and FortiAnalyzer.',
          'Python for automation and analysis; Active Directory and Windows Server.',
        ],
      },
      {
        h: 'Certifications',
        items: [
          'Seven TrendAI Vision One certifications (Cloud, Identity, Email & Collaboration, SecOps, Threat Intelligence, AI Security and Platform Advanced).',
          'Fortinet NSE 3, Fortinet Certified Associate Cybersecurity and FortiGate 7.6 Operator.',
          'Microsoft Azure AI Fundamentals.',
          'The full, verifiable list is in the certifications section of the home page.',
        ],
      },
      {
        h: 'L1 and L2 in a SOC',
        items: [
          'L1 is the first pass: review each alert, rule out false positives and escalate what is real with the context already gathered.',
          'L2 is the deep investigation: timeline, scope, affected accounts and devices, and a containment proposal.',
          'My role covers both levels.',
        ],
      },
      {
        h: 'Badalona, Barcelona or remote',
        items: [
          'I live in Badalona and work in Barcelona.',
          "I'm open to hearing about SOC and Blue Team roles in Barcelona (on-site or hybrid) or remote.",
          'On the blog I publish practical guides for small businesses and individuals in the Barcelona area: what to do after clicking a phishing link, the first 24 hours of a ransomware attack and ten basic measures for a small business.',
        ],
      },
    ],
    faqTitle: 'Frequently asked questions',
    faq: [
      {
        q: 'What does a SOC analyst do?',
        a: 'They watch an organisation\'s security alerts, decide which ones are real incidents, investigate them and recommend how to contain them. They work with tools such as XDR and SIEM and document every case.',
      },
      {
        q: 'Where do you work?',
        a: 'In the SOC at Dagram, in Barcelona. I live in Badalona.',
      },
      {
        q: 'What is your background?',
        a: 'I am studying the higher-level Network Systems Administration programme (cybersecurity track) at Col·legi Cultural, and I hold the TrendAI, Fortinet and Microsoft certifications listed above.',
      },
      {
        q: 'Do you help Badalona businesses after a cyberattack?',
        a: "I don't offer services: this is my personal site. If your business has had an incident, call INCIBE's 017 line, which is free and confidential. On the blog I explain what to do in the first hour.",
      },
      {
        q: 'How can I contact you?',
        a: 'Through LinkedIn or the contact form on the home page.',
      },
    ],
    ctaContact: 'Get in touch',
    ctaHome: 'See the full portfolio',
    back: 'Back to home',
  },
  ca: {
    path: socAlternates.ca,
    title: 'Analista SOC a Barcelona i Badalona | Eduardo Olivares',
    description:
      'Analista SOC a Barcelona i Badalona centrat en seguretat cloud: triatge a TrendAI Vision One, Microsoft 365 i Defender, IAM i automatització amb IA.',
    breadcrumb: 'Analista SOC a Barcelona',
    kicker: 'Perfil / SOC',
    h1: 'Analista SOC a Barcelona i Badalona',
    answer:
      'Sóc l\'Eduardo Olivares, analista de ciberseguretat en un SOC de Barcelona (Dagram) i visc a Badalona. El meu focus és la seguretat cloud: faig triatge d\'alertes a TrendAI Vision One i treballo amb Microsoft 365 i Defender, que és on comencen gairebé tots els incidents que veig. També dono suport d\'IAM, automatitzo els informes amb Python i treballo la governança de la IA. Estic certificat per TrendAI, Fortinet i Microsoft.',
    sections: [
      {
        h: 'Què faig al SOC',
        items: [
          'Triatge i priorització d\'alertes a TrendAI Vision One (XDR).',
          "Incidents cloud a Microsoft 365 i Defender: una sessió robada, una aplicació amb massa permisos, una política que ningú no va endurir. Quan el cas ho demana, investigo a Entra ID.",
          'Investigació d\'incidents de correu, identitat i endpoint: què ha passat, a qui afecta i què es conté primer.',
          "Suport d'IAM: altes, baixes i revisions de permisos.",
          'Informes de seguretat automatitzats amb Python, perquè no depenguin de copiar dades a mà.',
          "He participat en projectes d'implantació de SentinelOne i Microsoft Defender.",
        ],
      },
      {
        h: 'IA: governança i automatització',
        items: [
          "Governança: escric sobre quins permisos reben els agents d'IA, quines dades surten pels assistents i què passa amb la IA que ningú ha aprovat. Faig servir com a referència l'OWASP Top 10 per a aplicacions de LLM, MITRE ATLAS i NIST AI RMF.",
          "Automatització: amb Python, els informes d'amenaces, de vulnerabilitats i el mensual han passat de setmanes de feina manual a menys d'una hora. També faig servir IA per accelerar les investigacions.",
          "Projectes oberts a GitHub: Vigía, un agent OSINT amb un LLM local que prioritza l'exposició amb CISA KEV i EPSS, i un estudi de triatge de phishing sobre 7.822 correus reals.",
        ],
      },
      {
        h: 'Amb quines eines',
        items: [
          'TrendAI Vision One: Security Operations, Cloud Security, Identity Security, Email & Collaboration Security, Threat Intelligence i AI Security.',
          'Microsoft 365, Microsoft Defender i Entra ID; SentinelOne.',
          'Fortinet: FortiGate i FortiAnalyzer.',
          'Python per a automatització i anàlisi; Active Directory i Windows Server.',
        ],
      },
      {
        h: 'Certificacions',
        items: [
          'Set certificacions TrendAI Vision One (Cloud, Identity, Email & Collaboration, SecOps, Threat Intelligence, AI Security i Platform Advanced).',
          'Fortinet NSE 3, Fortinet Certified Associate Cybersecurity i FortiGate 7.6 Operator.',
          'Microsoft Azure AI Fundamentals.',
          'La llista completa i verificable és a la secció de certificacions de la portada.',
        ],
      },
      {
        h: 'L1 i L2 en un SOC',
        items: [
          'L1 és la primera revisió: mirar cada alerta, descartar els falsos positius i escalar el que és real amb el context ja recollit.',
          'L2 és la investigació a fons: línia de temps, abast, comptes i equips afectats, i la proposta de contenció.',
          'La meva feina cobreix els dos nivells.',
        ],
      },
      {
        h: 'Badalona, Barcelona o en remot',
        items: [
          'Visc a Badalona i treballo a Barcelona.',
          'Escolto ofertes de SOC i Blue Team a Barcelona (presencial o híbrid) o en remot.',
          "Al blog publico guies pràctiques per a pimes i particulars de l'àrea de Barcelona: què fer després d'un clic en un phishing, les primeres 24 hores d'un ransomware i deu mesures bàsiques per a una pime.",
        ],
      },
    ],
    faqTitle: 'Preguntes freqüents',
    faq: [
      {
        q: 'Què fa un analista SOC?',
        a: 'Vigila les alertes de seguretat d\'una organització, decideix quines són incidents reals, les investiga i proposa com contenir-les. Treballa amb eines com XDR i SIEM i deixa constància de cada cas.',
      },
      {
        q: 'On treballes?',
        a: 'Al SOC de Dagram, a Barcelona. Visc a Badalona.',
      },
      {
        q: 'Quina formació tens?',
        a: 'Estudio el cicle superior d\'Administració de Sistemes Informàtics en Xarxa (itinerari Ciberseguretat) al Col·legi Cultural, i tinc les certificacions de TrendAI, Fortinet i Microsoft que es llisten a dalt.',
      },
      {
        q: "Ajudes empreses de Badalona després d'un ciberatac?",
        a: "No ofereixo serveis: aquest és el meu web personal. Si la teva empresa ha patit un incident, truca al 017 d'INCIBE, que és gratuït i confidencial. Al blog explico què fer la primera hora.",
      },
      {
        q: 'Com puc contactar amb tu?',
        a: 'Per LinkedIn o pel formulari de contacte de la portada.',
      },
    ],
    ctaContact: 'Contactar',
    ctaHome: 'Veure el portfolio complet',
    back: 'Tornar a l\'inici',
  },
};

/** Articulos del blog que respaldan la pagina SOC (slugs reales; solo se muestran los que existan). */
export const socArticleSlugs: Record<Lang, string[]> = {
  es: [
    'que-hace-un-analista-soc-un-dia-de-trabajo-real',
    'ciberataque-o-ciberestafa-en-badalona-a-quien-llamar-y-que-hacer',
    'triaje-de-alertas-en-un-soc-en-que-orden-mirar',
    'xdr-vs-siem-vs-edr-diferencias-en-un-soc',
    'certificaciones-para-empezar-como-analista-soc',
    'he-hecho-clic-en-un-phishing-que-hacer-ahora',
    'de-soporte-tecnico-a-soc-lo-que-cambio-no-fue-el-puesto',
    'ransomware-que-hacer-en-las-primeras-24-horas',
    'ciberseguridad-para-pymes-en-barcelona-diez-medidas',
    'kql-para-analistas-soc-consultas-base-defender',
    'eventos-de-windows-para-triaje-soc-4624-4625-4688',
  ],
  en: [
    'what-does-a-soc-analyst-do-a-real-workday',
    'cyberattack-or-online-scam-in-badalona-who-to-call-and-what-to-do',
    'xdr-vs-siem-vs-edr-differences-in-a-soc',
    'clicked-a-phishing-link-what-to-do-now',
    'cybersecurity-for-small-businesses-in-barcelona-ten-measures',
    'kql-for-soc-analysts-base-queries-in-defender',
    'windows-events-for-soc-triage-4624-4625-4688',
    'ai-in-the-soc-what-it-automates-today-and-what-stays-human',
  ],
  ca: [
    'que-fa-un-analista-soc-un-dia-de-feina-real',
    'ciberatac-o-ciberestafa-a-badalona-a-qui-trucar-i-que-fer',
    'triatge-alertes-en-un-soc-en-quin-ordre-mirar',
    'xdr-siem-i-edr-diferencies-en-un-soc',
    'certificacions-per-comencar-com-a-analista-soc-quines-valen-la-pena',
    'he-fet-clic-a-un-phishing-que-fer-ara-mateix',
    'de-suport-tecnic-a-soc-el-que-va-canviar-no-va-ser-el-lloc',
    'ransomware-que-fer-en-les-primeres-24-hores',
    'ciberseguretat-per-a-pimes-a-barcelona-i-badalona-deu-mesures',
    'kql-per-a-analistes-soc-consultes-base-a-defender',
    'esdeveniments-de-windows-per-al-triatge-soc-4624-4625-4688',
  ],
};

export const socArticlesTitle: Record<Lang, string> = {
  es: 'Artículos sobre trabajo en un SOC',
  en: 'Articles on working in a SOC',
  ca: 'Articles sobre la feina en un SOC',
};

/** Firma de autor de cada artículo: enlaza a la página SOC del idioma. */
export const authorByline: Record<Lang, { before: string; link: string; after: string }> = {
  es: { before: 'Escrito por Eduardo Olivares, ', link: 'analista SOC en Barcelona', after: '.' },
  en: { before: 'Written by Eduardo Olivares, ', link: 'SOC analyst in Barcelona', after: '.' },
  ca: { before: 'Escrit per Eduardo Olivares, ', link: 'analista SOC a Barcelona', after: '.' },
};

/** Ruta de un artículo del blog en el idioma dado. */
export function blogPostPath(lang: Lang, slug: string): string {
  return `${lang === 'es' ? '' : `/${lang}`}/blog/post/${slug}/`;
}

/** Artículos curados que existen de verdad (los que falten en la API se omiten). */
export function pickSocArticles<T extends { slug: string }>(lang: Lang, available: T[]): T[] {
  const bySlug = new Map(available.map((p) => [p.slug, p]));
  return socArticleSlugs[lang].flatMap((s) => (bySlug.has(s) ? [bySlug.get(s)!] : []));
}
