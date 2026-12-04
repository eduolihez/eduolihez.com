---
name: eduolihez.com
description: Informe. Cada trabajo es un caso con título, alcance, fuentes y resultado. Papel cálido o tinta cálida, serif de texto, mono para datos, un solo acento ámbar; bordes de 1 px, esquinas rectas, sin sombras ni degradados.
colors:
  bg: "#fbf9f4"
  bg-soft: "#f2eee5"
  border: "#d9d3c7"
  border-hover: "#bdb5a6"
  control-border: "#7a7266"
  ink-text: "#1a1714"
  text-muted: "#54504a"
  text-faint: "#6b655c"
  accent: "#8a4f00"
  accent-hover: "#6e3f00"
  accent-soft: "#f5e6cc"
  on-accent: "#ffffff"
  selection: "#f3dcb4"
  danger: "#b3261e"
  warn: "#8f5608"
  oss: "#0b7050"
  closed: "#1b5cc0"
  bg-dark: "#14110e"
  bg-soft-dark: "#1d1914"
  border-dark: "#332d25"
  border-hover-dark: "#4a4237"
  control-border-dark: "#857b6d"
  ink-text-dark: "#efeae0"
  text-muted-dark: "#b5ada0"
  text-faint-dark: "#9a9184"
  accent-dark: "#f0b35a"
  accent-hover-dark: "#f6c987"
  accent-soft-dark: "#3a2a12"
  on-accent-dark: "#14110e"
  selection-dark: "#4a3818"
  danger-dark: "#f87171"
  warn-dark: "#f59e0b"
  oss-dark: "#10b981"
  closed-dark: "#60a5fa"
  ink-band: "#1a1714"
typography:
  display:
    fontFamily: "Source Serif 4 Variable, Source Serif 4 Fallback, Georgia, serif"
    fontSize: "3.75rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Source Serif 4 Variable, Source Serif 4 Fallback, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Source Serif 4 Variable, Source Serif 4 Fallback, Georgia, serif"
    fontSize: "1.1875rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Source Serif 4 Variable, Source Serif 4 Fallback, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.7
  ui:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.2
  label-mono:
    fontFamily: "JetBrains Mono, JetBrains Mono Fallback, ui-monospace, monospace"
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

La web se lee como un informe técnico bien maquetado. Cada trabajo de Edu es un caso con título, alcance, fuentes y resultado, igual que un informe de incidente: se entiende al hojear y cada afirmación lleva su fuente enlazada. Papel cálido en claro, tinta cálida en oscuro, texto en serif y datos en mono. Un solo color con intención: el ámbar del acento.

Densidad media y tono de documento, no de escaparate. La serif (Source Serif 4) lleva titulares y prosa; la mono (JetBrains Mono) escribe solo datos (fechas, cifras, rutas, identificadores); la interfaz (navegación, botones, campos) usa la fuente del sistema. La profundidad es un borde de 1 px o una regla; no hay sombras, degradados ni blur. Las esquinas son rectas. La «tabla periódica de pruebas» anterior (celdas, familias de color, símbolos) queda retirada y sirve de anti-referencia, igual que «Expediente».

La web pública es modo Read en el blog y en los casos, y modo Experience en la portada; los mismos tokens sirven a ambos.

**Key Characteristics:**
- Un acento ámbar, solo para enlaces de texto y detalles de lectura. Nunca como relleno de bloque.
- Tinta (`--text`) como color de acción: botón primario, foco, estado activo.
- Serif para leer, mono para datos, sistema para controles.
- Bordes de 1 px, radio 0 (2 px solo en insignias y en la paleta).
- Claro por defecto, oscuro automático con `prefers-color-scheme` e interruptor manual; mismos nombres de token en los dos.

## Colors

Neutros cálidos (papel, piedra, tinta tostada) y un acento ámbar. Los valores oscuros están en el frontmatter con sufijo `-dark`. Las ratios las comprueba `src/test/tokens.test.ts`.

### Primary
- **Ámbar** (`accent`, `accent-dark`): enlaces de texto corrido (con subrayado), cursor de carga, opción activa de la paleta sobre `accent-soft`. Claro #8a4f00 sobre papel 6.24:1 (5.67:1 sobre `bg-soft`); oscuro #f0b35a sobre #14110e 10.12:1. Hover más profundo en claro (#6e3f00, 8.41:1) y más claro en oscuro (#f6c987, 12.20:1).

### Neutral
- **Papel** (`bg` #fbf9f4) y **tinta noche** (`bg-dark` #14110e): fondo de página y de tarjetas. **Piedra** (`bg-soft`, `bg-soft-dark`): hover de filas, botón ghost al pasar, fondos de apoyo.
- **Tinta** (`ink-text` #1a1714 claro, #efeae0 oscuro): texto, titulares, relleno del botón primario, anillo de foco. 16.96:1 y 15.69:1 sobre el fondo.
- **Texto apagado** (`text-muted`): metadatos, subtítulos, párrafos secundarios. 7.61:1 claro, 8.47:1 oscuro.
- **Texto tenue** (`text-faint`): pie, iconos secundarios. 5.48:1 claro, 6.05:1 oscuro (4.98:1 y 5.62:1 sobre `bg-soft`).
- **Borde** (`border`) y **borde hover**: reglas de 1 px. Decorativos (1.42:1 claro, 1.38:1 oscuro); no delimitan controles.
- **Borde de control** (`control-border`): campos y paleta, el único borde que delimita un control. 4.51:1 claro, 4.53:1 oscuro (WCAG 1.4.11 pide 3:1).
- **Banda de tinta** (`ink-band` #1a1714, fija en ambos temas): franja de aviso; en oscuro lleva borde de 1 px arriba y abajo.
- **Selección** (`selection`): ámbar pálido en claro, tostado en oscuro; el texto sobre ella queda a 13.35:1 y 9.37:1.

### Estado
- **Peligro** (`danger`): errores. 6.21:1 claro, 6.80:1 oscuro. Los fallos usan siempre este token, nunca el acento.
- **Aviso / en desarrollo** (`warn`, `wip`), **open source** (`oss`), **cerrado** (`closed`): etiquetas de estado. Todos por encima de 5:1 sobre papel y piedra en claro, y de 6.8:1 en oscuro.
- **Tinta invertida** (`--mark`): mismo par que el botón primario (relleno tinta, texto papel, 16.96:1).
- **Cian** y **violeta**: se publican como utilidades por piezas antiguas; no usarlos en nada nuevo.
- Las familias `fam-*` y `on-fam` siguen definidas solo para que compilen los bloques de la tabla que retira la tarea 03 (marcados `TEMP 03` en `tokens.css`). No usarlas en nada nuevo.

### Named Rules
**Acento único.** Un solo color con intención: el ámbar. Va en texto enlazado y detalles de lectura, nunca como relleno de bloque, botón o fondo de sección. Si algo necesita destacar, se destaca con peso, posición o una regla de tinta.

**La acción es tinta.** Botón primario `--text` con texto `--bg`, foco con contorno `--text`. El ámbar se reserva a enlaces.

**Par medido.** Cualquier color nuevo se mide antes: texto a 4.5:1 o más sobre `bg` y `bg-soft`, en claro y en oscuro; bordes de control a 3:1. Lo comprueba `src/test/tokens.test.ts`.

## Typography

**Texto (titulares y prosa):** Source Serif 4 Variable (200 a 900, solo subconjunto latin, autoalojada) con fallback ajustado en métricas (`Source Serif 4 Fallback` sobre Georgia). Es la única fuente precargada.
**Datos:** JetBrains Mono variable con fallback ajustado (sobre Courier New). Sin precarga; se descarga solo si la página pinta texto en mono.
**Interfaz:** pila del sistema (`system-ui`, Segoe UI, Roboto…) para navegación, botones, campos y `kbd`. Inter se retiró para dejar las fuentes de la portada por debajo de 95 KB (serif 50.9 KB + mono 39.5 KB).

**Character:** una serif de texto sobria, a 600 en titulares con tracking casi neutro, que se lee como un informe y no como un cartel; la mono pone el dato.

### Hierarchy
- **Display** (600, `clamp(2.25rem, 5vw, 3.75rem)`, -0.015em): titular de portada.
- **Headline** (600, 1.5rem en sección, `sm` 1.875rem; artículo hasta 2.75rem; -0.015em): títulos de sección, página y artículo.
- **Title** (600, 1.1875rem, -0.005em): títulos de entrada y de caso en listados.
- **Body** (400, 1.0625rem, 1.7): prosa de artículos y documentos; 1rem en subtítulos de sección.
- **UI** (sistema, 15px, 600): botones; navegación a 14px 500.
- **Label** (JetBrains Mono 500, 0.75rem, tabular): fechas, cifras, rutas, etiquetas de tabla.

### Named Rules
**Mono solo para datos.** El mono escribe fechas, cifras, rutas e identificadores, con `tabular-nums`. Nunca titulares, botones ni prosa.

**Texto ancho legible 38rem.** Prosa, documentos y subtítulos de sección no pasan de 38rem (unos 65 a 70 caracteres).

**Peso con mesura.** La jerarquía se hace con tamaño y peso 600/400; nada de 800 en serif ni tracking apretado.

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
Texto corrido: ámbar, subrayado de 1 px con offset 0.25em; hover más profundo y subrayado de 2 px. Navegación y filas: sin subrayado hasta pasar el ratón.

### Cabecera y pie
Cabecera fija de 4rem, fondo `bg`, borde inferior de 1 px, navegación en fuente del sistema. Pie con borde superior de tinta de 1 px; datos (localización, correo, año) en mono 0.75rem.

### Prose
Columna de 38rem, serif 1.0625rem con interlineado 1.7. Cada `h2` abre con regla de 1 px y 1.25rem de aire (1.5rem, 600); `h3` a 600. Citas con borde izquierdo de tinta, tablas con regla de tinta arriba y hover de fila `bg-soft`. Código en mono.

### Motion
Cambios de estado inmediatos o transiciones de 0.15 s. Con `prefers-reduced-motion: reduce` toda animación o transición baja a 0.001 ms y el desplazamiento suave se desactiva.

## Do's and Don'ts

### Do:
- **Do** enlazar la fuente de cada afirmación (la regla que sobrevive al rediseño).
- **Do** usar tinta (`--text`) para acciones, foco y estado activo, y el ámbar solo para enlaces de texto.
- **Do** separar con una regla de 1 px; cerrar bloques de lectura con una regla de tinta.
- **Do** poner el dato en mono con `tabular-nums`, la lectura en serif y los controles en la fuente del sistema.
- **Do** mantener 44 px de objetivo táctil (48 px en botones de acción) y foco de contorno de 3 px.
- **Do** probar cada cambio en claro y en oscuro con los mismos nombres de token.

### Don't:
- **Don't** usar sombras con desenfoque, degradados, blur ni halo de color.
- **Don't** redondear esquinas (radio 0; 2 px solo donde ya existe).
- **Don't** añadir un segundo color de acento ni usar el ámbar como relleno.
- **Don't** usar mono para titulares, botones o prosa, ni serif a 800 con tracking apretado.
- **Don't** pasar la prosa de 38rem de ancho.
- **Don't** volver a la tabla periódica (celdas, familias de color, símbolos de dos letras, E-nn) ni a «Expediente» (gris papel, amarillo marcador, tarjetas con radio).
- **Don't** usar el borde decorativo (`border`) para delimitar un control: ahí va `control-border`.
- **Don't** añadir fuentes web nuevas sin medir el peso de la portada (≤200 KB en total, fuentes ≤95 KB).
