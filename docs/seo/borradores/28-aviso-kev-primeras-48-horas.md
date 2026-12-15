---
slug: aviso-del-catalogo-kev-de-cisa-que-hacer-en-48-horas
title: "Un aviso del catálogo KEV de CISA: qué hacer en las primeras 48 horas"
category: Vulnerabilidades
tags: [cisa-kev, vulnerabilidades, parches, respuesta, blue-team]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: cisa kev qué hacer
---

El catálogo KEV (Known Exploited Vulnerabilities) de CISA lista vulnerabilidades que ya se están explotando. Si una afecta a algo tuyo, no es un parche más. Yo lo vigilo de forma automática: [así lo monté sin servidor](/blog/post/vigilar-el-catalogo-kev-de-cisa-sin-servidor/).

## Horas 0-4: ¿me afecta?
- Busca el producto y la versión en tu inventario.
- ¿Está expuesto a Internet? Eso cambia la urgencia.
- Lee el aviso del fabricante: a veces hace falta una configuración concreta.

## Horas 4-24: mitigar
- **Parchea** si hay parche y puedes.
- Si no, aplica la **mitigación** del fabricante, restringe el acceso o apaga el servicio expuesto.
- Avisa a quien tenga que aprobar un corte.

## Horas 24-48: comprobar que no llegaste tarde
- Busca indicios de explotación previa en los logs (el aviso suele traer indicadores).
- Si hay rastro, pasa a modo incidente.
- Documenta qué hiciste y cuándo.

## Por qué no esperar al ciclo mensual
Porque en estas, el atacante ya tiene el exploit. Cómo encaja con el resto de prioridades: [priorizar CVEs](/blog/post/priorizar-cves-sin-fiarse-solo-del-cvss/).
