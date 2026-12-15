---
slug: revisiones-de-acceso-en-entra-id-la-limpieza-trimestral
title: "Revisiones de acceso en Entra ID: la limpieza trimestral"
category: Cloud Security e IAM
tags: [entra-id, access-reviews, iam, gobierno-de-identidades, minimo-privilegio]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: access reviews entra id
---

Los permisos se acumulan. Alguien cambia de puesto, entra un proveedor para un proyecto, se crea un grupo "temporal". Un año después nadie sabe por qué siguen ahí. Es el problema que conté en [cuentas huérfanas y joiner-mover-leaver](/blog/post/joiner-mover-leaver-cuentas-huerfanas/).

## Qué son
Las revisiones de acceso de Entra ID piden a una persona (el responsable del grupo, el jefe del usuario o el propio usuario) que confirme si cada acceso sigue haciendo falta. Lo que no se confirma, se puede retirar automáticamente.

## Qué se puede revisar
Grupos de seguridad y de Microsoft 365, aplicaciones empresariales, roles de Entra y de recursos de Azure (desde PIM) y paquetes de acceso. Los invitados no tienen un tipo de revisión aparte: se revisan como miembros de grupos o aplicaciones.

## Qué revisaría cada trimestre
1. **Roles de administrador**, empezando por los más privilegiados.
2. **Invitados** (cuentas externas) en los grupos y equipos de Teams.
3. **Grupos con acceso a datos sensibles.**
4. **Aplicaciones** con permisos amplios.

## Cómo que no se convierta en "aprobar todo"
- Revisores que conozcan el contexto, no un administrador que no sabe quién es quién.
- Pocas decisiones por revisor.
- Retirada automática si no hay respuesta.

Si no tienes la licencia, hazlo a mano con un informe exportado; [así audito los permisos de M365 en una tarde](/blog/post/auditar-permisos-de-microsoft-365-en-una-tarde/).

<!-- Verificado en Microsoft Learn (access-reviews-overview): requieren Entra ID Governance o Entra Suite; algunas capacidades funcionan con P2, y las de usuarios inactivos y multirrecurso exigen Governance. Redactar la licencia con esa fórmula, no más específica. TODO: confirmar si los revisados necesitan licencia (las fuentes de comunidad se contradicen) y la facturación de invitados. -->

Licencia: las revisiones de acceso requieren Microsoft Entra ID Governance o Entra Suite; algunas capacidades están disponibles con P2. Mira la [página oficial](https://learn.microsoft.com/en-us/entra/id-governance/access-reviews-overview) para tu caso.
