# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/),
y el versionado usa cuatro números (`MAJOR.MINOR.PATCH.MICRO`).

## [Unreleased]

### Added (crowd bypass de NoWait)

- `/api/crowd/query`, `/contribute` y `/report`: servicio propio para la extensión NoWait. Un destino solo
  se sirve cuando coinciden tres conexiones distintas, la IP se guarda como hash con sal secreta y todo se
  borra a los 90 días. Necesita el secreto `CROWD_PEPPER` y las migraciones 0005 y 0006.
- La ficha de NoWait explica qué datos salen del navegador y cuánto se guardan.

### Added (panel)

- `/admin/web` empieza por «Resultados»: veces que se ha abierto el CV (total y por idioma) y mensajes
  recibidos en 7 o 30 días, con el periodo anterior al lado. El recuento del CV arranca con este cambio.
- Visitas de personas por día, países y una tabla de qué web lleva a qué página, aparte del tráfico
  de la zona, que incluye bots.
- Errores 5xx por día y código en `/admin/web`, para distinguir un fallo de la web de uno de Cloudflare.
- La política de privacidad cuenta que se apuntan el idioma y la fecha de cada apertura del CV.

### Fixed (panel)

- Web Analytics en `/admin/web` ya no cuenta Chrome sin ventana, el navegador de `scripts/smoke.mjs`:
  abre 8 páginas tras cada despliegue y salían como visitas. La prueba, además, ya no carga la analítica.
- Un origen mal escrito en una app (con ruta, sin `https://` o con la lista demasiado larga) ya no se
  descarta en silencio: el panel avisa de cuál es y no guarda nada.
- En Certificaciones, «Fijar» y «Quitar» conservan el orden que tengas escrito sin guardar.
- Si falla la base de datos, `/admin` muestra una página propia («No se ha podido cargar») sin
  detalles internos. Si era un guardado, pide comprobarlo antes de repetirlo.
- En el buzón, el asunto puede ocupar dos líneas y el nombre se queda en una.
- Si el alta de una app falla, el formulario conserva lo que habías escrito.
- Si la sesión caduca al guardar, volver a entrar ya no acaba en una página 404.
- El aviso de Certificaciones cuenta también el orden guardado.

### Changed (Cloudflare)

- Speed Brain apagado en la zona: sus precargas daban 503 en las rutas con Worker y salían como
  errores en el panel. Detalle en `docs/DESPLIEGUE.md`.

### Fixed (accesibilidad)

- El botón de cerrar el CV tiene nombre para los lectores de pantalla en los tres idiomas. Antes
  leían la clave interna `projects.close`.
- En las maquetas de Zeora, cada campo del formulario está unido a su etiqueta y los títulos ya no
  se saltan niveles. El aspecto es el mismo.

### Security

- Al sacar texto plano de los artículos, las etiquetas y los `<script>` se quitan hasta que no queda
  ninguno. Responde a los avisos de CodeQL; el resultado publicado no cambia.

### Changed (desarrollo)

- `npm run typecheck` comprueba los tipos y corre en cada PR. El proyecto pasa de 45 errores a cero.

### Fixed (telemetría)

- `POST /api/events` responde `400 unsafe_integer` si el `payload` lleva un entero mayor que
  9007199254740991. Antes lo guardaba redondeado sin avisar. Los ID largos se envían como texto.

### Changed (panel)

- Apps (antes Proyectos): cada app tiene su ficha en pestañas (Actividad, Mensajes, Eventos y Ajustes),
  con una línea de estado, la actividad por tipo y los datos de cada evento en una línea.
- La clave de una app nueva o regenerada se enseña una sola vez, con un ejemplo `curl` para probarla.
- La portada de `/admin` pasa a ser Hoy: mensajes sin leer, apps que llevan más de 7 días sin enviar
  nada y estado del formulario y de cada app. Ya no espera a Cloudflare.
- El tráfico se ve en `/admin/web`, con Certificaciones como pestaña. Si Cloudflare falla o tarda más
  de 4 segundos, sale un aviso y el resto de la página funciona.
- Las horas del panel, los filtros por fecha y los gráficos de cada app van en hora de Madrid. Los
  días de Cloudflare y los CSV siguen en UTC.

### Added (nombre)

- Al pasar el ratón por el nombre (título, cabecera y pie), la letra que queda debajo se parte en
  dos. No se activa en pantallas táctiles ni con el movimiento reducido del sistema.

### Changed (experiencia)

- Los dos puestos de Dagram se muestran en una sola entrada, uno sobre otro, en la portada y en
  `/llms.txt`.

### Added (blog)

- Reglamento de IA para pymes y resumen de ciberseguridad de 2026, en los tres idiomas.
- NIS2 en España actualizado a 27 de diciembre de 2026.

### Fixed

- **Blog:** la fecha de publicación de cada artículo es la del día en que entró en el
  repositorio; las traducciones de los anteriores a diciembre comparten la del original.
- **Imágenes OG y portadas:** usan Archivo e IBM Plex Mono incluidas en el repo, no las fuentes
  de la máquina que compila.
- **Dependabot:** ya no intenta actualizar `/e2e`, que no existe.
- **Contacto:** si falla Turnstile (o su clave), el Worker responde 500 en vez de 403 y el
  formulario usa Formspree; antes el mensaje se perdía. La verificación tiene un plazo de 6 s.
- **`/api/events`:** el límite por IP va antes de cualquier consulta a D1, también en el preflight.
- **Blog:** la entradilla no se repite con el primer párrafo ni sale cortada a media frase.

### Added

- Aviso por correo si falla la limpieza diaria de D1, y prueba en navegador de la web publicada
  tras cada despliegue (`scripts/smoke.mjs`).

### Removed

- **Toda la decoración de temporada**: los iconos junto al nombre con su «?» y su panel, la
  nieve, los cohetes y los dibujos que caían por la pantalla, y `?deco=`. Cada página carga
  bastante menos JavaScript.
- La etiqueta «Fijada» y el borde azul de las certificaciones, y la pista de uso del banner de
  habilidades.

### Security

- Dependencias de compilación al día: `semver` 7.8.6 y, mediante `overrides` bajo `svgo`,
  `css-select` 7, `css-what` 8.1 y `domutils` 4.1.2. `npm audit` queda en 0 avisos. El
  `overrides` se puede quitar cuando `svgo` publique una versión que ya los pida.

### Changed

- **Experiencia** en 3-5 logros de una línea. El texto completo sigue en el JSON-LD y `/llms.txt`.
- 88 reglas de CSS sin uso fuera, y comentarios y docs sin restos del backend antiguo.
- **Pie nuevo:** bloque en tinta con los enlaces ordenados en columnas y el nombre gigante de lado
  a lado, que sube al llegar abajo.
- **Móvil:** bastante menos scroll en la portada y en los casos (certificaciones en filas,
  filtros en una línea que se desliza, proyectos plegados tras «Ver más»), enlaces más fáciles
  de tocar y precarga del retrato. El escritorio no cambia.
- **Portada más limpia.** Proyectos sin caja y con enlaces en lugar de botones, 8
  certificaciones a la vista en vez de 12 y formulario sin marco. «Pausar animaciones» pasa de
  la cabecera al pie (en móvil sigue también en el menú).
- **Movimiento en toda la web**, sin librerías (`src/styles/motion.css` y scripts propios).
  Fundido entre páginas con la cabecera fija, el título de un post viaja de la lista al
  artículo y el tema cambia en círculo desde el botón. El hero entra escalonado y las
  secciones aparecen una vez al hacer scroll. Transiciones en enlaces, botones, preguntas
  frecuentes, menú, filtros y ventana del CV. El menú marca la sección activa y los artículos
  llevan una línea de progreso de lectura. Con «menos movimiento» no se desplaza nada, y sin
  JavaScript o al imprimir se ve todo. En móvil, lo pulsable responde al tocar, y «Pausar
  animaciones» para también la banda de habilidades y el arbolito.

- **Logo y favicons nuevos: monograma «EO»** con la estética de la web (tinta #0d0d0d, papel,
  radio 0 y un filete de acento azul). `npm run icons` genera `favicon.svg`, `favicon.ico`
  (16/32/48), `favicon-32.png`, los iconos 192/512/180 y la portada OG desde un único SVG con
  `@resvg/resvg-js`. El panel `/admin` usa la versión invertida en papel (`favicon-admin.svg`,
  incrustada como `data:` por la CSP). El manifest pasa a fondo y tema blancos, como `theme-color`.
- **Panel: banderas en lugar de códigos sueltos.** La tabla «Países» dibuja la bandera como SVG en
  línea (`worker/admin/flags.ts`, ~50 países; el resto, casilla gris). Sin emoji ni `<img>`.

- **Hero fotográfico y paleta neutra.** La portada abre con el retrato en blanco y negro a
  sangre y el nombre enorme en Archivo condensada, en tinta. Paleta: papel #ffffff / tinta
  #0d0d0d, grises neutros (#f2f2f2, #d4d4d4, #555555) y un solo acento azul #1631e0 en
  claro (8.24:1) y #8fa2ff en oscuro y sobre tinta (7.83:1); sustituye al papel cálido y al
  #0027ff. El azul queda para el botón principal, las cifras clave, los enlaces y el foco.
- **Filas de casos y certificaciones** sin relleno azul: al pasar o enfocar, fondo gris muy
  claro y título subrayado en tinta. Se mantienen la apertura del detalle, `:target` y el
  modo táctil.
- **Email de contacto** en tinta con subrayado azul fino; nombre de la empresa y «Actual» de
  experiencia en tinta clara; etiquetas del blog en gris; papel de la foto en oscuro #dcdcdc.

- **CSP.** Se permite `https://static.cloudflareinsights.com` en `script-src` y
  `https://cloudflareinsights.com` en `connect-src` para el beacon de analítica de
  Cloudflare (Web Analytics); el resto de la política no cambia.

- **Rebranding «Informe».** La identidad pasa de «Expediente» a «Informe»: papel cálido
  en claro y tinta cálida en oscuro, un solo acento azul (#0027FF en claro, #8FA2FF en oscuro), Archivo (variable, condensada en titulares) para el texto,
  IBM Plex Mono para los datos y la fuente del sistema para la interfaz, esquinas rectas
  y sin sombras. Tema claro u oscuro automático con interruptor manual.
- **Casos en lugar de la tabla de pruebas.** Se retira la «tabla periódica» (celdas,
  símbolos de dos letras, códigos E-nn y familias de color). El modelo `cases` de
  `src/config.ts` la sustituye, con rutas `/casos/`, `/en/cases/` y `/ca/casos/`; las
  URLs antiguas de evidencias redirigen con 301. Se mantiene la regla de que toda
  afirmación lleva su fuente enlazada.
- **Portada** con cifras, «Lo último» y «Para empezar» del blog y casos destacados.
- **Panel `/admin`:** paleta de comandos (Ctrl+K), atajos de teclado, tema persistente,
  filtros por clic y exportación a CSV del buzón.
- **CSP** admite el beacon de Cloudflare Web Analytics (sigue desactivado hasta poner el
  token).
- **Documentación** reescrita para el stack real (Astro, Worker de Cloudflare y D1): READMEs
  en tres idiomas, PRODUCT, DESIGN, TESTING, CONTRIBUTING y TODOS. Se retiran las
  referencias a PHP, MySQL y CDMON, salvo como historia.
- Se quitan las claves de traducción de la tabla (`evt.*`, `hero.table.hint`,
  `hero.evidence.copied`, `hero.title`) y se elimina la cifra de meses de la subida a
  Analista de Ciberseguridad en el texto de experiencia.

### Added

- **Política de privacidad** en `/privacy/`, `/en/privacy/` y
  `/ca/privacitat/`. El texto vive en `src/data/privacy.ts` (una sola fuente
  para los tres idiomas) y se enlaza desde el pie, el aviso de cookies, el
  sitemap y `llms.txt`.
- **Espacios en el panel admin.** El panel trabaja por espacio: `Global`
  (por defecto) o una app registrada. Hay un selector de espacio en la
  cabecera y el menú lateral cambia según el espacio activo. El espacio se
  elige con `?space=<slug>`; `?app=<slug>` sigue funcionando como alias. La
  sesión recuerda el espacio solo si la página visitada pertenece a él.
  `analytics.php` e `index.php` filtran por el espacio activo, e `index.php`
  en Global pasa a ser el "Resumen global".
- **Tema claro/oscuro** con interruptor en el panel (`assets/theme.js`). La
  preferencia se guarda en `localStorage`; sin preferencia guardada se usa
  `prefers-color-scheme`.
- **`partials/spaces.php` y `partials/icons.php`**: lógica de espacios e
  iconos sin dependencias de `auth.php`, `http.php` ni `db.php`, para poder
  testearlas.
- **Tests**: `SpacesTest` (PHPUnit) y `scripts/php-test.sh` para correr la
  suite PHP en local sin Composer.
- **Menú de eduolihez.com** con "Resumen" (su dashboard) y "Mensajes" (con
  insignia de no leídos), antes inalcanzables desde su menú. El selector de
  espacio lleva ahora a `index.php?space=site`.
- **Favicon del panel** (`assets/favicon.svg`): se acabó el 404 de
  `/favicon.ico` en cada carga.
- **Suite E2E con Playwright** (`e2e/`, 97 pruebas) contra el panel real con
  MariaDB: login, espacios, todas las páginas en claro/oscuro y a 375 px,
  tema, cajón móvil, CSP y altas/bajas de proyectos, posts y usuarios de
  PhishLab. Tres guardas de seguridad: se niega a correr contra un host que no
  sea `127.0.0.1`/`localhost`; un `globalSetup` lee `server/config.php` y
  aborta si la base de datos del servidor no termina en `_test` o su host no
  es local; y la semilla aborta si su base de datos no termina en `_test`.
- **CI en GitHub** (`.github/workflows/admin.yml`): PHPUnit, E2E con MariaDB y
  el test del empaquetado. No son checks obligatorios (el obligatorio sigue
  siendo "Vitest").
- **`NoSecretsTest` y `AdminCspTest`** (PHPUnit): fallan si vuelve al repo una
  clave `apiKey` de 64 hex, si se versiona `telemetry.config.json` o
  `server/config.php`, si aparece un `<style>`/manejador `on*=` en línea en el
  panel o si la CSP pierde `style-src-elem 'self'`.
- **Empaquetado repetible** (`scripts/pack-admin.sh`): genera desde git (nunca
  del disco) el paquete de `server/` con la estructura de `public_html/`,
  completo o solo los cambios entre dos versiones, con `MANIFEST.txt` (SHA-256)
  y `ELIMINAR.txt`. Excluye `config.php`, `config.example.php`, `tests/` y
  `admin/setup.php`, y aborta si detecta una clave o una clave privada.
- **Releases con el panel listo para subir**: cada push a `master` ya crea una
  Release; ahora lleva además `eduolihez.com-admin-<tag>.zip` (todo `server/`)
  y `eduolihez.com-admin-cambios-<tag>.zip` (solo lo que cambió desde la versión
  anterior).

### Changed

- **Contraste AA** del texto atenuado (`--faint`, y `--muted`/`--cyan` donde
  hacía falta) en claro y oscuro.
- **`.faint` y `.muted`** tienen por fin regla CSS: se usaban unas 100 veces
  en las páginas pero se pintaban como texto normal.
- **Estados vacíos y títulos coherentes** ("Aún no hay …"; "Analítica" con
  tilde como el menú).
- **CSP del panel**: `style-src-elem 'self'` y `style-src-attr 'unsafe-inline'`
  (más el `style-src` de siempre como respaldo para navegadores antiguos). Los
  navegadores actuales ya bloquean un `<style>` inyectado; los `style=""`
  siguen permitidos porque varios son valores dinámicos (anchos de barras). Los
  `<style>` de `login.php`, `setup.php` y el aviso de migración pasan a
  `assets/auth.css`.
- El dashboard de eduolihez.com ya no sale sin ítem activo en el menú.

- El CSS del panel sale de `partials/layout.php` a `assets/admin.css`, con
  versión por `filemtime` para la caché.
- Las páginas del panel usan un `page_header` común y unas utilidades de
  CSS en lugar de estilos en línea.
- El script en línea del cajón móvil pasa a `assets/admin.js` (requisito de
  la CSP).
- `analytics.php` sin parámetros ahora hereda el espacio de la sesión (antes
  mostraba todas las apps).
- `?app=<slug>` con un slug desconocido ya no muestra un dashboard vacío: se
  usa el espacio de la sesión si la página lo admite y, si no, el espacio de
  origen de la página (Global en `index.php` y `analytics.php`).
- `index.php` ignora el espacio recordado en la sesión y abre siempre Global
  salvo que `?space=`/`?app=` sea explícito (así el enlace de la marca y el
  aterrizaje tras el login son Global).

### Fixed

- La autogeneración del slug en `post-edit.php` no funcionaba: era un
  `<script>` en línea y la CSP del panel (`script-src 'self'`) lo bloqueaba.
  Pasa a `assets/post-edit.js`; el campo lleva `data-slug-auto` solo al crear.
- **Borrar o duplicar un artículo no pedía confirmación** (`posts.php`): el
  `onsubmit="return confirm(…)"` en línea lo bloqueaba la CSP y el formulario
  se enviaba igual. Pasa a `data-confirm`, como el resto del panel.
- **"Cambiar contraseña" en PhishLab → Usuarios no hacía nada**: era un
  `onclick` en línea bloqueado por la CSP. Pasa a `data-toggle-hidden`
  (también los `onclick="this.select()"` de `apps.php` e `integrations.php`).
- **Desbordamiento horizontal a 375 px** en `analytics.php`, `index.php`
  (espacio eduolihez.com), `post-edit.php` y `settings.php`.

### Security

- **Redirección abierta en el login de PhishLab** (`lab-app/login.php`): el
  parámetro `next` solo rechazaba las rutas que empezaban por `//`, pero un
  navegador lee `/\evil.com` como `//evil.com`. Tras iniciar sesión se podía
  mandar al usuario a otro dominio. Ahora `lab_safe_next()`
  (`server/lab/next.php`) rechaza la barra invertida, los caracteres de
  control, el espacio y las rutas de más de 1024 caracteres. Probado con el
  login real: `/destino.php` se respeta y `/\evil.com`, `//evil.com`, un
  tabulador y una URL absoluta acaban en `index.php`. Para subir:
  `server/lab/next.php` (nuevo), `server/lab/auth.php` y `lab-app/login.php`
  (este último sale del build de `dist/`).
- Dos alertas de Semgrep eran falsos positivos y se descartan en GitHub con su
  motivo, que también queda en un comentario del código: el hash bcrypt falso
  de `server/lab/auth.php` (sirve para igualar el tiempo de respuesta entre
  usuario existente e inexistente) y el `next` ya validado y escapado del
  formulario de login. No se usa `nosemgrep`: GitHub no auto-descarta los
  resultados suprimidos de Semgrep y los seguía contando como alertas nuevas.
- `public/projects/phishlab/assets/telemetry.config.json` dejó de
  versionarse: contenía la clave de ingesta de PhishLab en claro. Queda solo
  en local/FTP (se copia desde `telemetry.config.example.json`) y está en
  `.gitignore`. **La clave sigue en el historial de git**: hay que rotarla
  desde `admin.eduolihez.com` → Apps → phishlab y poner la nueva en el
  archivo local. Al hacer merge, git borrará la copia local del archivo en el
  checkout principal: guárdala antes si la necesitas para subir por FTP.
- `analytics.php`: si el espacio es una app que no se resuelve en `apps`
  (fila borrada, tabla ausente o consulta fallida), avisa y no pinta datos;
  antes mostraba los de todas las apps bajo el nombre de esa.
- Los fallos tolerados del layout (tabla `apps`, contadores del menú) y la
  búsqueda de app en `analytics.php` se registran en el log del servidor con
  `error_log`, sin mostrar el mensaje al usuario.
- `scripts/php-test.sh` fija PHPUnit 10.5.66 por versión y SHA-256 y no
  ejecuta un phar que no coincida.

### Deployment / Despliegue

- Lo más cómodo es el zip `eduolihez.com-admin-cambios-<tag>.zip` de la
  Release (o `bash scripts/pack-admin.sh --mode changes --from <tag-anterior>`):
  trae solo lo que cambió, con la estructura de `public_html/`. Solo es
  correcto si el hosting está exactamente en el tag anterior (el
  versionado automático crea un tag por push): si te saltaste versiones, usa
  el zip completo o `--mode changes --from <tag desplegado>`.
- Los paquetes del panel nunca incluyen `setup.php`; una instalación **nueva**
  lo necesita para crear el primer usuario: sube `server/admin/setup.php`
  desde la carpeta `server` de `eduolihez.com-<tag>.zip` y bórralo después.
- Archivos nuevos en `server/admin/`: `assets/admin.css`, `assets/theme.js`,
  `assets/post-edit.js`, `assets/auth.css`, `assets/favicon.svg`,
  `partials/spaces.php` y `partials/icons.php`. Modificados: `auth.php`,
  `partials/layout.php`, `assets/admin.js`, `login.php` y las páginas del
  panel.
- **`setup.php` no se sube nunca** (se borra del hosting tras crear el primer
  usuario): el paquete lo excluye. Tampoco `config.php`.
- La CSP del panel cambia en `auth.php`: sube `auth.php` y `assets/auth.css`
  juntos, porque `login.php` ya no lleva `<style>` en línea.
- No hay migración de base de datos.
- Verificado antes de publicar: `php -l`, PHPUnit, y la suite Playwright
  contra el panel real con MariaDB (páginas, formularios, tema, móvil y CSP).
  No se ha probado contra la base de datos de producción ni contra el
  Cloudflare Worker que reescribe las rutas de `admin.eduolihez.com`.

## [1.9.0.0] - 2026-09-08

### Added

- **Selector de proyectos como nueva puerta de entrada a `/admin`**
  (Delivery 3 de `docs/designs/admin-dashboard.md`; Delivery 1-2 —
  `apps`/`app_events`, `analytics.php` app-scoped, reskin claro completo —
  ya estaban en producción). `index.php` sin `?app=` muestra una tarjeta
  por proyecto registrado (visitas de 7 días, dispositivo y navegador
  top); elegir un proyecto con contenido propio abre su dashboard
  completo, uno sin contenido propio va directo a `analytics.php` en vez
  de duplicar esa vista con un dashboard vacío.
- **`apps.has_content`** (columna nueva): qué apps muestran
  Proyectos/Certificaciones/Blog/Mensajes en el menú lateral —
  eduolihez.com sí, la app recién registrada **nowait** (sitio estático
  en `public/projects/nowait/`, sin CMS) no. Editable desde
  `app-edit.php`; visible en el listado de `apps.php`.
- **`server/admin/integrations.php`**: panel de control de la integración
  GitHub Stats (las 3 tarjetas SVG del README de perfil) — estado del
  token, última consulta a GitHub, botón de refrescar caché, vista previa
  en vivo, y formulario para usuario/TTL de caché/repos excluidos/**CSS
  personalizado** de las tarjetas. Sus ajustes se mueven de `config.php`
  (solo editable por FTP) a la tabla `settings` (claves
  `github_stats_*`), con `config.php` como *fallback* automático mientras
  no se guarde nada desde el panel.

### Fixed

- **`server/api/visit.php` nunca escribía `app_id` en visitas nuevas** —
  solo el *backfill* histórico de Delivery 1 lo había puesto; llevaba 4
  días con el filtro `analytics.php?app=` silenciosamente sin tráfico
  nuevo de ninguna app, sin ningún error visible. `nowait` además no
  llamaba a `/api/visit.php` en absoluto (sin tracking propio) — ambos se
  corrigen en este commit.
- **La navegación del panel no conservaba `?app=` al cambiar de página**:
  cada clic del menú volvía silenciosamente a la vista "todas las apps".

## [1.8.0.0] - 2026-09-08

### Added

- **Tarjetas SVG animadas de GitHub para el README de perfil**
  (`server/api/github-stats.php`, `github-langs.php`, `github-streak.php`).
  Sustituyen la dependencia de `github-readme-stats.vercel.app`, que caía
  con 503 recurrentes (ver `eduolihez/eduolihez@1b6c10c`) y por eso se había
  quitado del README. Ahora la disponibilidad depende solo de este hosting.
  - `server/lib/github.php`: fetch vía GraphQL + cache en la tabla
    `settings` (TTL configurable, `github.cache_ttl_minutes`). Los commits
    totales se calculan sumando años naturales completos por alias GraphQL
    en una sola petición, en vez de sumar la ventana móvil de 365 días del
    query principal más los años naturales (eso habría contado dos veces
    los meses que caen en ambos rangos).
  - Los repos listados en `github.exclude_from_languages` no cuentan para
    la tarjeta de lenguajes: `northgate-browser` (fork manual de
    Firefox/Mullvad, sin usar el botón Fork de GitHub) trae ~1 GB de
    C++/JS/HTML/C que tapaba Python por completo — confirmado contra la
    cuenta real antes de este commit (32% de Python tras excluirlo, vs.
    prácticamente 0% sin excluirlo).
  - Sin nota de "rank" tipo letra (S/A+/A/B...): con los números reales de
    la cuenta (362 commits, 29 PRs, 6 estrellas) esa fórmula, calibrada
    para mantenedores de proyectos OSS muy activos, daba una "C" que no
    refleja nada del trabajo real de un perfil centrado en seguridad. Se
    sustituye por el % de días activos en los últimos 12 meses (un dato
    propio, no comparativo).
  - `server/lib/svg_card.php`: marco visual compartido (tema oscuro) y
    animaciones vía CSS/SMIL (sin JavaScript, por eso funcionan dentro de
    un `<img src="...svg">` de un README).
  - Nueva sección `github` en `config.example.php` (token, username,
    cache_ttl_minutes, exclude_from_languages).
  - Validado end-to-end contra la API real de GitHub (curl) antes de este
    commit: sin errores GraphQL, cifras de lenguajes/racha verificadas a
    mano. Sin ejecutar en PHP (no había intérprete disponible en la máquina
    de desarrollo) ni el guardado en `settings` (sin acceso a la base de
    datos desde ahí) — pendiente de verificar tras el despliegue en CDMON.

## [1.7.2.0] - 2026-09-06

### Changed

- **Panel unificado en un solo tema claro, barra lateral incluida.** Desde
  la Entrega 2 (1.7.0.0), solo el contenido de cada página llevaba el tema
  claro tipo Linear/Vercel — la barra lateral y la topbar se quedaban
  oscuras a propósito, como "chrome" fijo de navegación. Pedido expreso:
  esa mezcla se leía como un descuido, no como una decisión. Los tokens de
  `:root` en `server/admin/partials/layout.php` pasan a ser los del tema
  claro directamente (antes solo los redefinía el bloque `.subdash` para
  el contenido), y cada componente que tenía un color de dark-theme escrito
  a mano (`rgba(255,255,255,…)` para hover, `rgba(74,222,128,…)` atado al
  verde antiguo, fondos de formulario en `rgba(10,14,20,…)`…) pasa a usar
  variables — incluida una separación real entre el acento de marca
  (índigo) y los colores semánticos (verde para "activo"/éxito, ámbar para
  aviso, rojo para peligro), que antes coincidían por casualidad con el
  verde de acento del tema oscuro.
- El bloque `.subdash` (creado en la Entrega 2 para acotar el tema nuevo
  solo al contenido) queda retirado por completo — ya redundante una vez
  que el tema base es el mismo en todo el panel — y los `<div
  class="subdash">` que envolvían el contenido de cada página se quitan
  del HTML (14 archivos) al quedarse sin ningún estilo asociado.

## [1.7.1.0] - 2026-09-06

### Fixed

- **Botones "ghost"/"danger" del panel invisibles bajo el tema claro
  (`.subdash`, ver 1.7.0.0).** `.subdash .btn` fija un fondo solido para el
  boton primario, y las variantes `.ghost`/`.danger` no lo reseteaban a
  transparente — se veian como cajas negras solidas, con el texto (oscuro o
  rojo sobre negro) practicamente ilegible en unas y perfectamente ilegible
  en otras. Afectaba a botones "Editar", "Duplicar", acciones en bloque de
  `messages.php`, exportar CSV, etc. en **todas** las paginas re-skinadas.
- **Enlaces sueltos dentro de `.subdash` heredaban el verde del tema oscuro**
  (regla global `a { color: var(--accent) }`) en vez del indigo del re-skin
  — desentonaba en enlaces como "Seguridad" (`settings.php`) o los titulos
  de "Frescura de contenido" (`index.php`).
- **Titulos de `posts.php` casi invisibles**: un `style="color:var(--text)"`
  a mano usaba el texto casi blanco del tema oscuro sobre el fondo ahora
  claro. Quitado — hereda el color correcto del enlace.

### Added

- **Categoria del blog** (`posts.category`, columna nueva): las etiquetas
  libres (`tags`) daban ~40 botones de filtro con solo 13 articulos —
  inservible como navegacion. `category` es un valor unico de una lista fija
  de 5 (`POST_CATEGORIES` en `server/lib/post.php`): Blue Team & SOC,
  Automatización, IA aplicada a seguridad, Herramientas y proyectos, Carrera
  y trayectoria. `tags` no se toca — sigue existiendo para SEO (`keywords`
  de Schema.org) y como metadato visible en la tarjeta/articulo. Selector
  nuevo en `server/admin/post-edit.php`; los 13 articulos existentes ya
  vienen categorizados en `database/schema.sql`.

## [1.7.0.0] - 2026-09-06

Multi-project dashboard (`admin.eduolihez.com`) e ingesta de telemetría
(`api.eduolihez.com`), diseñado con `/office-hours` + `/plan-eng-review`
(ver `docs/designs/admin-dashboard.md`). Entrega 1 (funcional) + Entrega 2
(re-skin visual del resto de `/admin`).

### Added

- **Registro de apps** (`apps` + `app_events` en `database/schema.sql`,
  `server/admin/apps.php` + `app-edit.php`): cada proyecto (eduolihez.com,
  y los que vengan después) tiene su propia fila, clave de API (hasheada
  con SHA-256, solo se enseña una vez al generarla/rotarla) y lista de
  orígenes permitidos.
- **`server/api/events.php`**: endpoint de ingesta (`POST /events.php`) para
  que otros proyectos manden telemetría — auth por clave de API, validación
  de Origin como defensa en profundidad, deduplicación por `event_id`,
  rate-limit por IP y por clave, purga probabilística a 400 días.
- **`admin.eduolihez.com`**: selector de apps en la barra lateral del panel
  y `server/admin/analytics.php` filtrable por `?app=<slug>`, para que cada
  app vea sus propios datos. El enrutado real vive en un Worker de
  Cloudflare (ver `CLOUDFLARE.md` §5) — CDMON no soporta subdominios sin
  darlos de alta en su propio panel, así que el Worker reescribe la
  petición en el borde hacia la ruta que ya funciona en producción.
- **Re-skin visual** (Entrega 2): tema claro, minimal, tipo Linear/Vercel,
  deliberadamente distinto del portfolio público y del panel oscuro
  original. Extraído a un bloque `.subdash` compartido en
  `server/admin/partials/layout.php` para que cada página de `/admin` lo
  reutilice sin duplicar CSS. La barra lateral y la topbar se quedan
  oscuras a propósito (continuidad de navegación). Aplicado a todas las
  páginas del panel; `login.php` y `setup.php` (documentos aislados)
  llevan su propia versión del mismo tema.

### Fixed

- Dos sitios pintaban texto sobre un fondo del color equivocado bajo el
  tema claro (`style="background:var(--bg)"` en el mensaje citado de
  `messages.php`, y `var(--soft)` en miniaturas de `certifications.php` /
  `posts.php` / `post-edit.php`) — reemplazados por las clases `.card.inset`
  y `.soft-box`, que sí reaccionan al re-skin por página.

## [1.6.0.7] - 2026-09-04

Auditoría SEO completa (10 agentes en paralelo: técnico, contenido, schema,
sitemap, rendimiento, visual, GEO, Google APIs, backlinks, SXO) y arreglo de
todos los hallazgos accionables desde el propio repositorio.

### Fixed

- **Blog (`/blog/`) renderizado en build-time en vez de client-side.** Causaba
  CLS crítico (0.374 móvil / 0.762 escritorio) y era invisible para
  rastreadores sin JavaScript (GPTBot, ClaudeBot, PerplexityBot). Ahora usa el
  mismo patrón que `BlogPreview.astro`: `fetchAllPostSummaries()` en build-time
  (`src/pages/blog/index.astro`), con el filtro por etiqueta ya no reconstruye
  las tarjetas, solo muestra/oculta las que ya están en el HTML
  (`initStaticBlogFilters()` en `src/scripts/blog.ts`).
- **Imágenes de portada del blog sin `width`/`height`.** Añadido
  `width="1200" height="630"` + `aspect-ratio` explícito (misma proporción que
  genera `src/lib/cover.ts`), eliminando el resto del CLS y el recorte de
  texto en las miniaturas.
- **Proyectos y certificaciones invisibles sin JavaScript.** `<Projects />` y
  `<Certifications />` ahora traen un primer pintado real en build-time
  (`src/lib/projects.ts`, `src/lib/certifications.ts`, con reintento y fallo
  suave vía `src/lib/buildFetch.ts`) que el script cliente sustituye al
  cargar, igual que ya hacía el blog.
- **Blog EN/CA oculto hasta que haya contenido real.** El enlace "Blog" ya no
  aparece en cabecera/pie para EN/CA (`Header.astro`, `Footer.astro`), y
  `/en/blog/` + `/ca/blog/` redirigen a la home de su idioma
  (`server/.htaccess`) en vez de mostrar un listado vacío.
- **Dos subdominios de proyectos retirados devolvían 521** desde julio
  (`mesbadalona.eduolihez.com`, `passwdcentinel.eduolihez.com`) — uno de ellos
  la página más clicada del dominio, ya desindexada por Google. Arreglado con
  dos Redirect Rules 301 en Cloudflare (ver `CLOUDFLARE.md`).
- **Fechas de experiencia laboral no eran ISO 8601** en el JSON-LD
  (`OrganizationRole.startDate`/`endDate`). Añadidos `startDateISO`/
  `endDateISO` reales en `src/data/experience.ts`, usados en `Seo.astro`.
- **CV**: el modal de "en actualización" ahora también ofrece contacto directo
  por email, no solo LinkedIn (`Hero.astro`, `src/i18n/ui.ts`).
- **Cabecera se rompía en tablet (768px)**: el selector de idioma podía
  desaparecer por falta de margen. El punto de corte a navegación móvil sube
  de `md` (768px) a `lg` (1024px) (`Header.astro`).
- **Contraste de color insuficiente** en texto terciario (footer, fechas):
  `--color-text-faint` de `#78849a` a `#8e99ad` (`src/styles/global.css`).
- **Selector de idioma sin nombre accesible claro** para lectores de
  pantalla: el `aria-label` ("Idioma") no incluía el texto visible ("ES") —
  ahora sí (`Header.astro`).

### Changed

- `sitemap.xml` ya no emite `priority`/`changefreq` (Google los ignora desde
  hace años) y calcula `lastmod` desde el último commit real que tocó los
  archivos de cada página (`gitLastMod()` en `src/pages/sitemap.xml.ts`), en
  vez de la fecha del build en cada URL.
- `/blog/` ya no comparte grupo de hreflang con `/en/blog/`/`/ca/blog/` en el
  sitemap (esas rutas ahora redirigen, no sirven contenido equivalente).
- CSS del sitio (~12KB) ahora se inserta inline en el HTML
  (`inlineStylesheets: 'always'` en `astro.config.mjs`) en vez de servirse
  como `<link>` externo que bloqueaba el primer render.
- El HTML estático envía `charset=utf-8` en la cabecera HTTP, no solo en el
  `<meta>` (`server/.htaccess`).

### Removed

- Sitemap HTTP obsoleto (`http://eduolihez.com/sitemap.xml`, sin enviar desde
  noviembre de 2025) eliminado de Search Console.

## [1.6.0.0] - 2026-09-01

### Added

- Nueva entrada en Experiencia: el rol actual (SOC / Cybersecurity Analyst en
  Dagram) ya describía "automatización de informes en Python" sin enlazarlo a
  nada. Se añade un campo `link` opcional en `Experience`
  (`src/data/experience.ts` + `src/components/Experience.astro`) y se usa
  para apuntar al repositorio público recién publicado del generador de
  informes ([vision-one-crem-report-generator](https://github.com/eduolihez/vision-one-crem-report-generator)).
- `database/schema.sql`: migración idempotente (mismo patrón que las
  ampliaciones ya existentes de `projects`/`certifications`) que añade el
  proyecto **CREM Report Generator**, enlaza el post ya publicado
  *"Automatizar el informe semanal del SOC con Python"* al repositorio, y
  suma 4 artículos nuevos al blog: priorización de CVEs (NVD/KEV/EPSS),
  checklist de hardening de FortiGate, un post de carrera (soporte → SOC) y
  checklist de hardening de Active Directory. Como el blog y los proyectos
  viven en MySQL y no en el build, este archivo no se aplica solo: hay que
  reimportarlo por phpMyAdmin contra la base de datos de producción para que
  el contenido nuevo aparezca en la web.

## [1.5.0.0] - 2026-08-25

### Security

- Cerrado un fallo real en la validación de URLs de los formularios de
  `/admin` (logo/imagen/repo/demo/tienda/credencial) y en el equivalente del
  frontend público (`safeUrl()`): un valor como `/\evil.example/x` empezaba
  por `/` y pasaba el check, pero los navegadores tratan `\` como `/` al
  interpretar una URL con esquema http(s) — compatibilidad heredada de
  Internet Explorer, parte del propio estándar WHATWG URL — así que se
  resolvía como `//evil.example/x`: un dominio externo, no una ruta interna.
  Una segunda ronda de revisión encontró una variante del mismo problema con
  tabuladores/saltos de línea incrustados en la URL (`/\t/evil.example/x`),
  que el navegador también reduce a `//evil.example/x` aunque el texto no
  contenga `\` ni `//` de forma literal. Corregido en los dos sitios, con
  tests que fijan el comportamiento para ambas variantes.
- El modo "reemplazar todo" de la copia de seguridad (`/admin/backup.php`)
  exige ahora escribir `BORRAR` en un campo de confirmación además de subir
  el archivo — antes, un envío accidental del formulario ya bastaba para
  vaciar y reimportar toda la base de datos.
- La regla de esquema de URL (antes copiada tres veces, una por formulario)
  vive ahora en un único sitio (`server/lib/validate.php`), para que futuras
  correcciones no se apliquen a un formulario sí y a otro no.

### Added

- Primera suite de tests de PHP del proyecto (PHPUnit), cubriendo la
  limpieza de texto del blog para IA (`llms-blog.php`) y la validación de
  URLs de `/admin` — ver `TESTING.md`. Instalación e infraestructura
  separadas de los tests de TypeScript (`npm test`), sin CI todavía: hay que
  correr `composer install && composer test` una vez en una máquina con PHP
  8.1+ para confirmar que la suite pasa de verdad (se escribió sin intérprete
  de PHP a mano en esta sesión).
- Cobertura de tests ampliada en Proyectos y Certificaciones: apertura/cierre
  de modal, los 5 filtros por categoría, drill-down de emisor con migas de
  pan, y paginación ("cargar más").

### Fixed

- `fetchWithRetry()` (usado por Blog, Proyectos y Certificaciones al cargar
  datos) podía reintentar más veces de las configuradas si el fallo persistía
  en todos los intentos, por un `.catch()` duplicado en la cadena de
  reintentos.
- El listener de tecla Escape para cerrar el modal de Proyectos se
  acumulaba en `document` cada vez que la página se recargaba vía
  transición de cliente de Astro, en vez de reemplazarse.

### Changed

- `safeUrl()`, `fetchWithRetry()` y el helper de estado de carga —antes
  triplicados en `blog.ts`, `projects.ts` y `certifications.ts`— viven ahora
  en un único módulo compartido (`src/scripts/shared.ts`).
- `server/admin/analytics.php`: el patrón `max(array_column($rows, 'c'))`,
  repetido 13 veces, se consolidó en un helper (`max_count()`).

## [1.4.0.0] - 2026-08-25

### Added

- Blue Team Hub (el conjunto de herramientas gratuitas para analistas SOC en
  `eduolihez.github.io`) aparece ahora como proyecto en el portfolio
  (`/projects/`) y en el resumen para IAs (`llms.txt`), con enlace externo
  claramente señalizado.
- Zéora se une a los proyectos destacados de la portada (el carrusel que se
  sirve desde la base de datos), donde antes no aparecía.
- Cabecera `Content-Security-Policy: frame-ancestors 'none'` en todas las
  páginas HTML, y `X-XSS-Protection: 0` explícito — refuerzo de las cabeceras
  de seguridad del sitio.
- 9 certificaciones de Fortinet nuevas (Credly), cada una con su enlace de
  verificación.

### Fixed

- El badge de PromptMaster estaba marcado como "Open Source" en todo el
  sitio (portfolio, pie de página, base de datos) cuando en realidad es de
  código privado — corregido en todas partes.
- Certificación de Python: emisor correcto (Certiport, no OpenBootcamp) y
  nombre oficial ("IT Specialist - Python").
- Reordenada la categoría de varias certificaciones (los dos cursos de
  Google/Santander y la de la Federació Catalana de Vela pasan a "Otros";
  la de LinkedIn/Microsoft se unifica bajo "LinkedIn").
- Restaurados 5 proyectos (Dewi App, BinCat, NorthGate Browser, Password
  Sentinel, PromptMaster) que habían desaparecido de la portada tras un
  vaciado accidental de la base de datos durante una actualización de
  esquema; el propio archivo de esquema (`database/schema.sql`) queda
  además más seguro frente a reimportaciones futuras.

## [1.3.0.0] - 2026-08-24

### Added

- La analítica propia del panel (`/admin/analytics.php`) ahora mide
  comportamiento, no solo tráfico: tasa de rebote, duración media en
  pantalla y profundidad de scroll alcanzada, además de qué páginas abren y
  cierran cada visita (entrada / salida).
- Atribución de campañas: si un enlace de entrada trae `utm_source`,
  `utm_medium` o `utm_campaign`, el panel los agrupa en una tabla nueva
  ("Atribución UTM").
- Dos desgloses técnicos nuevos: idioma declarado por el navegador (para ver
  si hay demanda de un idioma que la web aún no ofrece) y tamaño de
  pantalla por rango.
- La exportación CSV incluye ahora todos estos campos nuevos.

### Changed

- El hash de IP con el que se cuentan visitantes únicos ahora incorpora
  también el user-agent, para distinguir mejor visitantes que comparten IP
  (oficina, wifi doméstica, CGNAT) sin guardar ningún dato nuevo.
- La nota de privacidad de `/sobre-esta-web/` y del propio panel explica el
  nuevo identificador de sesión: vive solo en `sessionStorage` mientras la
  pestaña está abierta, nunca es persistente ni se cruza entre visitas —
  sigue sin hacer falta banner de cookies.

## [1.2.0.0] - 2026-08-24

### Added

- El panel de administrador muestra muchos más datos de un vistazo: entradas
  de blog (antes ausentes del panel), canales de tráfico y dispositivos de
  los últimos 30 días, tendencia de visitantes únicos, mensajes destacados y
  archivados con su tendencia semanal, y qué tan reciente es cada tipo de
  contenido (último proyecto, certificación y entrada de blog tocados).
- Cada tarjeta de tráfico del panel incluye ahora un mini-gráfico de
  tendencia.
- Acceso rápido para crear una nueva entrada de blog desde el panel.

### Changed

- "Salud del sistema" pasa de tabla a una rejilla de casillas con indicador
  de color, más fácil de leer de un vistazo; ahora incluye también los
  intentos de acceso fallidos (7 y 30 días).
- "Actividad reciente" pasa de tabla a línea de tiempo con color según el
  tipo de acción.
- El menú lateral del panel se reorganiza en grupos (Contenido, Actividad,
  Sistema) con indicadores de recuento junto a cada sección.

### Fixed

- Las nuevas casillas de accesos fallidos ya no muestran "todo en orden"
  cuando la consulta a la base de datos falla; ahora distinguen "0
  incidentes" de "no se pudo comprobar", para no ocultar un ataque de fuerza
  bruta real detrás de un fallo transitorio de BD.

## [1.1.4.0] - 2026-08-23

### Fixed

- Las 4 puntuaciones de rendimiento en "Cómo está construida esta web"
  (antes fijas en 100) muestran ahora una medición real contra producción,
  cada una con su color según el umbral que usa el propio Lighthouse.

## [1.1.3.0] - 2026-08-23

### Added

- El aviso de "cargando" en Blog, Proyectos y Certificaciones ahora tiene
  voz propia (`>_ cargando...`) en vez de un spinner genérico.
- La página "Cómo está construida esta web" presenta cada control como una
  lista verificada, no como texto corrido.

### Fixed

- El aviso de reintento en el Blog se quedaba mostrando el error mientras
  reintentaba, sin indicar que algo estaba pasando (mismo fallo ya corregido
  antes en Proyectos).
- Los círculos de métricas de rendimiento ya no llevan un borde grueso ni
  un resplandor de color, para ir en línea con el resto del sitio.

## [1.1.2.0] - 2026-08-23

### Fixed

- Las secciones con animación de aparición al hacer scroll ya no se quedan
  invisibles para quien tiene activado "menos movimiento" en su sistema.
- Los enlaces de contacto (email, LinkedIn, GitHub, vCard) usan el mismo
  estilo de icono que el resto del sitio.

## [1.1.1.0] - 2026-08-23

### Added

- Enlace directo al repositorio de código en la cabecera (y en el menú
  móvil), junto al selector de idioma.

## [1.1.0.0] - 2026-08-23

### Added

- Sitemap y feed de texto plano dedicados a los artículos del blog, para que
  buscadores y asistentes de IA que no ejecutan JavaScript puedan indexar y
  citar el contenido.
- Botón de reintento con aviso de carga unificado en Blog, Proyectos y
  Certificaciones cuando falla la petición al servidor.
- Enlace "saltar al contenido" y textos de navegación del pie traducidos en
  los tres idiomas (antes solo existían en español).

### Para colaboradores

- Suite de tests automatizados (Vitest) para el frontend en `src/`, con
  verificación de build en cada push/PR (`npm test`, ver `TESTING.md`).

### Changed

- Corregidos los acentos y la ortografía en todo el contenido en español y
  catalán (inicio, experiencia, habilidades, proyectos, certificaciones,
  contacto, FAQ, pie de página).
- Enlaces del pie de página corregidos: desde la versión en inglés o catalán
  volvían a la portada en español en vez de mantener el idioma.
- Contacto, insignias de proyecto y páginas de error unificados bajo un
  mismo sistema de color.
- Páginas de error (400/403/404/410/500) rediseñadas con una estética de
  terminal/sistema en inglés, consistente entre sí.
- `robots.txt` bloquea explícitamente `/admin/` y `/api/` a buscadores y
  rastreadores de IA, y anuncia los nuevos recursos del blog.
- Las fuentes se precargan para evitar el parpadeo de texto; el panel de
  administración sirve sus propias fuentes en vez de depender de Google
  Fonts.
- Contraste de texto secundario (fechas, empresas, pie de página) elevado
  para cumplir el mínimo de accesibilidad WCAG AA.

### Fixed

- El bloqueo por intentos fallidos de inicio de sesión podía saltarse
  falsificando la cabecera de IP; ahora también se cuenta por usuario.
- El panel de administración mostraba sin escapar el nombre de usuario en
  el avatar.
- Si faltaba la clave de cifrado de IPs, el sistema caía en silencio a un
  valor por defecto adivinable; ahora falla de forma explícita.
- El archivo pensado para que la IA lea los artículos del blog se estaba
  bloqueando por error junto con el resto de páginas técnicas.
- El aviso de reintento en Proyectos se quedaba mostrando el error mientras
  reintentaba, sin indicar que algo estaba pasando.
