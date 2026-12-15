---
slug: epss-explicado-probabilidad-de-explotacion-de-una-cve
title: "EPSS explicado: la probabilidad de que exploten una CVE"
category: Vulnerabilidades
tags: [epss, cve, vulnerabilidades, gestion-de-riesgo, cvss]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: epss qué es
---

El CVSS dice cómo de grave sería una vulnerabilidad si la explotan. El EPSS (Exploit Prediction Scoring System, de FIRST) estima **la probabilidad de que se explote en los próximos 30 días**. Son preguntas distintas.

## Cómo se lee
- Un valor entre 0 y 1 (o en porcentaje): la probabilidad estimada.
- Un **percentil**: en qué posición queda frente al resto de CVE.
- Se recalcula a diario con datos de explotación observada.

## Por qué ayuda
Hay muchísimas CVE con CVSS alto y no da tiempo a parchear todas a la vez. Cruzar gravedad con probabilidad te dice por dónde empezar. Lo explico con más detalle en [priorizar CVEs sin fiarse solo del CVSS](/blog/post/priorizar-cves-sin-fiarse-solo-del-cvss/).

## Cómo lo combino
1. **Está en el catálogo KEV de CISA** → ya se está explotando: primero.
2. **EPSS alto** → siguiente.
3. **CVSS alto y expuesto a Internet** → después.
4. El resto, en el ciclo normal de parches.

## Límites
Es una predicción, no una certeza. Una CVE con EPSS bajo puede ser justo la que usen contra ti. Y no sabe si el sistema afectado está expuesto en tu red.

<!-- TODO: enlazar a first.org/epss y comprobar la descripción del modelo vigente. -->
