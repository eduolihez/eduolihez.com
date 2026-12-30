<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-banner-dark.svg">
  <img src="docs/assets/readme-banner-light.svg" alt="eduolihez.com: wiki y portfolio de Eduardo Olivares Hernández, analista SOC / Blue Team" width="100%">
</picture>

[![Web](https://img.shields.io/badge/web-eduolihez.com-1631e0?style=flat-square&labelColor=0d0d0d)](https://eduolihez.com)
[![Astro](https://img.shields.io/badge/Astro-7-1631e0?style=flat-square&labelColor=0d0d0d&logo=astro&logoColor=white)](https://astro.build)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-1631e0?style=flat-square&labelColor=0d0d0d&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-1631e0?style=flat-square&labelColor=0d0d0d&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![Tests](https://img.shields.io/github/actions/workflow/status/eduolihez/eduolihez.com/test.yml?style=flat-square&labelColor=0d0d0d&label=tests)](https://github.com/eduolihez/eduolihez.com/actions/workflows/test.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/eduolihez/eduolihez.com/codeql.yml?style=flat-square&labelColor=0d0d0d&label=codeql)](https://github.com/eduolihez/eduolihez.com/actions/workflows/codeql.yml)
[![Licencia](https://img.shields.io/badge/licencia-MIT-1631e0?style=flat-square&labelColor=0d0d0d)](LICENSE)

**[Versión en Español](README.md)** · [English version](README.en.md) · [Versió en Català](README.ca.md)

</div>

---

Este es el código fuente de **eduolihez.com**, el sitio web personal y portfolio de
Eduardo Olivares, en español, inglés y catalán.

La web se lee como un informe: cada trabajo es un caso con alcance, fuentes y
resultado, y cada afirmación enlaza a su fuente. Sirve también de demostración de
hardening y desarrollo web seguro. Los detalles técnicos están en
[eduolihez.com/sobre-esta-web](https://eduolihez.com/sobre-esta-web/).

| Ficha | Detalle |
|---|---|
| **Web** | [eduolihez.com](https://eduolihez.com) |
| **Stack** | Astro 7 · TypeScript · Tailwind 4 |
| **Hosting** | Cloudflare Workers + D1, panel tras Access |
| **Idiomas** | `es` · `en` · `ca` |
| **Diseño** | Sistema «Informe»: [DESIGN.md](DESIGN.md) |
| **Licencia** | MIT, con el contenido personal reservado |

**Contenido:**
[Arquitectura](#arquitectura) ·
[Estructura](#estructura-del-proyecto) ·
[Hardening](#hardening) ·
[Panel](#panel-de-administración) ·
[SEO e IA](#seo-técnico-y-rastreo-por-ia) ·
[Desarrollo](#desarrollo-y-despliegue) ·
[Documentación](#más-documentación) ·
[Licencia](#licencia)

---

## Arquitectura

Astro genera el sitio estático. Un Worker de Cloudflare sirve esos ficheros y atiende
solo lo que un fichero estático no puede hacer:

```
src/  Astro + TypeScript + Tailwind 4  ──►  dist/ (HTML estático)
                                              │
worker/  Worker de Cloudflare (assets en dist/) ◄┘
  ├─ POST /api/contact   formulario: valida, Turnstile, aviso por Email Routing, buzón en D1
  ├─ POST /api/events    telemetría de apps propias (clave por app)
  ├─ /admin              panel tras Cloudflare Access
  ├─ 301 y 410           redirecciones antiguas y webs retiradas
  └─ cron diario         purga de datos con caducidad
                                              │
migrations/  esquema de la base D1 (eduolihez-admin) ◄┘
```

* El contenido (artículos, proyectos, certificaciones, casos) vive en el repositorio:
  `src/config.ts`, `src/data/` y `public/data/`. No hay base de datos para el contenido
  público.
* D1 solo guarda lo que el panel necesita: buzón de contacto, auditoría de acciones y
  claves y eventos de las apps.
* Cada push a `master` lo compila y publica Workers Builds.
* La web antigua (PHP, MySQL, hosting compartido de CDMON) está retirada.

---

## Estructura del proyecto

```
├── .github/workflows/   # CI: tests (Vitest), CodeQL, versionado y Dependabot
├── docs/                # Despliegue, contenido, SEO y el estudio del rebranding
├── migrations/          # Migraciones de D1 (wrangler d1 migrations apply)
├── public/              # Estático servido tal cual: _headers, _redirects, robots, CV, PDF, data/
├── scripts/             # Despliegue, iconos y comprobaciones auxiliares
├── seo/                 # Datos de Search Console
├── src/                 # Frontend: páginas, componentes, datos, i18n, estilos y tests
├── worker/              # Worker de Cloudflare: contacto, telemetría, panel /admin
└── wrangler.jsonc       # Configuración del Worker
```

---

## Hardening

### Sitio público
* Content Security Policy: `script-src` se configura con hashes SHA-256 calculados en
  cada compilación, sin `'unsafe-inline'`. Las excepciones externas declaradas son
  Turnstile y el beacon de Cloudflare Web Analytics.
* Cabeceras en `public/_headers`: HSTS (1 año, con subdominios), `X-Frame-Options: DENY`,
  `frame-ancestors 'none'`, COOP y CORP `same-origin`.
* Sin CDN de fuentes ni de scripts: las tipografías (Archivo (variable, condensada en titulares) e IBM Plex Mono) se
  sirven desde el propio sitio.

### Worker
* Formulario: cuerpo limitado a 16 KB, Turnstile comprobado en el servidor y límite de 5
  envíos por minuto y por IP.
* Telemetría: la clave de cada app se compara por SHA-256 y nunca se guarda en claro.
  Límite de 120 peticiones por minuto y por IP.
* `/admin` solo responde detrás de Cloudflare Access.
* `workers.dev` y las preview URLs están desactivadas: solo se llega por el dominio.

---

## Panel de administración

`/admin` es el panel de un único operador, con paleta de comandos (`Ctrl+K`), atajos de
teclado y tema claro u oscuro persistente. Muestra:

* Hoy: lo que está pendiente y el estado del formulario, de la limpieza diaria y de cada app.
* Web: tráfico de los últimos 30 días (agregados de la API de analíticas de Cloudflare) y
  certificaciones destacadas.
* Buzón de los mensajes del formulario, con filtros por clic y exportación a CSV. Se
  guardan 90 días como máximo.
* Apps que envían telemetría: claves y eventos.
* Auditoría de las acciones hechas en el panel.

Cada noche una tarea programada borra lo caducado: los mensajes antes de cumplir 90 días, y la
auditoría y los eventos de las apps a los 400. Cada pasada se apunta en Auditoría. Si algo
no se pudo borrar, o han pasado más de 26 horas desde la última, Hoy lo pone como pendiente. Si algo
falla, incluido el propio apunte, también llega un correo.

El código está en `worker/admin/` y el esquema en `migrations/`.

---

## SEO técnico y rastreo por IA

* Grafo único JSON-LD: los datos estructurados (`Person`, `WebSite`, `FAQPage`,
  `BreadcrumbList`) se unifican con identificadores `@id` cruzados en vez de quedar en
  bloques dispersos.
* hreflang recíproco: la distribución multilingüe incluye referencias cruzadas y
  `x-default` solo en las páginas que tienen traducción.
* Rastreo por IA: se genera [`/llms.txt`](https://eduolihez.com/llms.txt) en cada build,
  según la especificación de [llmstxt.org](https://llmstxt.org/), y
  [`/llms-blog.txt`](https://eduolihez.com/llms-blog.txt) con el texto íntegro del
  blog. Los artículos están en el HTML, así que un rastreador que no ejecuta JS los lee.
* `robots.txt` permite rastrear el contenido público, también a los rastreadores de IA,
  y bloquea los endpoints de la API.
* Casos: `/casos/`, `/en/cases/` y `/ca/casos/`. Las URLs antiguas de las evidencias
  redirigen con 301.

---

## Desarrollo y despliegue

### Requisitos
* Node.js 22 (el que usa la CI).

### En local
```bash
npm install
npm run dev        # Astro en http://localhost:4321
```

La portada, los casos, el blog y las páginas funcionan con `npm run dev`. El Worker
(contacto, telemetría, panel) no corre ahí: para probarlo, `npm run build` y
`npm run cf:dev` (http://localhost:8787).

### Comandos útiles
* `npm run build`: compila el sitio estático a `dist/`.
* `npm run preview`: vista previa local de `dist/`.
* `npm test`: suite de tests (Vitest), sobre `src/` y `worker/`.
* `npm run cf:dev`: Worker en local con `wrangler dev`.
* `npm run cf:deploy`: compila y despliega el Worker (necesita `wrangler login`).
* `npm run icons`: regenera favicons e iconos.
* `npm run verify`: tests y build seguidos, para en el primer fallo.

### Despliegue
Con Workers Builds conectado al repositorio, cada push a `master` ejecuta
`npm ci && npm run build` y después `npx wrangler deploy`. Las migraciones de D1 se
aplican a mano: `npx wrangler d1 migrations apply eduolihez-admin --remote`. Variables,
secretos, DNS y vuelta atrás están en [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md).

---

## Más documentación

* [Wiki](https://github.com/eduolihez/eduolihez.com/wiki), punto de entrada a toda la
  documentación, incluido el plan de visibilidad IA/SEO.
* [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md), despliegue, variables y secretos.
* [docs/CONTENIDO.md](docs/CONTENIDO.md), dónde vive cada contenido.
* [TESTING.md](TESTING.md), framework de tests, cobertura y convenciones.
* [CONTRIBUTING.md](CONTRIBUTING.md), cómo reportar un fallo o proponer un cambio.
* [SECURITY.md](SECURITY.md), política de divulgación de vulnerabilidades.
* [CHANGELOG.md](CHANGELOG.md), historial de versiones.
* [PRODUCT.md](PRODUCT.md), para quién es esta web y qué problema resuelve.
* [DESIGN.md](DESIGN.md), sistema de diseño «Informe» (tipografía, color, espaciado).
* [TODOS.md](TODOS.md), trabajo pendiente conocido.

---

## Licencia

Este proyecto está bajo la [Licencia MIT](LICENSE).

El contenido personal queda excluido de la licencia MIT y con todos los derechos
reservados: imágenes de marca, fotografías, PDF de certificaciones y textos biográficos
del autor. Puedes usar la lógica y la arquitectura del proyecto para tu propio
desarrollo; lo que no se permite es clonar directamente la identidad visual y la
información del autor.
