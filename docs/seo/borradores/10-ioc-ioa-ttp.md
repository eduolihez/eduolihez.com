---
slug: ioc-ioa-y-ttp-que-es-cada-cosa
title: "IOC, IOA y TTP: qué es cada cosa y cuál usar al cazar"
category: Blue Team & SOC
tags: [ioc, ioa, ttp, threat-intel, deteccion]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: ioc vs ioa
---

Son tres formas de describir un ataque, de la más concreta a la más general.

| | Qué es | Ejemplo | Cuánto dura |
|---|---|---|---|
| **IOC** (indicador de compromiso) | Un rastro concreto | Un hash, una IP, un dominio | Poco: el atacante lo cambia en minutos |
| **IOA** (indicador de ataque) | Un comportamiento en curso | Un Word que lanza PowerShell y descarga algo | Más: cambiar de técnica cuesta |
| **TTP** (tácticas, técnicas y procedimientos) | El modo de operar de un grupo | Accede por phishing, persiste con tareas programadas | Mucho: es su forma de trabajar |

## Cuándo usar cada uno
- **IOC**: para responder rápido a algo conocido (bloquear, buscar si ya estuvo aquí).
- **IOA**: para detecciones que aguantan aunque cambie el hash.
- **TTP**: para decidir qué detecciones construir. Se describen con MITRE ATT&CK (enlazar al post #3 cuando esté publicado).

## Mi regla
Un IOC te ayuda con el ataque de hoy. Un buen IOA te ayuda con el de mañana. Si solo tienes listas de IOC, vas siempre detrás del atacante.

Para vigilar fuentes públicas de vulnerabilidades explotadas sin montar infraestructura: [el catálogo KEV de CISA](/blog/post/vigilar-el-catalogo-kev-de-cisa-sin-servidor/).
