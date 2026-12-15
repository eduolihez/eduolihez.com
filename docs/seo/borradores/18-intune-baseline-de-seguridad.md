---
slug: intune-baseline-de-seguridad-para-portatiles-de-pyme
title: "Intune: baseline de seguridad para los portátiles de una pyme"
category: Cloud Security e IAM
tags: [intune, endpoint, microsoft-365, pymes, hardening]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: intune baseline seguridad
---

Si tu pyme ya paga Microsoft 365 con Intune, puedes dejar los portátiles en un estado razonable sin ir equipo por equipo.

## Lo que configuraría primero
1. **Cifrado de disco (BitLocker)** con la clave guardada en Entra ID. Un portátil robado deja de ser una brecha.
2. **Actualizaciones de Windows** con anillos: un grupo piloto y el resto unos días después.
3. **Defender Antivirus** activo y sin exclusiones heredadas.
4. **Firewall** activado en todos los perfiles.
5. **Usuario sin permisos de administrador** en el día a día.
6. **Directivas de cumplimiento**: equipo sin cifrar o desactualizado = sin acceso a datos, vía [acceso condicional](/blog/post/acceso-condicional-microsoft-365-politicas-base/).

## Las líneas base de seguridad de Intune
Microsoft publica líneas base con cientos de ajustes. Están bien como referencia, pero aplícalas primero a un grupo piloto: alguna rompe aplicaciones antiguas.

## Cómo comprobar que funciona
El informe de cumplimiento te dice qué equipos fallan y por qué. Revisarlo una vez al mes es suficiente en una pyme. Es una de las [diez medidas para pymes](/blog/post/ciberseguridad-para-pymes-en-barcelona-diez-medidas/).

<!-- TODO: verificar nombres de perfiles y licencias en Microsoft Learn. -->
