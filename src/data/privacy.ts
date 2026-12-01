/**
 * Politica de privacidad: contenido en es/en/ca.
 *
 * Todo lo que se afirma aqui sale de la configuracion real: sitio estatico en
 * Cloudflare (Workers), Cloudflare Web Analytics sin cookies, formulario en
 * worker/contact.ts y correo con Email Routing. Si cambia algo de lo que se
 * recoge o de cuanto se guarda, hay que actualizar este fichero Y
 * `PRIVACY_UPDATED`.
 */
import type { Lang } from '../i18n/ui';

export type Localized = Record<Lang, string>;

/** Fecha ISO de la ultima revision del texto. */
export const PRIVACY_UPDATED = '2026-12-01';

/** Rutas de la politica en cada idioma (hreflang, footer, banner). */
export const privacyPaths: Record<Lang, string> = {
  es: '/privacy/',
  en: '/en/privacy/',
  ca: '/ca/privacitat/',
};

export interface PrivacySection {
  id: string;
  title: Localized;
  /** Parrafos sueltos. */
  body?: Localized[];
  /** Lista con vinetas, tras los parrafos. */
  list?: Localized[];
}

export const privacyMeta = {
  title: {
    es: 'Política de privacidad | Eduardo Olivares',
    en: 'Privacy policy | Eduardo Olivares',
    ca: 'Política de privacitat | Eduardo Olivares',
  } as Localized,
  description: {
    es: 'Qué datos recoge eduolihez.com, para qué, cuánto tiempo se guardan y cómo ejercer tus derechos. Analítica sin cookies, sin publicidad y sin perfiles.',
    en: 'What data eduolihez.com collects, why, how long it is kept and how to exercise your rights. Cookieless analytics, no advertising and no profiling.',
    ca: "Quines dades recull eduolihez.com, per a què, quant de temps es guarden i com exercir els teus drets. Analítica sense galetes, sense publicitat i sense perfils.",
  } as Localized,
  h1: {
    es: 'Política de privacidad',
    en: 'Privacy policy',
    ca: 'Política de privacitat',
  } as Localized,
  lede: {
    es: 'Esta web es un portfolio personal. Recoge lo mínimo para funcionar, medir cuántas personas la visitan y poder contestarte si me escribes. No hay publicidad, ni perfiles, ni venta de datos.',
    en: 'This site is a personal portfolio. It collects the minimum needed to work, to measure how many people visit and to be able to reply if you write to me. There is no advertising, no profiling and no selling of data.',
    ca: "Aquest web és un portfolio personal. Recull el mínim per funcionar, mesurar quantes persones el visiten i poder contestar-te si m'escrius. No hi ha publicitat, ni perfils, ni venda de dades.",
  } as Localized,
  updatedLabel: {
    es: 'Última actualización',
    en: 'Last updated',
    ca: 'Última actualització',
  } as Localized,
  back: {
    es: 'Volver al inicio',
    en: 'Back to home',
    ca: "Tornar a l'inici",
  } as Localized,
  breadcrumb: {
    es: 'Privacidad',
    en: 'Privacy',
    ca: 'Privacitat',
  } as Localized,
  /** Texto del enlace del pie. */
  footerLabel: {
    es: 'Privacidad',
    en: 'Privacy',
    ca: 'Privacitat',
  } as Localized,
};

const email = 'hola@eduolihez.com';

export const privacySections: PrivacySection[] = [
  {
    id: 'responsable',
    title: { es: 'Quién es el responsable', en: 'Who is responsible', ca: 'Qui és el responsable' },
    body: [
      {
        es: `El responsable del tratamiento es Eduardo Olivares Hernández (Badalona, España), a título personal. Puedes escribirme a ${email}.`,
        en: `The data controller is Eduardo Olivares Hernández (Badalona, Spain), acting as an individual. You can write to me at ${email}.`,
        ca: `El responsable del tractament és Eduardo Olivares Hernández (Badalona, Espanya), a títol personal. Em pots escriure a ${email}.`,
      },
    ],
  },
  {
    id: 'datos',
    title: { es: 'Qué datos trato y para qué', en: 'What data I process and why', ca: 'Quines dades tracto i per a què' },
    body: [
      {
        es: 'Hay dos tratamientos, y el segundo solo ocurre si me escribes.',
        en: 'There are two processing activities, and the second only happens if you write to me.',
        ca: 'Hi ha dos tractaments, i el segon només passa si m’escrius.',
      },
    ],
    list: [
      {
        es: 'Estadísticas de visitas. La web usa Cloudflare Web Analytics, que mide visitas de forma agregada y sin cookies: páginas vistas, país, tipo de dispositivo, navegador y rendimiento de carga. No guarda nada en tu navegador ni te sigue entre sitios, y yo solo veo totales, no a personas concretas. Base jurídica: interés legítimo en saber si la web funciona y qué se lee (art. 6.1.f RGPD).',
        en: 'Visit statistics. The site uses Cloudflare Web Analytics, which measures visits in aggregate and without cookies: page views, country, device type, browser and load performance. It stores nothing in your browser and does not follow you across sites, and I only see totals, not individual people. Legal basis: legitimate interest in knowing whether the site works and what gets read (GDPR art. 6.1.f).',
        ca: 'Estadístiques de visites. El web fa servir Cloudflare Web Analytics, que mesura visites de forma agregada i sense galetes: pàgines vistes, país, tipus de dispositiu, navegador i rendiment de càrrega. No guarda res al teu navegador ni et segueix entre llocs, i jo només veig totals, no persones concretes. Base jurídica: interès legítim a saber si el web funciona i què es llegeix (art. 6.1.f RGPD).',
      },
      {
        es: `Formulario de contacto. Si me escribes recibo tu nombre, tu email, el asunto y el mensaje, además de tu IP y tu user-agent (estos dos últimos, para frenar el spam). Me llegan por correo a ${email} y los uso solo para contestarte; no se guardan en ninguna base de datos de la web. Base jurídica: tu petición de contacto y mi interés legítimo en responder y evitar abusos (art. 6.1.b y 6.1.f RGPD). El formulario usa Cloudflare Turnstile, un captcha invisible que envía a Cloudflare datos técnicos de tu navegador para distinguir personas de bots.`,
        en: `Contact form. If you write to me I receive your name, email, subject and message, plus your IP and user-agent (the last two to stop spam). They reach me by email at ${email} and I use them only to reply; they are not kept in any database on the site. Legal basis: your contact request and my legitimate interest in replying and preventing abuse (GDPR art. 6.1.b and 6.1.f). The form uses Cloudflare Turnstile, an invisible captcha that sends technical browser data to Cloudflare to tell people from bots.`,
        ca: `Formulari de contacte. Si m'escrius rebo el teu nom, el teu email, l'assumpte i el missatge, a més de la teva IP i el teu user-agent (aquests dos últims, per frenar l'spam). Em arriben per correu a ${email} i els faig servir només per contestar-te; no es guarden en cap base de dades del web. Base jurídica: la teva petició de contacte i el meu interès legítim a respondre i evitar abusos (art. 6.1.b i 6.1.f RGPD). El formulari fa servir Cloudflare Turnstile, un captcha invisible que envia a Cloudflare dades tècniques del teu navegador per distingir persones de bots.`,
      },
    ],
  },
  {
    id: 'cookies',
    title: { es: 'Cookies y almacenamiento local', en: 'Cookies and local storage', ca: 'Galetes i emmagatzematge local' },
    body: [
      {
        es: 'La web no instala ninguna cookie ni pide consentimiento para ello. Lo único que guarda en tu navegador es tu preferencia de tema claro u oscuro (localStorage), que no sale de tu dispositivo.',
        en: 'The site sets no cookies and so asks for no consent. The only thing it stores in your browser is your light or dark theme preference (localStorage), which never leaves your device.',
        ca: 'El web no instal·la cap galeta ni demana consentiment per a això. L’única cosa que guarda al teu navegador és la preferència de tema clar o fosc (localStorage), que no surt del teu dispositiu.',
      },
      {
        es: 'Cloudflare puede usar sus propias cookies técnicas de seguridad (por ejemplo, para detectar bots) cuando la protección lo requiere. No sirven para publicidad ni seguimiento.',
        en: 'Cloudflare may use its own technical security cookies (for example, to detect bots) when protection requires it. They are not used for advertising or tracking.',
        ca: 'Cloudflare pot fer servir les seves pròpies galetes tècniques de seguretat (per exemple, per detectar bots) quan la protecció ho requereix. No serveixen per a publicitat ni seguiment.',
      },
    ],
  },
  {
    id: 'conservacion',
    title: { es: 'Cuánto tiempo los guardo', en: 'How long I keep it', ca: 'Quant de temps ho guardo' },
    list: [
      {
        es: 'Estadísticas de visitas: son agregadas y las conserva Cloudflare según su propia política; no contienen datos que te identifiquen.',
        en: 'Visit statistics: they are aggregated and kept by Cloudflare under its own policy; they hold no data that identifies you.',
        ca: 'Estadístiques de visites: són agregades i les conserva Cloudflare segons la seva pròpia política; no contenen dades que t’identifiquin.',
      },
      {
        es: 'Mensajes de contacto: el tiempo necesario para atender tu consulta y su seguimiento. Puedes pedirme que los borre cuando quieras.',
        en: 'Contact messages: as long as needed to handle your enquiry and follow-up. You can ask me to delete them at any time.',
        ca: 'Missatges de contacte: el temps necessari per atendre la teva consulta i el seu seguiment. Em pots demanar que els esborri quan vulguis.',
      },
    ],
  },
  {
    id: 'terceros',
    title: { es: 'Con quién se comparten', en: 'Who it is shared with', ca: 'Amb qui es comparteixen' },
    body: [
      {
        es: 'No vendo ni cedo datos. Solo intervienen proveedores técnicos que los tratan por mi cuenta para que la web funcione:',
        en: 'I do not sell or hand over data. Only technical providers take part, processing it on my behalf so the site works:',
        ca: 'No venc ni cedeixo dades. Només intervenen proveïdors tècnics que les tracten per compte meu perquè el web funcioni:',
      },
    ],
    list: [
      {
        es: 'Cloudflare: alojamiento de la web, red de distribución (CDN), DNS, protección frente a ataques, estadísticas agregadas, captcha Turnstile y reenvío de correo. Ve tu IP al servir la web. Puede tratar datos fuera del Espacio Económico Europeo con las garantías contractuales habituales (cláusulas contractuales tipo).',
        en: 'Cloudflare: site hosting, content delivery network (CDN), DNS, attack protection, aggregate statistics, the Turnstile captcha and email forwarding. It sees your IP when serving the site. It may process data outside the European Economic Area under the usual contractual safeguards (standard contractual clauses).',
        ca: 'Cloudflare: allotjament del web, xarxa de distribució (CDN), DNS, protecció davant d’atacs, estadístiques agregades, captcha Turnstile i reenviament de correu. Veu la teva IP en servir el web. Pot tractar dades fora de l’Espai Econòmic Europeu amb les garanties contractuals habituals (clàusules contractuals tipus).',
      },
      {
        es: 'Google (Gmail): si me escribes, por el formulario o por correo, el mensaje llega a mi bandeja personal, que está en Gmail.',
        en: 'Google (Gmail): if you write to me, through the form or by email, the message lands in my personal inbox, which is on Gmail.',
        ca: 'Google (Gmail): si m’escrius, pel formulari o per correu, el missatge arriba a la meva safata personal, que és a Gmail.',
      },
    ],
  },
  {
    id: 'noes',
    title: { es: 'Lo que no hago', en: 'What I do not do', ca: 'El que no faig' },
    list: [
      {
        es: 'No hay publicidad, píxeles de seguimiento ni analítica de terceros más allá de las estadísticas agregadas de Cloudflare.',
        en: 'There is no advertising, tracking pixels or third-party analytics beyond Cloudflare’s aggregate statistics.',
        ca: 'No hi ha publicitat, píxels de seguiment ni analítica de tercers més enllà de les estadístiques agregades de Cloudflare.',
      },
      {
        es: 'Las tipografías van alojadas en el propio sitio: no se piden a Google Fonts ni a ningún CDN externo.',
        en: 'Fonts are hosted on the site itself: they are not requested from Google Fonts or any external CDN.',
        ca: 'Les tipografies són allotjades al propi lloc: no es demanen a Google Fonts ni a cap CDN extern.',
      },
      {
        es: 'No tomo decisiones automatizadas ni elaboro perfiles sobre ti.',
        en: 'I make no automated decisions and build no profiles about you.',
        ca: 'No prenc decisions automatitzades ni elaboro perfils sobre tu.',
      },
    ],
  },
  {
    id: 'derechos',
    title: { es: 'Tus derechos', en: 'Your rights', ca: 'Els teus drets' },
    body: [
      {
        es: `Puedes pedirme acceso, rectificación, supresión, limitación u oposición al tratamiento, y la portabilidad de tus datos, escribiendo a ${email}. Contesto en el plazo de un mes. Si crees que no he tratado tus datos bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).`,
        en: `You can ask me for access, rectification, erasure, restriction or objection, and for portability of your data, by writing to ${email}. I reply within one month. If you think I have not handled your data properly, you can complain to the Spanish Data Protection Agency (aepd.es).`,
        ca: `Em pots demanar accés, rectificació, supressió, limitació o oposició al tractament, i la portabilitat de les teves dades, escrivint a ${email}. Contesto en el termini d'un mes. Si creus que no he tractat bé les teves dades, pots reclamar davant l'Agència Espanyola de Protecció de Dades (aepd.es).`,
      },
    ],
  },
  {
    id: 'cambios',
    title: { es: 'Cambios en esta política', en: 'Changes to this policy', ca: 'Canvis en aquesta política' },
    body: [
      {
        es: 'Si cambia lo que recoge la web, actualizo esta página y la fecha de arriba. El historial completo está en el repositorio público del sitio.',
        en: 'If what the site collects changes, I update this page and the date above. The full history is in the site’s public repository.',
        ca: 'Si canvia el que recull el web, actualitzo aquesta pàgina i la data de dalt. L’historial complet és al repositori públic del lloc.',
      },
    ],
  },
];
