---
slug: password-spraying-en-entra-id-que-ver-en-los-sign-in-logs
title: "Password spraying en Entra ID: qué mirar en los registros de inicio de sesión"
category: Cloud Security e IAM
tags: [entra-id, password-spraying, sign-in-logs, iam, deteccion]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: password spraying entra id
---

En la fuerza bruta clásica se prueban muchas contraseñas contra una cuenta. El password spraying hace lo contrario: prueba una o dos contraseñas comunes contra muchas cuentas, despacio, para no activar bloqueos.

## Cómo se ve en los registros
- **Muchos usuarios distintos** con fallos de contraseña desde la misma IP o el mismo rango.
- Intentos **espaciados** en el tiempo.
- Protocolos heredados o aplicaciones poco usadas como puerta de entrada.
- De vez en cuando, **un éxito** entre muchos fallos: esa es la cuenta que hay que revisar ya.

## Qué hacer si lo ves
1. Revisa los éxitos desde esas IP y trata esas cuentas como comprometidas.
2. Bloquea la autenticación heredada si sigue activa.
3. Exige MFA, mejor [resistente a phishing](/blog/post/mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta/).
4. Revisa la protección de contraseñas y la lista de contraseñas prohibidas.

## Prevención
Con [acceso condicional bien puesto](/blog/post/acceso-condicional-microsoft-365-politicas-base/), un spraying que acierta una contraseña se queda en un intento fallido de MFA.

<!-- TODO CRÍTICO: verificar en Microsoft Learn los códigos de error de inicio de sesión que se citen y la consulta KQL de ejemplo antes de publicar. -->
