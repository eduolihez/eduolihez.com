---
slug: como-analizar-un-correo-sospechoso-paso-a-paso
title: Cómo analizar un correo sospechoso paso a paso (cabeceras y enlaces)
category: Blue Team & SOC
tags: [phishing, email-security, cabeceras, spf, dkim, dmarc, triaje]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: analizar cabeceras correo phishing
---

Antes de abrir nada, una regla: no hagas clic en el enlace ni descargues el adjunto para "ver qué es". El análisis se hace sin tocar.

## 1. El remitente
Compara el nombre visible con la dirección real. Fíjate en dominios casi iguales (`rnicrosoft` con "rn", un guion de más, otra terminación).

## 2. Las cabeceras
Pide "ver original" o "mostrar cabeceras". Mira:
- **Authentication-Results**: busca `spf`, `dkim` y `dmarc`. Un fallo no prueba fraude, pero un fallo en un correo que dice venir de tu banco es una alarma. Cómo funcionan estos tres, en [SPF, DKIM y DMARC](/blog/post/spf-dkim-dmarc-de-p-none-a-p-reject/).
- **Return-Path y From**: si no coinciden, pregúntate por qué.
- **Received**: de abajo arriba, la ruta real del correo y su primera IP.

## 3. Los enlaces
Pasa el ratón sin hacer clic y compara el destino con el texto. Desconfía de acortadores y de dominios recién creados.

## 4. El adjunto
Tipos de riesgo: ofimática con macros, `.iso`, `.html`, `.lnk`, comprimidos con contraseña. Calcula su hash y consúltalo en un servicio público; no subas documentos con datos de clientes.

## 5. Decide y actúa
- Si es malicioso: borra de todos los buzones afectados, bloquea el dominio y la IP y avisa a quien lo recibió.
- Si alguien ya hizo clic: [He hecho clic en un phishing](/blog/post/he-hecho-clic-en-un-phishing-que-hacer-ahora/).

<!-- TODO: sustituir por un caso anonimizado con cabeceras de ejemplo (sin datos reales). -->
