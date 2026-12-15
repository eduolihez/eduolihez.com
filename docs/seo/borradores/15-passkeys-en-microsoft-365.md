---
slug: passkeys-en-microsoft-365-guia-de-despliegue-para-pymes
title: Passkeys en Microsoft 365: guía de despliegue para una pyme
category: Cloud Security e IAM
tags: [passkeys, fido2, entra-id, microsoft-365, mfa]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: passkeys microsoft 365
---

Una passkey es una credencial que vive en tu dispositivo o en una llave de seguridad y no se puede teclear en una web falsa. Por eso resiste al phishing, que es el motivo por el que ya no recomiendo quedarse en SMS ([MFA resistente a phishing](/blog/post/mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta/)).

## Plan en cuatro pasos
1. **Piloto con un grupo pequeño**: tú, IT y dos usuarios de confianza.
2. **Habilitar el método** en Entra ID (métodos de autenticación) para ese grupo. Elige si aceptas llaves FIDO2, passkeys en el móvil con Microsoft Authenticator, o ambas.
3. **Registrar y probar** en los equipos reales que usan, incluidos los casos raros (compartidos, sin móvil).
4. **Ampliar por oleadas** y, cuando haya cobertura, exigirlo con acceso condicional ([las políticas base](/blog/post/acceso-condicional-microsoft-365-politicas-base/)).

## Lo que suele fallar
- No tener **plan de recuperación**: si alguien pierde la llave, ¿cómo vuelve a entrar sin abrir un agujero?
- Cuentas de **administrador** sin llave física de respaldo.
- Dejar el método débil activo para siempre: sin retirarlo, el atacante pide ese.

## Qué comunicar al usuario
Una pantalla de instrucciones y 10 minutos de soporte la primera semana ahorran más tickets que cualquier política.

<!-- TODO CRÍTICO antes de publicar: verificar en Microsoft Learn los nombres actuales de los ajustes y el estado de passkeys en Authenticator (cambian a menudo). -->
