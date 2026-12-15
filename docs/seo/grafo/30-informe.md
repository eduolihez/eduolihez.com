# 30 · Informe del grafo SEO/GEO (7-dic-2026)

## Qué hay
- **Grafo**: 300 términos (50 N1 · 100 N2 · 150 N3), ES 141 · CA 68 · EN 91, 65 con dato real de GSC y el resto marcado como inferido. Sin Dagram. Ficheros: `grafo.json`, `grafo.md`, `grafo.html` (abre con doble clic; filtro por idioma; al pulsar un término resalta su rama). Se regenera con `python docs/seo/grafo/build_grafo.py && python docs/seo/grafo/grafo_html.py`.
- **Estudio**: `00-fuentes.md` (GSC 90 días, inventario y SERP). **Mapa**: `10-mapa.md`. **Cola**: `cola/README.md`. **Tareas de Edu**: `20-fuera-de-la-web.md`.

## Publicado (master da0557c, Worker 8e0246e7, curl 200 en las 17 URLs tocadas)
| Cambio | Para qué términos |
|---|---|
| Post nuevo «Ciberataque o ciberestafa en Badalona: a quién llamar y qué hacer» en ES/CA/EN, con FAQ y fuentes oficiales | ciberseguridad badalona, ciberataque badalona qué hacer, incibe 017, ciberatac badalona, what to do after a cyberattack spain |
| 5 traducciones EN: XDR/SIEM/EDR, MFA resistente a phishing, qué hace un analista SOC, he hecho clic en un phishing, pymes Barcelona | xdr vs siem (~190 impr. ES), phishing resistant mfa (68), what does a soc analyst do, clicked phishing, small business barcelona |
| Página SOC (3 idiomas): secciones «L1 y L2 en un SOC» y «Badalona, Barcelona o en remoto», FAQ de empresas de Badalona (sin vender servicios), más artículos enlazados (y lista EN, que estaba vacía) | analista soc badalona/barcelona, soc l1 vs l2, soc analyst barcelona |
| `llms.txt`: vive en Badalona, alias Edu Olivares / eduolihez, guía de Badalona en el índice | entidad para las IA |
| JSON-LD: `alumniOf` sin el colegio repetido | entidad |
| Titles y descripciones a medida (`seo-overrides.ts`) para lo nuevo que no cabía en el SERP | CTR |

Barrera pasada: 1130 tests, build de 116 páginas, revisión del diff (reviewer) y auditoría SEO/GEO (seo-geo). La auditoría detectó que el 900 112 444 de la Agència de Ciberseguretat **no figura** en su web para ciudadanos (lo había dado por bueno el primer investigador): se quitó de todo antes de publicar. Las frases legales (AEPD 72 h con su excepción, PSD2 según la guía de la Agència, APDCAT solo sector público) se ajustaron a las fuentes.

## Qué esperar
- «eduardo olivares» (pos. 7): lo que más lo mueve está fuera de la web (LinkedIn, GitHub, Bing): ver `20-fuera-de-la-web.md`. En la web ya está todo lo que suma (H1, title, Person con alias y sameAs).
- Badalona: hasta hoy no había ninguna página que respondiera a búsquedas de Badalona; ahora hay una guía útil en 3 idiomas. Google tarda de días a semanas en indexarla: pide indexación en GSC.
- Inglés: de 5 a 11 posts. Las consultas EN con impresiones (xdr vs siem, phishing resistant mfa) tienen ya su página.

## Pendiente
- Cola de 1-2 piezas por semana desde el 14-dic (`cola/README.md`): 19 traducciones EN y 4 posts originales.
- No hecho por decisión: quitar `worksFor: Dagram` (el plan deja lo existente), `homeLocation.geo` (es el centro del municipio, no una dirección) y recortar `knowsAbout` (preexistente).
- Revisar en GSC dentro de 4 semanas: posición de «eduardo olivares», impresiones de «badalona» y de las páginas EN nuevas.
