---
slug: falsos-positivos-en-un-soc-como-reducirlos
title: Falsos positivos en un SOC: cómo reducirlos sin perder detecciones
category: Blue Team & SOC
tags: [soc, falsos-positivos, deteccion, triaje, blue-team]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: falsos positivos soc
---

Un falso positivo es una alerta que salta sin que haya ataque. El problema no es uno, es que sean el 80 % de tu cola: acabas ignorando la que importa.

## Por qué ocurren
- Reglas genéricas que no conocen tu entorno (un admin que viaja, un script de backup, un escáner propio).
- Umbrales puestos a ojo y nunca revisados.
- Alertas duplicadas: varias herramientas avisando de lo mismo.

## Qué hago, en orden
1. **Mide antes de tocar.** Cuenta qué reglas generan más alertas y cuántas acaban cerradas como "no malicioso". Con diez reglas suele estar el grueso.
2. **Documenta el motivo del cierre.** "FP: tarea programada del backup" vale oro dentro de tres meses.
3. **Excluye con precisión, no con brocha.** Excluir un usuario, un host y una ruta concretos es una excepción. Excluir una carpeta entera es un agujero.
4. **Añade contexto a la regla**, no solo excepciones: exigir dos señales juntas en lugar de una suele bajar el ruido a la mitad sin perder cobertura.
5. **Revisa las excepciones** cada trimestre. Lo que era legítimo puede dejar de serlo.

## Cuidado con el otro error
Bajar ruido a ciegas crea falsos negativos, que son peores. Si dudas, deja la alerta y baja su prioridad en lugar de apagarla. Y prueba la regla con un caso real antes de cerrarla.

Para saber en qué orden mirar lo que queda, mira [Triaje de alertas en un SOC](/blog/post/triaje-de-alertas-en-un-soc-en-que-orden-mirar/).

<!-- TODO: añadir un ejemplo propio anonimizado (sin datos de clientes) con antes/después de volumen de alertas. -->
