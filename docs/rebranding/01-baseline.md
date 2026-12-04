# 01 · Línea base: eduolihez.com hoy (2026-12-04)

Fuente: lectura del repo (solo lectura). Las métricas medidas (Lighthouse, peso, SEO extraído) van en `14-seo-geo.md` con el mismo script que el resto de la muestra.

## Rúbrica
| Campo | Estado actual |
|---|---|
| Posicionamiento | Analista SOC / Blue Team en Badalona-Barcelona. Dos públicos con el mismo peso (reclutador y comunidad técnica) y un operador del panel (`PRODUCT.md`). H1 = nombre, rol debajo. |
| Estructura | Portada de una página (`PortfolioSections.astro`): Hero (3 CTA: contacto, CV con selector de idioma, LinkedIn) + tabla de evidencias, luego Experience, Projects, Certifications, Skills, BlogPreview, FAQ y Contact. Header fijo con anclas, idiomas, paleta de comandos, tema y menú móvil. Páginas aparte: `/evidencias`, `/sobre-esta-web`, `/analista-soc-barcelona`, blog, proyectos y `/apps/*`, privacidad, errores propios. |
| Estética | Metáfora de «tabla periódica de pruebas»: cada afirmación es una celda E-nn con símbolo, año y color por familia. Blanco frío y tinta, acento azul #1f3faf, 4 familias. Inter 800 con tracking negativo y JetBrains Mono para datos. Radio 0, sin sombras ni degradados, reglas de 1 px, max-w-5xl. Oscuro con tokens `-dark` (manda el sistema hasta que eliges). Una sola animación de entrada, `prefers-reduced-motion` respetado. |
| Formato | Evidencias E-01..E-20 con fuente obligatoria (testeado), experiencia, proyectos (JSON por idioma), certificaciones con PDF, blog (32 ES, 32 CA, 5 EN), FAQ (8, alimenta FAQPage y llms.txt), CV en PDF por idioma. |
| Contenido | Sin testimonios, clientes ni casos de estudio (decisión tomada). Copy centrado en pruebas verificables. |
| i18n | ES sin prefijo, `/en/`, `/ca/`. `ui.ts` con respaldo a ES. Blog EN casi vacío y fuera de la navegación; datos dinámicos en CA caen a ES. |
| Rendimiento/a11y | Astro estático, CSS inline, CSP por hash, fuentes autoalojadas, contrastes ≥4,5:1 testeados en `tokens.test.ts`. AA no auditado de forma sistemática; la tabla baja a 11 px en móvil. |
| SEO/GEO | JSON-LD enlazado (Person, WebSite, ProfilePage, FAQPage, BreadcrumbList, BlogPosting), hreflang por página, canonical, geo meta, OG por idioma, `llms.txt` y `llms-blog.txt`, dos sitemaps, `robots.txt` que admite bots de IA y bloquea `/admin` y `/api`, humans.txt, security.txt, RSS. Landing local «Analista SOC en Barcelona» en los tres idiomas. |

## Panel /admin
- Worker con HTML de servidor, sin JS, CSP `default-src none`, tras Cloudflare Access, noindex, comprobación de Origin en POST.
- Barra lateral con 4 espacios: **Resumen** (analítica de Cloudflare a 30 días, países, respuestas, mensajes, top 5 de proyectos a 7 días), **Proyectos** (telemetría de apps, alta y rotación de claves), **Mensajes** (buzón new/read/archived, 90 días), **Auditoría**.
- Límites: paginación 25/50, una cuenta sin roles, sin exportar, **no gestiona contenido público**, gráficas básicas, oscuro solo por sistema.

## Deudas que afectan al rebranding
- Documentación desfasada: `TODOS.md`, `SEO.md`, `README.md` y comentarios de componentes hablan aún de PHP, MySQL y CDMON. `PRODUCT.md` cita «Expediente» como diseño vigente y tiene «TODO confirmar».
- Paleta duplicada en `src/styles/tokens.css` y `worker/admin/styles.ts`.
- Identidad muy atada a la metáfora de la tabla (E-nn, símbolos, familias): cambiarla toca datos, tests, OG y llms.txt.
- La CSP estricta con hashes limita fuentes y scripts externos en cualquier estética nueva.
- `worksFor.url` vacío, token de Cloudflare Web Analytics con marcador, Formspree sin decidir.
- Sin diagnóstico real del público técnico.
