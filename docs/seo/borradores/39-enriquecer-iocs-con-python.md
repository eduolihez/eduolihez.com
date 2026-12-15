---
slug: enriquecer-iocs-con-apis-publicas-en-python
title: "Enriquecer IOCs con APIs públicas en Python (sin datos de clientes)"
category: Automatización
tags: [python, ioc, threat-intel, automatizacion, soc]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: enriquecer ioc python
---

Enriquecer un indicador es añadirle contexto: de qué país es una IP, si un dominio es nuevo, si un hash es conocido. Hacerlo a mano para veinte indicadores es perder una hora.

## Diseño del script
1. **Entrada**: una lista de IP, dominios o hashes (solo indicadores, nada de logs con datos personales).
2. **Consultas** a servicios públicos de reputación con su API, respetando sus límites de uso y condiciones.
3. **Salida**: una tabla CSV o Markdown lista para pegar en el ticket.

## Buenas prácticas
- **Claves de API en variables de entorno**, nunca en el código ([secretos en repositorios](/blog/post/secretos-en-repositorios-como-se-filtran-y-como-evitarlo/)).
- **Caché local** para no repetir consultas ni gastar cuota.
- **Control de errores y de límites**: un 429 no debería romper el script entero.
- Revisa los términos: algunos servicios comparten lo que subes. Nunca subas ficheros con información interna.

## Siguiente paso
Integrarlo en el informe semanal ([como hice aquí](/blog/post/automatizar-el-informe-semanal-del-soc-con-python/)) o en un SOAR si el volumen crece.

<!-- TODO: añadir el código probado (en repositorio propio) y las condiciones de uso de cada API citada. -->
