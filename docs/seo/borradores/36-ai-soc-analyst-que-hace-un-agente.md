---
slug: ai-soc-analyst-que-hace-un-agente-y-que-no
title: Analista SOC con IA: qué hace un agente y qué sigue haciendo una persona
category: IA aplicada a seguridad
tags: [ia, soc, ai-soc-analyst, agentes, automatizacion]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: ai soc analyst
---

"AI SOC analyst" se usa para casi todo. Lo que hay detrás, en la práctica, son agentes que resumen alertas, buscan contexto y proponen una conclusión. Lo he visto de cerca desde el SOC, y encaja con lo que conté en [IA en el SOC: qué automatiza hoy](/blog/post/ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano/).

## Qué hace bien
- Resumir una alerta y su cadena de eventos.
- Reunir contexto (usuario, equipo, reputación) en segundos.
- Redactar el borrador del ticket.
- Proponer consultas de búsqueda.

## Qué no debería hacer solo
- **Decidir contener** (aislar un equipo, bloquear una cuenta) sin revisión.
- Cerrar alertas como falso positivo sin que alguien audite el criterio.
- Tratar datos de clientes en servicios sin aprobación.

## Riesgos propios
Alucinaciones, inyección de instrucciones en el contenido analizado y exceso de confianza en el resumen.

## Qué significa para quien empieza
Se automatiza la parte repetitiva; se valora más entender el entorno, preguntar bien y verificar. Eso es [lo que hace un analista SOC](/blog/post/que-hace-un-analista-soc-un-dia-de-trabajo-real/).

<!-- TODO: verificar afirmaciones sobre herramientas concretas antes de nombrarlas; este borrador no cita productos a propósito. -->
