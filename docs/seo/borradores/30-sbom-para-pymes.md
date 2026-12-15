---
slug: sbom-para-pymes-saber-que-software-tienes
title: "SBOM para pymes: saber qué software tienes antes de la próxima Log4Shell"
category: Vulnerabilidades
tags: [sbom, inventario, vulnerabilidades, devsecops, cadena-de-suministro]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: sbom qué es
---

Cuando salió Log4Shell, en diciembre de 2021, la pregunta de casi todas las empresas fue la misma: "¿lo tenemos?". Muchas tardaron días en responderla porque la librería venía dentro de otros productos.

## Qué es un SBOM
Un SBOM (Software Bill of Materials) es la lista de componentes de un software: librerías, versiones y de dónde vienen. Formatos habituales: SPDX y CycloneDX.

## Para qué le sirve a una pyme
- **Si desarrollas**: generar el SBOM de tu producto en cada build y vigilar sus dependencias. Hay herramientas gratuitas que lo hacen en el CI, igual que se buscan [secretos en el repositorio](/blog/post/secretos-en-repositorios-como-se-filtran-y-como-evitarlo/).
- **Si compras software**: pedir el SBOM a tus proveedores críticos, sobre todo si tienes requisitos de NIS2.
- **Siempre**: un inventario de qué software y versiones tienes instalado, aunque sea una hoja de cálculo.

## Empezar sin complicarse
1. Inventario de equipos y software instalado.
2. Si desarrollas, generar SBOM automáticamente.
3. Cruzarlo con avisos de vulnerabilidades explotadas ([catálogo KEV](/blog/post/vigilar-el-catalogo-kev-de-cisa-sin-servidor/)).

<!-- TODO: verificar el estado de requisitos de SBOM en la normativa europea (Cyber Resilience Act) antes de mencionarlo. -->
