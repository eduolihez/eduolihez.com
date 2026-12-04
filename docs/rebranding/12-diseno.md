# 12 · Grupo C: diseño e interacción destacados (11 sitios)

Consulta: 2026-12-04. Capturas a 1440 y 390 px y medidas en `medidas.json`. Unas pocas celdas de «estructura» y «móvil» se apoyan solo en el primer pliegue, así que son lectura parcial. No se juzgan las capturas que son pantalla de carga o intro: bruno-simon (1440), robin-noguier (1440), pacomepertant (1440) y henryheffernan (pantalla START).

| Sitio | Idea distintiva | Estructura | Estética | Coste | Móvil | Principio traducible | Riesgo |
|---|---|---|---|---|---|---|---|
| bruno-simon.com | Portfolio como juego 3D: conduces un coche | Mundo 3D, casi sin texto, 0 h1 | Low-poly cálido, neón sobre morado | 7.066 KB, 649 KB JS, 123 peticiones | Funciona; «click to start» recortado | Interacción que demuestra oficio, no decoración | Sin h1 y 41 imágenes sin alt: invisible para buscadores |
| rauno.me | Tipografía sangrada, círculo amarillo, carrusel horizontal con cursor en cruz | Un h1 largo y tarjetas laterales, 52 palabras | Gris neutro, negro, un acento saturado | 639 KB, 0 KB JS, LCP 916 ms | Desborda a 390 px | Un solo acento y un h1 que dice quién eres | Desbordamiento móvil, navegación poco evidente |
| lynnandtonic.com | Índice tipo libro con puntos guía y numerales romanos | Centrado, 6 enlaces, 15 palabras | Papel crema con grano, display con carácter | 411 KB, 1 KB JS, LCP 884 ms | Limpio y legible | Menú como índice editorial, casi sin peso | Fuente display solo para títulos |
| wattenberger.com | Nombre enorme en serif con degradado y mascota | Hero y secciones largas (14.424 px) | Blanco, verde oscuro, serif expresivo | 34.162 KB transferidos, LCP 1.464 ms | Legible; la mascota ocupa mucho | Jerarquía por escala tipográfica extrema | Peso desorbitado, sin h1 |
| jhey.dev | Detalles lúdicos (grúa, pegatina, firma) en layout sobrio | Columna estrecha: bio, últimos, estado | Blanco, mono pequeño, subrayados rojos | 91 KB, 4 KB JS, LCP 1.624 ms | Muy bien | Microinteracciones en el margen y columna limpia | Mono pequeño y gris claro, contraste justo |
| dennissnellenberg.com | Retrato a sangre y nombre gigante cortado | Hero, 3 enlaces, 141 palabras | Gris azulado, texto blanco, foto | 552 KB, 262 KB JS, LCP 1.192 ms | Hamburguesa | Foto humana más tipografía grande da confianza | Contraste bajo; 2 h1 |
| henryheffernan.com | Pantalla START con estética de terminal (el portfolio en sí no se ve en la captura) | Puerta START | Terminal negro, monoespaciada | 7.316 KB, 169 KB JS, LCP 2.176 ms | Avisa «best viewed on desktop» | Puerta con aviso honesto | 0 h1 y 0 enlaces, aunque hay meta description y OG |
| cydstumpel.nl | Marquesina con nombre en rojo, pegatinas, «disponible» | Hero, secciones, blogs, 426 palabras | Crema y coral, condensada más serif cursiva | 1.470 KB, 195 KB JS, LCP 2.248 ms | Bien; pegatinas tapan texto | Aviso de disponibilidad y badges de credencial | 10 h1, 105 peticiones, ruido visual |
| robin-noguier.com | Carrusel horizontal con imágenes inclinadas en WebGL | Casos de estudio en deslizador | Oscuro, serif elegante, color por caso | 1.083 KB, 298 KB JS, LCP 2.388 ms | Versión lineal clara con CTA | Paleta que cambia por proyecto | 11 h1 vacíos; navegación solo por gesto |
| rleonardi.com | Currículum como videojuego ilustrado plano | Franjas de color por sección | Plano, muy saturado | 700 KB, 0 KB JS, LCP 1.380 ms | Desborda a 390 px | Narrativa por secciones de color | Estilo anticuado, sin meta ni OG |
| pacomepertant.com | Puerta «enter with sound» con esfera 3D | Portada de entrada, luego trabajo | Negro y verde neón | 1.708 KB, LCP 3.444 ms | Puerta clara con dos botones | Ofrecer elegir sonido o movimiento | LCP más alto del grupo; sin h1 |

## Seis ideas adaptables a un sitio de ciberseguridad
1. **Un acento, el resto neutro** (rauno): un color de alerta contenido para lo importante, sobre grises.
2. **Menú como índice editorial** (lynnandtonic): lista numerada con puntos guía, como un informe. Casi cero peso.
3. **Tipografía como jerarquía** (wattenberger, cydstumpel): un titular grande, cuerpo de 16-18 px, una fuente variable y `font-display: swap`.
4. **Microinteracción con propósito** (jhey): un estado en vivo en el margen (p. ej. última CVE analizada). Respeta `prefers-reduced-motion`.
5. **Cursor con función** (rauno): una retícula fina solo en escritorio, apagada en táctil, sin ocultar el cursor nativo.
6. **View Transitions de 200-300 ms** entre casos (cydstumpel, robin) con páginas estáticas debajo y enlaces reales, sin WebGL.
Extra: estado de disponibilidad visible (cydstumpel) y retrato real con nombre grande (dennis).

## Cinco trampas
1. **Peso sin control**: fijar presupuesto (p. ej. <500 KB y <50 KB de JS) y comprobar LCP.
2. **WebGL o puerta de entrada** sin texto útil para rastreadores ni lectores de pantalla: la intro debe poder saltarse y el contenido real estar en HTML.
3. **Contraste y texto pequeño**: medir con herramienta antes de fijar la paleta.
4. **Desborde a 390 px y navegación solo por gesto**: probar siempre en móvil y dejar enlaces visibles.
5. **SEO y encabezados**: un h1, h2 lógicos, alt reales, Person en JSON-LD y sitemap (de los 11 solo rauno, dennis y cydstumpel lo tienen).
