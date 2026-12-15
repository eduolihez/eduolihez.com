---
slug: movimiento-lateral-en-windows-eventos-4648-4672-5140
title: "Movimiento lateral en Windows: los eventos 4648, 4672 y 5140"
category: Blue Team & SOC
tags: [windows, event-id, movimiento-lateral, active-directory, triaje]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: movimiento lateral eventos windows
---

Cuando alguien ya está dentro, intenta saltar a otros equipos. En Windows ese salto deja rastro si sabes qué mirar. Esto amplía lo que conté en [eventos de Windows para triaje](/blog/post/eventos-de-windows-para-triaje-soc-4624-4625-4688/).

## Los eventos
| ID | Qué significa | Por qué interesa |
|---|---|---|
| 4624 tipo 3 / tipo 10 | Inicio de sesión por red / por RDP | Quién entra en un equipo desde otro |
| 4648 | Inicio de sesión con credenciales explícitas | Alguien usa otras credenciales (runas, herramientas remotas) |
| 4672 | Privilegios especiales asignados al iniciar sesión | Sesión de administrador |
| 5140 | Acceso a un recurso compartido | Acceso a `ADMIN$` o `C$` |

## El patrón sospechoso
Una cuenta de administrador (4672) que inicia sesión por red (4624 tipo 3) en varios equipos en pocos minutos y accede a `ADMIN$` (5140). Si además esa cuenta no suele moverse así, tienes un caso.

## Qué hace falta para verlo
- Auditoría de recursos compartidos activada (5140 no viene siempre encendido).
- Logs centralizados: el atacante borra los locales.
- Una línea base de qué cuentas administran qué equipos.

Para endurecer el dominio y que este salto cueste más: [los primeros diez cambios en Active Directory](/blog/post/active-directory-los-primeros-diez-cambios-en-cualquier-dominio-nuevo/).

<!-- TODO: verificar descripciones y requisitos de auditoría de cada ID en Microsoft Learn. -->
