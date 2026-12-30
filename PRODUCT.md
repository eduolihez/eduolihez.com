# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dos públicos con **el mismo peso** en la web pública; ninguno se sacrifica por el otro. Un tercer usuario, el operador, usa el panel.

**1. Reclutador / hiring manager.** Llega desde LinkedIn, de un proceso de selección abierto o de una búsqueda con nombre propio. Escanea: rol actual, certificaciones, años de experiencia, stack. Quiere resolver "¿encaja en la vacante?" en menos de un minuto y salir con el CV o una vía de contacto. Puede no ser perfil técnico: lee FortiGate y Trend Micro como sellos, no como detalle.

**2. Comunidad técnica y pares** (analistas SOC, blue teamers, gente del sector). Llegan por el blog, por búsqueda o por "Sobre esta web". No vienen a contratar: vienen a valorar criterio técnico. Leen a fondo, abren el repositorio y comprueban si lo que se afirma se sostiene.

**3. Usuario administrador (Eduardo, un solo operador).** Entra a `/admin` desde escritorio y móvil. Uso frecuente y repetitivo; sin formación ni onboarding porque es el mismo dueño del producto. Qué gestiona el panel (`worker/admin/`): Hoy, con lo que está pendiente y el estado del formulario, de la limpieza diaria y de cada app; Mensajes, el buzón del formulario (filtros por clic y exportación a CSV); Web, con el tráfico y las certificaciones destacadas; Apps, con las claves y los eventos de las que envían telemetría a `/api/events`; y Ajustes, de donde cuelga la auditoría de sus propias acciones. Tiene paleta de comandos (Ctrl+K) y tema claro u oscuro persistente. Del contenido público solo toca una cosa: qué certificaciones se destacan y en qué orden. Lo demás se edita en el repositorio.

## Product Purpose

Sitio personal y portfolio profesional de Eduardo Olivares Hernández, analista SOC / Blue Team con base en Badalona (Barcelona), disponible en español, inglés y catalán.

Existe para conseguir oportunidades profesionales y, a la vez, construir autoridad técnica pública. El éxito no es una sola conversión: **las cuatro señales cuentan y ninguna es descartable**. Que escriban por el formulario de contacto, que descarguen el CV (PDF en ES/EN/CA), que conecten en LinkedIn, y que lean a fondo o citen el contenido (incluidas las IAs y buscadores, vía `llms.txt`, FAQPage y datos estructurados).

## Positioning

Posición **compuesta y jerarquizada**. El orden importa: cuando dos decisiones choquen, gana la de arriba.

1. **La web es la demostración, no el relato.** Cada afirmación técnica del sitio es auditable en el repositorio público: CSP con hashes SHA-256 recalculados en cada build (sin `unsafe-inline` en `script-src`), salida estática servida por Cloudflare Workers, cabeceras de seguridad en `public/_headers`, sin analítica de terceros. La página `/sobre-esta-web` enumera cada control **con el archivo donde vive** (datos en `src/data/about-tech.ts`). Un perfil vecino no puede copiar esto sin construirlo de verdad. **Ningún trabajo futuro debe romper esa promesa: si el sitio afirma algo, el repositorio tiene que respaldarlo.**
2. **Perfil SOC + IA aplicada.** Detección de amenazas e investigación asistida por IA (Trend Micro Vision One / TrendAI), automatización de informes y scripts de seguridad en Python, administración Fortinet. Certificaciones que lo respaldan: Fortinet NSE y Microsoft Certified: Azure AI Fundamentals.
3. **Alcance trilingüe y local.** ES/EN/CA completo más SEO local (Badalona, área metropolitana de Barcelona, Cataluña, remoto) y contenido estructurado para ser citado por IAs. Cobertura a la que la mayoría de perfiles del sector no llega.

## Operating Context

- **Lectura pública:** la mayoría de las visitas son de escaneo rápido en escritorio o móvil, muchas veces desde un enlace de LinkedIn o un resultado de búsqueda. La portada abre con una presentación y cifras, sigue con «Lo último» y «Para empezar» del blog y termina con los casos destacados; cada caso enlaza a sus fuentes.
- **Publicación:** todo el contenido (textos, proyectos, certificaciones, artículos, ajustes) vive en el repositorio. Un push a `master` dispara Workers Builds (`npm ci && npm run build`, después `npx wrangler deploy`). Ver `docs/DESPLIEGUE.md` y `docs/CONTENIDO.md`. El panel `/admin` no escribe contenido público: lo que guarda en D1 es buzón, auditoría y telemetría.
- **Despliegue:** Cloudflare Worker `eduolihez-web` con assets estáticos (`dist/`) y un código en `worker/` que atiende solo lo que los assets no pueden hacer. El hosting de CDMON (Apache, PHP, MySQL) ya no se usa: caducó el 2026-11-25 y no se renueva (`docs/DESPLIEGUE.md`). No hay PHP, MySQL ni Node en producción por parte del sitio.

## Capabilities and Constraints

**Stack (codebase existente).** Astro 7 con salida estática e i18n nativo (`es` en `/`, `en` en `/en/`, `ca` en `/ca/`). Tailwind CSS 4 vía plugin de Vite, con el tema en `@theme` dentro de `src/styles/global.css` y los colores en `src/styles/tokens.css` (claro y oscuro). Backend en TypeScript sobre Cloudflare Workers (`worker/index.ts`), con base de datos D1 (`eduolihez-admin`, esquema en `migrations/0001_init.sql`), Email Routing para el correo del formulario (binding `EMAIL` en `wrangler.jsonc`) y Cloudflare Access para `/admin`. Tipografías autoalojadas (Archivo variable e IBM Plex Mono), sin CDN de fuentes. El diseño vigente es «Informe» y se describe en `DESIGN.md`. El correo del formulario sale por Email Routing; Resend no aparece en `wrangler.jsonc`, `worker/` ni `package.json`, así que no se usa.

**Superficies públicas.** Portada de una página ×3 idiomas, con cifras, entradas del blog y casos destacados. Blog índice y artículo ×3 idiomas. `/projects` y `/apps/` (nowait, password-centinel, prompt-master). Casos: índice en `/casos/`, `/en/cases/` y `/ca/casos/`; las URLs antiguas de evidencias redirigen con 301. `/sobre-esta-web` (`/en/about-this-website`, `/ca/sobre-aquesta-web`). `/analista-soc-barcelona` (y versiones en EN/CA). Política de privacidad. Páginas de error 400/403/404/410/500. `sitemap.xml`, `sitemap-posts.xml`, `llms.txt`, `llms-blog.txt` y RSS del blog. Las webs retiradas (badaveu, mesbadalona) responden 410.

**Endpoints del Worker.**
- `POST /api/contact`: formulario de contacto. Valida el cuerpo (JSON, máximo 16 KB), comprueba Turnstile en el servidor y envía el aviso por Email Routing. Límite: 5 por minuto y por IP (`CONTACT_LIMITER`).
- `POST /api/events`: telemetría de las apps, autenticada con una clave de la tabla `apps` (se compara su SHA-256, nunca en claro). Límite: 120 por minuto y por IP (`EVENTS_LIMITER`). Los enteros del `payload` mayores que 9007199254740991 (o menores que su negativo) se rechazan con `400 unsafe_integer`: los ID largos, como los de Discord, se envían como texto.
- `/admin` y `/admin/*`: panel tras Cloudflare Access (`worker/admin.ts`, `worker/access.ts`).
- Redirecciones 301 de los enlaces antiguos `/blog/post/?slug=x`, y 410 para las webs retiradas (`worker/index.ts`).
- Cron diario (03:17 UTC) que purga eventos de más de 400 días.

**Datos.** Base D1 `eduolihez-admin` (esquema en `migrations/`). Tablas: `apps` (claves de telemetría, solo el hash), `app_events` (eventos de las apps, entradas por `/desde/` y aperturas del CV; se purgan a los 400 días), `admin_audit` (acciones del panel, 400 días) y `contact_messages` (buzón: nombre, email, asunto, mensaje, idioma y fecha; 90 días como máximo). El tráfico de la web no se guarda en D1: el panel lo lee de la API de analíticas de Cloudflare.

**Restricciones duras que todo trabajo futuro debe respetar:**

- **CSP estricta con hashes.** No se puede inyectar `<script>` desde JavaScript en runtime, ni cargar scripts, fuentes o estilos desde ningún CDN. Nada de `unsafe-inline` en `script-src`. Las únicas excepciones externas declaradas son `challenges.cloudflare.com` (Turnstile) y los dos orígenes del beacon de Cloudflare Web Analytics.
- **Casos con fuente.** Cada caso sale del modelo `cases` de `src/config.ts` y lleva al menos una fuente real (URL https o fichero de `public/`). `src/test/cases.test.ts` lo comprueba. Una afirmación sin fuente no se publica.
- **Sin analítica de terceros.** No se introducen scripts de seguimiento externos. La única excepción prevista es el beacon de Cloudflare Web Analytics (sin cookies), que la CSP ya admite; está desactivado mientras `cfBeaconToken` siga con el valor de marcador en `src/config.ts`.
- **Dato personal mínimo.** Los eventos de telemetría no llevan datos personales, solo el resultado (por ejemplo `contact_sent`); las entradas por `/desde/` y las aperturas del CV, solo el canal o el idioma y la fecha. D1 no guarda la IP de nadie: `webstats.ts` solo lee agregados de Cloudflare y el buzón no tiene columna de IP. La IP del remitente sí aparece en el correo de aviso del formulario (`worker/contact.ts`).
- **Formato de URLs.** El build usa `format: 'directory'` y el servidor distingue mayúsculas: las URLs importan. Sigue vigente en `astro.config.mjs`.
- El catalán usa los textos dinámicos en español como respaldo (decisión asumida).
- Tailwind escanea solo `/src` (`source(none)`). Los micrositios de `/public/projects` tienen su propia hoja compilada aparte (`npm run css:promptmaster`).

**Configuración pendiente de decisión.** Turnstile está activo en el código: `turnstileSiteKey` tiene valor en `src/config.ts`, el widget se renderiza y el Worker lo valida con `TURNSTILE_SECRET`. Si esa secreta falta, el formulario responde 500 y el cliente recurre a Formspree (`docs/DESPLIEGUE.md`). `worksFor.url` sigue vacío en `src/config.ts`.

**Pendiente de confirmar por Edu:**
- ¿Debe seguir el respaldo de Formspree cuando el Worker no responde? Hoy sigue en `Contact.astro` y en la CSP.
- ¿Qué URL pública de Dagram quiere en `worksFor.url`?

## Brand Commitments

- Nombre y dominio: **eduolihez.com** · Eduardo Olivares Hernández · "Edu Olivares". Titular largo y de LinkedIn: `SOC Analyst · Cloud Security & IAM · AI Security & LLM Red Teaming` (`SITE.jobTitle` en `src/config.ts`).
- Trilingüe ES/EN/CA con paridad real de contenido estático; el idioma por defecto (ES) no lleva prefijo de ruta.
- Voz: técnica, verificable y sin marketing hueco. La regla escrita en `src/data/about-tech.ts` es vinculante y aplica a todo el sitio: *"cada afirmación describe algo realmente implementado, con el archivo donde vive; una línea de marketing que no se sostenga al abrir el repositorio hace más daño que no decir nada."*
- Repositorio público bajo licencia MIT (`package.json`), con `security.txt` y `humans.txt`. CodeQL corre en CI (`.github/workflows/codeql.yml`); Semgrep no aparece en los workflows. La transparencia del código forma parte de la marca.

## Evidence on Hand

Todo lo siguiente es real y verificable; nada debe fabricarse ni ampliarse.

- **Experiencia** (`src/data/experience.ts`): Dagram, SOC / Cybersecurity Analyst (abr 2026, presente) y Cybersecurity Technician L1/L2 (ene a abr 2026); Institució Cultural Laietània, técnico IT con soporte a más de 100 usuarios (oct 2024 a abr 2025); Escola del Vent, instructor de fitness (may a sep 2024).
- **Formación reglada** (`src/config.ts`, `education`): Col·legi Cultural, Técnico Superior en Administración de Sistemas Informáticos en Red (itinerario Ciberseguridad, 2025 a 2027) y Técnico en Sistemas Microinformáticos y Redes (2023 a 2025).
- **Certificaciones destacadas** (`credentials` en `src/config.ts`): TrendAI Vision One (Cloud Security, Identity Security, Email & Collaboration Security, SecOps, Platform Advanced, AI Security y Threat Intelligence Foundation), Fortinet NSE 3 Certified in Cybersecurity (2026), Fortinet Certified Associate Cybersecurity, Fortinet FortiGate 7.6 Operator (2026), Microsoft Certified: Azure AI Fundamentals (2026), IT Specialist - Python (Certiport) y First Certificate in English B2 (Cambridge, 2025). El listado completo vive en `public/data/certifications.json`, con PDF en `public/certificaciones/`.
- **Reconocimiento**: ganador de la 8ª Hackathon TecnoCampus (2025) con *Dewi*, prototipo web de monitorización de consumo de agua en tiempo real (`awards` en `src/config.ts`).
- **Idiomas**: español (nativo), catalán (nativo), inglés B2 acreditado.
- **Activos**: foto `/img/eduardo.webp`, CV en tres idiomas (`/cv/`), vCard descargable, portada OG generada por idioma (`/og/<lang>.png`), PDFs de certificaciones.
- **Contenido propio**: FAQ trilingüe (`src/data/faq.ts`) que alimenta la sección visible, el `FAQPage` de Schema.org y `llms.txt`; y la documentación técnica de `src/data/about-tech.ts`, donde cada control cita su archivo.
- **Ausencias que no se rellenan con ficción**: no hay testimonios, ni clientes, ni métricas de negocio, ni notas de prensa. Cualquier prueba social futura debe salir de aquí, no inventarse.

## Product Principles

1. **Lo que se afirma se puede abrir.** Cada afirmación técnica del sitio tiene un archivo detrás. Antes que una frase impresionante sin respaldo, ninguna frase.
2. **Un minuto para el que contrata, una hora para el que audita.** La misma página sirve a los dos: escaneable arriba, profundizable abajo. Ninguna capa estorba a la otra.
3. **Las cuatro conversiones son válidas.** Contacto, CV, LinkedIn y lectura citada. Optimizar una a costa de enterrar las otras es un error de diseño.
4. **Trilingüe de verdad.** ES/EN/CA no es un adorno: nada se diseña de forma que solo funcione con la longitud de texto del español.
5. **La seguridad es la restricción de diseño, no un obstáculo a rodear.** CSP estricta, cero CDN, cero terceros de analítica y telemetría sin datos personales acotan las soluciones posibles; se diseña dentro de esos límites, nunca relajándolos.

## Accessibility & Inclusion

**Compromiso duro: WCAG 2.2 AA** en el sitio público y en el panel `/admin`. Todo trabajo futuro se audita contra ese nivel: contraste de texto y de componentes de interfaz, foco visible y no oscurecido, navegación completa por teclado, objetivos táctiles suficientes, texto redimensionable y `prefers-reduced-motion` respetado.

Base ya existente: enlace de salto al contenido en `BaseLayout.astro`, foco visible global y `prefers-reduced-motion` en `src/styles/global.css`, objetivos táctiles de 44 px como meta, y un test de contraste de los tokens (`src/test/tokens.test.ts`). Aún **no auditado** contra AA de forma sistemática (axe, lector de pantalla): el compromiso es el objetivo, no un estado verificado.
