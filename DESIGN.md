---
name: eduolihez.com
description: Informe. Cada trabajo es un caso con título, alcance, fuentes y resultado. Papel blanco o tinta casi negra, grises neutros, hero fotográfico en B/N, Archivo para todo el texto, IBM Plex Mono para datos, un solo acento azul; bordes de 1 px, esquinas rectas, sin sombras ni degradados.
colors:
  bg: "#ffffff"
  bg-soft: "#f2f2f2"
  border: "#d4d4d4"
  border-hover: "#a6a6a6"
  control-border: "#6e6e6e"
  ink-text: "#0d0d0d"
  text-muted: "#555555"
  text-faint: "#5e5e5e"
  accent: "#1631e0"
  accent-hover: "#1026b0"
  accent-soft: "#e3e7fd"
  on-accent: "#ffffff"
  selection: "#c5cdfa"
  danger: "#b3261e"
  warn: "#8a5207"
  oss: "#0b7050"
  closed: "#1b5cc0"
  bg-dark: "#121212"
  bg-soft-dark: "#1c1c1c"
  border-dark: "#2c2c2c"
  border-hover-dark: "#3c3c3c"
  control-border-dark: "#8c8c8c"
  ink-text-dark: "#f2f2f2"
  text-muted-dark: "#a6a6a6"
  text-faint-dark: "#969696"
  accent-dark: "#8fa2ff"
  accent-hover-dark: "#b5c2ff"
  accent-soft-dark: "#1c2452"
  on-accent-dark: "#0d0d0d"
  selection-dark: "#2b3a8c"
  danger-dark: "#f87171"
  warn-dark: "#f59e0b"
  oss-dark: "#10b981"
  closed-dark: "#60a5fa"
  ink-band: "#0d0d0d"
  ink-edge: "#6e6e6e"
typography:
  display:
    fontFamily: "Archivo, Archivo Fallback, Arial, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Archivo, Archivo Fallback, Arial, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Archivo, Archivo Fallback, Arial, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Archivo, Archivo Fallback, Arial, system-ui, sans-serif"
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
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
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

La web se lee como un informe técnico bien maquetado. Cada trabajo de Edu es un caso con título, alcance, fuentes y resultado, igual que un informe de incidente: se entiende al hojear y cada afirmación lleva su fuente enlazada. Papel blanco en claro, tinta casi negra en oscuro, grises neutros, texto en Archivo y datos en mono. Abre un hero fotográfico: retrato en blanco y negro a sangre (a la derecha en escritorio) y el nombre enorme en Archivo condensada, en tinta. Un solo color con intención: el azul del acento, con medida.

Densidad media y tono de documento, no de escaparate. Archivo (variable, condensada en titulares) lleva titulares y prosa; la mono (IBM Plex Mono) escribe solo datos (fechas, cifras, rutas, identificadores); la interfaz (navegación, botones, campos) usa la fuente del sistema. La profundidad es un borde de 1 px o una regla; no hay sombras, degradados ni blur. Las esquinas son rectas. Las identidades anteriores («Expediente» y la metáfora de celdas con familias de color y símbolos) están retiradas y sirven de anti-referencia.

La web pública es modo Read en el blog y en los casos, y modo Experience en la portada; los mismos tokens sirven a ambos. El panel `/admin` tiene sus propios tokens y su sección, «Panel de administración»; el resto del documento habla de la web pública.

**Key Characteristics:**
- Un acento azul (#1631e0 en claro, #8fa2ff en oscuro y sobre tinta), con medida: botón principal del hero, cifras clave de la Fig. 1 y del bloque de experiencia («41»), enlaces, marca de la fila abierta y contorno de `:target`. Nunca como relleno grande ni como hover de filas.
- Tinta (`--text`) para todo lo demás: titulares, email de contacto (con subrayado azul fino), foco, estado activo, botón del formulario.
- Archivo para todo (condensada en titulares, normal en texto y controles), mono para datos.
- Bordes de 1 px, radio 0 (2 px solo en insignias y en la paleta).
- Claro por defecto, oscuro automático con `prefers-color-scheme` e interruptor manual; mismos nombres de token en los dos.

## Colors

Neutros sin tinte (papel blanco, gris muy claro, tinta casi negra) y un acento azul. Los valores oscuros están en el frontmatter con sufijo `-dark`; la fuente de verdad es `src/styles/tokens.css`. Ratios calculadas con código sobre los valores reales (fórmula WCAG 2.x) y comprobadas por `src/test/tokens.test.ts`.

### Primary
- **Azul** (`accent`, `accent-dark`): botón principal del hero, cifras clave (Fig. 1, «41» de experiencia, recuento de certificaciones), enlaces de texto (con subrayado), subrayado del email de contacto, marca de 6 px de la fila de caso abierta, contorno de `:target`. Claro #1631e0 (8.24:1 sobre `bg`, 7.36:1 sobre `bg-soft`), oscuro #8fa2ff (7.83:1 y 7.13:1); hover #1026b0 en claro y #b5c2ff en oscuro. Texto sobre el azul (`on-accent`): #ffffff 8.24:1 en claro, #0d0d0d 8.13:1 en oscuro. Sobre tinta se usa `accent-on-ink` #8fa2ff (8.13:1).

### Neutral
- **Papel** (`bg` #ffffff) y **tinta noche** (`bg-dark` #121212): fondo de página y de tarjetas. **Gris muy claro** (`bg-soft` #f2f2f2, `bg-soft-dark` #1c1c1c): hover y foco de las filas de casos y certificaciones, botón ghost al pasar, fondos de apoyo.
- **Tinta** (`ink-text` #0d0d0d claro, #f2f2f2 oscuro): texto, titulares, nombre del hero, email de contacto, anillo de foco. 19.44:1 claro y 16.73:1 oscuro sobre el fondo (17.36:1 y 15.22:1 sobre `bg-soft`).
- **Texto apagado** (`text-muted` #555555 / #a6a6a6): metadatos, subtítulos, etiquetas del blog. 7.46:1 claro, 7.70:1 oscuro (6.66:1 y 7.00:1 sobre `bg-soft`).
- **Texto tenue** (`text-faint` #5e5e5e / #969696): pie, iconos secundarios. 6.48:1 claro, 6.33:1 oscuro (5.79:1 y 5.76:1 sobre `bg-soft`).
- **Borde** (`border` #d4d4d4 / #2c2c2c) y **borde hover** (#a6a6a6 / #3c3c3c): reglas de 1 px. Decorativos (1.48:1 claro, 1.34:1 oscuro); no delimitan controles.
- **Borde de control** (`control-border` #6e6e6e / #8c8c8c): campos y paleta. 5.10:1 claro, 5.57:1 oscuro (4.55:1 y 5.07:1 sobre `bg-soft`; WCAG 1.4.11 pide 3:1).
- **Bloque en tinta** (`ink-band` #0d0d0d, igual en ambos temas): experiencia y franja de aviso. Texto `on-ink` #f2f2f2 (17.36:1), apagado `on-ink-muted` #a6a6a6 (7.98:1), cuerpo `on-ink-soft` #dcdcdc (14.17:1, también el nombre de la empresa), filete `ink-line` #3a3a3a; en oscuro, borde `ink-edge` #6e6e6e de 1 px (3.67:1 sobre #121212). Hover de una fila dentro de la tinta: `on-ink` al 7 % sobre `ink` (#1d1d1d; 15.06:1 y 6.92:1).
- **Papel de la foto en oscuro**: el retrato se funde con `multiply`; en oscuro se apoya en un bloque #dcdcdc (mismo gris que `on-ink-soft`) que sangra hasta el borde, como una copia en papel, algo menos brillante que el #e6e6e6 inicial.
- **Selección** (`selection`): #c5cdfa en claro, #2b3a8c en oscuro.

### Estado
- **Peligro** (`danger` #b3261e / #f87171): errores. 6.54:1 claro, 6.77:1 oscuro. Los fallos usan siempre este token, nunca el acento.
- **Aviso / en desarrollo** (`warn`, `wip`), **open source** (`oss`), **cerrado** (`closed`): etiquetas de estado, ≥4.5:1 sobre `bg` y `bg-soft` en ambos temas (test de tokens).
- **Tinta invertida** (`--mark`): relleno tinta, texto papel (botón de idioma activo, botón del formulario).
- **Cian** y **violeta**: solo en los grupos de la paleta de comandos (Ctrl K); no usarlos en nada nuevo. `accent-soft` queda para la insignia mono de certificaciones y la opción activa de la paleta.

### Named Rules
**Azul con medida.** Un solo color con intención: el azul. Va en el botón principal, las cifras clave, los enlaces, el foco de `:target` y subrayados finos; nunca como relleno grande, hover de fila ni fondo de sección. Si algo necesita destacar, se destaca con peso, posición, un fondo `bg-soft` o una regla de tinta.

**Una acción azul.** Solo el botón principal del hero («Descargar CV») va en azul; el resto de acciones (contactar, enviar el formulario) van en tinta o con borde de tinta. Foco con contorno `--text`.

**Par medido.** Cualquier color nuevo se mide antes: texto a 4.5:1 o más sobre `bg` y `bg-soft`, en claro y en oscuro; bordes de control a 3:1. Lo comprueba `src/test/tokens.test.ts`.

## Typography

**Texto (titulares y prosa):** Archivo variable (ejes de peso y de anchura, solo subconjunto latin, autoalojada) con fallback ajustado en métricas. Nombre del hero en mayúsculas, peso 800 y anchura 68 % a 14 vw (29 vw en móvil); titulares de sección a 11 vw. Titulares condensados (anchura 62 a 72 %, peso 800) y texto a anchura 100 %.
**Datos:** IBM Plex Mono 400 con fallback ajustado. Sin precarga; se descarga solo si la página pinta texto en mono.
**Interfaz:** Archivo también (`--font-sans`); la pila del sistema queda solo como fallback. Las fuentes de la portada suman unos 102 KB (Archivo 88 KB + Plex Mono 14 KB).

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

Contenedor centrado `container-page`: `max-w-5xl` (64rem) con relleno lateral de 1.25rem, 1.5rem desde sm y 2rem desde lg. La marca es solo el nombre: sin iconos, insignias ni adornos de temporada al lado. Cabecera fija de 4rem; los saltos de ancla compensan `4rem + 16px`. Columna de lectura de 38rem para prosa y documentos.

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

### Listados de la portada
Los proyectos van sin caja: filete de 1 px arriba (2 px de tinta en el destacado) y acciones como enlaces, no como botones. El único botón azul de la portada es el del hero. Las certificaciones fijadas van primeras, sin etiqueta ni borde propio. El formulario de contacto no lleva marco.

### Enlaces
Texto corrido: azul, subrayado de 1 px con offset 0.25em; hover más profundo y subrayado de 2 px. Navegación y filas: sin subrayado hasta pasar el ratón.

### Cabecera y pie
Cabecera fija de 4rem, fondo `bg`, borde inferior de 1 px, navegación en fuente del sistema. Pie en bloque de tinta (igual en claro y en oscuro): cuatro columnas de enlaces en `on-ink`, una línea con el nombre y «Volver arriba», y el nombre gigante en Archivo condensada de lado a lado, con «Edu» en `accent-on-ink`. Las letras suben una vez al llegar.

### Prose
Columna de 38rem, Archivo 1.0625rem con interlineado 1.7. Cada `h2` abre con regla de 1 px y 1.25rem de aire (1.5rem, 600); `h3` a 600. Citas con borde izquierdo de tinta, tablas con regla de tinta arriba y hover de fila `bg-soft`. Código en mono.

### Motion
- Tokens `--motion-*` en `tokens.css`; las reglas comunes viven en `motion.css`.
- Solo se animan `transform`, `opacity` y `clip-path`; los colores, solo al pasar el ratón o al enfocar. Excepción: la altura en acordeones (detalle de las filas y preguntas frecuentes).
- Duraciones: pulsar 140 ms, estado 160 ms, interfaz 220 ms, cambio de página 200 ms. Nada de interfaz pasa de 300 ms.
- Apariciones de 450 ms y una sola vez. Excepciones: el retrato del hero (escala, 900 ms) y las barras de la Fig. 1 (700 ms).
- El nombre y el retrato del hero nunca arrancan ocultos: cuentan para el LCP.
- En pantallas táctiles, lo pulsable responde al tocar (escala o fondo `bg-soft`).
- Sin parallax ni nada ligado al scroll, salvo la barra de progreso de lectura.
- Todo desplazamiento va dentro de `prefers-reduced-motion: no-preference`. Con `reduce`, animaciones y transiciones bajan a 0.001 ms y se apaga el desplazamiento suave.

## Panel de administración

`/admin` lo usa una sola persona, a diario y a menudo desde el móvil. Comparte con la web la estética plana de «Informe» y cambia lo que un panel necesita: texto de 15 px, más densidad y el azul en las acciones. El CSS sale de `worker/admin/styles.ts`, no de `src/styles/`. Para añadir una pantalla, copia la estructura de una que ya exista.

### Estructura
- Lateral fijo de 232 px con Hoy, Mensajes (y cuántos hay sin leer), Web, Apps (con la lista de apps y su estado) y, abajo, Ajustes. El contenido no pasa de 1412 px, con sus 48 px de margen incluidos.
- A 960 px los márgenes bajan a 24 px y los bloques `.cols` pasan a una columna; Mensajes y Estado aguantan las suyas hasta 860 px. Por debajo de 860 px desaparece el lateral y aparece una barra inferior de 60 px con las mismas cinco secciones.
- Auditoría cuelga de Ajustes y Certificaciones cuelga de Web: dentro de ellas se marca la sección madre.
- Toda página empieza igual: miga si es una subpágina, `h1` de 30 px (25 en móvil), una línea de subtítulo y las acciones a la derecha.
- Hoy responde a dos preguntas, y en este orden: qué está pendiente y cómo está cada cosa. La limpieza diaria y las apps solo salen en Pendiente cuando algo va mal; en Estado están siempre.

### Tema y color
- Los tokens están en `PANEL_TOKENS`, con los mismos nombres en claro y en oscuro. `styles.test.ts` calcula el contraste de cada par: 4.5:1 en texto, 3:1 en bordes de control y foco.
- El tema se guarda en una cookie y el servidor pinta `<html data-theme>`, así no hay parpadeo al cargar. Sin elección guardada manda el sistema.
- `--line` separa y `--ctl` delimita controles. No son intercambiables: el primero no llega a 3:1.
- Verde (`--ok`), ámbar (`--warn`) y rojo (`--danger`) son solo para estados. El color nunca va solo, siempre lo acompaña el texto.

### Componentes
- **Botones:** 38 px (44 en móvil). El principal va en azul, el secundario con borde y el peligroso con contorno rojo que se rellena al pasar. Lo que no se puede deshacer va en su propia zona, separado del resto.
- **Filas** (`.rows`): la forma normal de listar. Una regla de 1 px entre filas, sin tarjetas.
- **Tablas:** para datos que se comparan por columnas. En móvil cada fila se apila con el nombre de su columna.
- **Pestañas y filtros:** son enlaces con su propia URL, así que se pueden guardar y funcionan con «Atrás». La activa lleva un subrayado azul de 2 px.
- **Estado de una app:** activa (verde), callada (ámbar) o sin estrenar (círculo hueco), con la palabra al lado.
- **Avisos:** correcto, atención y error. Una frase que dice qué ha pasado y, si toca, qué hacer.
- **Vacíos:** borde discontinuo y una frase que explica por qué no hay nada.
- **Clave de una app:** se enseña una sola vez, al crearla o regenerarla.

### Reglas
**Sin JavaScript funciona todo.** Los formularios y enlaces son HTML normal. El script solo añade la paleta (`Ctrl+K`), los atajos y pequeñas comodidades.

**Los atajos de una tecla se pueden apagar** en Ajustes (WCAG 2.1.4).

**Un fallo se dice.** En Hoy, si una consulta falla, ese bloque enseña un aviso y el resto sigue. No pinta un cero, que significa otra cosa. Las demás pantallas todavía dan un error completo; lo nuevo debería seguir a Hoy.

**CSP cerrada.** Nada de `style=`, `<style>` ni scripts en el HTML.

**Foco azul de 2 px** con separación de 2 px (1 px en los campos; por dentro en las pestañas y la lista de mensajes). En la web pública es de tinta y de 3 px.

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
