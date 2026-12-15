---
slug: gestion-de-parches-en-una-pyme-un-proceso-mensual
title: "Gestión de parches en una pyme: un proceso mensual que se sostiene"
category: Vulnerabilidades
tags: [parches, patch-tuesday, vulnerabilidades, pymes, windows]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: gestión de parches pyme
---

Parchear no falla por falta de herramientas. Falla porque no hay un día fijo ni una persona responsable.

## El ciclo que propongo
| Cuándo | Qué |
|---|---|
| Segundo martes del mes (Patch Tuesday) | Microsoft publica sus parches. Lees el resumen |
| Días 1-3 | Grupo piloto: unos pocos equipos y un servidor de prueba |
| Días 4-10 | Resto de equipos |
| Días 10-15 | Servidores, con ventana acordada |
| Fin de mes | Informe: qué falta y por qué |

## Fuera del ciclo
- **Vulnerabilidades explotadas** (catálogo KEV): no esperan al mes. Lo explico en [priorizar CVEs](/blog/post/priorizar-cves-sin-fiarse-solo-del-cvss/).
- **Navegadores** y apps con actualización automática: déjala activada.
- **Firewalls, VPN y NAS**: son lo que más se ataca desde fuera y lo que más se olvida ([hardening de FortiGate](/blog/post/hardening-fortigate-antes-de-dar-un-despliegue-por-bueno/)).

## Lo mínimo para empezar
Un inventario, un responsable, una fecha en el calendario y una copia de seguridad antes de tocar servidores.
