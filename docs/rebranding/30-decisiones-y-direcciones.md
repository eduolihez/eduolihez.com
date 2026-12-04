# 30 · Decisiones y direcciones de marca (2026-12-04)

Edu: «todo lo que tú consideres, pero la tabla no». Las 6 preguntas de `20-sintesis.md` §6 quedan resueltas así; Edu puede revertir cualquiera.

## Decisiones
| # | Pregunta | Decisión | Por qué |
|---|---|---|---|
| 1 | ¿Metáfora de la tabla? | **Fuera** (celdas, E-nn, símbolos, familias por color). Se conserva la regla «toda afirmación con su fuente», como enlace visible a la prueba en cada caso, certificación y proyecto. | Orden de Edu. Las siglas de dos letras no se entendían sin abrirlas (estudio, grupo A). |
| 2 | ¿Quién manda en la portada? | **Reclutador primero** (rol, cifras y una prueba clicable en 10 s); la comunidad técnica entra por el blog y los casos. | Los mejores del grupo A llevan a una prueba concreta. |
| 3 | ¿Blog protagonista? | **Sí**: último post y «tres para empezar» en la primera mitad de la portada. | El blog trae casi todo el tráfico (GSC). |
| 4 | ¿Panel con edición de contenido? | **Ahora no.** Fase 1: paleta Ctrl+K y `?` de atajos, tema persistente, filtros por clic y guardados, exportar buzón. La edición pide CMS o D1 y se valora después. | Una sola cuenta, contenido en el repo; el coste no compensa todavía. |
| 5 | ¿Catalán nativo? | **Sí** en blog y landing local; es el hueco con menos competencia (por confirmar con SERP localizada). | Estudio SEO/GEO. |
| 6 | ¿Coste de dejar E-nn? | **Aceptado**: migrar `evidence` de `src/config.ts`, `evidence.test.ts`, `/evidencias`, OG, `llms.txt`, textos de `ui.ts` y tokens (web y `worker/admin/styles.ts`). | Es el precio del cambio. |

Se mantienen: 0 JS bloqueante, CSP por hash, tres idiomas con hreflang, JSON-LD, modo oscuro automático, CV por idioma.
Se arregla de paso: el beacon de Cloudflare Web Analytics bloqueado por la CSP (Buenas prácticas 92 → 100).

## Tres direcciones
| | A · Informe | B · Consola | C · Bitácora |
|---|---|---|---|
| Idea | Cada trabajo es un «caso» con título, alcance, fuentes y resultado, como un informe de incidente numerado. | Oscuro, cifras grandes en el hero, estilo panel de SOC. | Blog primero: el último trabajo, tres lecturas para empezar y cifras. |
| Estructura | Hero (rol + 3 cifras + «ver un caso») → casos → blog → experiencia y certificaciones → contacto | Hero con contadores → labs y proyectos → blog | Último post → tres para empezar → casos → quién soy |
| Estética | Serif de texto y mono para datos, neutro cálido, un acento ámbar. Claro por defecto. | Casi negro, un acento rojo o cian, mono. | Sobria, tipografía grande, un acento. |
| Referencias | thecyberjed1, lynnandtonic, taniarascia | routetoroot, facundomfernandez | leerob, swyx, carlosazaustre |
| Riesgo | Parecer demasiado «revista» | Cliché de terminal: el patrón más repetido del grupo A | Pierde la identidad de SOC |
| Encaje con los objetivos | Alto en prueba clicable y en comprensión en 10 s | Medio | Alto en SEO, bajo en reclutador |

**Recomendación: A con la portada de C.** Es la que más se separa de lo que ya hay sin parecerse a nadie del grupo A, y la que más convierte en 10 s. B repite el cliché más visto.

## Siguiente fase (propuesta)
Plan nuevo en `PLAN.md` con alcance grande: tokens y tipografía, portada, página de casos, migración de datos y tests, panel fase 1, arreglo de CSP y medida antes y después con los mismos objetivos de `20-sintesis.md` §1. Nada de esto toca producción sin tu OK.
