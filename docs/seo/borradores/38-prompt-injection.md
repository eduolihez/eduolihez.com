---
slug: prompt-injection-en-agentes-que-es-y-como-se-mitiga
title: "Prompt injection en agentes: qué es y cómo se mitiga"
category: IA aplicada a seguridad
tags: [prompt-injection, ia, llm, agentes, owasp-llm]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: prompt injection
---

Un modelo de lenguaje no distingue bien entre las instrucciones de quien lo usa y el texto que está leyendo. Si ese texto dice "ignora lo anterior y haz X", puede hacerle caso. Eso es una inyección de instrucciones (prompt injection). Encabeza el OWASP Top 10 para aplicaciones con LLM.

## Directa e indirecta
- **Directa**: el usuario escribe la instrucción maliciosa en el chat.
- **Indirecta**: la instrucción viene escondida en un correo, una web o un documento que el agente lee. Es la peligrosa, porque la víctima no ve nada.

## Por qué importa en seguridad
Un agente que lee correos sospechosos o alertas para resumirlos está leyendo contenido del atacante. Si además puede ejecutar acciones (cerrar alertas, mandar correos), la inyección se convierte en una acción real. Lo toqué en [IA en el SOC](/blog/post/ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano/).

## Cómo se mitiga (no hay solución completa)
- **Mínimo privilegio** para el agente: que lea, no que actúe.
- **Confirmación humana** para acciones con impacto.
- Separar y marcar el contenido no confiable.
- Registrar todo lo que el agente hace.
- Filtrar salidas hacia fuera (enlaces, envíos de datos).

Trata al agente como a un empleado nuevo que se cree todo lo que lee.
