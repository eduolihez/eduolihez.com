---
slug: cuenta-microsoft-365-comprometida-playbook-de-respuesta
title: Cuenta de Microsoft 365 comprometida: playbook de respuesta
category: Blue Team & SOC
tags: [microsoft-365, entra-id, respuesta-a-incidentes, bec, playbook]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: cuenta microsoft 365 comprometida
---

Si sospechas que alguien ha entrado en una cuenta de Microsoft 365, el orden importa. Este es el que sigo, de lo urgente a lo que se queda pendiente.

## 1. Contener (primeros 15 minutos)

- **Bloquea el inicio de sesión** de la cuenta (Entra: usuario, estado de la cuenta, desmarcar «Cuenta habilitada») y avisa al usuario por teléfono.
- **Revoca las sesiones activas** (*Revoke sessions* o `Revoke-MgUserSignInSession`). Los tokens de acceso duran una hora por defecto.
- **Restablece la contraseña.** Por sí sola no echa a quien ya tiene sesión; Microsoft la propone como plan B. En cuentas sincronizadas con AD, dos veces.
- Revisa los **métodos de MFA** registrados.

Orden de la [guía de Microsoft](https://learn.microsoft.com/en-us/defender-office-365/responding-to-a-compromised-email-account).

## 2. Buscar lo que dejó puesto

Lo que más se olvida es la persistencia. Mira:
- **Reglas de bandeja de entrada** que reenvían o borran correo (clásico del BEC). Detalle en [Business Email Compromise: las señales en Microsoft 365](/blog/post/business-email-compromise-senales-en-microsoft-365/).
- **Reenvío externo** configurado a nivel de buzón.
- **Aplicaciones con consentimiento** concedido por el usuario.
- **Dispositivos registrados** y métodos de autenticación nuevos.
- Cambios de permisos o delegaciones sobre otros buzones.

## 3. Medir el alcance

Revisa los registros de inicio de sesión y la auditoría unificada de los últimos días. Preguntas a responder:
- ¿Desde qué IP y país entraron, y cuándo fue el primer acceso?
- ¿Qué correos leyeron o enviaron?
- ¿Hubo acceso a SharePoint o OneDrive?
- ¿Se usó la cuenta para mandar phishing a otros?

Para cruzarlo en Defender tienes consultas de partida en [KQL para analistas SOC](/blog/post/kql-para-analistas-soc-consultas-base-defender/).

## 4. Erradicar y recuperar

- Elimina reglas, reenvíos, apps y métodos de MFA que no sean del usuario.
- Pasa la cuenta a **MFA resistente a phishing** si es posible ([por qué el SMS ya no basta](/blog/post/mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta/)).
- Si hubo fraude, avisa a banco y a los destinatarios afectados.

## 5. Notificar y documentar

Si hubo datos personales en juego, mira el plazo de notificación a la AEPD (72 horas desde que lo sabes). Anota qué pasó, a qué hora y qué hiciste; lo vas a necesitar. Para un tono de aviso al cliente, sobrio: qué pasó, qué se hizo, qué tiene que hacer.

## 6. Que no se repita

- Acceso condicional con políticas base: [las que activaría primero](/blog/post/acceso-condicional-microsoft-365-politicas-base/).
- Alertas sobre reglas de reenvío y sesiones desde ubicaciones nuevas.
- Formación corta tras el incidente, mientras está fresco.

<!-- Verificado en Microsoft Learn el 7-dic-2026 (pasos, cmdlets, Purview Audit, retención 180 días). Sin verificar: rutas de menú en español y cmdlet de Graph para listar métodos de autenticación. -->
