---
slug: soar-o-scripts-cuando-automatizar-un-runbook
title: "SOAR o scripts: cuándo automatizar un runbook"
category: Automatización
tags: [soar, automatizacion, python, soc, runbook]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: soar vs scripts
---

Un SOAR es una plataforma para orquestar respuestas: recibe una alerta, consulta fuentes, toma acciones y deja registro. Un script hace parte de eso con menos piezas. Ninguno es mejor por defecto.

## Cuándo basta un script
- Una tarea repetida que haces tú y que no toca nada crítico: enriquecer una IP, generar un informe ([así automaticé el semanal](/blog/post/automatizar-el-informe-semanal-del-soc-con-python/)).
- Pocos sistemas implicados.
- Puedes mantenerlo y está en un repositorio, sin [secretos dentro](/blog/post/secretos-en-repositorios-como-se-filtran-y-como-evitarlo/).

## Cuándo compensa un SOAR
- Muchas fuentes y acciones encadenadas.
- Varias personas o turnos que necesitan ver qué pasó y aprobar pasos.
- Auditoría: quién lanzó qué acción y cuándo.

## Qué automatizar primero
Lo que es **frecuente, repetitivo y reversible**: enriquecer, etiquetar, abrir tickets. Lo que corta servicio (aislar equipos, bloquear cuentas) mejor con un humano que aprueba, al menos al principio.

## Señal de alarma
Si nadie sabe qué hace el playbook o el script, no está automatizado: está escondido.
