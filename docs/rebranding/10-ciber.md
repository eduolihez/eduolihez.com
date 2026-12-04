# 10 · Grupo A: ciberseguridad / SOC / blue team (16 sitios)

Consulta: 2026-12-04. Capturas a 1440 y 390 px (solo primer pantallazo, unos 900 px) más `medidas.json`; lo que no se ve en esa zona se marca «no visible».
**Capturas con problemas:** tisiphone.net (muro anti-bot en ambos tamaños, no evaluable) · facundomfernandez.github.io (hero sin pintar en la captura, aunque las medidas dicen 660 palabras) · elladodelmal.com e inversecos.com (banner de cookies tapa parte) · jhaddix.com a 390 px (desborda).
Aviso de muestra: 5 de los 16 son portfolios junior en GitHub Pages; los demás son marcas personales consolidadas (blogs de autores conocidos), con funciones distintas a un portfolio de empleo.

| Sitio | Posicionamiento | Estructura | Estética | Formato de pruebas | Móvil | Copiar | Evitar |
|---|---|---|---|---|---|---|---|
| troyhunt.com | Una frase con autoridad verificable | Nav 7, hero foto, blog + barra lateral | Serif, crema, foto | Posts; sin casos ni certs | Bien; barra Subscribe tapa | Una frase con autoridad | Banner patrocinador y popup |
| danielmiessler.com | Investigador y fundador IA/ciberseguridad; manifiesto | Nav 10, texto largo | Serif, beige, sin imágenes | Prosa y enlaces | Legible | Voz personal | Muro de texto antes de pruebas |
| chrissanders.org | Autor, analista e instructor | Nav 9, logos de empresa | Blanco, azul, datado | Libros, clases, publicaciones | Logo pisado por el menú | Rol claro bajo el nombre | Barras de compartir, 3 h1 |
| tisiphone.net | No visible (muro anti-bot) | — | — | — | — | — | Muro «I am human» ante el reclutador |
| olafhartong.nl | Investigador y fotógrafo | Nav 6, galería de 3 columnas | Minimal claro, foto saturada | Seguridad no visible | h1 cortado | Personalidad con fotos propias | h1 solapado, seguridad sin presencia |
| inversecos.com | «my research :D», sin rol | Sin nav; último post | Plantilla Blogger gris | Un writeup con diagrama | Cookies ocupan media pantalla | Abrir con un writeup real | Plantilla sin identidad ni rol |
| jhaddix.com | «Hacker \| Cyber Security Leader» | Nav 3, bio de 3 párrafos | Negro, nombre enorme, acento rojo | Fotos personales | Desborda a 390 px | Nombre grande, bio de 3 líneas | Sin pruebas técnicas, se rompe en móvil |
| elladodelmal.com | Blog, libros y cursos | 3 columnas, banners | Azul oscuro denso, estética 2010 | Libros y cursos como prueba | Pesado, desborda | Libros y cursos visibles | 2.042 enlaces, 23 h2, 23 s de carga |
| lmudir.github.io | «SOC & Pentesting Portfolio» | Nav de 10 enlaces: Lab Setup, Case 1-3, HTB… | HTML por defecto, Arial | Casos con SIEM, MITRE, artefactos; 40+ writeups | Legible, nav en 4 líneas | Casos numerados con ATT&CK y logs | Sin diseño ni identidad |
| thecyberjed1 (Luke-Thompson) | Blue team: detección, investigación, informes con evidencia | Nav 8, CTA «Review an investigation», tarjetas | Azul marino, Inter, oscuro | Writeups en tarjetas con etiqueta | Bien, nav en 2 filas | CTA a una investigación y tarjetas etiquetadas | Avatar de iniciales, nav larga |
| facundomfernandez.github.io | Prompt de terminal Kali (ES) | Nav `--about --skills --certs`, botón `wget cv.pdf` | Negro, verde neón, mono | No visible | Hero vacío | Metáfora de terminal en nav y botón CV | El hero no pinta hasta que carga JS |
| routetoroot.io | «29 labs prácticos» SOC y blue team | Hero, contadores, secciones numeradas | Negro, rojo, neón | 29 labs, 3 SIEM, 6 GRC | Contadores 2x2, 2 CTA en fila y 1 debajo | Cifras de prueba en el primer pantallazo | Subtítulos con poco contraste |
| shannonasmith.github.io | «Cyber / Art» | Nav 4, hero partido, 19 palabras | Negro con estrellas, retrato dividido | Solo promesa | Textos pequeños | Dos mundos en un hero | Pruebas no visibles |
| teddy-williams (soc-portfolio) | «SOC Analyst Portfolio»: triage, IOC, malware | Skills, Case Studies, Writeups, Contact | Azul oscuro, Inter, cards | Casos y writeups de TryHackMe | Muy buena | Chips Focus/Strength/Proof y CTAs a pruebas | Plantilla genérica |
| ftj258.github.io | DFIR federal; «escribo lo que encuentro» | Nav 7, Why DFIR, Labs, Blog | Granate, dorado, serif y mono | Blog y labs; autorización activa | Hero en miniatura ilegible | Voz propia | Hero reducido en móvil |
| malwaretech.com | Marca MalwareTech | Logo, nav 6, banner, Featured Posts | Gris oscuro, cards con imagen | Posts de investigación | Bien | Cards con miniatura, fecha y categoría | Banner publicitario antes del contenido |

**Top 5:** routetoroot.io (cifras en el primer pantallazo, el más cercano a una tabla de evidencias) · thecyberjed1 (CTA a una investigación, tarjetas etiquetadas) · teddy-williams (el mejor móvil, chips de foco) · ftj258.github.io (único con voz y diseño propios) · lmudir.github.io (la prueba más densa, mal presentada).

## Ocho patrones
1. Rol en una frase bajo el nombre (troyhunt, chrissanders, thecyberjed1, teddy-williams).
2. Modo oscuro con un solo acento: azul marino (thecyberjed1, teddy-williams) o casi negro con rojo (routetoroot, shannonasmith).
3. CTA principal hacia una prueba y no solo «contacto» (thecyberjed1, teddy-williams).
4. Chips de foco: Focus, Strength, Proof (thecyberjed1, teddy-williams).
5. Cifras en el hero (routetoroot).
6. Casos o labs numerados con herramientas (lmudir y thecyberjed1, con ATT&CK; routetoroot, con etiquetas de herramienta pero sin ATT&CK en la web viva).
7. Estética de terminal (facundomfernandez, routetoroot).
8. Voz personal o dualidad humana (ftj258, shannonasmith, olafhartong, danielmiessler).

## Cinco antipatrones
Plantilla Blogger o HTML por defecto (inversecos, lmudir) · muros y capas: anti-bot, cookies, banners, popups (tisiphone, elladodelmal, malwaretech, troyhunt) · hero que no pinta o se rompe en móvil (facundomfernandez, jhaddix) · marca personal sin pruebas técnicas visibles (jhaddix, olafhartong) · densidad y nav excesiva (elladodelmal, chrissanders, danielmiessler).

## Lo que hacen distinto los mejores frente a eduolihez.com
- **Qué es cada prueba:** en thecyberjed1 y lmudir cada ítem es un caso con título y alcance; en eduolihez.com las celdas son siglas de dos letras y el contenido no se ve sin abrirlas.
- **CTA hacia una prueba:** Luke Thompson tiene «Review an investigation»; Teddy, «View Writeups». Los botones de eduolihez.com son Contactar, CV y LinkedIn, ninguno a una prueba concreta.
- **Cifras:** routetoroot resume 29 labs, 3 SIEM y 6 GRC. eduolihez.com no resume cantidades.
- **Etiquetas de foco** que dicen qué demuestra el sitio sin leer; aquí lo explica una línea gris pequeña.
- **Un tipo de prueba por bloque:** los mejores separan certificaciones, casos y labs con título; eduolihez.com los mezcla en una rejilla y solo los distingue el color.
- **Móvil:** a 390 px los tres botones ocupan media pantalla y la primera fila de la tabla queda al borde.

**Ventajas reales de eduolihez.com frente al grupo:** promesa verificable («afirmación con su fuente»), filtros por tipo, tres idiomas con hreflang (ninguno de los 42 sitios ajenos lo declara), modo oscuro automático, CV por idioma y la metáfora de tabla, que nadie usa. «Ninguno ofrece filtros» no se puede afirmar solo con el primer pantallazo.
