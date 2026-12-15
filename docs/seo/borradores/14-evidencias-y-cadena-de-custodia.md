---
slug: evidencias-y-cadena-de-custodia-en-un-incidente
title: Evidencias y cadena de custodia en un incidente (para no forenses)
category: Blue Team & SOC
tags: [respuesta-a-incidentes, forense, evidencias, pymes]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: cadena de custodia incidente
---

Si un incidente puede acabar en denuncia, en un seguro o en un juicio, lo que guardes en las primeras horas importa. No hace falta ser forense para no estropearlo.

## Lo básico
- **No apagues el equipo** sin pensarlo: la memoria se pierde. Desconéctalo de la red.
- **No "limpies"** antes de guardar: borrar el malware también borra la prueba.
- **Anota todo**: quién tocó qué, cuándo y por qué. Esa lista es la cadena de custodia.

## Qué guardar
- Logs del firewall, del correo y de inicio de sesión del periodo afectado, exportados cuanto antes (se sobrescriben).
- Correos originales con cabeceras, no reenvíos.
- Capturas con fecha y hora.
- Si se hace copia de un disco, su **hash** para demostrar que no ha cambiado.

## Cuándo llamar a profesionales
Ransomware, sospecha de robo de datos o si vas a denunciar. Mientras llegan, sigue [las primeras 24 horas](/blog/post/ransomware-que-hacer-en-las-primeras-24-horas/). Contactos útiles en [a quién llamar](/blog/post/ciberataque-o-ciberestafa-en-badalona-a-quien-llamar-y-que-hacer/).

<!-- TODO: revisar con fuente oficial (INCIBE) las recomendaciones de preservación de evidencias. -->
