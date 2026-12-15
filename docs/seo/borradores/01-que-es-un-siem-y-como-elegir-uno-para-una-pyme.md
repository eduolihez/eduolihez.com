---
slug: que-es-un-siem-y-como-elegir-uno-para-una-pyme
title: Qué es un SIEM y cómo elegir uno para una pyme
category: Blue Team & SOC
tags: [siem, soc, logs, pymes, microsoft-sentinel, wazuh]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: qué es un siem
---

Un SIEM es el sitio donde acaban los registros de tu empresa para poder buscarlos, cruzarlos y recibir un aviso cuando algo no cuadra. Eso es todo. Lo que lo complica es el ruido que lo rodea.

## Qué hace, en concreto

Imagina que un usuario inicia sesión desde Badalona a las 9:00 y desde otro país a las 9:10. Por separado, cada registro es normal. Juntos, huelen mal. Un SIEM junta los logs de Entra ID, del firewall, de los servidores y del correo, y te permite ver esa pareja de eventos o te avisa solo.

Tres funciones, ninguna más:
- **Recoger** logs de muchas fuentes en un solo sitio.
- **Buscar** sobre ellos cuando investigas.
- **Alertar** con reglas de detección (y revisarlas, que es la parte que casi nadie hace).

## SIEM, EDR y XDR no son lo mismo

El EDR mira lo que pasa dentro de un equipo. El SIEM mira lo que pasa entre sistemas. El XDR intenta unir varias capas de un mismo fabricante. Los comparo con más calma en [XDR, SIEM y EDR: en qué se diferencian en un SOC real](/blog/post/xdr-vs-siem-vs-edr-diferencias-en-un-soc/).

## ¿Lo necesita una pyme?

Depende de lo que tengas que demostrar y de quién lo va a mirar. Un SIEM sin nadie que lea las alertas es un coste mensual que no protege nada.

| Situación | Lo razonable |
|---|---|
| Menos de 20 equipos, todo en Microsoft 365 | Los logs y alertas de Defender y Entra ya incluidos. Un SIEM aparte aún no |
| Varios servidores, firewall y sedes | Un SIEM ligero o gestionado empieza a tener sentido |
| NIS2 o un cliente te exige trazabilidad | Retención de logs y alguien que responda, con SIEM o sin él |

## Cómo elegir (cinco preguntas)

1. **¿Quién lo vigila?** Si nadie, contrata un servicio gestionado antes que una licencia.
2. **¿Qué fuentes tienes?** Que tenga conectores para lo que usas de verdad, no los 300 de la brochure.
3. **¿Cómo cobra?** Muchos cobran por volumen de datos ingeridos. Calcula tu GB al día antes de firmar.
4. **¿Cuánto tiempo guarda los logs?** Para investigar un incidente descubierto tarde necesitas meses, no días.
5. **¿Puedes escribir tus propias reglas?** Las predefinidas dan falsos positivos; ajustarlas es parte del trabajo.

## Opciones habituales

- **Microsoft Sentinel**: encaja si ya vives en Microsoft 365 y Azure. Se consulta con KQL; tengo una [guía de consultas base](/blog/post/kql-para-analistas-soc-consultas-base-defender/).
- **Wazuh**: de código abierto, bueno para aprender y para pymes con alguien técnico. Lo montas tú y lo mantienes tú.
- **Servicio gestionado (MDR/SOC como servicio)**: pagas porque otro lo mire. Suele ser lo más sensato para una pyme sin equipo de seguridad.

Mi consejo: empieza con lo que ya pagas, activa el registro de auditoría y decide quién lee las alertas. El SIEM viene después.

<!-- TODO antes de publicar: verificar precios/licencias actuales de Sentinel y Wazuh en sus páginas oficiales; no se citan cifras aquí a propósito. -->
