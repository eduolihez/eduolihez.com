---
slug: powershell-para-analistas-soc-comandos-de-cada-semana
title: "PowerShell para analistas SOC: 10 comandos que uso cada semana"
category: Automatización
tags: [powershell, windows, soc, triaje, automatizacion]
estado: BORRADOR (sin publicar; fecha real = día de publicación)
consulta: powershell analista soc
---

No hace falta dominar PowerShell para sacarle partido en un triaje. Con una decena de comandos cubres buena parte de lo que necesitas mirar en un equipo Windows.

## Los diez
| Comando | Para qué |
|---|---|
| `Get-WinEvent -FilterHashtable @{...}` | Filtrar eventos por log, ID y fecha |
| `Get-Process` | Procesos en ejecución |
| `Get-CimInstance Win32_Process` | Procesos con línea de comandos y padre |
| `Get-NetTCPConnection` | Conexiones abiertas y proceso asociado |
| `Get-ScheduledTask` | Tareas programadas (persistencia típica) |
| `Get-Service` | Servicios y su estado |
| `Get-LocalUser` / `Get-LocalGroupMember Administrators` | Cuentas y quién es administrador |
| `Get-FileHash` | Hash de un fichero sospechoso |
| `Get-ChildItem -Recurse` con filtro de fecha | Ficheros recién creados |
| `Export-Csv` | Guardar la salida para el ticket |

Para saber qué IDs buscar con el primero: [eventos de Windows para triaje](/blog/post/eventos-de-windows-para-triaje-soc-4624-4625-4688/).

## Precauciones
- Ejecuta en modo lectura: un triaje no debería cambiar nada.
- Guarda la salida con fecha y hora como evidencia.
- En un incidente real, prefiere la herramienta de respuesta de tu EDR, que deja registro.

<!-- TODO: probar cada comando en Windows 11 / PowerShell 5.1 y 7 y añadir ejemplos completos. -->
