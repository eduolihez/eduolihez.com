# TODOS

## Sitio

### `worksFor.url` vacío

**What:** `SITE.worksFor.url` en `src/config.ts` está vacío, así que el dato estructurado
`worksFor` (Dagram) sale sin URL.
**Why:** Una organización sin URL aporta menos al grafo JSON-LD.
**Pendiente de Edu:** confirmar la URL pública de Dagram que quiere enlazar.

**Effort:** S
**Priority:** P3
**Depends on:** Decisión de Edu.

### Cuatro o tres meses en el puesto de Dagram

**What:** Los textos de `src/data/experience.ts` y `src/config.ts` dicen que pasó a
Analista de Ciberseguridad «a los cuatro meses», pero las fechas del puesto de
técnico (ene 2026 a abr 2026) suman tres.
**Why:** Lo que se afirma tiene que cuadrar con lo que se puede comprobar.
**Pendiente de Edu:** confirmar cuál es el dato correcto y corregir el otro.

**Effort:** S
**Priority:** P2
**Depends on:** Dato por confirmar.

### Fuentes TTF estáticas para las imágenes OG

**What:** Las portadas OG (`src/pages/og/[lang].png.ts`) se pasan a PNG con resvg y
`loadSystemFonts: true`: usan las fuentes que haya en la máquina de build, no Source
Serif 4 ni JetBrains Mono. Hay que añadir ficheros TTF estáticos y cargarlos en resvg.
**Why:** Para que la OG se vea igual en cualquier build y coincida con la identidad del sitio.

**Effort:** S
**Priority:** P3
**Depends on:** Ninguno.

### Sección compacta de proyectos en la portada

**What:** Decidir si la portada vuelve a llevar una sección compacta de proyectos
además de los casos destacados.
**Why:** Decisión abierta tras el rebranding; los proyectos siguen en `/projects/`.
**Pendiente de Edu:** decidir si hace falta.

**Effort:** M
**Priority:** P3
**Depends on:** Decisión de Edu.

### Barra de la cabecera a 320 px

**What:** Revisar la barra de la cabecera con una anchura de 320 px (navegación,
selector de idioma y tema).
**Why:** Es el ancho mínimo que se quiere cubrir y no se ha comprobado a mano.

**Effort:** S
**Priority:** P3
**Depends on:** Ninguno.

### Capturas del panel

**What:** Hacer las capturas del panel `/admin` (`docs/rebranding/capturas/` solo tiene las OG y la portada del blog)
con el diseño nuevo.
**Why:** Sirven para el antes y después y para la documentación.
**Pendiente de Edu:** el panel está detrás de Cloudflare Access, así que las capturas
las tiene que hacer él.

**Effort:** S
**Priority:** P3
**Depends on:** Ninguno.

## SEO / Visibilidad IA

### Sesión de diagnóstico para el público técnico SOC

**What:** Correr `/office-hours` (o una sesión dedicada) enfocada en el segundo
público de `PRODUCT.md` — comunidad técnica SOC/blue team — que
[la wiki](https://github.com/eduolihez/eduolihez.com/wiki/SEO-AI-Visibility-Plan) dejó explícitamente fuera de alcance.

**Why:** `PRODUCT.md` declara los dos públicos (reclutador y comunidad técnica)
con el mismo peso, pero el diagnóstico de la sesión del 2026-08-23 se centró
solo en reclutador/citación-IA. El público técnico podría tener necesidades
distintas (ej. cómo se descubre y valora el repositorio público) sin
diagnosticar todavía.

**Context:** Ver "Target User & Narrowest Wedge" y "Open Questions" en
[la wiki](https://github.com/eduolihez/eduolihez.com/wiki/SEO-AI-Visibility-Plan) para el razonamiento completo de por qué se
dejó fuera de esa sesión.

**Effort:** S
**Priority:** P3
**Depends on:** Ninguno — puede correr en paralelo a Approach A/B.

## Completed

### fetchWithRetry() reintenta más de lo previsto en fallo total
Arreglado como parte de la extracción a `src/scripts/shared.ts`: un solo
`.catch()` por nivel de recursión en vez de uno por cada `.then()` padre.
Test de regresión que fija el número exacto de llamadas (`retries + 1`, ni
una más) en `shared.test.ts`.
**Completed:** pendiente de versión (2026-08-25)

### Cobertura de tests para modal, filtros y drill-down de emisor
Añadidos: apertura/cierre de modal (foco, backdrop, Escape), filtro por badge
en Proyectos; los 5 filtros por categoría, drill-down de emisor (entrar/salir
con migas) y paginación ("cargar más") en Certificaciones.
**Completed:** pendiente de versión (2026-08-25)

### Huecos menores de cobertura: reintento sin red, paginación y listeners de test
Los 3 arreglados: rechazo de red testeado en los 3 módulos (antes solo
blog.test.ts), paginación ejercida con un fixture de 15 elementos, y el
listener `keydown` de Proyectos ya no se acumula (ver el TODO de módulo
compartido — el fix vive ahí) — más un test que lo demuestra llamando a
`initProjects()` dos veces seguidas.
**Completed:** pendiente de versión (2026-08-25)

### Extraer safeUrl()/fetchWithRetry()/setState() a un módulo compartido
Nuevo `src/scripts/shared.ts`; `blog.ts`/`projects.ts`/`certifications.ts` lo
importan y re-exportan `safeUrl` para no romper los tests existentes. De
paso, `initProjects()` dejó de acumular un listener `keydown` en `document`
en cada re-init (guardado con una variable de módulo).
**Completed:** pendiente de versión (2026-08-25)

