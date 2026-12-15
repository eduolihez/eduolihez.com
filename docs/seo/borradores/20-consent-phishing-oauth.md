---
slug: consent-phishing-apps-oauth-maliciosas-en-microsoft-365
title: "Consent phishing: aplicaciones OAuth maliciosas en Microsoft 365"
category: Cloud Security e IAM
tags: [oauth, consent-phishing, entra-id, microsoft-365, phishing]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: consent phishing oauth
---

En este phishing no te piden la contraseña. Te piden que aceptes una aplicación: "Esta app quiere leer tu correo y tus archivos". Si aceptas, la app obtiene acceso aunque cambies la contraseña y tengas MFA.

## Por qué funciona
La pantalla de consentimiento es real, de Microsoft. Lo malicioso es la aplicación. Y mucha gente acepta permisos sin leerlos.

## Cómo prevenirlo
1. **Limita el consentimiento de usuarios** a aplicaciones de editores verificados y permisos de bajo riesgo, o quítalo.
2. Activa el **flujo de solicitud de consentimiento de administrador**: el usuario pide y alguien revisa.
3. **Revisa periódicamente** las aplicaciones con permisos concedidos ([auditoría de permisos](/blog/post/auditar-permisos-de-microsoft-365-en-una-tarde/)).

## Si ya ha pasado
- Revoca el consentimiento y deshabilita la aplicación.
- Revisa qué hizo con sus permisos en la auditoría.
- Trata la cuenta como comprometida ([señales de BEC](/blog/post/business-email-compromise-senales-en-microsoft-365/)).

<!-- TODO: verificar en Microsoft Learn los nombres actuales de los ajustes de consentimiento. -->
