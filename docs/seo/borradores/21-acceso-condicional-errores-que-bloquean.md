---
slug: acceso-condicional-errores-que-bloquean-a-toda-la-empresa
title: "Acceso condicional: los errores que bloquean a toda la empresa"
category: Cloud Security e IAM
tags: [acceso-condicional, entra-id, microsoft-365, iam]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: acceso condicional bloqueo
---

El acceso condicional es la herramienta más potente de Entra ID y también la que más fácil deja a todos fuera, incluido quien la configura. Las políticas que activaría primero están en [este post](/blog/post/acceso-condicional-microsoft-365-politicas-base/). Aquí van los errores.

## Los que más veo
1. **No excluir las cuentas de emergencia.** Si la política falla, no hay forma de entrar a arreglarla.
2. **Activar directamente en "Activado"** sin pasar por **solo informe**.
3. **"Todos los usuarios" + "Todas las aplicaciones" + bloquear** sin pensar en las excepciones.
4. **Bloquear por país** sin contar con viajes, VPN o proveedores.
5. **Exigir equipo conforme** antes de que los equipos estén inscritos.
6. **Olvidar las cuentas de servicio** que no pueden hacer MFA.

## Cómo lo hago
- Modo solo informe una o dos semanas.
- Revisar el impacto en los registros de inicio de sesión.
- Activar para un grupo piloto, luego para todos.
- Documentar cada exclusión y revisarla.

Y con el [mínimo privilegio](/blog/post/minimo-privilegio-en-microsoft-entra-id/) en mente: cuantos menos administradores, menos riesgo de que alguien toque la política equivocada.
