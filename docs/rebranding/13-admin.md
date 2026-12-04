# 13 · Grupo D: paneles de administración y analítica

Consulta: 2026-12-04. Solo fuentes públicas (docs oficiales, changelog, blogs). Ninguna sesión iniciada.
**Límite:** algunas docs (Ghost, Sanity, Vercel, `plausible.io/docs/dashboard`) dieron 404 al leerlas directamente. Estados vacíos, móvil y accesibilidad casi no aparecen en documentación oficial. Lo visual se completa en la tarea 9 con capturas de demos públicas.

## Por producto
| Producto | Lo verificado | Principio aprovechable | Error a evitar | Fuente |
|---|---|---|---|---|
| Linear | `/` busca, `Ctrl+F` filtra la vista, `Esc` limpia; paleta con prefijos (`i`,`p`,`u`,`t`,`l`), `@` crea filtros; ordena primero lo pendiente | Un solo punto de entrada que busca y filtra | Prefijos que hay que memorizar | linear.app/docs/search |
| Plausible | Atajos D/E/R/W, 1-9 cambia de sitio, `Esc` borra filtros; cada fila de informe es un filtro; segmentos guardados; tema en la cuenta | Resumen de una página donde cada fila filtra | Atajos invisibles en la UI | plausible.io/docs/keyboard-shortcuts · /docs/filters-segments |
| Umami | Filtros por URL, origen, UTM, ubicación y propiedades con operadores; segmentos desde v3.0.0; pestaña Realtime | Filtro de un momento frente a segmento guardado | UI que cambia entre versiones (inferencia) | docs.umami.is/docs/filters · /segments |
| Vercel | `Ctrl/Cmd+K` Command Menu; `Shift+D` busca en docs | Paleta global más atajos de acción | n/d | vercel.com/docs/personal-accounts/command-menu |
| Cloudflare | `?` lista atajos; secuencias `g h`, `g a`; atajos desactivables (mayo 2026); búsqueda rápida `Ctrl+K` | Atajos que se pueden apagar | n/d | developers.cloudflare.com/changelog/post/2026-05-04-keyboard-shortcuts |
| PostHog | `Ctrl/Cmd+K`; atajos de dos teclas (`g t` tema); barra lateral con carpetas y accesos fijados | La barra lateral muestra lo que fijas | Lista de productos sin control (lo reconoce su blog) | posthog.com/docs/cmd-k · /blog/redesigned-nav-menu |
| Payload | Barra lateral plegable; vista previa en vivo; claro/oscuro persistente; +30 idiomas; roles | Vista previa al editar | n/d | payloadcms.com/docs/admin/overview |
| Directus | Barra de módulos a la izquierda, navegación según módulo; claro/oscuro/sistema y temas; página de accesibilidad (salto al contenido, solo teclado) | Accesibilidad documentada | Personalizar con selectores CSS que cambian entre versiones | directus.io/docs/configuration/theming · /getting-started/accessibility |
| Sanity | `Ctrl/Cmd+K` búsqueda global en todo el Studio | Búsqueda omnipresente | n/d | sanity.io/docs/studio/sanity-studio-keyboard-shortcuts |
| Ghost | Sin paleta oficial confirmada; atajo a ajustes y panel de atajos del editor | n/d | Atajos que existen pero no se ven | fuente secundaria (dev.to) |
| PocketBase | Colecciones y registros desde el Dashboard o por API; filtros con sintaxis del SDK | Misma sintaxis de filtro en UI y API | n/d | pocketbase.io/docs/collections |

## Comparativa (solo lo verificado; «?» = sin confirmar)
| Producto | Paleta | Atajos | Filtros guardados | Oscuro |
|---|---|---|---|---|
| Linear | sí, con prefijos | sí | ? | ? |
| Plausible | no | sí | sí | sí |
| Umami | ? | ? | sí | ? |
| Vercel | sí | sí | ? | ? |
| Cloudflare | sí (búsqueda) | sí | ? | ? |
| PostHog | sí | sí | ? | sí |
| Payload | ? | ? | ? | sí |
| Directus | ? | teclado | ? | sí |
| Sanity | sí (búsqueda) | sí | ? | ? |
| Ghost | no confirmada | parciales | ? | ? |

## 8 patrones transversales
1. `Ctrl/Cmd+K` como entrada única para buscar y navegar (Vercel, Sanity, PostHog, Cloudflare).
2. `?` enseña los atajos (Cloudflare).
3. Atajos que se pueden apagar (Cloudflare).
4. Cada fila filtra y `Esc` limpia (Plausible, Linear).
5. Filtro de un momento frente a segmento guardado (Umami, Plausible).
6. Barra lateral corta y personalizable (PostHog, Directus).
7. Tema claro, oscuro o del sistema, persistente (Plausible, Payload, Directus).
8. Vista previa en vivo al editar (Payload).

## Pendiente de verificar con capturas (tarea 9)
Estados vacíos, móvil, accesibilidad visible (salvo Directus), pantallas de resumen de Ghost/Sanity/Payload/Directus/Vercel/Cloudflare, modo oscuro de Umami/Vercel/Cloudflare/Linear/Sanity/Ghost.
