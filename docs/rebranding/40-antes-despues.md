# Rebranding: antes y después

Rama `rebranding` (HEAD tras la tarea 10), base `bc3a552`, etiqueta `pre-rebranding`. Sin push ni deploy. El método y la línea base están en `20-sintesis.md`.

## Qué cambia

| Área | Antes | Después |
|---|---|---|
| Dirección | Tabla periódica de pruebas | A «Informe» + portada C: casos con fuente y blog |
| Rutas | `/evidencias/`, `/en/evidence/`, `/ca/evidencies/` | `/casos/` con 301 desde las rutas antiguas (un salto, con y sin barra) |
| Catalán | Proyectos en castellano | `projects.ca.json` traducido |
| CSP | El beacon de Cloudflare Web Analytics quedaba bloqueado | Se permite `static.cloudflareinsights.com` (script) y `cloudflareinsights.com` (connect) |
| Panel `/admin` | Sin atajos | Ctrl+K, tema claro/oscuro, exportar CSV |
| CSV del panel | GET sin comprobar origen | 403 si `Sec-Fetch-Site` no es `same-origin` ni `none` (GET y HEAD), y anti-fórmulas |
| Accesibilidad | Enlaces de fuente idénticos en varios casos | Nombre del caso en el enlace y aviso de pestaña nueva; foco visible en el hero |
| Textos | Tríadas, «línea transversal», relleno del SOC | Reescritos en ES/CA/EN |

## Medidas

| Métrica | Antes (producción) | Después (build local con `wrangler dev`) |
|---|---|---|
| Lighthouse (Rendim./Accesib./Buenas prácticas/SEO) | 98 / 100 / 92 / 100 | 100 / 100 / 100 / 100 en las 6 páginas medidas |
| LCP | 1,9 s | 0,95–1,03 s |
| CLS | no anotado | 0 |
| TBT | no anotado | 0 |
| Tests | 868 al cerrar la tarea 09 | 883 |

Salvedad: en local no se inyecta el beacon de Cloudflare ni hay compresión del edge. Las cifras «después» hay que confirmarlas en producción tras el deploy. Las 92 de Buenas prácticas venían de la CSP bloqueando el beacon.

## Pendiente de Edu

- «Menos de 1 hora» frente a «tres horas» del blog: decir qué informe es y usar la misma cifra en todos los sitios.
- Fortinet NSE: el enlace va al perfil de Credly, no a la insignia, y puede estar duplicada con «Fortinet Certified Associate». Comprobar en Credly.
- «41 certificaciones» incluye una ruta de TryHackMe, el Cambridge FCE y certificados de curso.
- «Analista SOC» (hero y JSON-LD) frente a «Analista de Ciberseguridad» (cargo real), y si «red teaming de LLM» sigue como etiqueta de rol.
- Sección de Proyectos en la portada (hoy solo en el pie): 8 de los 14 proyectos tienen repo.
- Fuentes TTF para la imagen OG (hoy cae a Georgia; en CI Linux, a DejaVu Serif).
- `worksFor.url` vacío en el JSON-LD.
- Prueba visual del panel `/admin`: Access no se puede simular en local, hay que mirarla tras el deploy.
- Restos del cliché «línea transversal» en `src/pages/llms.txt.ts` y `src/data/faq.ts`.
