---
slug: mitre-attack-para-analistas-junior-como-usarlo
title: MITRE ATT&CK para analistas junior: cómo usarlo de verdad
category: Blue Team & SOC
tags: [mitre-attack, soc, deteccion, threat-hunting, carrera]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: mitre attack para qué sirve
---

MITRE ATT&CK es un catálogo público de cómo actúan los atacantes, ordenado por objetivos (tácticas) y por métodos concretos (técnicas). No es una checklist que haya que "cumplir": es un lenguaje común.

## Cómo está organizado
- **Tácticas**: el para qué (acceso inicial, persistencia, movimiento lateral, exfiltración…).
- **Técnicas y subtécnicas**: el cómo (por ejemplo, phishing con adjunto malicioso). Cada una tiene identificador tipo `T1566`.
- **Detección y mitigación** para cada técnica.

## Tres usos que sí te sirven en el día a día
1. **Etiquetar alertas e incidentes.** Si dices "T1110, fuerza bruta", cualquier analista sabe de qué hablas.
2. **Ver qué detectas y qué no.** Marca en un mapa las técnicas cubiertas por tus reglas; los huecos son tu lista de trabajo.
3. **Preparar hipótesis de caza.** Eliges una técnica, miras sus datos necesarios y escribes la consulta. Ejemplos en [KQL para analistas SOC](/blog/post/kql-para-analistas-soc-consultas-base-defender/).

## Errores típicos
- Querer cubrir todas las técnicas. Cubre las que usan los atacantes que de verdad te afectan.
- Confundir "tengo una regla" con "detecto la técnica". Una variante nueva puede esquivarla.
- Usarlo como examen. Es una referencia, no una nota.

Si estás empezando, abre la matriz Enterprise, elige las 5 técnicas de acceso inicial más relevantes para una pyme y busca qué logs necesitarías para verlas.

<!-- TODO: enlazar a attack.mitre.org y comprobar la versión vigente de la matriz antes de publicar. -->
