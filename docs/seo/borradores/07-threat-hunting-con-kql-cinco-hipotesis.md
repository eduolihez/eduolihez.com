---
slug: threat-hunting-con-kql-cinco-hipotesis-para-empezar
title: "Threat hunting con KQL: 5 hipótesis para empezar"
category: Blue Team & SOC
tags: [kql, threat-hunting, microsoft-defender, sentinel, soc]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: threat hunting kql
---

Cazar no es lanzar consultas al azar. Es partir de una hipótesis ("si alguien hiciera X, lo veríamos en Y") y comprobarla. Si aún no te manejas con KQL, empieza por las [consultas base en Defender](/blog/post/kql-para-analistas-soc-consultas-base-defender/).

## Cinco hipótesis para tu primera semana
1. **Office lanza intérpretes.** Word o Excel como padre de `powershell.exe`, `cmd.exe` o `wscript.exe`. Tabla: `DeviceProcessEvents`.
2. **Inicios de sesión imposibles.** El mismo usuario desde dos países en poco tiempo. Tabla: registros de inicio de sesión de Entra ID.
3. **Reglas de buzón nuevas** que reenvían fuera o borran. Encaja con el patrón del [BEC](/blog/post/business-email-compromise-senales-en-microsoft-365/).
4. **Herramientas de acceso remoto** que nadie ha aprobado instaladas en equipos de usuario.
5. **PowerShell codificado** (`-enc`, `-EncodedCommand`) fuera de los scripts conocidos.

## Cómo trabajo cada una
- Escribo la hipótesis en una frase.
- Lanzo la consulta sobre 7 o 30 días.
- Reviso lo que sale y separo lo legítimo con su motivo.
- Si encuentro algo útil, lo convierto en regla de detección.
- Si no encuentro nada, también lo apunto: es cobertura comprobada.

<!-- TODO: añadir las consultas KQL probadas en un tenant de pruebas y verificar los nombres de tablas y columnas en Microsoft Learn. -->
