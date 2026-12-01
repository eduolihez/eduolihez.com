# Editar el contenido

Todo el contenido vive en el repo. Para cambiar algo: editas ficheros, `npm run build` y push.

## Artículos del blog

Cada idioma tiene su lista y un fichero HTML por artículo:

```
src/data/snapshot/posts.es.json              lista (título, slug, resumen, etiquetas, fecha...)
src/data/snapshot/posts.en.json
src/data/snapshot/posts.ca.json
src/data/snapshot/content/<lang>/<slug>.html cuerpo del artículo
src/data/snapshot/updated_at.json            fecha de modificación por "<lang>/<slug>"
```

Para publicar un artículo nuevo:

1. Añade su entrada a `posts.<lang>.json` con un `id` nuevo y `published_at` en hora de Madrid (`YYYY-MM-DD HH:MM:SS`).
2. Crea `content/<lang>/<slug>.html` con el cuerpo. Usa `<h2>` para las secciones: el build les pone el `id` para el índice.
3. Añade `"<lang>/<slug>": "<fecha>"` en `updated_at.json`.
4. Si tiene versión catalana, enlázala en `src/lib/postTranslations.ts`.

La portada del artículo, el RSS, `sitemap-posts.xml` y `llms-blog.txt` se generan solos.

## Proyectos, certificaciones y ajustes

```
public/data/projects.<lang>.json
public/data/certifications.json
public/data/settings.<lang>.json     open_to_work, contact_enabled, anuncio de la cabecera
```

Los PDF de certificaciones están en `public/certificaciones/`.

## Formulario de contacto

`worker/contact.ts`. El interruptor de apagado es la variable `CONTACT_ENABLED` del Worker (`0` lo desactiva).
