# Plan · Estudio de portfolios y paneles admin (base del rebranding de eduolihez.com)

Estado: **EJECUTADO 2026-12-04** (informes en docs/rebranding/). Escala L (alcance «completo»). Solo estudio: no toca diseño ni código del sitio.
Nota: `PLAN.md` ya tiene el plan de Cloudflare (propuesto, sin ejecutar); este va en fichero aparte para no pisarlo.

## Objetivo
Aprender cómo se hacen los buenos portfolios (ciberseguridad y tech en general), sus paneles de administración y cómo se posicionan en SEO y en respuestas de IA (GEO), para que Edu decida con criterio el rebranding completo: estructura, estética, formato y visibilidad. Meta final: que eduolihez.com sea el mejor portfolio de su nicho; el estudio fija qué significa «mejor» con números. Salida: un estudio comparado + síntesis con huecos de eduolihez.com y principios de diseño. Las direcciones de rebranding son la fase siguiente, no esta.

## Criterios de hecho
1. Muestra de 40-50 sitios en 4 grupos (A ciberseguridad/SOC/blue team, B dev/tech general, C diseño destacado, D paneles admin/CMS) más el eje transversal SEO/GEO, cada uno con URL y por qué entra.
2. Cada sitio tiene su fila de rúbrica completa (estructura, estética, formato, contenido, i18n, rendimiento/SEO/GEO/a11y) y ≥2 capturas (1440 px y 390 px).
3. Los paneles admin se estudian solo por demos públicas, docs y capturas oficiales, con la fuente anotada.
4. Línea base de eduolihez.com documentada con la misma rúbrica.
5. Síntesis con patrones y antipatrones; cada afirmación cita ≥2 ejemplos; todo con URL y fecha de consulta.
6. **Definición medible de «el mejor»**: tabla de objetivos (Lighthouse, Core Web Vitals, accesibilidad, schema, citas en IA, claridad para reclutador en 10 s) con el valor de la web actual y el mejor visto en la muestra.
7. Revisión de 5 fichas al azar por `critico` sin errores de hecho.
8. Resumen guardado en Obsidian (Biblioteca) y nota del proyecto actualizada.

## Tareas
Los subagentes **solo leen y devuelven informe**; escribo yo los ficheros (un solo escritor, sin worktrees). Rutas dentro de `docs/rebranding/` del repo.

- [x] 1. **Marco y rúbrica**: criterios de muestreo y de análisis, reglas (solo páginas públicas, sin formularios, sin copiar). → `00-marco.md`
- [x] 2. **Línea base** de eduolihez.com: leer `DESIGN.md`, `PRODUCT.md`, `src/pages/`, `src/components/`, `worker/admin/`; capturas del sitio y del `/admin` propios. → `01-baseline.md`
- [x] 3. **Selección de muestra** (`researcher`): listas curadas, GitHub, Awwwards, HN/Reddit, LinkedIn de la comunidad SOC. → `02-muestra.md`
- [x] 4. **Grupo A, ciberseguridad** (`researcher` + Chrome): 12-15 sitios. → `10-ciber.md`
- [x] 5. **Grupo B, dev/tech** (`researcher` + Chrome): 12-15 sitios. → `11-tech.md`
- [x] 6. **Grupo C, diseño destacado** (`researcher` + Chrome): 8-10 sitios, foco en estructura y movimiento con criterio. → `12-diseno.md`
- [x] 7. **Grupo D, paneles admin** (`researcher`): Ghost, Payload, Sanity, Directus, Plausible, Umami, Cloudflare, Linear/Vercel como referencia de UX; navegación, tablas, estados vacíos, móvil. → `13-admin.md`
- [x] 8. **SEO y GEO** (`ai-citation-strategist`, `aeo-architect`, MCP `gsc` solo lectura): de cada sitio, `title`/meta, H1-H3, schema.org (Person, ProfilePage), `llms.txt`, `robots.txt` para rastreadores de IA, hreflang, Core Web Vitals y contenido citable. Además, qué citan ChatGPT, Claude, Gemini y Perplexity al preguntar «analista SOC Barcelona» y similares, y qué sitios salen. Línea base real con GSC y `SEO.md`/`docs/seo/`. → `14-seo-geo.md`
- [x] 9. **Capturas y medidas** (Chrome, Playwright para móvil): 1440/390, claro/oscuro, tipografías, paleta, peso de página. Capturas en `docs/rebranding/capturas/` (fuera de git). Medidas con código, no a ojo.
- [x] 10. **Síntesis**: patrones, antipatrones, tabla comparativa, 10 principios, huecos de eduolihez.com frente a lo visto, objetivos medibles de «el mejor», preguntas abiertas para el rebranding. → `20-sintesis.md`
- [x] 11. **Revisión y cierre**: `critico` sobre 5 fichas, `verification-before-completion`, `aprender` a Obsidian, `guardar`. Ofrecer un moodboard como artifact.

Orden: 1 y 2 → 3 → 4-9 en paralelo → 10 → 11.
Navegador: antes de la 3 compruebo si la extensión de Chrome está en Brave (`list_connected_browsers`/`select_browser`); si no, uso Chrome y Playwright, y te aviso.

## Riesgos
- **Sesgo de muestra**: los premiados (Awwwards) no son lo que convierte con un reclutador SOC. Mitigación: grupo A pesa más y se contrasta con el público de `PRODUCT.md`.
- **Webs que bloquean fetch o cambian**: se anota la fecha y se usa Chrome; si falla, se sustituye por otro.
- **Paneles admin privados**: solo demos/docs públicas; no se entra en ninguna cuenta.
- **Gasto de tokens**: ~7 subagentes largos. Informes compactos con cuota por sitio; capturas en disco, no en el hilo.
- **Copiar en vez de aprender**: se extraen principios, no se replica diseño ajeno; las capturas son de uso interno.
- **Datos que caducan**: nada de «lo último» sin fecha y fuente.
- **«El mejor» es subjetivo**: se concreta en la tarea 10 con métricas y no con gusto; sin eso no es verificable.
- **GEO cambia rápido y las respuestas de IA varían**: cada consulta se repite 3 veces, con fecha, y se reporta como tendencia, no como dato fijo.
- **Ruta ocupada**: no sobrescribo `PLAN.md`.

## Irreversible y comprobación
- **Nada irreversible**: sin push, publicación, envíos, pagos ni borrados; no se toca código ni producción. Solo se crean ficheros nuevos en `docs/rebranding/` y notas en Obsidian.
- **Comprobación**: rúbrica sin celdas vacías (script que cuenta filas y campos), capturas existentes (≥2 por sitio), URLs con fecha, revisión de `critico`, y el cierre de la fase 6 del flujo con evidencia.

## Fuera de alcance
Elegir dirección de marca, bocetos, código, migración de contenido o decisiones de stack. Se decide con Edu tras la síntesis.
