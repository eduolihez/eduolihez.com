# Cola de publicación (1-2 por semana)

Regla: cada pieza sale el día que se publica (sin fechas atrás), pasa `humanizer`/`humanizer-es`, solo hechos comprobables y sin Dagram. Las traducciones son fieles al original.

## Traducciones EN (cierran los huecos del grafo)
| Semana | Post ES de origen | Slug EN propuesto | Por qué ahora |
|---|---|---|---|
| 14-dic | ransomware-que-hacer-en-las-primeras-24-horas | ransomware-first-24-hours-what-to-do | prioridad A; lo enlaza el post de Badalona EN |
| 14-dic | certificaciones-para-empezar-como-analista-soc | soc-analyst-certifications-which-are-worth-it | GSC: «soc analyst certifications», «soc 1 certification in spain» |
| 21-dic | hardening-fortigate-antes-de-dar-un-despliegue-por-bueno | fortigate-hardening-before-calling-a-deployment-done | GSC: «fortigate hardening» |
| 21-dic | triaje-de-alertas-en-un-soc-en-que-orden-mirar | soc-alert-triage-what-order-to-look-in | completa el clúster SOC en inglés |
| 28-dic | spf-dkim-dmarc-de-p-none-a-p-reject | spf-dkim-dmarc-from-p-none-to-p-reject | GSC ES «dmarc none», «p=none» |
| 28-dic | business-email-compromise-senales-en-microsoft-365 | business-email-compromise-signs-in-microsoft-365 | clúster correo |
| 4-ene | errores-de-configuracion-cloud-mas-comunes | most-common-cloud-misconfigurations | GSC ES 38+29 impr. |
| 4-ene | acceso-condicional-microsoft-365-politicas-base | conditional-access-microsoft-365-baseline-policies | clúster IAM |
| 11-ene | minimo-privilegio-en-microsoft-entra-id | least-privilege-in-microsoft-entra-id | clúster IAM |
| 11-ene | de-soporte-tecnico-a-soc-lo-que-cambio-no-fue-el-puesto | from-help-desk-to-soc-what-changed-was-not-the-job | «how to become a soc analyst» |
| después | nis2, auditar permisos M365, joiner-mover-leaver, secretos, cves/cvss, kev, informe con Python, clasificadores, hackathon | — | resto del grafo |

## Posts originales (ES + CA, y EN si encaja)
| Semana | Tema | Términos del grafo | Datos a verificar antes |
|---|---|---|---|
| 17-dic | Analista SOC L1 vs L2: qué hace cada nivel | soc l1 vs l2 diferencias, analista soc l1/l2 | ninguno externo (definiciones + experiencia propia real) |
| 24-dic | Cómo detectar un correo de phishing antes de hacer clic | cómo detectar un correo de phishing | ejemplos reales sin datos de clientes |
| 8-ene | Consultas KQL para threat hunting: ejemplos comentados | consultas kql ejemplos, kql queries for threat hunting | tablas y columnas en Microsoft Learn |
| 15-ene | Cómo empezar en ciberseguridad sin experiencia en Barcelona | cómo empezar en ciberseguridad sin experiencia | oferta FP ASIX/ASIR en Cataluña, certificaciones de entrada |

Cómo publicar una pieza: content `src/data/snapshot/content/<lang>/<slug>.html`, fila en `posts.<lang>.json` (id nuevo, `published_at` del día), par en `src/lib/postTranslations.ts`, `npm test`, `npm run build`, deploy.
