/**
 * Contenido de "Sobre esta web".
 * ---------------------------------------------------------------------------
 * La pagina existe en tres idiomas. Antes cada uno llevaba su propio marcado,
 * asi que cualquier cambio habia que hacerlo tres veces y era cuestion de
 * tiempo que se descompasaran. Aqui esta el contenido una sola vez y las tres
 * paginas lo recorren.
 *
 * REGLA AL EDITAR: cada afirmacion de este archivo describe algo que esta
 * REALMENTE implementado en el repositorio, con el archivo donde vive. Es una
 * pagina que lee gente que sabe leer codigo: una linea de marketing que no se
 * sostenga al abrir el repositorio hace mas dano que no decir nada.
 */
import type { Localized } from '../i18n/utils';

export interface TechItem {
  /** Titulo corto del control (se muestra en negrita). */
  term: Localized;
  /** El "por que": que ataque o problema concreto evita. */
  detail: Localized;
  /** Archivo del repositorio donde esta implementado. */
  source?: string;
}

export interface TechSection {
  num: string;
  icon: string;
  /** Color de acento del bloque. */
  tone: 'accent' | 'cyan' | 'violet';
  title: Localized;
  intro: Localized;
  items: TechItem[];
}

export const techSections: TechSection[] = [
  // -------------------------------------------------------------------------
  {
    num: '01',
    icon: 'shield',
    tone: 'accent',
    title: {
      es: 'Superficie de ataque del frontend',
      en: 'Frontend attack surface',
      ca: "Superfície d'atac del frontend",
    },
    intro: {
      es: 'El sitio se compila a HTML plano, así que la mayor parte del riesgo clásico de servidor desaparece. Lo que queda se cierra por cabecera.',
      en: 'The site compiles to plain HTML, so most classic server-side risk disappears. What remains is closed off at the header level.',
      ca: "El lloc es compila a HTML pla, de manera que la major part del risc clàssic de servidor desapareix. El que queda es tanca per capçalera.",
    },
    items: [
      {
        term: {
          es: 'CSP con hashes recalculados en cada compilación',
          en: 'CSP with hashes recalculated on every build',
          ca: 'CSP amb hash recalculats a cada compilació',
        },
        detail: {
          es: 'script-src lleva el SHA-256 de cada script del sitio y no incluye ‘unsafe-inline’. Un <script> inyectado no se ejecuta: no puede llevar un hash que la política no conozca. Los hashes se generan solos al compilar, no se mantienen a mano.',
          en: 'script-src carries the SHA-256 of every script on the site and does not include ‘unsafe-inline’. An injected <script> will not run: it cannot carry a hash the policy does not already know. The hashes are generated at build time, not maintained by hand.',
          ca: "script-src porta el SHA-256 de cada script del lloc i no inclou ‘unsafe-inline’. Un <script> injectat no s'executa: no pot portar un hash que la política no conegui. Els hash es generen sols en compilar, no es mantenen a mà.",
        },
        source: 'astro.config.mjs',
      },
      {
        term: {
          es: 'HSTS a un año, deliberadamente sin preload',
          en: 'One-year HSTS, deliberately without preload',
          ca: 'HSTS a un any, deliberadament sense preload',
        },
        detail: {
          es: 'includeSubDomains activo. Se deja fuera de la lista de precarga a proposito: entrar es fácil y salir tarda meses, y para un portfolio ese compromiso no compensa.',
          en: 'includeSubDomains is on. It is deliberately kept out of the preload list: getting in is easy and getting out takes months, and for a portfolio that trade-off is not worth it.',
          ca: "includeSubDomains actiu. Es deixa fora de la llista de precàrrega expressament: entrar-hi és fàcil i sortir-ne triga mesos, i per a un portfolio aquest compromís no compensa.",
        },
        source: 'public/_headers',
      },
      {
        term: {
          es: 'Aislamiento del documento',
          en: 'Document isolation',
          ca: 'Aïllament del document',
        },
        detail: {
          es: 'X-Frame-Options DENY contra clickjacking, Cross-Origin-Opener-Policy y Cross-Origin-Resource-Policy en same-origin, y Permissions-Policy que apaga geolocalización, micrófono y cámara aunque nada las pida.',
          en: 'X-Frame-Options DENY against clickjacking, Cross-Origin-Opener-Policy and Cross-Origin-Resource-Policy set to same-origin, and a Permissions-Policy that switches off geolocation, microphone and camera even though nothing requests them.',
          ca: "X-Frame-Options DENY contra el clickjacking, Cross-Origin-Opener-Policy i Cross-Origin-Resource-Policy en same-origin, i Permissions-Policy que apaga geolocalització, micròfon i càmera encara que res no les demani.",
        },
        source: 'public/_headers',
      },
      {
        term: {
          es: 'Nada de terceros',
          en: 'No third parties',
          ca: 'Res de tercers',
        },
        detail: {
          es: 'Sin CDN, sin Google Fonts, sin etiquetas de analítica de terceros en el código (salvo lo que Cloudflare añade al servir, más abajo). Las tipografías van autoalojadas con subset latino. Cada dominio que se quita es un tercero menos que puede caerse, cambiar el archivo que sirve o registrar la IP del visitante.',
          en: 'No CDN, no Google Fonts, no third-party analytics tags in the code (apart from what Cloudflare adds when serving, below). Typefaces are self-hosted with a Latin subset. Every domain removed is one less third party that can go down, swap the file it serves, or log the visitor IP.',
          ca: "Sense CDN, sense Google Fonts, sense etiquetes d'analítica de tercers al codi (llevat del que Cloudflare afegeix en servir, més avall). Les tipografies van autoallotjades amb subset llatí. Cada domini que es treu és un tercer menys que pot caure, canviar el fitxer que serveix o registrar la IP del visitant.",
        },
      },
      {
        term: {
          es: 'Filtrado de proyectos interactivo en cliente sin estado',
          en: 'Stateless client-side project filtering',
          ca: 'Filtratge de projectes interactiu en client sense estat',
        },
        detail: {
          es: 'El filtrado de proyectos por etiquetas se ejecuta íntegramente en el navegador mediante manipulación de clases CSS. Evita guardar estados en sesión o realizar consultas HTTP adicionales para re-renderizar, minimizando la transferencia de datos y la carga del servidor.',
          en: 'Project filtering by tags runs entirely in the browser using CSS class manipulation. This avoids storing session states or making additional HTTP requests to re-render, minimizing data transfer and server load.',
          ca: 'El filtratge de projectes per etiquetes s’executa íntegrament al navegador mitjançant manipulació de classes CSS. Evita desar estats en sessió o fer consultes HTTP addicionals per re-renderitzar, minimitzant la transferència de dades i la càrrega del servidor.',
        },
        source: 'src/components/Projects.astro',
      },
    ],
  },

  // -------------------------------------------------------------------------
  {
    num: '02',
    icon: 'lock',
    tone: 'cyan',
    title: {
      es: 'El formulario de contacto',
      en: 'The contact form',
      ca: 'El formulari de contacte',
    },
    intro: {
      es: 'Es lo único dinámico de la web: un Worker de Cloudflare con un solo endpoint, POST /api/contact. Sin base de datos, sin sesiones y sin panel: el mensaje se valida, se verifica y sale por correo.',
      en: 'It is the only dynamic part of the site: a Cloudflare Worker with a single endpoint, POST /api/contact. No database, no sessions and no panel: the message is validated, verified and sent out by email.',
      ca: "És l'únic dinàmic del web: un Worker de Cloudflare amb un sol endpoint, POST /api/contact. Sense base de dades, sense sessions i sense panell: el missatge es valida, es verifica i surt per correu.",
    },
    items: [
      {
        term: {
          es: 'Turnstile se verifica en el servidor, no solo en el navegador',
          en: 'Turnstile is verified on the server, not just in the browser',
          ca: 'Turnstile es verifica al servidor, no només al navegador',
        },
        detail: {
          es: 'El token que genera el widget se valida contra siteverify con la clave secreta antes de tocar el mensaje. Un bot que se salte el widget y llame al endpoint directamente recibe un 403. Sin la clave configurada, el Worker se niega a enviar nada en vez de dejar el formulario abierto.',
          en: 'The token the widget produces is validated against siteverify with the secret key before the message is touched. A bot that skips the widget and calls the endpoint directly gets a 403. If the key is not configured, the Worker refuses to send anything instead of leaving the form open.',
          ca: "El token que genera el widget es valida contra siteverify amb la clau secreta abans de tocar el missatge. Un bot que se salti el widget i cridi l'endpoint directament rep un 403. Sense la clau configurada, el Worker es nega a enviar res en lloc de deixar el formulari obert.",
        },
        source: 'worker/contact.ts',
      },
      {
        term: {
          es: 'Solo acepta peticiones desde el propio sitio',
          en: 'Only accepts requests from the site itself',
          ca: 'Només accepta peticions des del propi lloc',
        },
        detail: {
          es: 'Comprueba la cabecera Origin contra una lista (eduolihez.com y www). Una página ajena que intente usar el formulario como relay desde el navegador de un tercero se queda en un 403.',
          en: 'It checks the Origin header against an allowlist (eduolihez.com and www). A foreign page trying to use the form as a relay from a third party’s browser ends up with a 403.',
          ca: "Comprova la capçalera Origin contra una llista (eduolihez.com i www). Una pàgina aliena que intenti fer servir el formulari com a relay des del navegador d'un tercer es queda en un 403.",
        },
        source: 'worker/contact.ts',
      },
      {
        term: {
          es: 'Límite de cinco mensajes por minuto y por IP',
          en: 'Five messages per minute per IP',
          ca: 'Límit de cinc missatges per minut i per IP',
        },
        detail: {
          es: 'Lo aplica el rate limiter de Cloudflare antes de enviar el correo. Si el limitador fallara, el formulario sigue funcionando: un fallo del control no debe bloquear a quien escribe de verdad.',
          en: 'Cloudflare’s rate limiter enforces it before the email goes out. If the limiter itself failed, the form keeps working: a broken control must not lock out someone writing for real.',
          ca: "Ho aplica el rate limiter de Cloudflare abans d'enviar el correu. Si el limitador fallés, el formulari continua funcionant: una fallada del control no ha de bloquejar qui escriu de debò.",
        },
        source: 'wrangler.jsonc',
      },
      {
        term: {
          es: 'Los secretos y el destino no están en el repositorio',
          en: 'Secrets and the destination are not in the repository',
          ca: 'Els secrets i el destí no són al repositori',
        },
        detail: {
          es: 'El repositorio es público. La clave de Turnstile y el buzón de destino viven como secretos del Worker, y el origen del correo es una dirección del propio dominio. Quien lea el código ve cómo funciona, pero no a dónde llega ni con qué clave.',
          en: 'The repository is public. The Turnstile key and the destination mailbox live as Worker secrets, and the sender is an address on the domain itself. Anyone reading the code sees how it works, but not where it lands or with which key.',
          ca: "El repositori és públic. La clau de Turnstile i la bústia de destí viuen com a secrets del Worker, i l'origen del correu és una adreça del propi domini. Qui llegeix el codi veu com funciona, però no on arriba ni amb quina clau.",
        },
        source: 'wrangler.jsonc',
      },
    ],
  },

  // -------------------------------------------------------------------------
  {
    num: '03',
    icon: 'inbox',
    tone: 'violet',
    title: {
      es: 'Contenido que no me pertenece',
      en: 'Content that is not mine',
      ca: 'Contingut que no és meu',
    },
    intro: {
      es: 'Los mensajes los escriben desconocidos: todo lo que entra desde fuera se trata como hostil hasta que se demuestre lo contrario.',
      en: 'Messages are written by strangers: everything that comes in from outside is treated as hostile until proven otherwise.',
      ca: "Els missatges els escriuen desconeguts: tot el que entra des de fora es tracta com a hostil fins que es demostri el contrari.",
    },
    items: [
      {
        term: {
          es: 'El formulario no puede convertirse en un relay de spam',
          en: 'The form cannot turn into a spam relay',
          ca: 'El formulari no pot convertir-se en un relay de spam',
        },
        detail: {
          es: 'Se eliminan saltos de línea y caracteres de control antes de que ningún valor toque una cabecera de correo. Sin ese saneado, un nombre con CRLF permitiría añadir destinatarios o cabeceras propias. El destinatario y el remitente los fija el Worker, nunca el formulario, y los textos con tildes se codifican según RFC 2047.',
          en: 'Line breaks and control characters are stripped before any value touches an email header. Without that step, a name containing CRLF would let someone add recipients or headers of their own. The recipient and sender are set by the Worker, never by the form, and accented text is encoded per RFC 2047.',
          ca: "S'eliminen salts de línia i caràcters de control abans que cap valor toqui una capçalera de correu. Sense aquest sanejat, un nom amb CRLF permetria afegir destinataris o capçaleres pròpies. El destinatari i el remitent els fixa el Worker, mai el formulari, i els textos amb accents es codifiquen segons RFC 2047.",
        },
        source: 'worker/contact.ts',
      },
      {
        term: {
          es: 'El aviso sale en texto plano',
          en: 'The notification goes out as plain text',
          ca: "L'avís surt en text pla",
        },
        detail: {
          es: 'El correo es text/plain en UTF-8 y codificado en base64, sin HTML. Lo que escriba alguien no se interpreta como marcado en mi cliente de correo, y el Reply-To apunta al remitente para poder contestar sin copiar direcciones.',
          en: 'The email is text/plain in UTF-8, base64-encoded, with no HTML. Whatever someone types is not interpreted as markup in my mail client, and Reply-To points at the sender so I can answer without copying addresses.',
          ca: "El correu és text/plain en UTF-8 i codificat en base64, sense HTML. El que escrigui algú no s'interpreta com a marcatge al meu client de correu, i el Reply-To apunta al remitent per poder contestar sense copiar adreces.",
        },
        source: 'worker/contact.ts',
      },
      {
        term: {
          es: 'Honeypot que simula éxito',
          en: 'A honeypot that pretends to succeed',
          ca: 'Honeypot que simula èxit',
        },
        detail: {
          es: 'Hay un campo oculto que ninguna persona rellena. Si llega con contenido, el Worker responde que todo fue bien sin enviar nada: el bot no recibe una señal de error que le sirva para ajustarse.',
          en: 'There is a hidden field no person ever fills in. If it arrives with content, the Worker answers that everything went fine without sending anything: the bot gets no error signal it could use to adapt.',
          ca: "Hi ha un camp ocult que cap persona omple. Si arriba amb contingut, el Worker respon que tot ha anat bé sense enviar res: el bot no rep cap senyal d'error que li serveixi per ajustar-se.",
        },
        source: 'worker/contact.ts',
      },
      {
        term: {
          es: 'Tamaño y forma validados antes de procesar nada',
          en: 'Size and shape validated before anything is processed',
          ca: 'Mida i forma validades abans de processar res',
        },
        detail: {
          es: 'El cuerpo se limita a 16 KB y debe ser un objeto JSON; nombre, email y mensaje son obligatorios, el email se comprueba con un patrón estricto y cada campo tiene un máximo de longitud. Lo que no encaja se rechaza con un 422 antes de llegar a Turnstile o al correo.',
          en: 'The body is capped at 16 KB and must be a JSON object; name, email and message are required, the email is checked with a strict pattern and every field has a maximum length. Anything that does not fit is rejected with a 422 before it reaches Turnstile or email.',
          ca: "El cos es limita a 16 KB i ha de ser un objecte JSON; nom, email i missatge són obligatoris, l'email es comprova amb un patró estricte i cada camp té una longitud màxima. El que no encaixa es rebutja amb un 422 abans d'arribar a Turnstile o al correu.",
        },
        source: 'worker/contact.ts',
      },
      {
        term: {
          es: 'Nada se guarda en el servidor',
          en: 'Nothing is stored on the server',
          ca: 'Res no es guarda al servidor',
        },
        detail: {
          es: 'No hay base de datos: el único almacén es mi buzón. Si un mensaje no se puede enviar, el cliente lo reenvía por un servicio de formularios de respaldo para no perderlo, pero el Worker no conserva copias.',
          en: 'There is no database: the only store is my mailbox. If a message cannot be sent, the client falls back to a backup form service so it is not lost, but the Worker keeps no copies.',
          ca: "No hi ha base de dades: l'únic magatzem és la meva bústia. Si un missatge no es pot enviar, el client el reenvia per un servei de formularis de reserva per no perdre'l, però el Worker no en conserva còpies.",
        },
        source: 'worker/contact.ts',
      },
    ],
  },

  // -------------------------------------------------------------------------
  {
    num: '04',
    icon: 'award',
    tone: 'accent',
    title: {
      es: 'Analítica y privacidad',
      en: 'Analytics and privacy',
      ca: 'Analítica i privacitat',
    },
    intro: {
      es: 'Saber cuánta gente entra no exige montar un perfil de nadie. La web no guarda nada tuyo salvo lo que tú le pides.',
      en: 'Knowing how many people visit does not require building anyone’s profile. The site stores nothing about you except what you ask it to.',
      ca: 'Saber quanta gent hi entra no exigeix muntar el perfil de ningú. El web no guarda res teu llevat del que tu li demanes.',
    },
    items: [
      {
        term: {
          es: 'Sin analítica propia y sin cookies',
          en: 'No first-party analytics and no cookies',
          ca: 'Sense analítica pròpia i sense galetes',
        },
        detail: {
          es: 'Antes la web llevaba su propia analítica con base de datos; se retiró al migrar. La medición la hace Cloudflare Web Analytics, que da un recuento agregado de visitas sin cookies ni identificadores individuales. Por eso ya no hay aviso de cookies: no hay nada que consentir.',
          en: 'The site used to carry its own analytics with a database; it was removed in the migration. Measurement is done by Cloudflare Web Analytics, which gives an aggregate visit count with no cookies and no individual identifiers. That is why there is no cookie notice any more: there is nothing to consent to.',
          ca: "Abans el web portava la seva pròpia analítica amb base de dades; es va retirar en migrar. El mesurament el fa Cloudflare Web Analytics, que dona un recompte agregat de visites sense galetes ni identificadors individuals. Per això ja no hi ha avís de galetes: no hi ha res a consentir.",
        },
      },
      {
        term: {
          es: 'Lo único que se guarda en el navegador es el tema',
          en: 'The only thing stored in the browser is the theme',
          ca: 'Lo únic que es guarda al navegador és el tema',
        },
        detail: {
          es: 'Tu preferencia de tema claro u oscuro va en localStorage y se borra si eliges «sistema». Un script mínimo y con hash en la CSP la aplica antes de pintar, para que no haya parpadeo.',
          en: 'Your light or dark theme preference goes in localStorage and is removed if you pick “system”. A tiny script, hashed in the CSP, applies it before first paint so there is no flash.',
          ca: "La teva preferència de tema clar o fosc va a localStorage i s'esborra si tries «sistema». Un script mínim i amb hash a la CSP l'aplica abans de pintar, perquè no hi hagi parpadeig.",
        },
        source: 'public/theme-init.js',
      },
      {
        term: {
          es: 'Qué viaja con un mensaje, y qué no',
          en: 'What travels with a message, and what does not',
          ca: 'Què viatja amb un missatge, i què no',
        },
        detail: {
          es: 'Si escribes por el formulario, el aviso que me llega incluye tu IP y tu navegador, solo para poder frenar abusos. Esa IP no se guarda en ningún otro sitio ni se cruza con nada, y los datos que sí van en el mensaje son los que tú escribes.',
          en: 'If you write through the form, the notification that reaches me includes your IP and browser, only so abuse can be stopped. That IP is not kept anywhere else or cross-referenced with anything, and the data in the message is what you typed.',
          ca: "Si escrius pel formulari, l'avís que m'arriba inclou la teva IP i el teu navegador, només per poder frenar abusos. Aquesta IP no es guarda enlloc més ni es creua amb res, i les dades del missatge són les que tu escrius.",
        },
        source: 'worker/contact.ts',
      },
      {
        term: {
          es: 'Una política de privacidad escrita desde el código',
          en: 'A privacy policy written from the code',
          ca: 'Una política de privacitat escrita des del codi',
        },
        detail: {
          es: 'Cada afirmación de la política sale de lo que el Worker y las páginas hacen de verdad, y lleva fecha de revisión. Cuando se retiró la analítica propia se reescribió entera: un texto legal que describe algo que ya no existe es peor que no tenerlo.',
          en: 'Every statement in the policy comes from what the Worker and pages actually do, and it carries a review date. When the first-party analytics was removed it was rewritten from scratch: a legal text describing something that no longer exists is worse than having none.',
          ca: "Cada afirmació de la política surt del que el Worker i les pàgines fan de debò, i porta data de revisió. Quan es va retirar l'analítica pròpia es va reescriure sencera: un text legal que descriu una cosa que ja no existeix és pitjor que no tenir-ne.",
        },
        source: 'src/data/privacy.ts',
      },
      {
        term: {
          es: 'Cloudflare delante del sitio',
          en: 'Cloudflare in front of the site',
          ca: 'Cloudflare davant del lloc',
        },
        detail: {
          es: 'El sitio se sirve desde Cloudflare Workers, que ve tu IP al responder. Es el único tercero técnico: DNS, CDN, Turnstile y reenvío del correo del dominio pasan por él, y la política de privacidad lo dice.',
          en: 'The site is served from Cloudflare Workers, which sees your IP when answering. It is the only technical third party: DNS, CDN, Turnstile and domain email forwarding all go through it, and the privacy policy says so.',
          ca: 'El lloc es serveix des de Cloudflare Workers, que veu la teva IP en respondre. És l\'únic tercer tècnic: DNS, CDN, Turnstile i reenviament del correu del domini passen per ell, i la política de privacitat ho diu.',
        },
      },
    ],
  },

  // -------------------------------------------------------------------------
  // -------------------------------------------------------------------------
  {
    num: '05',
    icon: 'search',
    tone: 'cyan',
    title: {
      es: 'SEO técnico',
      en: 'Technical SEO',
      ca: 'SEO tècnic',
    },
    intro: {
      es: 'Un portfolio que no aparece no sirve de nada. El posicionamiento aquí es una cuestión de estructura, no de repetir palabras clave.',
      en: 'A portfolio nobody finds is useless. Ranking here is a question of structure, not of repeating keywords.',
      ca: "Un portfolio que no apareix no serveix de res. El posicionament aquí és una qüestió d'estructura, no de repetir paraules clau.",
    },
    items: [
      {
        term: {
          es: 'Un único grafo de datos estructurados',
          en: 'A single structured-data graph',
          ca: 'Un únic graf de dades estructurades',
        },
        detail: {
          es: 'Person, WebSite, ProfilePage, BreadcrumbList y FAQPage viajan en un solo bloque JSON-LD enlazado por @id, en vez de en bloques sueltos que pueden contradecirse entre si. Cada artículo del blog anade además su propio BlogPosting.',
          en: 'Person, WebSite, ProfilePage, BreadcrumbList and FAQPage travel in one JSON-LD block linked by @id, rather than as separate blocks that can contradict each other. Each blog article additionally emits its own BlogPosting.',
          ca: "Person, WebSite, ProfilePage, BreadcrumbList i FAQPage viatgen en un sol bloc JSON-LD enllaçat per @id, en comptes de blocs solts que poden contradir-se entre ells. Cada article del blog hi afegeix el seu propi BlogPosting.",
        },
        source: 'src/components/Seo.astro',
      },
      {
        term: {
          es: '410 Gone en lugar de 404 para lo retirado',
          en: '410 Gone instead of 404 for withdrawn pages',
          ca: '410 Gone en lloc de 404 per al que s’ha retirat',
        },
        detail: {
          es: 'Dos proyectos se retiraron del sitio con sus URLs ya indexadas. Un 404 le dice al buscador que la página podría volver, así que la reintenta durante semanas; un 410 le dice que la retirada és deliberada y definitiva, y la saca del índice bastante antes.',
          en: 'Two projects were withdrawn with their URLs already indexed. A 404 tells the crawler the page might come back, so it keeps retrying for weeks; a 410 says the removal is deliberate and permanent, and gets it out of the index far sooner.',
          ca: "Dos projectes es van retirar del lloc amb les URL ja indexades. Un 404 diu al cercador que la pàgina podria tornar, i la reintenta durant setmanes; un 410 li diu que la retirada és deliberada i definitiva, i la treu de l'índex força abans.",
        },
        source: 'worker/index.ts',
      },
      {
        term: {
          es: 'hreflang reciproco, y solo donde existe traducción',
          en: 'Reciprocal hreflang, and only where a translation exists',
          ca: 'hreflang reciproc, i només on hi ha traducció',
        },
        detail: {
          es: 'Cada página traducida declara a todas sus hermanas y un x-default. Las que existen en un solo idioma no declaran ninguna: anunciar un alterno que no existe rompe el grupo entero, y Google entonces lo descarta completo.',
          en: 'Every translated page declares all its siblings plus an x-default. Pages that exist in one language only declare none: announcing an alternate that does not exist breaks the whole group, and Google then discards all of it.',
          ca: "Cada pàgina traduïda declara totes les seves germanes i un x-default. Les que existeixen en un sol idioma no en declaren cap: anunciar un alternatiu que no existeix trenca el grup sencer, i Google llavors el descarta del tot.",
        },
        source: 'src/pages/sitemap.xml.ts',
      },
      {
        term: {
          es: 'SEO local con señales coherentes',
          en: 'Local SEO with consistent signals',
          ca: 'SEO local amb senyals coherents',
        },
        detail: {
          es: 'Barcelona va en el título y la descripción, que es lo que busca un reclutador. Badalona, donde vivo, va en las etiquetas geo y en el bloque Person (address y homeLocation), y el lugar de trabajo en occupationLocation. La señal importa cuando es la misma en todos los sitios, incluido LinkedIn, no cuando se repite en uno.',
          en: 'Barcelona goes in the title and description, since that is what a recruiter searches for. Badalona, where I live, goes in the geo tags and the Person block (address and homeLocation), and the workplace in occupationLocation. The signal counts when it is consistent everywhere, LinkedIn included, not when it is repeated in one place.',
          ca: "Barcelona va al títol i a la descripció, que és el que busca un reclutador. Badalona, on visc, va a les etiquetes geo i al bloc Person (address i homeLocation), i el lloc de feina a occupationLocation. El senyal importa quan és el mateix a tot arreu, LinkedIn inclòs, no quan es repeteix en un sol lloc.",
        },
        source: 'src/config.ts',
      },
    ],
  },

  // -------------------------------------------------------------------------
  {
    num: '06',
    icon: 'robot',
    tone: 'violet',
    title: {
      es: 'Legible para modelos de lenguaje',
      en: 'Readable by language models',
      ca: 'Llegible per a models de llenguatge',
    },
    intro: {
      es: 'Cada vez se pregunta más a un asistente y menos a un buscador. Si la respuesta sobre mi la va a dar una IA, prefiero que lea datos ordenados y no que improvise.',
      en: 'People increasingly ask an assistant instead of a search engine. If an AI is going to answer questions about me, I would rather it read structured facts than improvise.',
      ca: "Cada cop es pregunta més a un assistent i menys a un cercador. Si la resposta sobre mi l'ha de donar una IA, prefereixo que llegeixi dades ordenades i no que improvisi.",
    },
    items: [
      {
        term: {
          es: 'llms.txt generado en cada compilación',
          en: 'llms.txt generated on every build',
          ca: 'llms.txt generat a cada compilació',
        },
        detail: {
          es: 'Un resumen en texto plano siguiendo la convencion de llmstxt.org, sin HTML ni ruido. Sale de las mismas fuentes que alimentan la web, así que no puede quedarse desfasado respecto a lo que se ve en pantalla.',
          en: 'A plain-text summary following the llmstxt.org convention, with no HTML or noise. It is generated from the same sources that feed the site, so it cannot drift out of sync with what is on screen.',
          ca: "Un resum en text pla seguint la convenció de llmstxt.org, sense HTML ni soroll. Surt de les mateixes fonts que alimenten el web, així que no pot quedar desfasat respecte del que es veu a la pantalla.",
        },
        source: 'src/pages/llms.txt.ts',
      },
      {
        term: {
          es: 'Política explicita para rastreadores de IA',
          en: 'An explicit policy for AI crawlers',
          ca: 'Política explicita per a rastrejadors d’IA',
        },
        detail: {
          es: 'GPTBot, ClaudeBot, PerplexityBot, Google-Extended y Applebot tienen permiso escrito. Los rastreadores de SEO comercial, que solo consumen ancho de banda, están bloqueados. Es una decisión tomada, no el resultado de no haber tocado el archivo.',
          en: 'GPTBot, ClaudeBot, PerplexityBot, Google-Extended and Applebot are explicitly allowed. Commercial SEO crawlers, which only burn bandwidth, are blocked. It is a decision taken, not the result of never touching the file.',
          ca: "GPTBot, ClaudeBot, PerplexityBot, Google-Extended i Applebot tenen permís escrit. Els rastrejadors de SEO comercial, que només consumeixen amplada de banda, estan bloquejats. És una decisió presa, no el resultat de no haver tocat el fitxer.",
        },
        source: 'public/robots.txt',
      },
      {
        term: {
          es: 'Divulgación de vulnerabilidades por RFC 9116',
          en: 'Vulnerability disclosure via RFC 9116',
          ca: 'Divulgació de vulnerabilitats per RFC 9116',
        },
        detail: {
          es: 'Un /.well-known/security.txt con contacto, idiomas y fecha de caducidad. Es lo primero que busca quien encuentra un fallo y quiere reportarlo bien; no tenerlo es la razón habitual de que un aviso acabe en un formulario genérico o en ninguna parte.',
          en: 'A /.well-known/security.txt with contact, languages and an expiry date. It is the first thing someone looks for when they find a flaw and want to report it properly; not having one is the usual reason a report ends up in a generic form or nowhere at all.',
          ca: "Un /.well-known/security.txt amb contacte, idiomes i data de caducitat. És el primer que busca qui troba una fallada i la vol reportar bé; no tenir-lo és la raó habitual que un avis acabi en un formulari generic o enlloc.",
        },
        source: 'public/.well-known/security.txt',
      },
      {
        term: {
          es: 'Análisis estático en cada push',
          en: 'Static analysis on every push',
          ca: 'Anàlisi estàtica a cada push',
        },
        detail: {
          es: 'CodeQL analiza el código TypeScript y JavaScript (la web y el Worker) en cada push y los hallazgos llegan a la pestaña Security del repositorio. Dependabot vigila las dependencias cada semana.',
          en: 'CodeQL analyses the TypeScript and JavaScript code (the site and the Worker) on every push, and findings land in the repository’s Security tab. Dependabot watches dependencies weekly.',
          ca: "CodeQL analitza el codi TypeScript i JavaScript (el web i el Worker) a cada push i els resultats arriben a la pestanya Security del repositori. Dependabot vigila les dependències cada setmana.",
        },
        source: '.github/workflows/codeql.yml',
      },
    ],
  },
  // -------------------------------------------------------------------------
  {
    num: '07',
    icon: 'command',
    tone: 'cyan',
    title: {
      es: 'Interfaz: teclado, movimiento y accesibilidad',
      en: 'Interface: keyboard, motion and accessibility',
      ca: 'Interfície: teclat, moviment i accessibilitat',
    },
    intro: {
      es: 'La interfaz tiene animación y atajos, pero ninguno de los dos es requisito para leer la web: sin JavaScript o con "menos movimiento" el contenido sigue ahí, entero y en orden.',
      en: 'The interface has motion and shortcuts, but neither is required to read the site: without JavaScript or with "reduce motion" on, the content is still there, complete and in order.',
      ca: 'La interfície té animació i dreceres, però cap de les dues és necessària per llegir el web: sense JavaScript o amb "menys moviment" el contingut hi és igualment, sencer i en ordre.',
    },
    items: [
      {
        term: {
          es: 'Paleta de comandos con Ctrl+K (⌘K en Mac)',
          en: 'Command palette on Ctrl+K (⌘K on Mac)',
          ca: 'Paleta de comandes amb Ctrl+K (⌘K a Mac)',
        },
        detail: {
          es: 'Patrón combobox + listbox con aria-activedescendant. Mientras está abierta el resto de la página queda inert, el foco no se escapa y Esc devuelve el foco a donde estaba. La etiqueta del atajo se ajusta a la plataforma (Ctrl en Windows y Linux, ⌘ en Mac) y se reconoce la tecla física K, de modo que funciona también con teclados no latinos. Los textos se pintan con textContent y se descarta cualquier enlace con esquema distinto de http, https o mailto.',
          en: 'A combobox + listbox pattern with aria-activedescendant. While it is open the rest of the page is inert, focus cannot escape, and Esc returns focus to where it was. The shortcut label adapts to the platform (Ctrl on Windows and Linux, ⌘ on Mac) and the physical K key is recognised, so it also works on non-Latin keyboards. Text is rendered with textContent, and any link whose scheme is not http, https or mailto is dropped.',
          ca: "Patró combobox + listbox amb aria-activedescendant. Mentre és oberta la resta de la pàgina queda inert, el focus no se n'escapa i Esc retorna el focus on era. L'etiqueta de la drecera s'ajusta a la plataforma (Ctrl a Windows i Linux, ⌘ a Mac) i es reconeix la tecla física K, de manera que també funciona amb teclats no llatins. Els textos es pinten amb textContent i es descarta qualsevol enllaç amb un esquema diferent de http, https o mailto.",
        },
        source: 'src/scripts/palette.ts',
      },
      {
        term: {
          es: 'Doble carrusel de habilidades sin duplicar contenido',
          en: 'Double skills carousel without duplicated content',
          ca: 'Doble carrusel d’habilitats sense duplicar contingut',
        },
        detail: {
          es: 'El HTML lleva una sola copia de cada habilidad; la segunda, necesaria para que el bucle sea continuo, la clona un script con aria-hidden. Con "menos movimiento" las filas se quedan quietas y en varias líneas. El título abre una ventana con todo agrupado por categoría, y ese contenido ya está en el HTML (solo oculto), así que lo leen buscadores y lectores de pantalla.',
          en: 'The HTML carries a single copy of each skill; the second one, needed for a seamless loop, is cloned by a script with aria-hidden. With "reduce motion" the rows stand still and wrap over several lines. The title opens a dialog with everything grouped by category, and that content is already in the HTML (just hidden), so search engines and screen readers read it.',
          ca: "L'HTML porta una sola còpia de cada habilitat; la segona, necessària perquè el bucle sigui continu, la clona un script amb aria-hidden. Amb \"menys moviment\" les files es queden quietes i en diverses línies. El títol obre una finestra amb tot agrupat per categoria, i aquest contingut ja és a l'HTML (només ocult), així que el llegeixen cercadors i lectors de pantalla.",
        },
        source: 'src/components/Skills.astro',
      },
      {
        term: {
          es: 'Apariciones que no mueven el contenido',
          en: 'Entrances that never shift the content',
          ca: 'Aparicions que no mouen el contingut',
        },
        detail: {
          es: 'La entrada escalonada del perfil y las apariciones al hacer scroll solo usan transform y opacidad, así que no empeoran el CLS. El paso de una página a otra y el cambio de tema usan View Transitions, sin librerías. Si el sistema pide menos movimiento, no hay desplazamientos y el contenido se ve entero desde el principio.',
          en: 'The staggered profile entrance and the scroll reveals only use transform and opacity, so they do not hurt CLS. Moving between pages and switching theme use View Transitions, with no libraries. If the system asks for reduced motion, nothing slides and all the content is visible from the start.',
          ca: "L'entrada esglaonada del perfil i les aparicions en fer scroll només fan servir transform i opacitat, així que no empitjoren el CLS. El pas d'una pàgina a una altra i el canvi de tema fan servir View Transitions, sense llibreries. Si el sistema demana menys moviment, no hi ha desplaçaments i el contingut es veu sencer des del principi.",
        },
        source: 'src/styles/motion.css',
      },
    ],
  },
];

/** Resumen del stack, para la tabla de cabecera. */
export const stackRows: { label: Localized; value: string }[] = [
  {
    label: { es: 'Frontend', en: 'Frontend', ca: 'Frontend' },
    value: 'Astro 7 (SSG) · Tailwind CSS 4 · TypeScript',
  },
  {
    label: { es: 'Backend', en: 'Backend', ca: 'Backend' },
    value: 'Cloudflare Worker (TypeScript) · Email Routing · Turnstile',
  },
  {
    label: { es: 'Infraestructura', en: 'Infrastructure', ca: 'Infraestructura' },
    value: 'Cloudflare Workers · DNS · CDN · TLS',
  },
  {
    label: { es: 'Idiomas', en: 'Languages', ca: 'Idiomes' },
    value: 'Español · English · Català',
  },
];

/**
 * Puntuaciones reales de Lighthouse contra la produccion (https://eduolihez.com/),
 * vista Movil -- la API de PageSpeed Insights sin clave da 429 (cuota diaria a
 * 0), asi que se midio con `npx lighthouse` contra Chrome, que es el mismo
 * motor y la misma escala 0-100 que ensena PageSpeed Insights.
 *
 * Orden fijo: Rendimiento, Accesibilidad, Buenas practicas, SEO -- coincide
 * con el orden de `labels.metrics` en cada pagina que consume este archivo.
 * No se recalculan en cada build: son una foto de un momento, tal como avisa
 * metricsNote. Actualizar a mano si se vuelve a medir.
 */
export const pagespeedScores = {
  measuredAt: '2026-08-23',
  strategy: 'mobile' as const,
  values: [66, 96, 92, 100],
};
