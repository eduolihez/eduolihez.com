---
slug: fin-de-soporte-de-windows-10-que-hacer-con-los-equipos-que-quedan
title: Fin de soporte de Windows 10: qué hacer con los equipos que quedan
category: Vulnerabilidades
tags: [windows-10, windows-11, fin-de-soporte, parches, pymes]
estado: BORRADOR (sin publicar). TIPO ACTUALIDAD; NO publicar sin verificar fechas
consulta: windows 10 fin soporte
---

Windows 10 dejó de tener soporte el 14 de octubre de 2025 ([Microsoft Lifecycle](https://learn.microsoft.com/en-us/lifecycle/products/windows-10-home-and-pro)). Si aún tienes equipos con él, ya no son un tema de "más adelante".

## Opciones
1. **Actualizar a Windows 11** los equipos compatibles (primero esos).
2. **Sustituir** los que no cumplen los requisitos.
3. **ESU** como puente. Para empresas se compra por años y es acumulativo, solo para la versión 22H2: 61 USD por dispositivo el primer año, el doble cada año siguiente, máximo tres años ([Microsoft Learn](https://learn.microsoft.com/en-us/windows/whats-new/extended-security-updates)). Es gratis en Windows 365, Azure Virtual Desktop y máquinas virtuales de Azure.
4. **Aislar** los que no se puedan mover: sin Internet directo, sin usuarios con privilegios, segmentados.

Para uso doméstico y autónomos sin licencias de empresa, Microsoft ofrece un ESU de consumo que, según su [página oficial](https://www.microsoft.com/es-es/windows/extended-security-updates), dura hasta el **12 de octubre de 2027**. Hace falta una cuenta Microsoft y una licencia sirve para hasta 10 dispositivos. En el Espacio Económico Europeo hay una opción gratuita iniciando sesión con la cuenta Microsoft en el PC (si dejas de hacerlo, las actualizaciones pueden interrumpirse pasados 60 días como máximo) y otra de pago único de 30 USD con cuenta local.

## Mientras tanto
Inventario de qué equipos y quién los usa, [gestión de parches](/blog/post/priorizar-cves-sin-fiarse-solo-del-cvss/) y copias de seguridad probadas.

<!-- Verificado: fin de soporte 14-oct-2025, ESU de empresa (precio, 3 años, 22H2) y ESU de consumo hasta 12-oct-2027 (páginas en-US y es-ES de microsoft.com; el 13-oct-2026 era un resumen de búsqueda obsoleto). La ampliación a 2027 consta en una nota secundaria de junio de 2026. TODO: reabrir la página el día de publicar; la ruta support.microsoft.com daba 404. Comprobar si los 61 USD y los 30 USD siguen vigentes. -->
