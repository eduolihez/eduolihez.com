# 11 · Grupo B: desarrollo y tech general (15 sitios)

Consulta: 2026-12-04. Lectura de capturas a 1440 y 390 px (solo primer pantallazo: «no visible» significa que no se ve ahí) más `medidas.json`. Dos capturas casi vacías: brianlovin.com (puede ser una animación de entrada que no esperó) y cassie.codes (el sitio está cerrado, solo hay un modal de despedida). Ninguna tiene muro de cookies.

| Sitio | Posicionamiento | Estructura | Estética | Formato | Móvil | Copiar | Evitar |
|---|---|---|---|---|---|---|---|
| leerob.com | Ingeniero y escritor, con empleadores enlazados | Bio, Notes (10 temas), Blogs con fecha | Serif sobre blanco, 166 palabras | Lista fechada de posts | Una columna limpia | Bio de 2 frases | Sin nav visible ni RSS |
| paco.me | «Crafting interfaces» | 3 columnas: Building, Projects, Writing; Now | Minimalista, Inter + serif cursiva | Una frase por proyecto | La columna Projects se corta | Una frase por proyecto | Columnas recortadas a 390 px |
| emilkowal.ski | Design Engineer | Today, Projects, Writing | Casi blanco, aireado, 0 JS | Proyectos de una línea; curso propio | Limpio | Banner con oferta puntual y cerrable | Mucho vacío, sin h1 |
| brianlovin.com | Diseñador de software | Una frase | Blanco | No visible | Casi vacío | Frase única y directa | Contenido no visible |
| overreacted.io | Blog de Dan Abramov | Lista de posts con fecha y subtítulo | Títulos rosa, cuerpo serif | Solo blog | Fluida | Subtítulo de una línea bajo cada título | Sin presentación del autor |
| joshwcomeau.com | Artículos y cursos | Categories, Courses, Goodies, About; Popular | Cielo azul, personaje 3D | Blog con categorías y populares | Hamburguesa | Categorías y «popular» como atajos | Cabecera decorativa pesada |
| brittanychiang.com | Frontend Engineer, accesibilidad | Sidebar fija: About, Experience, Projects | Azul marino, etiquetas verdes | Experiencia con fechas y stack | Cabecera arriba | Línea temporal con etiquetas de tecnología | Pared de texto |
| midu.dev | Academia de IA y programación | Hero, 3 cifras, cursos | Blanco, azul y dorado | Cursos con etiquetas | CTA a ancho completo | Cifras de prueba bajo el CTA | Tono de tienda |
| kentcdodds.com | «Quality software» | Nav de 7 enlaces, 2 CTA | Blanco, koala 3D | Blog, charlas, cursos, comunidad | Hamburguesa | Dos CTA claros | Nav sobrecargado, héroe largo |
| taniarascia.com | Principal engineer, escritora | Sidebar fija, timeline, Latest | Crema, rosa, mono y sans | 177 posts, 40+ publicaciones | Sidebar pasa a cabecera | Cifras de prueba en la bio | Bio larga |
| antfu.me | Open sourceror | Blog, Projects, Talks, Sponsors | Blanco con puntos | Proyectos como chips con logos | Chips envuelven bien | Chips con logos como prueba | Muchos iconos y enlaces |
| swyx.io | «Building in public» | Hero, 3 ensayos para empezar, buscador ⌘K | Crema y rojo, 1.155 palabras | Ensayos, ideas, podcasts | Se apila | «A few places to start»: 3 piezas guía | Widget «Live readers» tapa texto |
| cassie.codes | Sitio cerrado | Solo un modal | Negro, WebGL | No visible | Legible | Despedida honesta | Efecto sin función |
| blog.maximeheckel.com | «Experiments and essays on the modern web» | Nav flotante | Azul y negro, partículas 3D | Ensayos con playgrounds | Gráfico recortado | Promesa clara de formato | El hero decorativo ocupa la pantalla |
| carlosazaustre.es | Ingeniero, profesor, creador | Blog, Educación, Podcast, Libros | Amarillo y negro, Space Grotesk, foto | Último post destacado | Foto y CTA apilados | Último post en portada | Amarillo muy saturado |

**Top 5 del grupo:** taniarascia.com (cifras en la bio, nav simple), swyx.io (promesa en 10 s y tres lecturas para empezar), midu.dev (CTA y prueba cuantificada), carlosazaustre.es (identidad fuerte, último post visible), leerob.com (el más legible, 0 JS).

## Ocho patrones
1. Titular o bio de una frase que dice quién eres y qué haces (leerob, paco, swyx, carlosazaustre).
2. Prueba con cifras en la propia bio (taniarascia, midu).
3. Pocas lecturas guía para empezar (swyx, joshwcomeau).
4. Un CTA principal y otro secundario (kentcdodds, midu, carlosazaustre).
5. Último post visible en portada (carlosazaustre, leerob, overreacted, taniarascia).
6. Proyectos como lista de una línea (paco, emilkowal, antfu).
7. Columna estrecha y tipografía grande (overreacted, leerob, paco).
8. Navegación mínima: sidebar o 4 enlaces (taniarascia, brittanychiang, antfu).

## Cinco antipatrones
Primer pantallazo vacío (brianlovin, cassie.codes) · efecto decorativo que retrasa el contenido (maximeheckel, kentcdodds) · columnas cortadas a 390 px (paco) · widgets flotantes sobre el texto (swyx) · nav de 7 enlaces que mezcla blog, cursos y comunidad (kentcdodds).

## Qué enseña esto a eduolihez.com
**Ya hace bien:** se entiende en 10 s y la promesa «cada celda es una afirmación con su fuente» no tiene equivalente en el grupo. 0 KB de JS, 1.205 palabras, tres CTA que apilan bien a 390 px.
**Copiar:**
- Cifras con sentido en la cabecera (taniarascia): número de entradas o de detecciones publicadas.
- «Tres para empezar» o «populares» bajo la tabla (swyx, joshwcomeau): el blog es lo que trae tráfico en Search Console y hoy es casi el último bloque.
- La entrada más reciente visible arriba (carlosazaustre, leerob).
- Dos CTA con jerarquía, no tres de peso parecido (midu, kentcdodds).
- Una línea por elemento: las celdas con símbolo de dos letras no dicen nada sin leer la etiqueta pequeña.
**Evitar (visto a 390 px):** la tabla ocupa la primera pantalla casi entera detrás de tres botones y no llega a verse el blog. El peso visual de las familias no es uniforme (el naranja de proyectos y el gris de herramientas pesan menos que el verde de certificaciones). No hay enlace visible a «qué es una celda» ni a cómo se verifica (no visible en la captura; hay que confirmarlo en el código).
