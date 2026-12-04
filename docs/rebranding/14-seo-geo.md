# 14 · SEO y GEO

Consulta: 2026-12-04. Tres fuentes: (1) Search Console de eduolihez.com (MCP `gsc`, solo lectura), (2) búsquedas de nicho y estudios públicos sobre citas en IA (`ai-citation-strategist`), (3) extracción técnica con código de los 43 sitios (sección final, `medidas.json`).

## 1 · Línea base real (Search Console, 90 días: 5-sep a 4-dic-2026)
- **44 clics, 4.712 impresiones, CTR 0,93 %, posición media 11,9.** Las impresiones pasan de ~10/día en septiembre a 150-200/día a finales de noviembre. Los clics no acompañan.
- **Lo que trae tráfico es el blog**, no el portfolio: certificaciones para empezar como SOC (310 impr., pos. 6,1), KQL en Defender EN (435 impr., pos. 14,6), «he hecho clic en un phishing» (526 impr., pos. 7,7, CTR 0,76 %). La portada: 11 clics, pos. 5,8.
- **La landing local `/analista-soc-barcelona/` está en la posición 42** (6 impresiones). «ai soc analyst»: 60 impr. en pos. 57. «cambios de active directory»: 134 impr. en pos. 18.
- Marca: «eduardo olivares» tiene 87 impresiones en posición 7 y 1 clic. Hay homónimos y la marca personal no domina su propio nombre.

## 2 · Quién gana en el nicho (búsqueda genérica sin localizar, una pasada, no es una SERP real de Google)
| Consulta | Qué sale arriba |
|---|---|
| analista SOC Barcelona | EY, LinkedIn, InfoJobs, Jobijoba, Indeed |
| analista de ciberseguridad Badalona | blog de universidad, JobToday, LinkedIn |
| SOC analyst portfolio | post de LinkedIn, repos de GitHub, portfolios en github.io |
| blue team portfolio examples | plantillas de Vercel, medios, glosario de IBM |
| analista SOC freelance España | Freelancermap, LinkedIn, Malt |
| com esdevenir analista SOC | 5 artículos en portugués; nada en catalán |

Nota: eduolihez.com no apareció en la búsqueda genérica de estas 7 consultas, pero esa herramienta no es una SERP real de Google y `site:` devolvió ruido. En Search Console su nombre sale en posición 7. Hay que repetirla con SERP localizada.

**Lectura:** en ES las consultas de perfil son de portales de empleo y LinkedIn, así que no tiene sentido pelearlas con la web. En EN un portfolio personal sí compite («SOC analyst portfolio»). **En catalán hay un hueco** (una sola búsqueda, falta confirmarlo).

## 3 · Qué citan los motores de IA (estudios de proveedores, metodologías distintas)
| Fuente | Dato | Qué implica |
|---|---|---|
| Peec AI, 31-mar-2026 | Top global: Reddit, YouTube, LinkedIn, Wikipedia, Forbes | Fuera de tu web pesa mucho |
| Semrush, 10-mar-2026 | LinkedIn aparece en el 11 % de respuestas; se citan artículos de 500-2000 palabras y posts originales | Formato citable = conocimiento propio |
| Profound, 9-mar-2026 | LinkedIn es el n.º 1 en consultas profesionales; las citas a perfiles bajan del 33,9 % al 14,5 % y suben los posts | Un perfil estático pesa menos que lo publicado |
| Agenzy/Peec 2025-26 | Solapamiento mediano entre ChatGPT, AI Overviews y Perplexity: 2 de 10 dominios | Cada motor cita cosas distintas |
| Ahrefs, 26-may-2025 | Menciones de marca en la web correlacionan 0,664 con AI Overviews; backlinks 0,218 | Que hablen de ti fuera |
| Ahrefs, 11-may-2026 | Schema sin mejora medible en citas de IA | Schema = higiene, no palanca |
| Ahrefs, 15-jun-2026 | 97 % de los `llms.txt` sin peticiones; Google lo ignora | Prioridad mínima |
| Princeton GEO (KDD 2024) | Citas, datos y estadísticas en el texto suben la visibilidad «hasta un 40 %» en un motor de laboratorio | Datos propios dentro del texto |

No existe ningún estudio público que mida portfolios personales: todo lo aplicado aquí es extrapolación.

## 4 · Prácticas para el rebranding (evidencia → prioridad)
1. **Indexación limpia y contenido nativo por idioma** (consenso). Catalán nativo como apuesta.
2. **Write-ups originales con datos, método y conclusión** (Google: contenido original de primera mano; Princeton). Es lo que ya funciona en tu GSC.
3. **Publicar fuera y enlazar**: LinkedIn (artículos y posts), GitHub, YouTube (consenso en LinkedIn/YouTube).
4. **Entidad coherente**: mismo nombre, rol y ciudad en web, LinkedIn y GitHub, con `sameAs` (correlación, especulación parcial).
5. **Person + ProfilePage** en la página «sobre mí» (higiene, sin efecto demostrado en IA). Ya lo tienes.
6. **FAQ y definiciones** útiles para personas; el efecto en IA es especulación.
7. **llms.txt**: mantener, coste cero, efecto nulo medido.
8. **Medir**: mismo set de prompts en ChatGPT, Perplexity, Gemini y AI Overviews ahora y cada 14 días; las respuestas no son deterministas.

## 5 · Extracción técnica de la muestra

### Resumen por grupo (medido con Brave headless, 1440 px y 390 px, 2026-12-04)
| Grupo | n | Meta description | 1 solo H1 | JSON-LD | Person | hreflang | llms.txt | sitemap | Reglas IA en robots | Oscuro automático | Desborda a 390 px | Mediana KB transferidos | Mediana JS KB | Mediana LCP ms | Mediana terceros |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A ciberseguridad | 16 | 38 % | 63 % | 38 % | 6 % | 0 % | 6 % | 44 % | 6 % | 0 % | 13 % | 441 | 4 | 892 | 3 |
| B dev/tech | 15 | 93 % | 80 % | 47 % | 27 % | 0 % | 27 % | 60 % | 20 % | 47 % | 0 % | 498 | 1 | 876 | 1 |
| C diseño | 11 | 73 % | 27 % | 18 % | 9 % | 0 % | 0 % | 27 % | 9 % | 18 % | 18 % | 1083 | 169 | 1464 | 3 |
| eduolihez.com | 1 | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 0 % | 157 | 0 | 804 | 0 |

**Notas:** LCP medido con PerformanceObserver tras carga en una sola pasada, sin limitar red ni CPU: sirve para comparar, no es un Lighthouse. «JS KB» cuenta solo respuestas con `content-length`, así que infravalora sitios con compresión por fragmentos. Ninguno de los 42 sitios ajenos declara hreflang: ninguno es multilingüe de verdad.

### Ficha técnica por sitio
| Grupo | Sitio | JSON-LD | hreflang | llms.txt | Reglas IA | Oscuro auto | KB | JS KB | LCP ms | Terceros | H1 | Generador |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | troyhunt.com | WebSite | — | — | — | — | 944 | 753 | 560 | 6 | 1 | Ghost 6.81 |
| A | danielmiessler.com | WebSite,Person | — | sí | 9 bots | — | 1706 | 0 | 464 | 3 | 0 | VitePress v1.6.4 |
| A | chrissanders.org | BreadcrumbList,Organization,WebPage,WebSite | — | — | — | — | 1005 | 895 | 2732 | 9 | 3 | All in One SEO (AIOSEO |
| A | tisiphone.net | — | — | — | — | — | 2 | 0 | 176 | 0 | 1 | — |
| A | olafhartong.nl | — | — | — | — | — | 252 | 86 | 1300 | 3 | 1 | — |
| A | inversecos.com | BlogPosting | — | — | — | — | 175 | 106 | 1472 | 5 | 1 | blogger |
| A | jhaddix.com | WebSite | — | — | — | — | 1053 | 561 | 1332 | 6 | 1 | Wix.com Website Builde |
| A | elladodelmal.com | — | — | — | — | — | 441 | 56 | 1660 | 9 | 1 | blogger |
| A | lmudir.github.io | — | — | — | — | — | 4 | 0 | 364 | 0 | 1 | — |
| A | thecyberjed1.github.io_Luke-Thompson | — | — | — | — | — | 8 | 2 | 816 | 1 | 1 | — |
| A | facundomfernandez.github.io | — | — | — | — | — | 20 | 0 | 892 | 2 | 0 | — |
| A | routetoroot.io | — | — | — | — | — | 13 | 0 | 752 | 2 | 1 | — |
| A | shannonasmith.github.io | — | — | — | — | — | 559 | 4 | 880 | 2 | 0 | — |
| A | teddy-williams.github.io_soc-portfolio | — | — | — | — | — | 11 | 2 | 752 | 0 | 1 | — |
| A | ftj258.github.io | — | — | — | — | — | 447 | 0 | 952 | 2 | 0 | — |
| A | malwaretech.com | Article | — | — | — | — | 7388 | 200 | 1288 | 6 | 0 | — |
| B | leerob.com | Person | — | — | — | sí | 633 | 0 | 1376 | 0 | 1 | — |
| B | paco.me | — | — | — | — | sí | 371 | 202 | 0 | 0 | 1 | — |
| B | emilkowal.ski | — | — | — | — | — | 2099 | 0 | 784 | 0 | 0 | — |
| B | brianlovin.com | Person | — | sí | 10 bots | sí | 498 | 0 | 380 | 1 | 0 | — |
| B | overreacted.io | — | — | sí | — | sí | 2216 | 0 | 540 | 1 | 0 | — |
| B | joshwcomeau.com | — | — | — | — | — | 1027 | 1 | 540 | 1 | 1 | — |
| B | brittanychiang.com | — | — | — | — | — | 1335 | 162 | 1196 | 4 | 1 | — |
| B | midu.dev | EducationalOrganization | — | — | 6 bots | — | 220 | 3 | 844 | 1 | 1 | — |
| B | kentcdodds.com | — | — | — | — | sí | 185 | 2 | 2448 | 1 | 1 | — |
| B | taniarascia.com | WebSite,Person | — | — | — | sí | 840 | 7 | 1740 | 0 | 1 | Gatsby 5.15.0 |
| B | antfu.me | — | — | — | — | sí | 442 | 33 | 1440 | 7 | 1 | — |
| B | swyx.io | WebSite | — | sí | — | — | 328 | 0 | 1176 | 0 | 1 | — |
| B | cassie.codes | — | — | — | — | — | 350 | 0 | 712 | 1 | 1 | — |
| B | blog.maximeheckel.com | Blog | — | — | — | — | 1611 | 1 | 876 | 0 | 1 | — |
| B | carlosazaustre.es | WebSite,Person | — | sí | 8 bots | — | 485 | 0 | 1456 | 3 | 1 | — |
| C | bruno-simon.com | — | — | — | — | — | 7066 | 649 | 0 | 5 | 0 | — |
| C | rauno.me | WebSite,Person | — | — | — | — | 639 | 0 | 916 | 0 | 1 | — |
| C | lynnandtonic.com | — | — | — | 7 bots | sí | 411 | 1 | 884 | 1 | 1 | — |
| C | wattenberger.com | — | — | — | — | — | 34162 | 214 | 1464 | 3 | 0 | — |
| C | jhey.dev | — | — | — | — | sí | 91 | 4 | 1624 | 1 | 1 | Astro |
| C | dennissnellenberg.com | — | — | — | — | — | 552 | 262 | 1192 | 5 | 2 | — |
| C | henryheffernan.com | — | — | — | — | — | 7316 | 169 | 2176 | 4 | 0 | — |
| C | cydstumpel.nl | WebPage,BreadcrumbList,WebSite,Organization | — | — | — | — | 1470 | 195 | 2248 | 5 | 10 | WordPress 7.1.5 |
| C | robin-noguier.com | — | — | — | — | — | 1083 | 298 | 2388 | 5 | 11 | — |
| C | rleonardi.com | — | — | — | — | — | 700 | 0 | 1380 | 0 | 0 | — |
| C | pacomepertant.com | — | — | — | — | — | 1708 | 0 | 3444 | 3 | 0 | — |
| Z | eduolihez.com | Person,WebSite,ProfilePage,SoftwareSourceCode,SoftwareApplication,FAQPage | es,en,ca,x-default | sí | 10 bots | sí | 157 | 0 | 804 | 0 | 1 | — |
