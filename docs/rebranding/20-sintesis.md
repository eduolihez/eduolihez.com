# 20 · Síntesis del estudio (2026-12-04)

Base: 43 sitios medidos con Brave (16 ciber, 15 dev/tech, 11 diseño, 1 el tuyo), 10 referencias de paneles admin, Search Console de 90 días y búsquedas de nicho. Ficheros: `01-baseline`, `10`-`14`, `medidas.json`.
**Límites que conviene tener presentes:** las capturas son el primer pantallazo; el LCP propio es una pasada sin limitar red; los estudios de IA son de proveedores y ninguno mide portfolios personales; los paneles se estudiaron solo por docs públicas.

## 1 · Qué significa «el mejor» (objetivos medibles)
Lighthouse: Brave headless, 2026-12-04, una pasada, sobre 8 sitios (el tuyo y 7 ajenos: routetoroot, thecyberjed1, teddy-williams, taniarascia, leerob, swyx, paco.me), no sobre los 42. «Mejor visto» se refiere a esos 7.

| Métrica | eduolihez.com hoy | Mejor visto en la muestra | Objetivo del rebranding |
|---|---|---|---|
| Lighthouse rendimiento | 98 (5.º de 8) | 100 (thecyberjed1, teddy-williams) | ≥ 99 |
| Accesibilidad | 100 | 100 | 100 y auditoría AA completa (hoy no sistemática) |
| Buenas prácticas | **92** (último de 8; el resto, 96-100) | 100 (thecyberjed1, taniarascia, leerob, swyx) | 100 (arreglar la CSP con el script de Cloudflare) |
| SEO | 100 | 100 (taniarascia, leerob, swyx) | 100 |
| LCP (Lighthouse) | 1,9 s (5.º de 8) | 1,07 s (teddy-williams) | ≤ 1,2 s |
| Peso transferido | 157 KB | 4-11 KB (lmudir, thecyberjed1, teddy-williams: páginas mínimas; thecyberjed1 tiene 577 palabras y teddy 412); mediana del grupo B 498 KB | ≤ 200 KB con 1.200 palabras, 0 KB de JS |
| Terceros | 0 | 0-1 | 0 |
| Idiomas con hreflang | 3 + x-default | 0 de los 42 ajenos | mantener, y subir el catalán a nativo |
| Schema Person + ProfilePage | Person y ProfilePage | Person en el 6 % de ciber y el 27 % de dev; ProfilePage en 0 de 42 | mantener |
| Clics orgánicos (GSC, 90 días) | 44 (4.712 impresiones) | n/d | medir cada mes; la landing local en posición 42 debe entrar en el top 10 |
| Citas en IA para consultas de nicho | sin medir (la búsqueda genérica de 7 consultas no lo mostró, pero no es una SERP real; en Google su nombre sí sale, posición 7) | n/d | línea base ahora, repetir cada 14 días con el mismo set de prompts |
| Comprensión en 10 s (reclutador) | sin medir | sin medir | prueba con 5 personas (pendiente de diseñar) |

Conclusión franca: **en lo técnico vas a la par en rendimiento, por delante en SEO técnico e idiomas y por detrás en buenas prácticas** (último de 8; swyx te iguala o supera en las cuatro categorías, y ninguno de los 8 saca 100 en las cuatro). 0 KB de JS no es exclusivo: lo tienen unos 15 sitios. Lo que te separa de «el mejor» no es rendimiento. Es **comunicación de la prueba, tráfico y visibilidad**, y ahí hay trabajo.

## 2 · Diez principios que salen del estudio
1. **Una frase de rol y una prueba clicable en 10 segundos.** Los mejores del grupo A llevan a una investigación concreta (thecyberjed1: «Review an investigation»; teddy-williams: «View Writeups»); tú llevas a Contactar, CV y LinkedIn.
2. **Cifras junto al titular** (routetoroot: 29 labs, 3 SIEM, 6 GRC; taniarascia: 177 posts). Hoy no resumes cantidades.
3. **Cada prueba se entiende sin abrirla**: título y alcance, no solo símbolo de dos letras (thecyberjed1, lmudir).
4. **Un tipo de prueba por bloque** con título, en vez de una rejilla única distinguida solo por color.
5. **El blog es el segundo punto de entrada.** En tu Search Console el blog trae casi todo el tráfico, y la portada lo deja como penúltimo bloque. «Tres para empezar» y el último post visible (swyx, carlosazaustre).
6. **Dos CTA con jerarquía, no tres iguales** (midu, kentcdodds). A 390 px los tres botones ocupan media pantalla.
7. **Un solo acento y mucho neutro** (rauno), con presupuesto: <200 KB, 0 JS bloqueante, sin muros ni popups.
8. **La intro, si existe, se salta y el contenido real está en HTML** (bruno-simon: sin h1 ni alt; henryheffernan: 0 h1 y 0 enlaces).
9. **Voz propia.** ftj258 y routetoroot tienen tono e identidad visibles; lmudir e inversecos son plantilla o HTML por defecto. Es una lectura de las capturas, no una medida de recuerdo.
10. **Medir lo que no se ve:** Search Console, prompts de IA con fecha y una prueba de comprensión. Sin eso «el mejor» es una opinión.

## 3 · Huecos de eduolihez.com frente a lo visto
| Hueco | Evidencia |
|---|---|
| Primer pantallazo sin prueba clicable ni cifras | grupo A, 10-ciber |
| Blog escondido pese a ser el motor de tráfico | GSC (90 días): la portada 11 de 44 clics; los posts de la lista de páginas suman la mayoría |
| Landing local invisible (pos. 42, 6 impresiones) y marca poco dominante («eduardo olivares» pos. 7, 1 clic) | GSC, 14-seo-geo |
| Catalán con poca competencia aparente pero con contenido débil (`projects.ca.json` en castellano) | Una sola búsqueda genérica «com esdevenir analista SOC» sin resultados en catalán (por confirmar); baseline |
| Buenas prácticas 92 por la CSP que bloquea la inyección de Cloudflare Web Analytics | Lighthouse, esta sesión (contradice la nota de 16-nov de «sin errores de CSP observados») |
| Documentación desfasada (PHP/CDMON en TODOS, SEO, README) y paleta duplicada web/admin | 01-baseline |
| Panel solo de lectura: no edita contenido, sin paleta de comandos, sin exportar | 01-baseline, 13-admin |
| Accesibilidad AA sin auditoría sistemática | 01-baseline |

## 4 · Lo que merece conservar
La metáfora de la tabla y la regla «toda afirmación con fuente» no tienen equivalente en 42 sitios, y 0 KB de JS con 100/100 en accesibilidad y SEO es difícil de igualar. El rebranding puede evolucionar la forma sin tirar la idea. Son dos decisiones separadas y las dos son tuyas.

## 5 · Panel admin: patrones a aplicar (de 13-admin, con la salvedad de lo no verificado)
- Paleta de comandos `Ctrl+K` y `?` para listar atajos, desactivables.
- Resumen donde cada fila filtra, `Esc` limpia, y filtros guardados.
- Barra lateral corta y personalizable; tema claro/oscuro/sistema persistente en la cuenta (hoy solo sigue al sistema).
- Vista previa en vivo si el panel llega a editar contenido.
- Pendiente de ver con capturas de demos: estados vacíos y móvil.

## 6 · Preguntas abiertas para el rebranding (decide Edu)
1. ¿Se mantiene la metáfora de la tabla como hilo o se rebaja a un componente?
2. ¿Qué público manda en la portada: reclutador o comunidad técnica? Hoy pesan igual y el diseño lo nota.
3. ¿El blog sube a protagonista, dado que el tráfico es del blog?
4. ¿El panel gana edición de contenido o se queda como telemetría y buzón?
5. ¿Se publica contenido nativo en catalán como apuesta de SEO?
6. ¿Se acepta el coste de tocar datos, tests, OG y `llms.txt` si cambian los símbolos E-nn?

## 7 · Siguiente fase propuesta (no iniciada)
Tres direcciones de marca contrastadas con estos objetivos, prototipo de la que elijas con el presupuesto de rendimiento de la sección 1, y la misma batería de medidas antes y después.
