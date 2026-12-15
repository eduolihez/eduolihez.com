# 00 · Fuentes del grafo (7-dic-2026)

## Search Console (sc-domain:eduolihez.com, 8-sep → 7-dic, 90 días)
Datos crudos: `datos/gsc-queries-90d.json` (213 consultas). Solo lectura por MCP.

| Consulta | Impr. | Clics | Pos. | Lectura |
|---|---|---|---|---|
| cambios de active directory | 140 | 0 | 18,1 | tema fuerte, página 2 |
| **eduardo olivares** | **87** | 1 | **7,0** | marca: debería ser 1 |
| phishing resistant mfa | 68 | 0 | 18,5 | sin versión EN (hasta hoy) |
| xdr vs siem (+ siem vs xdr, edr vs siem, siem vs edr, siem xdr) | ~190 | 0 | 17-31 | sin versión EN (hasta hoy) |
| ai soc analyst | 60 | 0 | 57,3 | existe post EN; poca autoridad |
| ciberseguridad para pymes barcelona | 16 | 0 | 10,6 | local, borde de página 1 |
| seguridad digital para empresas badalona | 14 | 0 | 5,7 | local Badalona sin página propia (hasta hoy) |
| firewall badalona | 6 | 0 | 17,5 | local |
| analista soc / que es un analista soc | 11-14 | 0 | 3-16 | rol |

Páginas: portada 230 impr. (pos 5,9); `/analista-soc-barcelona/` 8 impr. (pos 51,6); el inglés solo rinde en KQL (551 impr.).

## Inventario del sitio
- 32 posts en ES, 32 en CA, **5 en EN** (hasta hoy). Página SOC de 376 palabras.
- JSON-LD `Person` completo (alternateName, sameAs, homeLocation Badalona, hasCredential). Problemas: `alumniOf` repetido (arreglado hoy) y `worksFor: Dagram` (se queda: decisión del plan).
- `llms.txt` y `llms-blog.txt` completos; la cabecera no decía Badalona ni los alias (arreglado hoy).

## Cómo sale hoy en buscadores (WebSearch, sin SERP real: posiciones NO verificadas)
- Por el nombre compiten homónimos sin relación con ciberseguridad: Lalo Olivares (Los Simpson), Edward Olivares (MLB), Edgar Olivares (fútbol) y perfiles de LinkedIn de otros Eduardo Olivares.
- El LinkedIn de Edu (es.linkedin.com/in/eduolihez) sí aparece y enlaza la web.
- «ciberseguridad Badalona»: directorios, PDFs de ACCIÓ/Generalitat, INCIBE. Casi sin contenido local útil → hueco real.
- «ciberseguridad Barcelona»: eventos (Barcelona Cybersecurity Congress), organismos, portales de empleo. Difícil para una web personal; se trabaja por cola larga y local.

## Datos verificados para el post de Badalona
INCIBE 017 (8-23 h, gratis, WhatsApp 900 116 117, Telegram @INCIBE017), Agència de Ciberseguretat 900 112 444, Mossos (cualquier comisaría 24 h; denuncia web solo comercios; comisaría virtual de ciberestafas anunciada en 2026), AEPD 72 h (art. 33 RGPD), PSD2 y reembolso sin doble factor. Fuentes enlazadas en el propio post.
