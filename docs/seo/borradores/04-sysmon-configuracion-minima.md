---
slug: sysmon-configuracion-minima-para-triaje
title: "Sysmon: la configuración mínima que sí aporta en un triaje"
category: Blue Team & SOC
tags: [sysmon, windows, triaje, deteccion, blue-team]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: sysmon configuración
---

Los registros nativos de Windows se quedan cortos en cuanto investigas algo serio. Sysmon, de Sysinternals, añade lo que falta: qué proceso lanzó qué, con qué línea de comandos y a dónde se conectó.

## Los eventos que más uso
| ID | Qué registra | Para qué me sirve |
|---|---|---|
| 1 | Creación de proceso (con hash y línea de comandos) | Ver la cadena padre → hijo |
| 3 | Conexión de red | Saber a qué IP habló un proceso raro |
| 11 | Creación de fichero | Descargas y ficheros que deja un instalador |
| 22 | Consulta DNS | Dominios que resuelve un proceso |

Complementan a los [eventos de Windows que miro primero](/blog/post/eventos-de-windows-para-triaje-soc-4624-4625-4688/).

## Por dónde empezar
1. No escribas la configuración desde cero. Parte de una plantilla pública conocida y mantenida por la comunidad.
2. Despliégala en pocos equipos y **mide el volumen** durante una semana.
3. Excluye ruido concreto (tu antivirus, tu agente de backup), nunca carpetas enteras como `C:\Windows`.
4. Envía los eventos a tu SIEM; en local se sobrescriben rápido.

## Un ejemplo de por qué merece la pena
Un Word que lanza PowerShell, que a su vez descarga algo: con el evento 1 ves la cadena completa en una sola búsqueda. Sin Sysmon, ves un PowerShell suelto y tienes que adivinar el resto.

<!-- TODO: probar en el home lab, citar la versión de Sysmon y enlazar a la plantilla usada. -->
