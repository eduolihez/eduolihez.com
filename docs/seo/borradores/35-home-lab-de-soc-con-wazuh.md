---
slug: home-lab-de-soc-gratis-wazuh-y-sysmon-en-una-tarde
title: Home lab de SOC gratis: Wazuh + Sysmon en una tarde
category: Carrera y trayectoria
tags: [home-lab, wazuh, sysmon, soc, blue-team, carrera]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: home lab soc
---

Un laboratorio propio es la mejor respuesta a "¿qué experiencia tienes?" cuando empiezas. No hace falta hardware caro: un portátil con virtualización basta.

## Qué montar
- **Servidor Wazuh** (SIEM/XDR de código abierto) en una máquina virtual Linux.
- **Un cliente Windows** con el agente de Wazuh y **Sysmon** para ver procesos y conexiones.
- Opcional: una VM atacante para generar actividad.

## Pasos
1. Crea las VM en red aislada (solo interna o NAT, nunca puenteada a la LAN).
2. Instala Wazuh siguiendo su guía oficial.
3. Instala Sysmon con una configuración conocida y envía sus eventos a Wazuh.
4. **Genera actividad controlada** (inicio de sesión fallido, ejecución de PowerShell) y búscala. Los [eventos de Windows para triaje](/blog/post/eventos-de-windows-para-triaje-soc-4624-4625-4688/) son un buen guion.
5. **Escribe una regla** y ajústala.

## Qué enseñar en tu portfolio
Capturas, qué detectaste, la regla que escribiste y qué cambiarías. Más sobre qué enseñar en el post del portfolio de analista SOC (enlazar al #32 cuando esté publicado).

Importante: solo ataques en tu propio laboratorio aislado.

<!-- TODO CRÍTICO: probar el procedimiento tal cual antes de publicar y citar las versiones usadas; los comandos de instalación se enlazan a la doc oficial, no se copian. -->
