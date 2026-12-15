---
slug: patch-tuesday-noviembre-2026-que-parchear-primero
title: "Patch Tuesday de noviembre de 2026: qué parchear primero"
category: Vulnerabilidades
tags: [patch-tuesday, microsoft, parches, cve, vulnerabilidades]
fecha: 2026-11-11 09:30:00
consulta: patch tuesday noviembre 2026
---

<!-- Fuentes verificadas el 7-dic-2026: KEV de CISA (JSON, catálogo 2026.12.07) para CVE-2026-124194; cifras de Tenable, Qualys y OPSWAT vía researcher. La guía del MSRC no se pudo abrir: el total de CVE se atribuye. -->

Microsoft publicó el martes 10 de noviembre su ronda mensual de parches. Es enorme, así que no voy a repasarla entera. Este es el orden en que yo la aplicaría en una pyme con Windows, Office y algún servidor en la oficina.

## Resumen
- **Vulnerabilidades corregidas:** depende de a quién preguntes. Tenable cuenta 1.093. Otros análisis dan entre 1.090 y 1.235, según incluyan o no las CVE de terceros que Microsoft republica.
- **Críticas:** 63, según Tenable y Qualys.
- **Explotadas activamente (zero-day):** una, CVE-2026-124194, en Outlook.
- **Divulgadas públicamente antes del parche:** ninguna de Microsoft, según OPSWAT.

Con más de mil CVE, el total deja de servir para decidir nada. Lo que importa es qué se está explotando, qué tienes expuesto y qué usas de verdad.

## Prioridad 1: ya explotadas
**CVE-2026-124194, Outlook.** Microsoft la clasifica como suplantación (spoofing), con un CVSS de 6.5. Según Tenable, el ataque necesita un archivo de Office malicioso y puede hacer que el equipo entregue información de autenticación, como hashes NTLM, a una ubicación de red del atacante. Con ese hash se puede intentar sacar la contraseña o reutilizarlo contra otros servicios.

CISA la añadió al catálogo KEV el mismo 10 de noviembre, con plazo hasta el 24 para las agencias federales. Un CVSS medio con explotación confirmada va por delante de un 9.8 que nadie está usando ([por qué](/blog/post/priorizar-cves-sin-fiarse-solo-del-cvss/)).

Qué haría esta semana:
1. Desplegar la actualización de Office, empezando por dirección y administración, que son quienes más adjuntos abren de fuera.
2. Comprobar que el firewall perimetral bloquea el SMB saliente (puerto 445) hacia Internet. Es la vía típica para que un equipo entregue un hash NTLM a un servidor externo.
3. Tratarlo como cualquier aviso del KEV: [qué hacer en 48 horas](/blog/post/aviso-del-catalogo-kev-de-cisa-que-hacer-en-48-horas/).

## Prioridad 2: críticas en servicios expuestos
Si tienes servidores propios, aquí está el trabajo de la semana. Ninguna consta como explotada, pero Microsoft marca varias como "explotación más probable":
- **Exchange Server, CVE-2026-118207:** ejecución remota de código, CVSS 8.8. Requiere autenticación, así que basta con una cuenta robada. Si mantienes un Exchange solo para la gestión híbrida, también hay que parchearlo.
- **Active Directory Domain Services, CVE-2026-118146:** ejecución remota de código, CVSS 8.8. Los controladores de dominio entran en esta tanda, sin esperar al ciclo normal.
- **Windows Schannel, CVE-2026-119952:** ejecución remota de código, CVSS 8.1. Schannel es la implementación de TLS de Windows y la usan muchos servicios.
- **Office:** varias críticas de ejecución de código en Outlook (CVE-2026-110043), Office (CVE-2026-120003) y Word (CVE-2026-111285), según Qualys. Van en el mismo despliegue que la de la prioridad 1.

## Prioridad 3: el resto
Todo lo demás, en el ciclo habitual ([así lo organizo](/blog/post/gestion-de-parches-en-una-pyme-un-proceso-mensual/)): un anillo de prueba con pocos equipos, unos días de margen y después el resto. Si dudas entre dos CVE parecidas, el EPSS ayuda a desempatar ([cómo leerlo](/blog/post/epss-explicado-probabilidad-de-explotacion-de-una-cve/)).

## Problemas conocidos
Cuando escribo esto no he visto una lista cerrada de problemas conocidos. OPSWAT avisa del riesgo de regresiones por los cambios en DNS y MSMQ: si tienes servidores con esos roles, pruébalos antes. Y antes de desplegar en masa, revisa Windows release health, el panel donde Microsoft publica los fallos confirmados de cada actualización.

Fuentes: [guía de actualizaciones de seguridad de Microsoft](https://msrc.microsoft.com/update-guide/en-US/vulnerability/CVE-2026-124194), [catálogo KEV de CISA](https://www.cisa.gov/known-exploited-vulnerabilities-catalog), [Tenable](https://www.tenable.com/blog/microsoft-november-2026-patch-tuesday-addresses-1093-cves-cve-2026-124194), [Qualys](https://blog.qualys.com/vulnerabilities-threat-research/2026/11/10/microsoft-patch-tuesday-november-2026-security-update-review) y [OPSWAT](https://www.opswat.com/blog/microsoft-s-november-2026-patch-tuesday-one-flaw-in-1-095-scored-6-5-and-it-s-under-attack).
