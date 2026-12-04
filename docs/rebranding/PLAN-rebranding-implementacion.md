# Plan · Rebranding de eduolihez.com: dirección A «Informe» con portada de C «Bitácora»

Estado: **PROPUESTO, sin ejecutar.** Escala L. Base: `docs/rebranding/20-sintesis.md` y `30-decisiones-y-direcciones.md`. `PLAN.md` (Cloudflare) y `PLAN-rebranding-estudio.md` (hecho) no se tocan.

## Objetivo
Sustituir la «tabla periódica de pruebas» por un sitio de **casos tipo informe** con portada orientada al blog, manteniendo la regla «toda afirmación con su fuente», y superar los objetivos medibles de `20-sintesis.md` §1. Incluye panel admin fase 1 y el arreglo de la CSP del beacon de Cloudflare.

## Criterios de hecho
1. Sin celdas, E-nn, símbolos ni familias de color en la web ni en el panel; `grep` de `E-\d\d` y `EvidenceTable` sin resultados en `src/` y `worker/`.
2. Portada en este orden: hero (rol, 3 cifras, CTA «ver un caso» y contacto) → último post y 3 para empezar → casos → experiencia y certificaciones → contacto. Dos CTA con jerarquía.
3. Cada caso, certificación y proyecto enlaza a su fuente; un test falla si falta.
4. Lighthouse móvil en portada, un caso y un post: rendimiento ≥99, accesibilidad 100, buenas prácticas 100, SEO 100; LCP ≤1,2 s; ≤200 KB; 0 KB de JS bloqueante; 0 terceros.
5. A 390 px: sin desbordes, el primer caso visible en la primera pantalla.
6. hreflang, JSON-LD (Person, ProfilePage), `llms.txt`, sitemaps y OG regenerados y válidos en ES/EN/CA; catalán nativo en blog y landing local.
7. Panel: paleta Ctrl+K, `?` de atajos, tema persistente, filtros por clic con Esc, exportar buzón; paleta de tokens única compartida con la web.
8. Suite completa en verde (`npm test`, `npm run verify`) más axe sin violaciones y prueba de 5 anchos en 3 idiomas.
9. Antes/después con los mismos scripts de `docs/rebranding/` y nota en `docs/rebranding/40-antes-despues.md`.

## Tareas (ficheros dueños, para orquestar)
Rama `rebranding` en worktree; commits por tarea; **no hay push ni deploy sin tu OK**.
- [ ] 1. **Tokens y tipografía**: nueva paleta (neutro cálido, acento ámbar, claro/oscuro), serif de texto + mono de datos, autoalojadas. `src/styles/tokens.css`, `src/styles/global.css`, `src/test/tokens.test.ts`, `DESIGN.md`.
- [ ] 2. **Modelo de casos**: reemplazar `evidence` por `cases` (título, alcance, fuentes, resultado, año, tipo, enlace obligatorio). `src/config.ts`, `src/lib/evidencePage.ts`→`casesPage.ts`, `src/lib/evidenceRefs.ts`, sus tests, `src/data/skills.ts`, `src/data/software.ts`.
- [ ] 3. **Componentes de caso y portada**: Hero con cifras, `CaseList`, `CaseCard`, bloque de blog (último + 3 para empezar), CTAs. `src/components/Hero.astro`, `EvidenceTable.astro`→borrar, `EvidenceIndex.astro`→`CaseIndex.astro`, `PortfolioSections.astro`, `BlogPreview.astro`, `Experience.astro`, `Skills.astro`, `AppPage.astro`.
- [ ] 4. **Páginas**: `/casos` (ES), `/en/cases`, `/ca/casos` con redirección 301 desde `/evidencias`, `/en/evidence`, `/ca/evidencies`; página de caso individual. `src/pages/**`, `src/pages/sitemap.xml.ts`, `worker/index.ts` (redirecciones).
- [ ] 5. **i18n y catalán nativo**: textos nuevos en `ui.ts`, claves sin tildes arregladas, `projects.ca.json` traducido, landing local y 3 posts clave en catalán. `src/i18n/ui.ts`, `public/data/projects.ca.json`, `src/data/snapshot/posts.ca.json`.
- [ ] 6. **SEO/GEO**: JSON-LD con casos, `llms.txt`/`llms-blog.txt`, OG por idioma, titulares de la landing local, `worksFor.url`. `src/components/Seo.astro`, `src/scripts/seo-graph.ts`, `src/pages/og/**`, `seo/`, tests de dist.
- [ ] 7. **CSP y Web Analytics**: permitir el beacon de Cloudflare (`static.cloudflareinsights.com`) o apagar la inyección, verificar en Lighthouse. `worker/index.ts` o `public/_headers`, `src/test/csp-dist.test.ts`.
- [ ] 8. **Panel fase 1**: tokens compartidos, paleta Ctrl+K con `?`, tema persistente, filtros por clic, exportar buzón CSV. `worker/admin/styles.ts`, `layout.ts`, `pages.ts`, `inbox-page.ts`, `router.ts`, tests de `worker/`. Sin migraciones nuevas salvo preferencia de tema (cookie, no D1).
- [ ] 9. **Documentación al día**: quitar PHP/CDMON de `README*.md`, `SEO.md`, `TODOS.md`, comentarios de `Projects.astro`/`Header.astro`; `PRODUCT.md` con la nueva identidad. 
- [ ] 10. **Medida y revisión**: Lighthouse, axe, 5 anchos x 3 idiomas, prueba de 10 s con 5 personas (guion), antes/después; `reviewer`, `security-reviewer` y `critico`. `docs/rebranding/40-antes-despues.md`.

Orden: 1 → 2 → 3 y 5 en paralelo (ficheros disjuntos) → 4 → 6, 7 y 8 en paralelo → 9 → 10.

## Riesgos
- **Rotura de enlaces y SEO**: las rutas `/evidencias` tienen indexación. Mitigación: 301, sitemap nuevo, Search Console tras el deploy y comparación a 14 y 28 días.
- **Pérdida del tráfico del blog**: no se tocan URLs de posts.
- **Tests y datos acoplados a E-nn** (`evidence.test.ts`, `check-credential-links`): se migran antes de borrar.
- **CSP estricta**: la fuente nueva y los scripts van autoalojados y por hash.
- **Alcance**: panel y catalán pueden crecer. Tope: lo listado; lo demás a `TODOS.md`.
- **Paralelo**: las tareas 3 y 5, y 6, 7 y 8, comparten `ui.ts` y `worker/index.ts` en algún punto; se serializan donde coincidan (preflight de orquestar).
- **«Mejor» sin medir a personas**: la prueba de 10 s necesita 5 voluntarios; si no los hay, se marca como no medido.

## Irreversible y comprobación
- **Irreversible solo al publicar**: el deploy de Cloudflare, el push a `master` y las redirecciones 301 cacheadas por navegadores y buscadores. Todo eso **solo con tu OK explícito**; hasta entonces todo vive en la rama y en el preview local.
- **Comprobación**: criterios 1-9 con evidencia (salidas de test y de Lighthouse), `verification-before-completion`, y revisión final de rama.
- Respaldo: la rama se parte de `bc3a552`; el estado actual queda en `master` y en la etiqueta `pre-rebranding`.

## Fuera de alcance
Edición de contenido desde el panel, nuevo CMS, cambios de dominio o hosting, tráfico de pago.
