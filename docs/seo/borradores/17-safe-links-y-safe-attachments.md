---
slug: defender-for-office-365-safe-links-y-safe-attachments
title: "Defender for Office 365: Safe Links y Safe Attachments, configuración base"
category: Cloud Security e IAM
tags: [defender-for-office-365, safe-links, safe-attachments, email-security, microsoft-365]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: safe links safe attachments
---

Si tienes Defender for Office 365 (Plan 1 o superior; el Plan 1 viene en Microsoft 365 Business Premium), tienes dos protecciones que mucha gente deja a medias. Sin esa licencia solo cuentas con la protección básica integrada:
- **Safe Links** comprueba los enlaces en el momento del clic, no solo cuando llega el correo.
- **Safe Attachments** abre los adjuntos en un entorno aislado antes de entregarlos.

## Mi configuración base
1. **Empieza por las directivas de seguridad preestablecidas** (Estándar o Estricta). Son plantillas con los ajustes que recomienda Microsoft, las mantiene el servicio y casi ninguno se puede cambiar. Estricta es más agresiva. Es la forma más rápida de no dejar huecos.
2. Aplica Safe Links también a **Teams y a las apps de Office**, no solo al correo.
3. **No permitas** que el usuario continúe hacia la URL original si se bloquea.
4. En Safe Attachments, la acción de bloquear para lo malicioso.
5. Revisa las **excepciones**: un dominio "de confianza" excluido es la puerta que usará el atacante.

## Lo que no hace
No sustituye a [SPF, DKIM y DMARC](/blog/post/spf-dkim-dmarc-de-p-none-a-p-reject/) ni a enseñar a la gente a desconfiar. Y no detecta el fraude sin enlace ni adjunto, como el [BEC](/blog/post/business-email-compromise-senales-en-microsoft-365/).

<!-- Licencia y directivas preestablecidas verificadas en Microsoft Learn. TODO: el dato de que Plan 1 se incluye en E3 desde 1-jul-2026 salió de un resumen de búsqueda; NO se ha incluido. Los ajustes concretos de Safe Links (Teams, URL original) no se comprobaron; revisar sus nombres actuales en el portal. -->
