<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-banner-dark.svg">
  <img src="docs/assets/readme-banner-light.svg" alt="eduolihez.com: professional wiki and portfolio of Eduardo Olivares Hernández, SOC Analyst / Blue Team" width="100%">
</picture>

[![Web](https://img.shields.io/badge/web-eduolihez.com-1631e0?style=flat-square&labelColor=0d0d0d)](https://eduolihez.com)
[![Astro](https://img.shields.io/badge/Astro-7-1631e0?style=flat-square&labelColor=0d0d0d&logo=astro&logoColor=white)](https://astro.build)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-1631e0?style=flat-square&labelColor=0d0d0d&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-1631e0?style=flat-square&labelColor=0d0d0d&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![Tests](https://img.shields.io/github/actions/workflow/status/eduolihez/eduolihez.com/test.yml?style=flat-square&labelColor=0d0d0d&label=tests)](https://github.com/eduolihez/eduolihez.com/actions/workflows/test.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/eduolihez/eduolihez.com/codeql.yml?style=flat-square&labelColor=0d0d0d&label=codeql)](https://github.com/eduolihez/eduolihez.com/actions/workflows/codeql.yml)
[![License](https://img.shields.io/badge/license-MIT-1631e0?style=flat-square&labelColor=0d0d0d)](LICENSE)

**[English version](README.en.md)** · [Versión en Español](README.md) · [Versió en Català](README.ca.md)

</div>

---

This is the source code for **eduolihez.com**, Eduardo Olivares' personal website and
portfolio, available in English, Spanish and Catalan.

The site reads like a report: each piece of work is a case with scope, sources and
outcome, and every claim links to its source. It also doubles as a demonstration of
hardening and secure web development. The technical decisions are described at
[eduolihez.com/en/about-this-website](https://eduolihez.com/en/about-this-website/).

---

## Index
1. [Architecture](#architecture)
2. [Project structure](#project-structure)
3. [Hardening](#hardening)
4. [Admin console](#admin-console)
5. [Technical SEO and AI crawling](#technical-seo-and-ai-crawling)
6. [Development and deployment](#development-and-deployment)
7. [More documentation](#more-documentation)
8. [License](#license)

---

## Architecture

Astro builds the static site. A Cloudflare Worker serves those files and handles only
what a static file cannot do:

```
src/  Astro + TypeScript + Tailwind 4  ──►  dist/ (static HTML)
                                              │
worker/  Cloudflare Worker (assets in dist/) ◄┘
  ├─ POST /api/contact   form: validation, Turnstile, Email Routing notice, inbox in D1
  ├─ POST /api/events    telemetry from the author's own apps (one key per app)
  ├─ /admin              console behind Cloudflare Access
  ├─ 301 and 410         old redirects and retired sites
  └─ daily cron          purges data that expires
                                              │
migrations/  schema of the D1 database (eduolihez-admin) ◄┘
```

* Content (posts, projects, certifications, cases) lives in the repository:
  `src/config.ts`, `src/data/` and `public/data/`. There is no database for public
  content.
* D1 only stores what the console needs: the contact inbox, an audit log, and the keys
  and events of the apps.
* Every push to `master` is built and published by Workers Builds.
* The old site (PHP, MySQL, CDMON shared hosting) is retired.

---

## Project structure

```
├── .github/workflows/   # CI: tests (Vitest), CodeQL, versioning and Dependabot
├── docs/                # Deployment, content, SEO and the rebranding study
├── migrations/          # D1 migrations (wrangler d1 migrations apply)
├── public/              # Static files served as-is: _headers, _redirects, robots, CV, PDFs, data/
├── scripts/             # Deploy, icons and helper checks
├── seo/                 # Search Console data
├── src/                 # Frontend: pages, components, data, i18n, styles and tests
├── worker/              # Cloudflare Worker: contact, telemetry, /admin console
└── wrangler.jsonc       # Worker configuration
```

---

## Hardening

### Public site
* Content Security Policy: `script-src` is built from SHA-256 hashes computed on every
  build, with no `'unsafe-inline'`. The declared external exceptions are Turnstile and
  the Cloudflare Web Analytics beacon.
* Headers in `public/_headers`: HSTS (1 year, with subdomains), `X-Frame-Options: DENY`,
  `frame-ancestors 'none'`, and `same-origin` COOP and CORP.
* No font or script CDNs: typefaces (Archivo (variable, condensed in headings) and IBM Plex Mono) are served from
  the site itself.

### Worker
* Contact form: body capped at 16 KB, Turnstile verified server-side, and a limit of 5
  submissions per minute per IP.
* Telemetry: each app key is compared by SHA-256 and never stored in clear. Limit of 120
  requests per minute per IP.
* `/admin` only answers behind Cloudflare Access.
* `workers.dev` and preview URLs are off: the site is only reachable through its domain.

---

## Admin console

`/admin` is a single-operator console with a command palette (`Ctrl+K`), keyboard
shortcuts and a persistent light or dark theme. It shows:

* An overview with web traffic (aggregates from the Cloudflare analytics API).
* The inbox of contact form messages, with click filters and CSV export. They are kept
  90 days at most.
* The apps that send telemetry: keys and events.
* An audit log of the actions taken in the console.

The code is in `worker/admin/` and the schema in `migrations/`.

---

## Technical SEO and AI crawling

* Single JSON-LD graph: structured data (`Person`, `WebSite`, `FAQPage`,
  `BreadcrumbList`) is unified with cross-referencing `@id`s instead of scattered
  blocks.
* Reciprocal hreflang: the multilingual setup includes cross references and
  `x-default` only on pages that have a translation.
* AI crawling: [`/llms.txt`](https://eduolihez.com/llms.txt) is generated on every build,
  following the [llmstxt.org](https://llmstxt.org/) spec, along with
  [`/llms-blog.txt`](https://eduolihez.com/llms-blog.txt) with the full text of the blog.
  Posts are in the HTML, so a crawler that does not run JS can read them.
* `robots.txt` allows crawling the public content, AI crawlers included, and blocks the
  API endpoints.
* Cases: `/en/cases/`, `/casos/` and `/ca/casos/`. The old evidence URLs redirect with
  a 301.

---

## Development and deployment

### Prerequisites
* Node.js 22 (the one CI uses).

### Locally
```bash
npm install
npm run dev        # Astro at http://localhost:4321
```

The home page, cases, blog and pages work under `npm run dev`. The Worker (contact,
telemetry, console) does not run there: to try it, `npm run build` and `npm run cf:dev`
(http://localhost:8787).

### Useful commands
* `npm run build`: builds the static site into `dist/`.
* `npm run preview`: local preview of `dist/`.
* `npm test`: test suite (Vitest), covering `src/` and `worker/`.
* `npm run cf:dev`: the Worker locally with `wrangler dev`.
* `npm run cf:deploy`: builds and deploys the Worker (needs `wrangler login`).
* `npm run icons`: regenerates favicons and icons.
* `npm run verify`: tests then build, stopping at the first failure.

### Deployment
With Workers Builds connected to the repository, every push to `master` runs
`npm ci && npm run build` and then `npx wrangler deploy`. D1 migrations are applied by
hand: `npx wrangler d1 migrations apply eduolihez-admin --remote`. Variables, secrets,
DNS and rollback are in [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md) (in Spanish).

---

## More documentation

This repository has more documentation than fits in this README. Most of it is written
in Spanish, since this is the author's personal site rather than a library aimed at
international contributors. `SECURITY.md` is the exception, in English:

* [Wiki](https://github.com/eduolihez/eduolihez.com/wiki), the entry point to all the
  documentation, including the AI/SEO visibility plan.
* [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md), deployment, variables and secrets.
* [docs/CONTENIDO.md](docs/CONTENIDO.md), where each piece of content lives.
* [TESTING.md](TESTING.md), test framework, coverage and conventions.
* [CONTRIBUTING.md](CONTRIBUTING.md), how to report a bug or propose a change.
* [SECURITY.md](SECURITY.md), vulnerability disclosure policy.
* [CHANGELOG.md](CHANGELOG.md), version history.
* [PRODUCT.md](PRODUCT.md), who this site is for and what problem it solves.
* [DESIGN.md](DESIGN.md), the "Informe" design system (typography, color, spacing).
* [TODOS.md](TODOS.md), known pending work.

---

## License

This repository is licensed under the [MIT License](LICENSE).

All rights are reserved for personal bio texts, brand logos, photography assets and
certification PDF files. You are welcome to adapt the architectural patterns, code
layout and styling configurations for your own use; cloning the visual identity or
author details is not allowed.
