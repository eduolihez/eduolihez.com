---
name: eduolihez.com
description: Tabla periódica de pruebas. Cada afirmación verificable es una celda con número E-nn, símbolo y año, de color por familia; blanco frío o tinta casi negra, bordes de 1 px, esquinas rectas, sin sombras ni degradados.
colors:
  bg: "#ffffff"
  bg-soft: "#f1f3f6"
  border: "#cdd2da"
  border-hover: "#aab1bd"
  control-border: "#6b7584"
  ink-text: "#12161c"
  text-muted: "#454d5a"
  text-faint: "#5b6472"
  accent: "#1f3faf"
  accent-hover: "#17308a"
  accent-soft: "#e6ebfa"
  on-accent: "#ffffff"
  fam-experience: "#1f3faf"
  fam-certification: "#0b6b63"
  fam-project: "#9a4b0a"
  fam-tool: "#3a4150"
  on-fam: "#ffffff"
  danger: "#b3261e"
  warn: "#8f5608"
  oss: "#0b7050"
  closed: "#1b5cc0"
  cyan: "#0e7490"
  violet: "#6d44d8"
  bg-dark: "#0c0f14"
  bg-soft-dark: "#121720"
  border-dark: "#262e3b"
  border-hover-dark: "#3a4456"
  control-border-dark: "#6b778a"
  ink-text-dark: "#eef1f5"
  text-muted-dark: "#a6b0be"
  text-faint-dark: "#8a95a5"
  accent-dark: "#9db4ff"
  accent-hover-dark: "#c0cfff"
  accent-soft-dark: "#18234a"
  on-accent-dark: "#0c0f14"
  fam-experience-dark: "#2f52d6"
  fam-certification-dark: "#0e7a70"
  fam-project-dark: "#a8530a"
  fam-tool-dark: "#4a5366"
  danger-dark: "#f87171"
  warn-dark: "#f59e0b"
  oss-dark: "#10b981"
  closed-dark: "#60a5fa"
  cyan-dark: "#22d3ee"
  violet-dark: "#a78bfa"
  ink-band: "#12161c"
typography:
  display:
    fontFamily: "Inter, Inter Fallback, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Inter, Inter Fallback, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Inter, Inter Fallback, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Inter, Inter Fallback, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  body-small:
    fontFamily: "Inter, Inter Fallback, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  symbol:
    fontFamily: "Inter, Inter Fallback, system-ui, sans-serif"
    fontSize: "2.875rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.04em"
  label-mono:
    fontFamily: "JetBrains Mono, JetBrains Mono Fallback, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1
rounded:
  none: "0px"
  sharp: "2px"
spacing:
  cell-gap: "6px"
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "32px"
components:
  cell:
    backgroundColor: "{colors.fam-experience}"
    textColor: "{colors.on-fam}"
    rounded: "{rounded.none}"
    padding: "10px 12px 11px"
    height: "136px"
  legend-key:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "44px"
  button-primary:
    backgroundColor: "{colors.ink-text}"
    textColor: "{colors.bg}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "48px"
  button-ghost:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "48px"
  button-ghost-hover:
    backgroundColor: "{colors.bg-soft}"
  bar-button:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.none}"
    height: "44px"
    width: "44px"
  brand-cell:
    backgroundColor: "{colors.ink-text}"
    textColor: "{colors.bg}"
    rounded: "{rounded.none}"
    size: "40px"
---

# Design System: eduolihez.com

## Overview

**Creative North Star: "La tabla periódica de pruebas"**

La portada es una tabla de referencia. Cada afirmación verificable de Edu (puesto, certificación, proyecto, herramienta) es una celda rígida con número E-nn arriba a la izquierda, año arriba a la derecha, símbolo de dos letras grande en el centro y nombre abajo. El color de la celda es la familia. El sitio entero sale de esa idea: una rejilla seria, de fondo blanco frío o tinta casi negra, donde lo que importa es que cada cosa tiene número y fuente. Reconocible sin contenido: una cuadrícula de rectángulos de color con un número y dos letras enormes.

Densidad media-alta y tono de referencia, no de escaparate. La tipografía es una sola grotesca (Inter variable) con peso alto y tracking negativo para titulares y símbolos, y JetBrains Mono solo para el metadato (E-nn, años, rutas, cifras). La profundidad es un borde de 1 px o una regla; no hay sombras, degradados ni blur. Las esquinas son rectas. El mundo anterior («Expediente», gris papel con amarillo marcador) queda sustituido por completo y solo sirve de anti-referencia.

La web pública es modo Read en el blog y modo Experience en la portada; los mismos tokens sirven a ambos.

**Key Characteristics:**
- Cuatro familias de color saturado, solo como relleno de celda y marca de titular, siempre con texto blanco.
- Tinta (`--text`) como color de acción: botón primario, foco, leyenda activa, enlace de verificar.
- Azul de acento solo para texto enlazado (con subrayado) y para la familia Experiencia.
- Bordes de 1 px, radio 0 (2 px en insignias de certificación y paleta).
- Una sola animación de entrada; el resto es cambio de estado instantáneo.
- Claro y oscuro con los mismos nombres de token; manda el sistema hasta que el usuario pulsa el interruptor.

## Colors

Paleta de tinta y cuatro familias: neutros fríos azulados, un azul de texto y cuatro colores de celda medidos para llevar texto blanco a 4.5:1 o más. Los valores y su equivalente oscuro están en el frontmatter (sufijo `-dark`).

### Primary
- **Azul tinta** (`accent`, `accent-dark`): enlaces de texto corrido, referencias E-nn de las secciones, enlace permanente de la ficha, cursor de carga. Claro #1f3faf sobre blanco 8.79:1; oscuro #9db4ff sobre #0c0f14 9.51:1. Hover más profundo en claro y más claro en oscuro. Nunca como relleno de botón.

### Familias de celda (relleno con `on-fam` #ffffff)
- **Azul experiencia** (`fam-experience`): puesto actual y experiencia. Texto blanco 8.79:1 en claro, 6.37:1 en oscuro (#2f52d6).
- **Verde azulado certificación** (`fam-certification`): certificaciones. 6.37:1 claro, 5.20:1 oscuro (#0e7a70).
- **Ámbar quemado proyecto** (`fam-project`): proyectos y premios. 6.20:1 claro, 5.38:1 oscuro (#a8530a).
- **Pizarra herramienta** (`fam-tool`): herramientas y tecnologías. 10.23:1 claro, 7.72:1 oscuro (#4a5366).

### Neutral
- **Blanco frío** (`bg`) y **tinta noche** (`bg-dark`): fondo de página y de tarjetas. **Pizarra suave** (`bg-soft`, `bg-soft-dark`): hover de filas, fondo de perfil de paleta, botón ghost al pasar.
- **Tinta** (`ink-text` #12161c claro, #eef1f5 oscuro): texto, titulares, borde y relleno del botón primario, anillo de foco. 18.15:1 y 16.94:1 sobre el fondo.
- **Texto apagado** (`text-muted`): metadatos, subtítulos, párrafos secundarios. 8.53:1 claro, 8.75:1 oscuro.
- **Texto tenue** (`text-faint`): barra final del pie, iconos secundarios. 5.98:1 claro, 6.33:1 oscuro.
- **Borde** (`border`) y **borde hover**: reglas y bordes de 1 px. Decorativos (1.52:1 y 1.40:1 sobre el fondo); no sirven para delimitar controles.
- **Borde de control** (`control-border`): campos de formulario y paleta, el único borde que delimita un control. 4.66:1 claro, 4.23:1 oscuro (WCAG 1.4.11 pide 3:1).
- **Banda de tinta** (`ink-band` #12161c, fija en ambos temas): franja de aviso; en oscuro lleva borde de 1 px arriba y abajo porque casi no se separa del fondo.

### Estado y apoyo
- **Peligro** (`danger`): errores. 6.54:1 claro, 6.94:1 oscuro. Los fallos usan siempre este token, nunca el acento.
- **Aviso / en desarrollo** (`warn`), **open source** (`oss`), **cerrado** (`closed`): etiquetas de estado de proyecto, todas sobre 6:1 en claro y 7:1 en oscuro.
- **Cian** y **violeta**: se publican como utilidades pero la portada no los usa como protagonistas; no ampliar su uso.
- **Tinta invertida** (`--mark`): par texto/fondo igual que el botón primario (relleno #12161c claro, #eef1f5 oscuro, texto de vuelta). Sustituye al antiguo amarillo en las insignias de proyecto.

### Named Rules
**The Family Fill Rule.** El color de familia solo rellena celdas, la muestra de la leyenda y la marca cuadrada (14 px, 16 px en título de página) antes del título de sección. Nunca sobre texto, enlaces ni botones.

**The Ink Action Rule.** La acción es tinta: botón primario `--text` con texto `--bg`, foco con contorno `--text`. El azul se reserva a enlaces.

**The Measured Pair Rule.** Cualquier color nuevo de celda se mide antes: texto blanco a 4.5:1 o más en claro y en oscuro. Lo comprueba `src/test/tokens.test.ts`.

## Typography

**Display / Body Font:** Inter variable (100 a 900, subconjuntos latin y latin-ext autoalojados) con fallback ajustado en métricas (Inter Fallback sobre Arial).
**Label/Mono Font:** JetBrains Mono variable con fallback ajustado (sobre Courier New).

**Character:** una grotesca neutra empujada a 800 con tracking apretado para que el símbolo y el titular pesen como un elemento de la tabla; el mono pone el dato (E-nn, año, fecha). Se descartó Schibsted Grotesk por presupuesto de peso de fuentes.

### Hierarchy
- **Display** (800, `clamp(2.25rem, 5vw, 3.75rem)`, 1, -0.035em): nombre en el titular de portada.
- **Subtítulo de rol** (700, `clamp(1.25rem, 2.4vw, 1.75rem)`, 1, -0.02em, `text-muted`): rol bajo el nombre.
- **Símbolo de celda** (800, 2.125rem en móvil, 2.875rem desde 640 px; en celda ancha 2.75rem y 3.625rem; -0.04em): dos letras centradas. En la ficha, 5.5rem.
- **Headline** (800, 1.5rem en sección, 1.875rem a 2.75rem en título de artículo `clamp(1.875rem, 4.5vw, 2.75rem)`, 1.1): títulos de sección (`text-2xl`, `sm:text-3xl`), de página y de artículo. Nombre de la ficha 1.625rem.
- **Title** (700, 1.1875rem = 19px, -0.015em): título de entrada en el índice del blog y en «Últimas entradas» de la portada. El mismo 19px (800, -0.04em) se usa en el monograma «Eo» de cabecera y pie.
- **Body** (400, 1rem a 1.0625rem, 1.55 a 1.7): subtítulo de portada, prose de artículo y documentos a 1.0625rem con 1.7.
- **Body-small / botón** (15px = 0.9375rem): botones (700), subtítulo de sección, resumen de FAQ (500), rol de experiencia (600), notas y pasos de apps. Se usa de verdad en seis sitios; es la talla de control, no un paso arbitrario.
- **Label** (JetBrains Mono 500, 0.75rem, 1, tabular): E-nn, año de celda, recuento de leyenda, metadatos de entrada, etiquetas de tabla. Línea de portada y cabecera de ficha a 0.8125rem.
- **Nombre de celda** (600, 0.6875rem = 11px en móvil, 0.8125rem desde 640 px, 1.25): nombre bajo el símbolo. Las etiquetas de proyecto de `projects.ts` usan también 11px. Ver Don'ts: es una concesión de la rejilla de 3 columnas, no un tamaño para texto nuevo.

### Named Rules
**The Mono For Data Rule.** El mono solo escribe datos: E-nn, años, fechas, rutas, cifras (con `tabular-nums`). Nunca titulares, botones ni prosa.

**The Weight Carries Rule.** La jerarquía se hace con peso (800, 700, 600) y tracking negativo, no con cambios de familia.

**The Reading Column Rule.** Prose y documentos de lectura: columna de 38rem (unos 65 a 70 caracteres); notas sueltas a 65ch.

## Layout

Contenedor centrado `container-page`: `max-w-5xl` (64rem) con relleno lateral de 1.25rem, 1.5rem desde sm y 2rem desde lg. Cabecera fija de 4rem; el titular empieza a 6rem (7.5rem en escritorio) y los saltos de ancla compensan `4rem + 16px`.

Primer viewport: titular a la izquierda y tres acciones a la derecha (en fila desde 640 px, apiladas a ancho completo en móvil; salen de 900 px en línea con el titular), y debajo la tabla. La tabla es una rejilla de 3 columnas en móvil, 5 desde 640 px y 7 desde 900 px, con hueco de 5 px (6 px desde 640). El puesto actual ocupa dos columnas. Alto mínimo de celda 6.5rem en móvil y 8.5rem desde 640 px. La leyenda va debajo, con el permalink de muestra a la derecha en escritorio.

Las secciones de la portada alternan cabecera de título con marca de familia y filas separadas por reglas de 1 px, no tarjetas. Los proyectos van en dos columnas desde 768 px con hueco de 2rem. Espaciado en pasos de 0.25rem (0.5, 0.75, 1, 1.25, 1.5, 2, 2.5rem). Cabecera de sección con 2rem de margen inferior.

Objetivos táctiles de 44 px como mínimo (botones de barra, leyenda, enlaces de pie); botones de acción de 48 px. Ficha: panel lateral de `min(27rem, 100vw)` desde 768 px, hoja inferior de 85vh en móvil.

## Elevation & Depth

Plano. No hay sombras (`--shadow-card: none`, `--glow: transparent`), degradados ni blur de fondo. La profundidad es un borde de 1 px, una regla de tinta o el cambio de relleno. Las capas superpuestas (ficha, paleta, modales) se separan con un borde de tinta de 1 px en su lado y un velo plano `--scrim`.

Excepción de estado: el hover de celda dibuja un contorno de tinta de 2 px y un anillo interior de 4 px del color del fondo (`inset 0 0 0 4px`, sin desenfoque). Es un marco, no una sombra.

### Named Rules
**The Flat Rule.** Sin `box-shadow` con desenfoque ni `backdrop-filter`. Si algo necesita separarse, lleva un borde de 1 px.

**The Ring Is Outline Rule.** El foco es siempre `outline` (no sombra) para sobrevivir al modo de alto contraste de Windows.

## Shapes

Esquinas rectas: radio 0 en botones, celdas, leyenda, campos, filas, paneles de estado, modales y etiquetas. Excepción medida de 2 px en insignias de certificación y en opciones y avatar de la paleta. Bordes de 1 px con `border`; reglas de tinta (`--text`) de 1 px para cerrar bloques de lectura (cabecera de tabla, autor, relacionados, ficha). Las marcas de familia son cuadrados de 14 px (16 px en título de página). Los listados usan viñeta cuadrada (`list-style: square`).

## Components

### Celda (cell)
Rectángulo del color de su familia, cuadrícula interna de tres filas: E-nn mono arriba a la izquierda, año mono arriba a la derecha, símbolo de dos letras centrado, nombre abajo. Es un enlace a su fuente y su `<li>` lleva el permalink `#e-nn`. Hover: contorno de tinta de 2 px con marco interior. Foco o celda activa: contorno de tinta de 3 px con separación de 3 px. Con la ficha abierta, las demás bajan a opacidad 0.28 y saturación 0.6.

### Leyenda
Fila de claves de 44 px con borde de 1 px, muestra cuadrada de 14 px del color de familia, nombre en 0.875rem 600 y cifra en mono. Sin JS es una lista; con JS son botones de filtro con `aria-pressed`. Pulsada: relleno de tinta y texto de fondo. Hover: borde de tinta.

### Ficha
Panel lateral (hoja inferior en móvil) con borde de tinta de 1 px, cabecera mono con botón de cerrar de 44 px y `Esc`, bloque grande de color de familia con el símbolo a 5.5rem, nombre a 1.625rem, lista de definición con filas de 1 px (término a 7.5rem, `text-muted`; valor 600) y enlace de verificar: bloque de tinta de 48 px con texto de fondo, subrayado al pasar.

### Botones
- **Primario:** 48 px, radio 0, borde y relleno `--text`, texto `--bg`, 15px 700, relleno lateral de 1.25rem. Hover: subrayado (offset 4px). 
- **Ghost:** igual medida, relleno transparente, borde y texto de tinta; hover: fondo `bg-soft` y subrayado.
- **Botón de barra:** cuadro de 44 por 44 px, borde de 1 px `border`, hover con borde de tinta y fondo suave; transición de 0.15 s en color y borde.
- Foco global: contorno de tinta de 3 px con separación de 2 px.

### Cabecera
Fija, 4rem, fondo `bg`, borde inferior de 1 px. Izquierda: celda de marca «Eo» (40 px, tinta con texto de fondo, 19px 800) más nombre corto. Centro: enlaces de 14px 500 en `text-muted` (hover tinta y subrayado), visibles desde 1024 px. Derecha: selector de idioma (segmentos ES/EN/CA mono de 44 px, el activo en tinta invertida), paleta, tema y menú móvil, todos botones de barra. Menú móvil: filas de 48 px con regla de 1 px.

### Pie
Borde superior de tinta de 1 px sobre `bg`. Dos columnas: marca con rol, localización y correo en mono 0.75rem y botones cuadrados de 44 px (LinkedIn, GitHub, CV); y lista de proyectos con título de regla de 1 px y enlaces de 44 px. Barra final con regla de 1 px, mono 0.75rem en `text-faint`, separada por «·».

### Filas de sección
Experiencia, proyectos y certificaciones son filas separadas por reglas de 1 px, sin tarjetas: título de sección con marca de familia, subtítulo `text-muted`, filas con fecha mono a la izquierda y contenido a la derecha. Las filas con columna de fecha (Experiencia, «Últimas entradas», índice del blog) usan la misma columna izquierda de 11rem y hueco de 2rem. Referencia E-nn: enlace mono 0.75rem en azul, subrayado, con zona táctil ampliada a 44 px sin mover la maqueta; en Experiencia va a la izquierda del puesto, precedida de un recuadro de 24 px con el símbolo de dos letras de su celda (800, `on-fam` sobre el color de familia), todo un solo enlace a #e-nn. Certificaciones: un único tratamiento de insignia, recuadro de 56 px con el monograma del emisor (Inter 800, 19px, `on-fam` sobre `fam-certification`); sin logos de Credly. Listas en línea (habilidades, tecnologías): solo hueco de 1.125rem, sin glifo separador. Artículo: cabecera, índice y cuerpo comparten la columna de 38rem; el índice numera con el `<ol>` y quita la numeración propia del titular. Etiqueta (`badge`): borde de 1 px, mono 0.75rem, `text-muted`, radio 0.

### Prose
Columna de 38rem. Cada `h2` abre con regla de 1 px y 1.25rem de aire (1.5rem, 800, -0.025em); `h3` a 700. Citas con borde izquierdo de tinta, tablas con regla de tinta arriba y hover de fila `bg-soft`. Cabecera de artículo con regla inferior; etiquetas mono con borde de 1 px; bloques de relacionados y autor cerrados por regla de tinta.

### Motion
Una sola entrada: cada celda sube 8 px (`translateY(8px)` a 0, 0.7 s, `cubic-bezier(0.16, 1, 0.3, 1)`), parte de visible (sin opacidad) con retardo escalonado de 28 ms por celda hasta 532 ms. Con `prefers-reduced-motion: reduce` se anula la animación de celdas y cualquier animación o transición del sitio baja a 0.001 ms y el desplazamiento suave se desactiva. El resto son cambios de estado inmediatos o transiciones de 0.15 s.

## Do's and Don'ts

### Do:
- **Do** dar a cada afirmación nueva un E-nn, un símbolo de dos letras y una fuente enlazada antes de ponerla como celda.
- **Do** rellenar la celda con el color de su familia y texto `--on-fam`; medir cualquier color nuevo a 4.5:1.
- **Do** usar tinta (`--text`) para acciones, foco y estado activo, y el azul solo para enlaces de texto subrayados.
- **Do** separar con una regla de 1 px; cerrar bloques de lectura con una regla de tinta.
- **Do** poner el dato en mono con `tabular-nums` y todo lo demás en Inter con peso por jerarquía.
- **Do** mantener 44 px de objetivo táctil (48 px en botones de acción) y foco de contorno de 3 px.
- **Do** probar cada cambio en claro y en oscuro con los mismos nombres de token.

### Don't:
- **Don't** usar sombras con desenfoque, degradados, blur ni halo de color.
- **Don't** redondear esquinas (radio 0; 2 px solo donde ya existe).
- **Don't** usar el color de familia en texto, botones o enlaces, ni inventar una quinta familia sin medir.
- **Don't** usar mono para titulares, botones o prosa.
- **Don't** usar texto de celda de 11px fuera de la rejilla móvil de 3 columnas ni para texto nuevo; el mínimo de texto corrido es 0.75rem.
- **Don't** volver a «Expediente»: gris papel, amarillo marcador, tarjetas con radio. Es la anti-referencia.
- **Don't** usar el borde decorativo (`border`) para delimitar un control: ahí va `control-border`.
- **Don't** añadir antetítulos o cintillos sobre los títulos, iconos de glifo de texto ni tipografía de sistema para titulares.
