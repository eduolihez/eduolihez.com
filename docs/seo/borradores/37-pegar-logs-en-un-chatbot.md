---
slug: pegar-logs-en-un-chatbot-que-datos-no-deben-salir
title: "Pegar logs en un chatbot: qué datos nunca deben salir de tu empresa"
category: IA aplicada a seguridad
tags: [ia, privacidad, rgpd, soc, datos]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: chatgpt datos confidenciales logs
---

Pegar un log en un chatbot para que te lo explique es tentador y muchas veces útil. El problema es lo que va dentro del log.

## Lo que suele ir dentro sin que te des cuenta
- Nombres de usuario, correos y direcciones IP internas.
- Nombres de equipos y de servidores que revelan tu red.
- Tokens, cookies o claves en una URL o una cabecera.
- Datos de clientes en el asunto de un correo o en una ruta de fichero.

## Mi regla
1. **Usa solo herramientas aprobadas** por tu empresa, con contrato y condiciones de tratamiento de datos.
2. **Anonimiza antes de pegar**: sustituye usuarios, IP y nombres por etiquetas. Un script local lo hace en segundos.
3. **Nunca secretos**: si hay un token, revócalo aunque lo borres del texto.
4. **Prefiere hashes e indicadores** a extractos con datos personales.

## Y si ya ha pasado
Comprueba qué se compartió, revoca credenciales expuestas y avisa a quien corresponda. Si hay datos personales, puede ser una brecha que haya que notificar (enlazar al post #23 cuando esté publicado).

Más sobre lo que la IA sí y no hace en un SOC: [IA en el SOC](/blog/post/ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano/).
