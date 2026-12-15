---
slug: como-escribir-un-buen-ticket-de-incidente-en-un-soc
title: Cómo escribir un buen ticket de incidente en un SOC
category: Blue Team & SOC
tags: [soc, incidentes, documentacion, triaje, carrera]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: informe incidente seguridad
---

Un ticket lo va a leer alguien con prisa: el turno siguiente, el cliente o tú dentro de tres meses. Si no se entiende en un minuto, está mal escrito.

## Estructura que uso
1. **Resumen en una frase.** "Inicio de sesión sospechoso en la cuenta de X desde un país no habitual; contenido, sin acceso a datos."
2. **Cronología** con hora y zona horaria: primera señal, acciones y cierre.
3. **Evidencias**: qué consultas lanzaste y qué viste. Enlaces o capturas, no "lo revisé".
4. **Acciones tomadas** y quién las autorizó.
5. **Conclusión**: verdadero positivo, falso positivo o no concluyente, y por qué.
6. **Siguiente paso** para quien tenga que actuar.

## Errores frecuentes
- Opiniones sin evidencia ("parece normal").
- Copiar logs enteros en lugar de la línea que importa.
- Datos personales que no hacen falta. Cuanto menos, mejor.
- Cerrar sin decir el motivo. Ese motivo es lo que luego reduce [falsos positivos](/blog/post/triaje-de-alertas-en-un-soc-en-que-orden-mirar/).

## Para el cliente
Tono sobrio: qué pasó, qué hicimos, qué tiene que hacer. Sin dramatizar ni adjetivos.

Si te repites cada semana con lo mismo, quizá toque [automatizar el informe](/blog/post/automatizar-el-informe-semanal-del-soc-con-python/).
