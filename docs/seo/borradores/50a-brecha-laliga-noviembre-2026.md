---
slug: brecha-de-laliga-noviembre-2026-que-paso-y-que-aprender
title: "La brecha de LaLiga: qué pasó, qué se sabe y qué aprender"
category: Blue Team & SOC
tags: [brecha, datos-personales, aepd, phishing, pymes]
fecha: 2026-11-24 10:00:00
consulta: brecha laliga datos aficionados
---

<!-- Fuentes: comunicado oficial de LaLiga (23-nov-2026), comunicado del CD Leganés, BleepingComputer (23-nov). Solo hechos confirmados; nada de causa ni autoría. -->

El 23 de noviembre de 2026 LaLiga confirmó que un ciberdelincuente había accedido a una de sus plataformas tecnológicas entre el 14 y el 16 de noviembre, y que hay datos personales de aficionados afectados. Este es mi análisis desde el punto de vista de un SOC, con lo que se sabe a día de hoy.

## Qué pasó (confirmado)
- Un atacante "accedió de forma ilegítima" a una plataforma de servicios a aficionados, según el [comunicado de LaLiga](https://www.laliga.com/noticias/laliga-ha-sido-victima-de-un-ciberataque-que-ha-afectado-a-datos-personales-de-aficionados).
- El acceso fue entre el 14 y el 16 de noviembre. El 16 se aplicaron las medidas de contención.
- Afecta a datos personales de usuarios registrados en servicios digitales de LaLiga y de algunos clubes. LaLiga dice que el incidente se limitó a esa plataforma.
- LaLiga lo ha notificado a la AEPD y lo ha denunciado ante la Unidad Central de Ciberdelincuencia de la Policía Nacional.
- Varios clubes han avisado a sus aficionados. El [CD Leganés](https://www.cdleganes.com/comunicado-oficial-sobre-seguridad-de-la-informacion-y-proteccion-de-datos-personales), por ejemplo, habla de datos identificativos y de contacto.

## Lo que aún no se sabe
- Cuántas personas están afectadas. LaLiga dice que el alcance sigue en análisis.
- Qué categorías de datos exactas, más allá de lo que han concretado algunos clubes.
- Cómo entró el atacante y quién es. A fecha de hoy no he visto ninguna reivindicación pública.

## Qué falló, probablemente
No se ha publicado cómo entraron, y no voy a especular con eso. Lo que sí se ve es un patrón conocido: una sola plataforma conectada a varios clubes concentra datos de mucha gente, así que un único acceso indebido tiene un alcance enorme. Cuantas más organizaciones comparten una plataforma, más cuentas de administración, integraciones y credenciales hay que vigilar.

## Qué aprendo para una pyme
1. **Ten claro dónde están los datos de tus clientes.** La tienda online, el programa de fidelización o el CRM de un proveedor guardan tus datos aunque el servidor no sea tuyo. Si no sabes qué proveedores los tocan, no puedes medir el riesgo.
2. **Prepara la notificación antes de necesitarla.** Una brecha con riesgo para las personas se notifica a la AEPD en 72 horas, y ese plazo se va volando si nadie sabe qué hacer: [cómo hacerlo](/blog/post/brecha-de-datos-como-notificar-a-la-aepd-en-72-horas/).
3. **Avisa a tus clientes con mensajes concretos.** Lo mejor de algunos comunicados de clubes es que dicen qué no van a pedir nunca: contraseñas, claves, datos bancarios ni pagos. Eso frena el phishing que suele llegar después de una filtración.

## Si eres usuario afectado
- Desconfía de correos, SMS o llamadas que hablen de LaLiga, de tu club, de entradas o de abonos y te pidan datos o pagos. Los datos de contacto filtrados sirven sobre todo para eso.
- No se ha confirmado que se filtraran contraseñas. Aun así, si usabas la misma en otros servicios, es buen momento para cambiarla. Puedes [comprobar si una contraseña está filtrada sin enviársela a nadie](/blog/post/comprobar-si-una-contrasena-esta-filtrada-sin-enviarsela-a-nadie/).
- Activa la verificación en dos pasos donde puedas, mejor con app o llave que por SMS ([por qué](/blog/post/mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta/)).
- Si ya has hecho clic en algo raro, aquí tienes [qué hacer ahora](/blog/post/he-hecho-clic-en-un-phishing-que-hacer-ahora/).

Fuentes: [comunicado de LaLiga](https://www.laliga.com/noticias/laliga-ha-sido-victima-de-un-ciberataque-que-ha-afectado-a-datos-personales-de-aficionados), [comunicado del CD Leganés](https://www.cdleganes.com/comunicado-oficial-sobre-seguridad-de-la-informacion-y-proteccion-de-datos-personales) y [BleepingComputer](https://bleepingcomputer.com/news/security/spanish-laliga-confirms-hackers-stole-soccer-fans-personal-data).
