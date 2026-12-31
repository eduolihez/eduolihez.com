# Despliegue

La web es un Worker de Cloudflare con assets estáticos. Astro genera `dist/`, y el Worker (`worker/index.ts`) sirve esos ficheros y atiende un solo endpoint, `POST /api/contact`. Ya no hay PHP, MySQL ni hosting compartido.

## Cómo funciona

| Pieza | Dónde |
|---|---|
| Páginas, blog, proyectos, certificaciones | `dist/` (build de Astro desde el repo) |
| Cabeceras de seguridad y caché | `public/_headers` |
| Redirecciones | `public/_redirects` (los 410 de badaveu y mesbadalona están en `worker/index.ts`) |
| Formulario de contacto | `worker/contact.ts`: valida, comprueba Turnstile y envía el aviso por Email Routing |
| Configuración | `wrangler.jsonc` |

El contenido (artículos, proyectos, certificaciones, ajustes) vive en el repo. Ver `CONTENIDO.md`.

## Variables y secretos del Worker

Se configuran en el panel de Cloudflare (Workers > eduolihez-web > Settings > Variables and secrets). Ninguno va en el repo.

| Nombre | Tipo | Para qué |
|---|---|---|
| `TURNSTILE_SECRET` | Secreto | Clave secreta de Turnstile. Sin ella el formulario responde 500 y el cliente usa Formspree |
| `CROWD_PEPPER` | Secreto | Se mezcla en el hash de la IP de quien aporta al crowd bypass de NoWait. Sin él, `/api/crowd/*` responde 503. Si cambia, los votos anteriores dejan de reconocerse como de la misma conexión |
| `CONTACT_TO` | Variable | Buzón que recibe los avisos. Tiene que estar verificado en Email Routing |

`CONTACT_FROM` (`web@eduolihez.com`) y el resto de variables ya están en `wrangler.jsonc`.

## Desplegar

Con Workers Builds conectado al repo, cada push a `master` compila y publica:

- Build command: `npm ci && npm run build`
- Deploy command: `npx wrangler deploy`

A mano: `npm run cf:deploy` (necesita `wrangler login`).

### Migraciones de D1

El despliegue no aplica las migraciones de `migrations/`. Si un cambio trae alguna, se aplica a mano **antes** de fusionar en `master`:

```
npx wrangler d1 migrations apply eduolihez-admin --remote
```

Al revés, el código nuevo se publica sin sus tablas: esas rutas fallan y la purga diaria avisa por correo.

## Probar en local

```
npm run build
npm run cf:dev        # http://localhost:8787
npm test
```

## DNS y correo

- El dominio `eduolihez.com` se sirve desde el Worker (Custom Domain). `www` y los subdominios sueltos los resuelven las Redirect Rules de la zona (ver `CLOUDFLARE.md`).
- El correo entrante usa Email Routing: cada dirección reenvía al buzón personal. No hay buzones propios.

## Ajustes de la zona que no están en el repo

- **Speed Brain: apagado** desde el 31-12-2026 (Speed > Settings > Content Optimization). Hacía que Chrome precargara páginas, pero Cloudflare rechaza esas precargas en las rutas con Worker y responde 503. Los visitantes no veían el fallo, aunque sí se sumaba a los errores de `/admin/web`. El ajuste vale para toda la zona: si se vuelve a encender, reaparecerán.
- Para comprobarlo: `curl -sI -H "Sec-Purpose: prefetch" https://eduolihez.com/` debe dar 200.
- La tabla de errores 5xx de `/admin/web` cuenta toda la zona, subdominios incluidos. Un error ahí no siempre viene del Worker.

## Volver atrás

Cada versión del Worker queda guardada en Cloudflare (Deployments > Rollback). Para volver al hosting de CDMON habría que recuperar el origen anterior (A `185.66.41.241`, MX `mail.eduolihez.com` prioridad 10); el hosting caducó el 2026-11-25 y no se renueva.
