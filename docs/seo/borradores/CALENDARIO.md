# Calendario de publicación (2 posts por semana)

Estado a 7-dic-2026. Publicar = pasar el borrador al snapshot con `publicar.mjs` (ver abajo), `npm test`, `npm run build`, commit y push (los hace Edu). La fecha `published_at` es la del día real de publicación.

## Ya en el repo, sin commit
01 SIEM · 02 falsos positivos · 03 MITRE ATT&CK · 05 correo sospechoso · 06 cuenta M365 comprometida

## Bloqueados hasta verificar
| # | Qué falta |
|---|---|
| 25 | Leer el texto del Reglamento (UE) 2026/1744 en el DOUE |
| 22 | Mirar Congreso/BOE el día de publicar (NIS2) |
| 45 | Reabrir la página de ESU el día de publicar |

## Orden propuesto
| Semana | Posts |
|---|---|
| 8-dic | **41** Patch Tuesday (rellenar el día 8 con datos del MSRC) · **42** Estafas de Navidad |
| 14-dic | **23** Brecha AEPD · **15** Passkeys en M365 |
| 21-dic | **46** Mis datos salen en una filtración · **36** AI SOC analyst |
| 28-dic | **43** Ciberseguridad 2026 en 10 puntos (con fuentes) · **35** Home lab con Wazuh (probado) |
| 4-ene | **44** Tendencias 2027 · **31** Cómo preparar la SC-200 |
| Después | P2 por orden: 04, 07, 08, 09, 16, 17, 18, 19, 20, 24, 27, 28, 29, y luego P3 |

## Antes de cada publicación
1. Quitar o resolver los `TODO` del borrador.
2. Texto por `humanizer-es`.
3. Cada dato normativo o de fechas, contrastado el mismo día.
4. EN y CA cuando el post sea P1 (hay que añadir el par en `src/lib/postTranslations.ts`).

## Comando
```
node <ruta>/publicar.mjs . docs/seo/borradores/NN-*.md
```
El script está en el scratchpad de la sesión; si se pierde, copiarlo a `scripts/` del repo.
