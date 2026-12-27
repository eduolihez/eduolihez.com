# Borradores sin publicar

Estado a 27-dic-2026. El resto de borradores de esta carpeta ya está publicado.

| # | Borrador | Qué falta |
|---|---|---|
| 41 | Patch Tuesday de diciembre | El día 8 ya pasó. Mejor saltarlo y preparar el de enero |
| 47 | CVE crítica de la semana | Plantilla: se rellena cuando haya una |
| 49 | Informe anual de INCIBE / CCN-CERT | Plantilla: se rellena cuando salga |
| 50 | Brecha famosa del mes | Plantilla: una por mes |

## Antes de publicar

1. Quitar o resolver los `TODO` del borrador.
2. Pasar el texto por `humanizer-es`.
3. Contrastar el mismo día cada dato normativo o de fechas.
4. Versión EN y CA, con el par en `src/lib/postTranslations.ts`.

Publicar es añadir el artículo al snapshot (ver `docs/CONTENIDO.md`). `published_at` es siempre el día real.
