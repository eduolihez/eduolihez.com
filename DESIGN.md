---
name: eduolihez.com
description: Informe. Cada trabajo es un caso con título, alcance, fuentes y resultado. Papel gris frío o tinta casi negra, Archivo para todo el texto, IBM Plex Mono para datos, un solo acento azul; bordes de 1 px, esquinas rectas, sin sombras ni degradados.
colors:
  bg: "#f0f2f2"
  bg-soft: "#e5e8e9"
  border: "#c9cdd0"
  border-hover: "#a4a9af"
  control-border: "#6e737a"
  ink-text: "#0b0c0e"
  text-muted: "#55595f"
  text-faint: "#5c6167"
  accent: "#0027ff"
  accent-hover: "#001dbf"
  accent-soft: "#dce2ff"
  on-accent: "#f0f2f2"
  selection: "#b8c4ff"
  danger: "#b3261e"
  warn: "#8a5207"
  oss: "#0b7050"
  closed: "#1b5cc0"
  bg-dark: "#131518"
  bg-soft-dark: "#1b1e22"
  border-dark: "#2a2d31"
  border-hover-dark: "#3a3e44"
  control-border-dark: "#8a8f96"
  ink-text-dark: "#f0f2f2"
  text-muted-dark: "#a4a9af"
  text-faint-dark: "#9399a0"
  accent-dark: "#8fa2ff"
  accent-hover-dark: "#b5c2ff"
  accent-soft-dark: "#1c2452"
  on-accent-dark: "#0b0c0e"
  selection-dark: "#2b3a8c"
  danger-dark: "#f87171"
  warn-dark: "#f59e0b"
  oss-dark: "#10b981"
  closed-dark: "#60a5fa"
  ink-band: "#0b0c0e"
  ink-edge: "#6b7078"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo Fallback, Arial, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Archivo Variable, Archivo Fallback, Arial, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Archivo Variable, Archivo Fallback, Arial, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Archivo Variable, Archivo Fallback, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.7
  ui:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.2
  label-mono:
    fontFamily: "IBM Plex Mono, IBM Plex Mono Fallback, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1
rounded:
  none: "0px"
  sharp: "2px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "32px"
  reading: "38rem"
components:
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
  text-link:
    textColor: "{colors.accent}"
    rounded: "{rounded.none}"
---

# Design System: eduolihez.com

## Overview

**Creative North Star: «Informe»**

La web se lee como un informe técnico bien maquetado. Cada trabajo de Edu es un caso con título, alcance, fuentes y resultado, igual que un informe de incidente: se entiende al hojear y cada afirmación lleva su fuente enlazada. Papel gris frío en claro, tinta casi negra en oscuro, texto en Archivo y datos en mono. Un solo color con intención: el azul del acento.

Densidad media y tono de documento, no de escaparate. Archivo (variable, condensada en titulares) lleva titulares y prosa; la mono (IBM Plex Mono) escribe solo datos (fechas, cifras, rutas, identificadores); la interfaz (navegación, botones, campos) usa la fuente del sistema. La profundidad es un borde de 1 px o una regla; no hay sombras, degradados ni blur. Las esquinas son rectas. Las identidades anteriores («Expediente» y la metáfora de celdas con familias de color y símbolos) están retiradas y sirven de anti-referencia.

La web pública es modo Read en el blog y en los casos, y modo Experience en la portada; los mismos tokens sirven a ambos.

**Key Characteristics:**
- Un acento azul (#0027ff en claro, #8fa2ff en oscuro), solo para enlaces de texto y detalles de lectura. Nunca como relleno de bloque.
- Tinta (`--text`) como color de acción: botón primario, foco, estado activo.
- Archivo para leer, mono para datos, sistema para controles.
- Bordes de 1 px, radio 0 (2 px solo en insignias y en la paleta).
- Claro por defecto, oscuro automático con `prefers-color-scheme` e interruptor manual; mismos nombres de token en los dos.

## Colors

Neutros fríos (papel gris, piedra, tinta casi negra) y un acento azul. Los valores oscuros están en el frontmatter con sufijo `-dark`. Las ratios las comprueba `src/test/tokens.test.ts`.

### Primary
- **Azul** (`accent`, `accent-dark`): enlaces de texto corrido (con subrayado), cursor de carga, opción activa de la paleta sobre `accent-soft`. Claro #0027ff (6.83:1 sobre el fondo), oscuro #8fa2ff (7.65:1); hover más profundo en claro (#001dbf) y más claro en oscuro (#b5c2ff). Las ratios las mide `src/test/tokens.test.ts`.

### Neutral
- **Papel** (`bg` #f0f2f2) y **tinta noche** (`bg-dark` #131518): fondo de página y de tarjetas. **Piedra** (`bg-soft`, `bg-soft-dark`): hover de filas, botón ghost al pasar, fondos de apoyo.
- **Tinta** (`ink-text` #0b0c0e claro, #f0f2f2 oscuro): texto, titulares, relleno del botón primario, anillo de foco. 17.41:1 y 16.28:1 sobre el fondo.
- **Texto apagado** (`text-muted`): metadatos, subtítulos, párrafos secundarios. 6.27:1 claro, 7.73:1 oscuro.
- **Texto tenue** (`text-faint`): pie, iconos secundarios. 5.56:1 claro, 6.36:1 oscuro (5.07:1 y 5.82:1 sobre `bg-soft`).
- **Borde** (`border`) y **borde hover**: reglas de 1 px. Decorativos (1.42:1 claro, 1.32:1 oscuro); no delimitan controles.
- **Borde de control** (`control-border`): campos y paleta, el único borde que delimita un control. 4.25:1 claro, 5.62:1 oscuro (WCAG 1.4.11 pide 3:1).
- **Banda de tinta** (`ink-band` #0b0c0e, fija en ambos temas): bloque de experiencia y franja de aviso; en oscuro lleva borde `ink-edge` #6b7078 de 1 px (3.67:1 sobre el fondo oscuro).
- **Selección** (`selection`): azul pálido en claro (#b8c4ff), azul oscuro en oscuro (#2b3a8c).

### Estado
- **Peligro** (`danger`): errores. 5.82:1 claro, 6.61:1 oscuro. Los fallos usan siempre este token, nunca el acento.
- **Aviso / en desarrollo** (`warn`, `wip`), **open source** (`oss`), **cerrado** (`closed`): etiquetas de estado. En claro, ≥5.4:1 sobre papel y ≥4.95:1 sobre piedra; en oscuro, ≥6.5:1 sobre ambos.
- **Tinta invertida** (`--mark`): mismo par que el botón primario (relleno tinta, texto papel, 17.41:1).
- **Cian** y **violeta**: se publican como utilidades por piezas antiguas; no usarlos en nada nuevo.

### Named Rules
**Acento único.** Un solo color con intención: el azul. Va en texto enlazado y detalles de lectura, nunca como relleno de bloque, botón o fondo de sección. Si algo necesita destacar, se destaca con peso, posición o una regla de tinta.

**La acción es tinta.** Botón primario `--text` con texto `--bg`, foco con contorno `--text`. El azul se reserva a enlaces.

**Par medido.** Cualquier color nuevo se mide antes: texto a 4.5:1 o más sobre `bg` y `bg-soft`, en claro y en oscuro; bordes de control a 3:1. Lo comprueba `src/test/tokens.test.ts`.

## Typography

**Texto (titulares y prosa):** Archivo variable (ejes de peso y de anchura, solo subconjunto latin, autoalojada) con fallback ajustado en métricas. Titulares condensados (anchura 62 a 72 %, peso 800) y texto a anchura 100 %.
**Datos:** IBM Plex Mono 400 con fallback ajustado. Sin precarga; se descarga solo si la página pinta texto en mono.
**Interfaz:** pila del sistema (`system-ui`, Segoe UI, Roboto…) para navegación, botones, campos y `kbd`. Las fuentes de la portada suman unos 102 KB (Archivo 88 KB + Plex Mono 14 KB).

**Character:** una sans condensada y firme en titulares, a anchura normal en el texto; la mono pone el dato.

### Hierarchy
- **Display** (600, `clamp(2.25rem, 5vw, 3.75rem)`, -0.015em): titular de portada.
- **Headline** (600, 1.5rem en sección, `sm` 1.875rem; artículo hasta 2.75rem; -0.015em): títulos de sección, página y artículo.
- **Title** (600, 1.1875rem, -0.005em): títulos de entrada y de caso en listados.
- **Body** (400, 1.0625rem, 1.7): prosa de artículos y documentos; 1rem en subtítulos de sección.
- **UI** (sistema, 15px, 600): botones; navegación a 14px 500.
- **Label** (IBM Plex Mono 400, 0.75rem, tabular): fechas, cifras, rutas, etiquetas de tabla.

### Named Rules
**Mono solo para datos.** El mono escribe fechas, cifras, rutas e identificadores, con `tabular-nums`. Nunca titulares, botones ni prosa.

**Texto ancho legible 38rem.** Prosa, documentos y subtítulos de sección no pasan de 38rem (unos 65 a 70 caracteres).

**Peso con mesura.** La jerarquía se hace con tamaño y peso 600/400; nada de 800 fuera de los titulares condensados.

## Layout

Contenedor centrado `container-page`: `max-w-5xl` (64rem) con relleno lateral de 1.25rem, 1.5rem desde sm y 2rem desde lg. Cabecera fija de 4rem; los saltos de ancla compensan `4rem + 16px`. Columna de lectura de 38rem para prosa y documentos.

Las secciones van con título, subtítulo `text-muted` y filas separadas por reglas de 1 px, no tarjetas. Espaciado en pasos de 0.25rem (0.5, 0.75, 1, 1.25, 1.5, 2, 2.5rem). Objetivos táctiles de 44 px como mínimo; botones de acción de 48 px.

## Elevation & Depth

Plano. No hay sombras (`--shadow-card: none`, `--glow: transparent`), degradados ni blur de fondo. La profundidad es un borde de 1 px, una regla de tinta o el cambio de relleno. Las capas superpuestas (paleta, modales) se separan con un borde de tinta de 1 px y un velo plano `--scrim`.

### Named Rules
**Plano.** Sin `box-shadow` con desenfoque ni `backdrop-filter`. Si algo necesita separarse, lleva un borde de 1 px.

**El foco es outline.** El foco es siempre `outline` (no sombra) para sobrevivir al modo de alto contraste de Windows.

## Shapes

Esquinas rectas: radio 0 en botones, campos, filas, paneles de estado, modales y etiquetas. Excepción de 2 px en insignias de certificación y en opciones y avatar de la paleta. Bordes de 1 px con `border`; reglas de tinta (`--text`) de 1 px para cerrar bloques de lectura. Los listados usan viñeta cuadrada (`list-style: square`).

## Components

### Botones
- **Primario:** 48 px, radio 0, borde y relleno `--text`, texto `--bg`, fuente del sistema 15px 600, relleno lateral de 1.25rem. Hover: subrayado (offset 4px).
- **Ghost:** igual medida, relleno transparente, borde y texto de tinta; hover: fondo `bg-soft` y subrayado.
- **Botón de barra:** 44 por 44 px, borde de 1 px `border`, hover con borde de tinta y fondo suave.
- Foco global: contorno de tinta de 3 px con separación de 2 px (`--on-ink` sobre bandas de tinta).

### Enlaces
Texto corrido: azul, subrayado de 1 px con offset 0.25em; hover más profundo y subrayado de 2 px. Navegación y filas: sin subrayado hasta pasar el ratón.

### Cabecera y pie
Cabecera fija de 4rem, fondo `bg`, borde inferior de 1 px, navegación en fuente del sistema. Pie con borde superior de tinta de 1 px; datos (localización, correo, año) en mono 0.75rem.

### Prose
Columna de 38rem, Archivo 1.0625rem con interlineado 1.7. Cada `h2` abre con regla de 1 px y 1.25rem de aire (1.5rem, 600); `h3` a 600. Citas con borde izquierdo de tinta, tablas con regla de tinta arriba y hover de fila `bg-soft`. Código en mono.

### Motion
Cambios de estado inmediatos o transiciones de 0.15 s. Con `prefers-reduced-motion: reduce` toda animación o transición baja a 0.001 ms y el desplazamiento suave se desactiva.

## Do's and Don'ts

### Do:
- **Do** enlazar la fuente de cada afirmación (la regla que sobrevive al rediseño).
- **Do** usar tinta (`--text`) para acciones, foco y estado activo, y el azul solo para enlaces de texto.
- **Do** separar con una regla de 1 px; cerrar bloques de lectura con una regla de tinta.
- **Do** poner el dato en mono con `tabular-nums`, la lectura en Archivo y los controles en la fuente del sistema.
- **Do** mantener 44 px de objetivo táctil (48 px en botones de acción) y foco de contorno de 3 px.
- **Do** probar cada cambio en claro y en oscuro con los mismos nombres de token.

### Don't:
- **Don't** usar sombras con desenfoque, degradados, blur ni halo de color.
- **Don't** redondear esquinas (radio 0; 2 px solo donde ya existe).
- **Don't** añadir un segundo color de acento ni usar el azul como relleno.
- **Don't** usar mono para titulares, botones o prosa, ni condensada a 800 fuera de los titulares.
- **Don't** pasar la prosa de 38rem de ancho.
- **Don't** volver a las celdas con familias de color y símbolos de dos letras, ni a «Expediente» (gris papel, amarillo marcador, tarjetas con radio).
- **Don't** usar el borde decorativo (`border`) para delimitar un control: ahí va `control-border`.
- **Don't** añadir fuentes web nuevas sin medir el peso de la portada (≤200 KB en total, fuentes ≤95 KB).
