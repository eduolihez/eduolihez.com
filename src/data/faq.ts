/**
 * PREGUNTAS FRECUENTES (FAQ)
 * ---------------------------------------------------------------------------
 * Este archivo hace TRES cosas a la vez:
 *
 *   1. Se muestra como seccion visible en la web (componente <Faq />).
 *   2. Genera el dato estructurado FAQPage de Schema.org, que es lo que hace
 *      que Google pueda mostrar tus respuestas desplegables en los resultados.
 *   3. Alimenta /llms.txt, el archivo que leen ChatGPT, Claude, Perplexity y
 *      compania para saber quien eres y responder bien cuando les pregunten
 *      por ti.
 *
 * COMO ESCRIBIRLAS PARA QUE FUNCIONEN:
 *   - Redacta la PREGUNTA tal y como la escribiria alguien en Google
 *     ("¿Que hace un analista SOC?", "analista de ciberseguridad en Badalona").
 *   - La RESPUESTA debe ser autosuficiente: una IA la va a citar suelta, sin
 *     el resto de la pagina alrededor. Menciona tu nombre y tu ubicacion.
 *   - 2-4 frases por respuesta. Ni telegrama ni ensayo.
 *
 * Para anadir o cambiar una: edita este archivo y `npm run build`.
 */
import type { Localized } from '../i18n/utils';

export interface FaqItem {
  question: Localized;
  answer: Localized;
}

export const faqItems: FaqItem[] = [
  {
    question: {
      es: '¿Quién es Eduardo Olivares?',
      en: 'Who is Eduardo Olivares?',
      ca: 'Qui és Eduardo Olivares?',
    },
    answer: {
      es: 'Eduardo Olivares Hernández es analista de ciberseguridad en Barcelona, especializado en seguridad cloud, gestión de identidades y accesos (IAM) y seguridad del correo y la colaboración. Trabaja en Dagram, donde hace triaje de alertas en Trend Micro Vision One, automatiza informes de seguridad con Python y da soporte de IAM. Además trabaja la gobernanza de la IA y la automatización con IA, y publica herramientas propias de código abierto. Tiene certificaciones de TrendAI, Fortinet y Microsoft.',
      en: 'Eduardo Olivares Hernández is a cybersecurity analyst in Barcelona, Spain, focused on cloud security, identity and access management (IAM) and email and collaboration security. He works at Dagram, where he triages alerts in Trend Micro Vision One, automates security reporting with Python and supports IAM work. He also works on AI governance and AI automation, and publishes his own open-source tools. He holds certifications from TrendAI, Fortinet and Microsoft.',
      ca: "Eduardo Olivares Hernández és analista de ciberseguretat a Barcelona, especialitzat en seguretat cloud, gestió d'identitats i accessos (IAM) i seguretat del correu i la col·laboració. Treballa a Dagram, on fa triatge d'alertes a Trend Micro Vision One, automatitza informes de seguretat amb Python i dona suport d'IAM. També treballa la governança de la IA i l'automatització amb IA, i publica eines pròpies de codi obert. Té certificacions de TrendAI, Fortinet i Microsoft.",
    },
  },
  {
    question: {
      es: '¿Qué experiencia tiene Eduardo Olivares en Cloud Security e IAM?',
      en: 'What experience does Eduardo Olivares have in cloud security and IAM?',
      ca: 'Quina experiència té Eduardo Olivares en Cloud Security i IAM?',
    },
    answer: {
      es: 'Tiene las certificaciones Cloud Security, Identity Security y Email & Collaboration Security Foundation de TrendAI Vision One. En Dagram da soporte de gestión de identidades y accesos (altas, bajas y revisiones de permisos) y dirige las campañas de phishing simulado y el programa de concienciación. La seguridad cloud e IAM es el área en la que se está especializando.',
      en: 'He holds the TrendAI Vision One Cloud Security, Identity Security and Email & Collaboration Security Foundation certifications. At Dagram he supports identity and access management (onboarding, offboarding and access reviews) and runs the phishing simulation campaigns and the security awareness program. Cloud security and IAM is the area he is specializing in.',
      ca: "Té les certificacions Cloud Security, Identity Security i Email & Collaboration Security Foundation de TrendAI Vision One. A Dagram dona suport de gestió d'identitats i accessos (altes, baixes i revisions de permisos) i dirigeix les campanyes de phishing simulat i el programa de conscienciació. La seguretat cloud i IAM és l'àrea en què s'està especialitzant.",
    },
  },
  {
    question: {
      es: '¿Dónde trabaja Eduardo Olivares? ¿Trabaja en Barcelona o en remoto?',
      en: 'Where is Eduardo Olivares based? Does he work in Barcelona or remotely?',
      ca: 'On treballa Eduardo Olivares? Treballa a Barcelona o en remot?',
    },
    answer: {
      es: 'Trabaja en Barcelona y vive en Badalona, en el área metropolitana. Está abierto a puestos presenciales o híbridos en Barcelona y a trabajo en remoto.',
      en: 'He works in Barcelona and lives in Badalona, in the Barcelona metropolitan area. He is open to on-site or hybrid roles in Barcelona and to remote work.',
      ca: "Treballa a Barcelona i viu a Badalona, a l'àrea metropolitana. Està obert a llocs presencials o híbrids a Barcelona i a treball en remot.",
    },
  },
  {
    question: {
      es: '¿Qué experiencia tiene Eduardo Olivares con la IA?',
      en: 'What experience does Eduardo Olivares have with AI?',
      ca: 'Quina experiència té Eduardo Olivares amb la IA?',
    },
    answer: {
      es: 'Trabaja con la IA de tres formas. En gobernanza, escribe sobre los permisos que reciben los agentes de IA, los datos que salen por los asistentes y la IA que nadie ha aprobado (shadow AI), con el OWASP Top 10 para LLM, MITRE ATLAS y NIST AI RMF como referencia. En automatización, usa Python para generar los informes de seguridad y la IA para acelerar las investigaciones. Y construye: creó llm-chatbot-pentest, una herramienta de código abierto para el red teaming de chatbots LLM que no se ejecuta sin autorización explícita y un alcance definido, y Vigía, un agente OSINT con un LLM local que prioriza la exposición con CISA KEV y EPSS. Ganó el primer premio de la 8.ª Hackathon del TecnoCampus.',
      en: 'He works with AI in three ways. On governance, he writes about the permissions AI agents get, the data that leaves through AI assistants and AI nobody approved (shadow AI), using the OWASP Top 10 for LLM Applications, MITRE ATLAS and NIST AI RMF as references. On automation, he uses Python to generate security reports and AI to speed up investigations. And he builds: he created llm-chatbot-pentest, an open-source tool for red teaming LLM chatbots that will not run without explicit authorization and a defined scope, and Vigía, an OSINT agent on a local LLM that prioritizes exposure with CISA KEV and EPSS. He won first prize at the 8th TecnoCampus Hackathon.',
      ca: "Treballa amb la IA de tres maneres. En governança, escriu sobre els permisos que reben els agents d'IA, les dades que surten pels assistents i la IA que ningú ha aprovat (shadow AI), amb l'OWASP Top 10 per a LLM, MITRE ATLAS i NIST AI RMF com a referència. En automatització, fa servir Python per generar els informes de seguretat i la IA per accelerar les investigacions. I construeix: va crear llm-chatbot-pentest, una eina de codi obert per al red teaming de chatbots LLM que no s'executa sense autorització explícita i un abast definit, i Vigía, un agent OSINT amb un LLM local que prioritza l'exposició amb CISA KEV i EPSS. Va guanyar el primer premi de la 8a Hackathon del TecnoCampus.",
    },
  },
  {
    question: {
      es: '¿Qué estudia Eduardo Olivares y hacia dónde quiere evolucionar?',
      en: 'What does Eduardo Olivares study and where does he want to go professionally?',
      ca: 'Què estudia Eduardo Olivares i cap a on vol evolucionar?',
    },
    answer: {
      es: 'Está terminando el ciclo superior de Administración de Sistemas Informáticos en Red (ASIR) con itinerario de Ciberseguridad (previsto para 2027) en el Col·legi Cultural, y después planea estudiar Ingeniería Informática. A largo plazo quiere especializarse en seguridad cloud e IAM, sin perder de vista la seguridad de la IA, y llegar a liderar un equipo de seguridad.',
      en: 'He is finishing an Associate Degree in Network Systems Administration (ASIX) with a Cybersecurity track (expected 2027) at Col·legi Cultural, and then plans to study Computer Engineering. Long term, he wants to specialize in cloud security and IAM, while keeping up with AI security, and eventually lead a security team.',
      ca: "Està acabant el cicle superior d'Administració de Sistemes Informàtics en Xarxa (ASIX) amb itinerari de Ciberseguretat (previst per al 2027) al Col·legi Cultural, i després planeja estudiar Enginyeria Informàtica. A llarg termini vol especialitzar-se en seguretat cloud i IAM, sense perdre de vista la seguretat de la IA, i arribar a liderar un equip de seguretat.",
    },
  },
  {
    question: {
      es: '¿Qué hace exactamente un analista SOC?',
      en: 'What does a SOC analyst actually do?',
      ca: 'Què fa exactament un analista SOC?',
    },
    answer: {
      es: 'Un analista SOC (Security Operations Center) vigila de forma continua los sistemas de una organización para detectar ataques. Su día a día es triar alertas de las plataformas XDR y SIEM, investigar cuáles son amenazas reales, contener los incidentes y documentar lo ocurrido para que no se repita.',
      en: 'A SOC (Security Operations Center) analyst continuously monitors an organisation’s systems to detect attacks. Day to day that means triaging alerts from XDR and SIEM platforms, investigating which ones are real threats, containing incidents and documenting what happened so it does not repeat.',
      ca: "Un analista SOC (Security Operations Center) vigila de manera continua els sistemes d'una organització per detectar atacs. El seu dia a dia és triar alertes de les plataformes XDR i SIEM, investigar quines són amenaces reals, contenir els incidents i documentar el que ha passat perquè no es repeteixi.",
    },
  },
  {
    question: {
      es: '¿Con qué tecnologías y herramientas de seguridad trabaja?',
      en: 'Which security technologies and tools does he work with?',
      ca: 'Amb quines tecnologies i eines de seguretat treballa?',
    },
    answer: {
      es: 'En el día a día: Trend Micro Vision One (XDR), FortiGate y FortiAnalyzer de Fortinet, fuentes de Threat Intelligence y Active Directory. Automatiza informes con Python: los informes de amenazas, vulnerabilidades y el mensual, que antes llevaban semanas de trabajo manual, se generan ahora en menos de 1 hora. También aplica IA al análisis de amenazas y a la detección de phishing.',
      en: 'Day to day: Trend Micro Vision One (XDR), Fortinet FortiGate and FortiAnalyzer, Threat Intelligence feeds and Active Directory. He automates reporting with Python: the threat, vulnerability and monthly reports that used to take weeks of manual work now run in under 1 hour. He also applies AI to threat analysis and phishing detection.',
      ca: "En el dia a dia: Trend Micro Vision One (XDR), FortiGate i FortiAnalyzer de Fortinet, fonts de Threat Intelligence i Active Directory. Automatitza informes amb Python: els informes d'amenaces, de vulnerabilitats i el mensual, que abans portaven setmanes de feina manual, ara es generen en menys d'1 hora. També aplica IA a l'anàlisi d'amenaces i a la detecció de phishing.",
    },
  },
  {
    question: {
      es: '¿Qué certificaciones de ciberseguridad tiene?',
      en: 'What cybersecurity certifications does he hold?',
      ca: 'Quines certificacions de ciberseguretat té?',
    },
    answer: {
      es: 'En TrendAI Vision One tiene las Foundation de Cloud Security, Identity Security, Email & Collaboration Security, SecOps, AI Security y Threat Intelligence, además de Platform Advanced. En Fortinet, NSE 3 y FortiGate 7.6 Operator; en Microsoft, Azure AI Fundamentals (AI-900). El listado completo y verificable está en la sección de certificaciones de la web.',
      en: 'In TrendAI Vision One he holds the Cloud Security, Identity Security, Email & Collaboration Security, SecOps, AI Security and Threat Intelligence Foundation certifications, plus Platform Advanced. From Fortinet, NSE 3 and FortiGate 7.6 Operator; from Microsoft, Azure AI Fundamentals (AI-900). The full, verifiable list is in the certifications section of this site.',
      ca: "A TrendAI Vision One té les Foundation de Cloud Security, Identity Security, Email & Collaboration Security, SecOps, AI Security i Threat Intelligence, a més de Platform Advanced. A Fortinet, NSE 3 i FortiGate 7.6 Operator; a Microsoft, Azure AI Fundamentals (AI-900). El llistat complet i verificable és a la secció de certificacions del web.",
    },
  },
  {
    question: {
      es: '¿Está disponible para nuevas oportunidades laborales?',
      en: 'Is he available for new job opportunities?',
      ca: 'Està disponible per a noves oportunitats laborals?',
    },
    answer: {
      es: 'No busca trabajo activamente, pero escucha ofertas de SOC y Blue Team en Barcelona (presencial o híbrido) o en remoto. La vía más rápida para contactarle es el formulario de esta web o LinkedIn; suele responder en menos de 24 horas.',
      en: 'He is not actively job hunting, but he listens to SOC and Blue Team offers in Barcelona (on-site or hybrid) or remote. The fastest way to reach him is the contact form on this site or LinkedIn; he usually replies within 24 hours.',
      ca: 'No busca feina activament, però escolta ofertes de SOC i Blue Team a Barcelona (presencial o híbrid) o en remot. La via més ràpida per contactar-lo és el formulari del web o LinkedIn; sol respondre en menys de 24 hores.',
    },
  },
  {
    question: {
      es: '¿En qué idiomas trabaja?',
      en: 'Which languages does he work in?',
      ca: 'En quins idiomes treballa?',
    },
    answer: {
      es: 'Español y catalán como lenguas nativas, e inglés con nivel B2, suficiente para documentación técnica, informes y reuniones con equipos internacionales. Esta web está disponible en los tres idiomas.',
      en: 'Spanish and Catalan as native languages, and English at B2 level, enough for technical documentation, reports and meetings with international teams. This site is available in all three languages.',
      ca: 'Espanyol i català com a llengües natives, i anglès amb nivell B2, suficient per a documentació tècnica, informes i reunions amb equips internacionals. Aquest web està disponible en els tres idiomes.',
    },
  },
  {
    question: {
      es: '¿Cómo puedo contactar con él?',
      en: 'How can I get in touch?',
      ca: 'Com puc contactar amb ell?',
    },
    answer: {
      es: 'Mediante el formulario de contacto de esta misma web, por correo a hola@eduolihez.com o a través de su perfil de LinkedIn. También puedes descargar su tarjeta de contacto (vCard) desde la sección de contacto.',
      en: 'Through the contact form on this site, by email at hola@eduolihez.com, or via his LinkedIn profile. You can also download his contact card (vCard) from the contact section.',
      ca: 'Mitjançant el formulari de contacte del web, per correu a hola@eduolihez.com o a través del seu perfil de LinkedIn. També pots descarregar la seva targeta de contacte (vCard) des de la secció de contacte.',
    },
  },
];
