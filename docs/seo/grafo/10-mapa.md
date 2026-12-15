# 10 · Mapa término → URL, canibalizaciones y huecos

El detalle término a término está en `grafo.md` / `grafo.html` (columna «Destino»). Reglas que lo ordenan:

| Intención | Página que la trabaja | Ejemplos |
|---|---|---|
| Nombre / marca (N1) | Portada del idioma (`/`, `/en/`, `/ca/`) | eduardo olivares, edu olivares, eduolihez |
| Nombre + rol (N1) | Página SOC del idioma | eduardo olivares analista soc |
| Rol + zona (N2) | Página SOC del idioma | analista soc badalona, soc analyst barcelona |
| Herramienta / tema (N2-N3) | El post del tema | kql defender, xdr vs siem, mfa resistente a phishing |
| Zona amplia + ayuda (N3) | Post de Badalona (respuesta) o de pymes (prevención) | ciberseguridad badalona, ciberataque badalona qué hacer, ciberseguridad pymes barcelona |

## Canibalizaciones revisadas
- **Portada vs página SOC**: la portada lleva el nombre en H1 y title; la SOC lleva el rol + zona en H1 y title. No compiten: el title de cada una empieza por cosas distintas.
- **Post de pymes vs post de Badalona**: el de pymes es prevención («diez medidas»); el de Badalona es respuesta («a quién llamar»). Se enlazan entre sí.
- **XDR vs SIEM**: un solo post por idioma. Las 5 variantes de la consulta («siem vs xdr», «edr vs siem»…) apuntan al mismo.
- **ES vs CA**: cada par está unido con hreflang (`postTranslations.ts`); Google no los trata como duplicados.

## Huecos cerrados hoy (7-dic)
- Badalona en ES/CA/EN (post nuevo) → cubre «ciberseguridad badalona», «ciberatac badalona què fer», «incibe 017», «agència de ciberseguretat incidents», «what to do after a cyberattack spain».
- EN: xdr vs siem, phishing resistant mfa, what does a soc analyst do, clicked a phishing link, cybersecurity small businesses barcelona.

## Huecos abiertos (todos son traducciones EN de posts que ya existen)
certs, fortigate, triaje, m365, ca365, entra, informe, carrera, hackathon, kev, clasif, bec, dmarc, nis2, ransom, secretos, cloud, cve, jml. Orden y calendario en `cola/`.
