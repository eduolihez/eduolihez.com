# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dos públicos con **el mismo peso** en la web pública; ninguno se sacrifica por el otro. Un tercer usuario, el operador, usa el panel.

**1. Reclutador / hiring manager.** Llega desde LinkedIn, de un proceso de selección abierto o de una búsqueda con nombre propio. Escanea: rol actual, certificaciones, años de experiencia, stack. Quiere resolver "¿encaja en la vacante?" en menos de un minuto y salir con el CV o una vía de contacto. Puede no ser perfil técnico: lee FortiGate y Trend Micro como sellos, no como detalle.

**2. Comunidad técnica y pares** (analistas SOC, blue teamers, gente del sector). Llegan por el blog, por búsqueda o por "Sobre esta web". No vienen a contratar: vienen a valorar criterio técnico. Leen a fondo, abren el repositorio y comprueban si lo que se afirma se sostiene.

**3. Usuario administrador (Eduardo, un solo operador).** Entra a `/admin` desde escritorio y móvil. Uso frecuente y repetitivo; sin formación ni onboarding porque es el mismo dueño del producto. Qué gestiona el panel hoy: TODO confirmar. Lo verificado en `worker/admin.ts` es la gestión de claves de las apps que envían telemetría a `/api/events`.

## Product Purpose

Sitio personal y portfolio profesional de Eduardo Olivares Hernández, analista SOC / Blue Team con base en Badalona (Barcelona), disponible en español, inglés y catalán.

Existe para conseguir oportunidades profesionales y, a la vez, construir autoridad técnica pública. El éxito no es una sola conversión: **las cuatro señales cuentan y ninguna es descartable**. Que escriban por el formulario de contacto, que descarguen el CV (PDF en ES/EN/CA), que conecten en LinkedIn, y que lean a fondo o citen el contenido (incluidas las IAs y buscadores, vía `llms.txt`, FAQPage y datos estructurados).

## Positioning

Posición **compuesta y jerarquizada**. El orden importa: cuando dos decisiones choquen, gana la de arriba.

1. **La web es la demostración, no el relato.** Cada afirmación técnica del sitio es auditable en el repositorio público: CSP con hashes SHA-256 recalculados en cada build (sin `unsafe-inline` en `script-src`), salida estática servida por Cloudflare Workers, cabeceras de seguridad en `public/_headers`, analítica propia sin terceros. La página `/sobre-esta-web` enumera cada control **con el archivo donde vive** (datos en `src/data/about-tech.ts`). Un perfil vecino no puede copiar esto sin construirlo de verdad. **Ningún trabajo futuro debe romper esa promesa: si el sitio afirma algo, el repositorio tiene que respaldarlo.**
2. **Perfil SOC + IA aplicada.** Detección de amenazas e investigación asistida por IA (Trend Micro Vision One / TrendAI), automatización de informes y scripts de seguridad en Python, administración Fortinet. Certificaciones que lo respaldan: Fortinet NSE y Microsoft Certified: Azure AI Fundamentals.
3. **Alcance trilingüe y local.** ES/EN/CA completo más SEO local (Badalona, área metropolitana de Barcelona, Cataluña, remoto) y contenido estructurado para ser citado por IAs. Cobertura a la que la mayoría de perfiles del sector no llega.

## Operating Context

- **Lectura pública:** la mayoría de las visitas son de escaneo rápido en escritorio o móvil, muchas veces desde un enlace de LinkedIn o un resultado de búsqueda. La portada abre con la tabla de pruebas (Hero, "Tabla periódica de pruebas"): cada celda E-nn enlaza a su fuente.
- **Publicación:** todo el contenido (textos, proyectos, certificaciones, artículos, ajustes) vive en el repositorio. Un push a `master` dispara Workers Builds (`npm ci && npm run build`, después `npx wrangler deploy`). Ver `docs/DESPLIEGUE.md` y `docs/CONTENIDO.md`. TODO confirmar si el panel `/admin` llega a editar algún contenido público.
- **Despliegue:** Cloudflare Worker `eduolihez-web` con assets estáticos (`dist/`) y un código en `worker/` que atiende solo lo que los assets no pueden hacer. El hosting de CDMON (Apache, PHP, MySQL) ya no se usa: caducó el 2026-11-25 y no se renueva (`docs/DESPLIEGUE.md`). No hay PHP, MySQL ni Node en producción por parte del sitio.

## Capabilities and Constraints

**Stack (codebase existente).** Astro 7 con salida estática e i18n nativo (`es` en `/`, `en` en `/en/`, `ca` en `/ca/`). Tailwind CSS 4 vía plugin de Vite, con el tema en `@theme` dentro de `src/styles/global.css` y los colores en `src/styles/tokens.css` (claro y oscuro). Backend en TypeScript sobre Cloudflare Workers (`worker/index.ts`), con base de datos D1 (`eduolihez-admin`, esquema en `migrations/0001_init.sql`), Email Routing para el correo del formulario (binding `EMAIL` en `wrangler.jsonc`) y Cloudflare Access para `/admin`. Tipografías autoalojadas (Inter Variable, JetBrains Mono Variable), sin CDN de fuentes. El diseño vigente se describe en `DESIGN.md` ("Expediente"). TODO: el documento anterior mencionaba Resend como proveedor de correo; no aparece en `wrangler.jsonc` ni en `worker/`. Confirmar si se usa.

**Superficies públicas.** Portada de una página ×3 idiomas, con la tabla de pruebas como cabecera de la página. Blog índice y artículo ×3 idiomas. `/projects` y `/apps/` (nowait, password-centinel, prompt-master). Páginas de evidencias (`/evidencias`, `/en/evidence`, `/ca/evidencies`). `/sobre-esta-web` (`/en/about-this-website`, `/ca/sobre-aquesta-web`). `/analista-soc-barcelona` (y versiones en EN/CA). Política de privacidad. Páginas de error 400/403/404/410/500. `sitemap.xml`, `sitemap-posts.xml`, `llms.txt`, `llms-blog.txt` y RSS del blog. Las webs retiradas (badaveu, mesbadalona) responden 410.

**Endpoints del Worker.**
- `POST /api/contact`: formulario de contacto. Valida el cuerpo (JSON, máximo 16 KB), comprueba Turnstile en el servidor y envía el aviso por Email Routing. Límite: 5 por minuto y por IP (`CONTACT_LIMITER`).
- `POST /api/events`: telemetría de las apps, autenticada con una clave de la tabla `apps` (se compara su SHA-256, nunca en claro). Límite: 120 por minuto y por IP (`EVENTS_LIMITER`).
- `/admin` y `/admin/*`: panel tras Cloudflare Access (`worker/admin.ts`, `worker/access.ts`).
- Redirecciones 301 de los enlaces antiguos `/blog/post/?slug=x`, y 410 para las webs retiradas (`worker/index.ts`).
- Cron diario (03:17 UTC) que purga eventos de más de 400 días.

**Datos.** Base D1 `eduolihez-admin`. Tabla `apps` (claves de telemetría). TODO: listar el resto de tablas tras revisar `migrations/0001_init.sql`. Los contadores de visitas e ingesta de telemetría se guardan en D1 con retención acotada.

**Restricciones duras que todo trabajo futuro debe respetar:**

- **CSP estricta con hashes.** No se puede inyectar `<script>` desde JavaScript en runtime, ni cargar scripts, fuentes o estilos desde ningún CDN. Nada de `unsafe-inline` en `script-src`. La única excepción externa declarada es `challenges.cloudflare.com` para Turnstile.
- **Evidencias con fuente.** Cada etiqueta E-nn de la tabla de pruebas sale del array `evidence` de `src/config.ts` y apunta a una URL o ruta real. `src/test/evidence.test.ts` falla si una ruta local no existe en `public/`. Una afirmación sin fuente no lleva etiqueta.
- **Sin terceros de analítica.** La analítica es propia. No se introducen scripts de seguimiento externos. El beacon de Cloudflare Web Analytics está preparado pero desactivado (`cfBeaconToken` sigue con el valor de marcador en `src/config.ts`).
- **Dato personal mínimo.** Los eventos de telemetría no llevan datos personales, solo el resultado (por ejemplo `contact_sent`). TODO verificar en `worker/webstats.ts` si la IP se guarda hasheada con sal, como indicaba el documento anterior.
- **Formato de URLs.** El build usa `format: 'directory'` y el servidor distingue mayúsculas: las URLs importan. TODO confirmar en `astro.config.mjs` que sigue vigente.
- El catalán usa los textos dinámicos en español como respaldo (decisión asumida).
- Tailwind escanea solo `/src` (`source(none)`). Los micrositios de `/public/projects` tienen su propia hoja compilada aparte (`npm run css:promptmaster`).

**Configuración pendiente de decisión.** Turnstile está activo en el código: `turnstileSiteKey` tiene valor en `src/config.ts`, el widget se renderiza y el Worker lo valida con `TURNSTILE_SECRET`. Si esa secreta falta, el formulario responde 500 y el cliente recurre a Formspree (`docs/DESPLIEGUE.md`). `worksFor.url` sigue vacío en `src/config.ts`. TODO: confirmar si el respaldo de Formspree debe seguir.

## Brand Commitments

- Nombre y dominio: **eduolihez.com** · Eduardo Olivares Hernández · "Edu Olivares". Titular largo y de LinkedIn: `Cybersecurity Analyst · SOC · Cloud Security & IAM · Email & Collaboration Security · AI Security & LLM Red Teaming` (`SITE.jobTitle` en `src/config.ts`).
- Trilingüe ES/EN/CA con paridad real de contenido estático; el idioma por defecto (ES) no lleva prefijo de ruta.
- Voz: técnica, verificable y sin marketing hueco. La regla escrita en `src/data/about-tech.ts` es vinculante y aplica a todo el sitio: *"cada afirmación describe algo realmente implementado, con el archivo donde vive; una línea de marketing que no se sostenga al abrir el repositorio hace más daño que no decir nada."*
- Repositorio público bajo licencia MIT (`package.json`), con `security.txt` y `humans.txt`. TODO verificar: CodeQL y Semgrep en CI (`.github/workflows/` no revisado en esta pasada). La transparencia del código forma parte de la marca.

## Evidence on Hand

Todo lo siguiente es real y verificable; nada debe fabricarse ni ampliarse.

- **Experiencia** (`src/data/experience.ts`): Dagram, SOC / Cybersecurity Analyst (abr 2026, presente) y Cybersecurity Technician L1/L2 (ene a abr 2026); Institució Cultural Laietània, técnico IT con soporte a más de 100 usuarios (oct 2024 a abr 2025); Escola del Vent, instructor de fitness (may a sep 2024). TODO verificar fechas contra el fichero.
- **Formación reglada** (`src/config.ts`, `education`): Col·legi Cultural, Técnico Superior en Administración de Sistemas Informáticos en Red (itinerario Ciberseguridad, 2025 a 2027) y Técnico en Sistemas Microinformáticos y Redes (2023 a 2025).
- **Certificaciones destacadas** (`credentials` en `src/config.ts`): Trend Micro Vision One (Cloud Security, Identity Security, Email & Collaboration Security, SecOps, Platform Advanced, AI Security y Threat Intelligence Foundation), Fortinet NSE 3 Certified in Cybersecurity (2026), Fortinet Certified Associate Cybersecurity, Fortinet FortiGate 7.6 Operator (2026), Microsoft Certified: Azure AI Fundamentals (2026), IT Specialist - Python (Certiport) y First Certificate in English B2 (Cambridge, 2021). El listado completo vive en `public/data/certifications.json`, con PDF en `public/certificaciones/`.
- **Reconocimiento**: ganador de la 8ª Hackathon TecnoCampus (2025) con *Dewi*, prototipo web de monitorización de consumo de agua en tiempo real (`awards` en `src/config.ts`).
- **Idiomas**: español (nativo), catalán (nativo), inglés B2 acreditado.
- **Activos**: foto `/img/eduardo.webp`, CV en tres idiomas (`/cv/`), vCard descargable, portada OG generada por idioma (`/og/<lang>.png`), PDFs de certificaciones.
- **Contenido propio**: FAQ trilingüe (`src/data/faq.ts`) que alimenta la sección visible, el `FAQPage` de Schema.org y `llms.txt`; y la documentación técnica de `src/data/about-tech.ts`, donde cada control cita su archivo.
- **Ausencias que no se rellenan con ficción**: no hay testimonios, ni clientes, ni casos de estudio, ni métricas de negocio, ni notas de prensa. Cualquier prueba social futura debe salir de aquí, no inventarse.

## Product Principles

1. **Lo que se afirma se puede abrir.** Cada afirmación técnica del sitio tiene un archivo detrás. Antes que una frase impresionante sin respaldo, ninguna frase.
2. **Un minuto para el que contrata, una hora para el que audita.** La misma página sirve a los dos: escaneable arriba, profundizable abajo. Ninguna capa estorba a la otra.
3. **Las cuatro conversiones son válidas.** Contacto, CV, LinkedIn y lectura citada. Optimizar una a costa de enterrar las otras es un error de diseño.
4. **Trilingüe de verdad.** ES/EN/CA no es un adorno: nada se diseña de forma que solo funcione con la longitud de texto del español.
5. **La seguridad es la restricción de diseño, no un obstáculo a rodear.** CSP estricta, cero CDN, cero terceros de analítica y telemetría sin datos personales acotan las soluciones posibles; se diseña dentro de esos límites, nunca relajándolos.

## Accessibility & Inclusion

**Compromiso duro: WCAG 2.2 AA** en el sitio público y en el panel `/admin`. Todo trabajo futuro se audita contra ese nivel: contraste de texto y de componentes de interfaz, foco visible y no oscurecido, navegación completa por teclado, objetivos táctiles suficientes, texto redimensionable y `prefers-reduced-motion` respetado.

Base ya existente: enlace de salto al contenido en `BaseLayout.astro`, foco visible global y `prefers-reduced-motion` en `src/styles/global.css`, objetivos táctiles de 44 px como meta, y un test de contraste de los tokens (`src/test/tokens.test.ts`, TODO verificar que existe). Aún **no auditado** contra AA de forma sistemática (axe, lector de pantalla): el compromiso es el objetivo, no un estado verificado.
