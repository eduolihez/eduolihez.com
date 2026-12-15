---
slug: cuentas-break-glass-en-entra-id
title: "Cuentas break-glass en Entra ID: cómo crearlas y vigilarlas"
category: Cloud Security e IAM
tags: [entra-id, break-glass, acceso-de-emergencia, iam, acceso-condicional]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: break glass account entra
---

Una cuenta break-glass (de acceso de emergencia) es la que usas cuando todo lo demás falla: una política de acceso condicional mal puesta, el MFA caído o el único administrador sin acceso.

## Cómo las monto
- **Al menos dos cuentas**, solo en la nube, con dominio `onmicrosoft.com` para no depender de la federación.
- **Rol de Administrador global** asignado de forma permanente (no elegible), para que no dependa de activar nada.
- **Autenticación fuerte distinta de la de los administradores normales**: passkey FIDO2 (lo recomendado) o autenticación por certificado si ya tienes PKI. Las credenciales, en cajas fuertes separadas.
- **Excluidas de las políticas de acceso condicional** que podrían bloquearlas, y documentado por qué ([políticas base](/blog/post/acceso-condicional-microsoft-365-politicas-base/)).
- Sin buzón, sin licencias de usuario y sin uso diario.

## Cómo las vigilo
- **Alerta inmediata** ante cualquier inicio de sesión con ellas. Nunca deberían usarse sin motivo.
- **Validación al menos cada 90 días**, con registro de quién la hizo.

## El error típico
Crearlas y olvidarlas. Una cuenta de emergencia que nadie prueba no funciona cuando la necesitas, y una que nadie vigila es un regalo para el atacante. Encaja con el [mínimo privilegio en Entra ID](/blog/post/minimo-privilegio-en-microsoft-entra-id/).

## El MFA obligatorio también las alcanza
El MFA obligatorio de Azure y Entra se aplica a las cuentas de emergencia: la FAQ de Microsoft dice que no hay excepciones, tampoco por estar excluidas del acceso condicional. Por eso se recomienda una passkey FIDO2 o autenticación por certificado, que cumplen el requisito. Afecta a los portales de administración y, desde la fase 2 (octubre de 2025, gradual), a la CLI, PowerShell y la API para crear, modificar o borrar. Fuente: [Microsoft Learn](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication).

<!-- Verificado en Microsoft Learn (security-emergency-access y concept-mandatory-multifactor-authentication, actualizada 6-oct-2026). Solo aplica en la nube pública de Azure. -->
