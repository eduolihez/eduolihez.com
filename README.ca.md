<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-banner-dark.svg">
  <img src="docs/assets/readme-banner-light.svg" alt="eduolihez.com: wiki i portfolio professional d'Eduardo Olivares Hernández, analista SOC / Blue Team" width="100%">
</picture>

[![Web](https://img.shields.io/badge/web-eduolihez.com-1631e0?style=flat-square&labelColor=0d0d0d)](https://eduolihez.com)
[![Astro](https://img.shields.io/badge/Astro-7-1631e0?style=flat-square&labelColor=0d0d0d&logo=astro&logoColor=white)](https://astro.build)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-1631e0?style=flat-square&labelColor=0d0d0d&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-1631e0?style=flat-square&labelColor=0d0d0d&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![Tests](https://img.shields.io/github/actions/workflow/status/eduolihez/eduolihez.com/test.yml?style=flat-square&labelColor=0d0d0d&label=tests)](https://github.com/eduolihez/eduolihez.com/actions/workflows/test.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/eduolihez/eduolihez.com/codeql.yml?style=flat-square&labelColor=0d0d0d&label=codeql)](https://github.com/eduolihez/eduolihez.com/actions/workflows/codeql.yml)
[![Llicència](https://img.shields.io/badge/llicència-MIT-1631e0?style=flat-square&labelColor=0d0d0d)](LICENSE)

**[Versió en Català](README.ca.md)** · [Versión en Español](README.md) · [English version](README.en.md)

</div>

---

Aquest és el codi font d'**eduolihez.com**, el web personal i portfolio d'Eduardo
Olivares, disponible en castellà, anglès i català.

El web es llegeix com un informe: cada feina és un cas amb abast, fonts i resultat, i
cada afirmació enllaça a la seva font. Serveix també de demostració de hardening i de
desenvolupament web segur. Els detalls tècnics són a
[eduolihez.com/ca/sobre-aquesta-web](https://eduolihez.com/ca/sobre-aquesta-web/).

---

## Índex
1. [Arquitectura](#arquitectura)
2. [Estructura del projecte](#estructura-del-projecte)
3. [Hardening](#hardening)
4. [Panell d'administració](#panell-dadministració)
5. [SEO tècnic i rastreig per IA](#seo-tècnic-i-rastreig-per-ia)
6. [Desenvolupament i desplegament](#desenvolupament-i-desplegament)
7. [Més documentació](#més-documentació)
8. [Llicència](#llicència)

---

## Arquitectura

Astro genera el web estàtic. Un Worker de Cloudflare serveix aquests fitxers i atén
només el que un fitxer estàtic no pot fer:

```
src/  Astro + TypeScript + Tailwind 4  ──►  dist/ (HTML estàtic)
                                              │
worker/  Worker de Cloudflare (assets a dist/) ◄┘
  ├─ POST /api/contact   formulari: valida, Turnstile, avís per Email Routing, bústia a D1
  ├─ POST /api/events    telemetria d'apps pròpies (una clau per app)
  ├─ /admin              panell darrere de Cloudflare Access
  ├─ 301 i 410           redireccions antigues i webs retirades
  └─ cron diari          purga de dades amb caducitat
                                              │
migrations/  esquema de la base D1 (eduolihez-admin) ◄┘
```

* El contingut (articles, projectes, certificacions, casos) viu al repositori:
  `src/config.ts`, `src/data/` i `public/data/`. No hi ha base de dades per al contingut
  públic.
* D1 només guarda el que el panell necessita: la bústia de contacte, l'auditoria
  d'accions i les claus i els esdeveniments de les apps.
* Cada push a `master` el compila i el publica Workers Builds.
* El web antic (PHP, MySQL, hosting compartit de CDMON) està retirat.

---

## Estructura del projecte

```
├── .github/workflows/   # CI: tests (Vitest), CodeQL, versionat i Dependabot
├── docs/                # Desplegament, contingut, SEO i l'estudi del rebranding
├── migrations/          # Migracions de D1 (wrangler d1 migrations apply)
├── public/              # Estàtic servit tal qual: _headers, _redirects, robots, CV, PDF, data/
├── scripts/             # Desplegament, icones i comprovacions auxiliars
├── seo/                 # Dades de Search Console
├── src/                 # Frontend: pàgines, components, dades, i18n, estils i tests
├── worker/              # Worker de Cloudflare: contacte, telemetria, panell /admin
└── wrangler.jsonc       # Configuració del Worker
```

---

## Hardening

### Web públic
* Content Security Policy: `script-src` es construeix amb hashes SHA-256 calculats a
  cada compilació, sense `'unsafe-inline'`. Les excepcions externes declarades són
  Turnstile i el beacon de Cloudflare Web Analytics.
* Capçaleres a `public/_headers`: HSTS (1 any, amb subdominis), `X-Frame-Options: DENY`,
  `frame-ancestors 'none'`, COOP i CORP `same-origin`.
* Sense CDN de fonts ni de scripts: les tipografies (Archivo (variable, condensada als titulars) i IBM Plex Mono) es
  serveixen des del mateix web.

### Worker
* Formulari: cos limitat a 16 KB, Turnstile comprovat al servidor i límit de 5 enviaments
  per minut i per IP.
* Telemetria: la clau de cada app es compara per SHA-256 i mai es guarda en clar. Límit
  de 120 peticions per minut i per IP.
* `/admin` només respon darrere de Cloudflare Access.
* `workers.dev` i les preview URLs estan desactivades: només s'hi arriba pel domini.

---

## Panell d'administració

`/admin` és el panell d'un únic operador, amb paleta d'ordres (`Ctrl+K`), dreceres de
teclat i tema clar o fosc persistent. Mostra:

* Resum amb el trànsit del web (agregats de l'API d'analítiques de Cloudflare).
* Bústia dels missatges del formulari, amb filtres per clic i exportació a CSV. Es
  guarden 90 dies com a màxim.
* Apps que envien telemetria: claus i esdeveniments.
* Auditoria de les accions fetes al panell.

El codi és a `worker/admin/` i l'esquema a `migrations/`.

---

## SEO tècnic i rastreig per IA

* Graf únic JSON-LD: les dades estructurades (`Person`, `WebSite`, `FAQPage`,
  `BreadcrumbList`) s'uneixen amb identificadors `@id` creuats en lloc de quedar en
  blocs dispersos.
* hreflang recíproc: la distribució multilingüe inclou referències creuades i
  `x-default` només a les pàgines que tenen traducció.
* Rastreig per IA: es genera [`/llms.txt`](https://eduolihez.com/llms.txt) a cada build,
  segons l'especificació de [llmstxt.org](https://llmstxt.org/), i
  [`/llms-blog.txt`](https://eduolihez.com/llms-blog.txt) amb el text íntegre del blog.
  Els articles són a l'HTML, així que un rastrejador que no executa JS els llegeix.
* `robots.txt` permet rastrejar el contingut públic, també als rastrejadors d'IA, i
  bloqueja els endpoints de l'API.
* Casos: `/ca/casos/`, `/casos/` i `/en/cases/`. Les URL antigues de les evidències
  redirigeixen amb un 301.

---

## Desenvolupament i desplegament

### Requisits
* Node.js 22 (el que fa servir la CI).

### En local
```bash
npm install
npm run dev        # Astro a http://localhost:4321
```

La portada, els casos, el blog i les pàgines funcionen amb `npm run dev`. El Worker
(contacte, telemetria, panell) no hi corre: per provar-lo, `npm run build` i
`npm run cf:dev` (http://localhost:8787).

### Comandes útils
* `npm run build`: compila el web estàtic a `dist/`.
* `npm run preview`: vista prèvia local de `dist/`.
* `npm test`: suite de tests (Vitest), sobre `src/` i `worker/`.
* `npm run cf:dev`: el Worker en local amb `wrangler dev`.
* `npm run cf:deploy`: compila i desplega el Worker (cal `wrangler login`).
* `npm run icons`: regenera favicons i icones.
* `npm run verify`: tests i build seguits, s'atura al primer error.

### Desplegament
Amb Workers Builds connectat al repositori, cada push a `master` executa
`npm ci && npm run build` i després `npx wrangler deploy`. Les migracions de D1 s'apliquen
a mà: `npx wrangler d1 migrations apply eduolihez-admin --remote`. Variables, secrets,
DNS i tornada enrere són a [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md) (en castellà).

---

## Més documentació

Aquest repositori té més documentació de la que cap en aquest README. La major part està
en castellà, perquè és el web personal de l'autor i no una llibreria pensada per a
col·laboradors internacionals. `SECURITY.md` és l'excepció, en anglès:

* [Wiki](https://github.com/eduolihez/eduolihez.com/wiki), punt d'entrada a tota la
  documentació, incloent el pla de visibilitat IA/SEO.
* [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md), desplegament, variables i secrets.
* [docs/CONTENIDO.md](docs/CONTENIDO.md), on viu cada contingut.
* [TESTING.md](TESTING.md), framework de tests, cobertura i convencions.
* [CONTRIBUTING.md](CONTRIBUTING.md), com reportar un error o proposar un canvi.
* [SECURITY.md](SECURITY.md), política de divulgació de vulnerabilitats.
* [CHANGELOG.md](CHANGELOG.md), historial de versions.
* [PRODUCT.md](PRODUCT.md), per a qui és aquest web i quin problema resol.
* [DESIGN.md](DESIGN.md), sistema de disseny «Informe» (tipografia, color, espaiat).
* [TODOS.md](TODOS.md), treball pendent conegut.

---

## Llicència

Aquest projecte està sota la [Llicència MIT](LICENSE).

El contingut personal queda exclòs de la llicència MIT i amb tots els drets reservats:
imatges de marca, fotografies, PDF de certificacions i textos biogràfics de l'autor. Pots
fer servir la lògica i l'arquitectura del projecte per al teu propi desenvolupament; el
que no es permet és clonar directament la identitat visual i la informació de l'autor.
