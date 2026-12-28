/**
 * Mapas de traduccion de articulos: ES -> CA y ES -> EN (el mismo contenido).
 * ---------------------------------------------------------------------------
 * Cada idioma tiene su lista en src/data/snapshot/posts.<lang>.json con sus
 * propios slugs, asi que nada alli dice que dos entradas son el mismo articulo. Este mapa lo declara, y de el salen los hreflang de los
 * articulos (sin hreflang, Google puede tomar la version catalana por una
 * copia de la castellana en vez de por su traduccion).
 *
 * Si cambias un slug en el snapshot, cambialo aqui: postTranslations.test.ts
 * vigila que la relacion siga siendo 1 a 1.
 */
import type { Lang } from '../i18n/ui';

export const POST_TRANSLATIONS_CA: Readonly<Record<string, string>> = {
  'reglamento-de-ia-de-la-ue-que-obliga-a-una-pyme': 'reglament-dia-de-la-ue-que-obliga-a-una-pime',
  'ciberseguridad-2026-lo-que-cambio-para-una-pyme': 'ciberseguretat-2026-que-va-canviar-per-a-una-pime',
  'nis2-en-espana-estado-octubre-2026': 'nis2-a-espanya-estat-octubre-2026',
  'joiner-mover-leaver-cuentas-huerfanas': 'joiner-mover-leaver-comptes-orfes',
  'acceso-condicional-microsoft-365-politicas-base': 'acces-condicional-microsoft-365-politiques-base',
  'business-email-compromise-senales-en-microsoft-365': 'business-email-compromise-senyals-a-microsoft-365',
  'secretos-en-repositorios-como-se-filtran-y-como-evitarlo': 'secrets-en-repositoris-com-es-filtren-i-com-evitar-ho',
  'errores-de-configuracion-cloud-mas-comunes': 'errors-de-configuracio-al-cloud-mes-repetits',
  'xdr-vs-siem-vs-edr-diferencias-en-un-soc': 'xdr-siem-i-edr-diferencies-en-un-soc',
  'minimo-privilegio-en-microsoft-entra-id': 'minim-privilegi-a-microsoft-entra-id',
  'spf-dkim-dmarc-de-p-none-a-p-reject': 'spf-dkim-i-dmarc-de-p-none-a-p-reject',
  'mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta': 'mfa-resistent-al-phishing-per-que-sms-ja-no-basta',
  'el-desacuerdo-entre-clasificadores-pierde-contra-algo-mas-simple': 'el-desacord-entre-classificadors-perd-contra-alguna-cosa-mes-simple',
  'lo-que-da-tiempo-a-aprender-en-24-horas-de-hackathon': 'el-que-dona-temps-a-aprendre-en-24-hores-de-hackathon',
  'revocar-un-token-sin-derribar-la-sesion-entera': 'revocar-un-token-sense-enderrocar-la-sessio-sencera',
  'blue-team-hub-por-que-quite-el-cristal-esmerilado': 'blue-team-hub-per-que-vaig-treure-el-vidre-esmerilat',
  'vigilar-el-catalogo-kev-de-cisa-sin-servidor': 'vigilar-el-cataleg-kev-de-cisa-sense-servidor',
  'active-directory-los-primeros-diez-cambios-en-cualquier-dominio-nuevo': 'active-directory-els-deu-primers-canvis-en-qualsevol-domini-nou',
  'de-soporte-tecnico-a-soc-lo-que-cambio-no-fue-el-puesto': 'de-suport-tecnic-a-soc-el-que-va-canviar-no-va-ser-el-lloc',
  'hardening-fortigate-antes-de-dar-un-despliegue-por-bueno': 'hardening-de-fortigate-abans-de-donar-un-desplegament-per-bo',
  'priorizar-cves-sin-fiarse-solo-del-cvss': 'prioritzar-cve-sense-refiar-se-nomes-del-cvss',
  'automatizar-el-informe-semanal-del-soc-con-python': 'automatitzar-informe-setmanal-del-soc-amb-python',
  'clasificar-phishing-en-el-navegador-sin-mandar-la-url': 'classificar-phishing-al-navegador-sense-enviar-la-url',
  'triaje-de-alertas-en-un-soc-en-que-orden-mirar': 'triatge-alertes-en-un-soc-en-quin-ordre-mirar',
  'comprobar-si-una-contrasena-esta-filtrada-sin-enviarsela-a-nadie': 'comprovar-si-una-contrasenya-esta-filtrada-sense-enviar-la-a-ningu',
  'que-hace-un-analista-soc-un-dia-de-trabajo-real': 'que-fa-un-analista-soc-un-dia-de-feina-real',
  'ciberseguridad-para-pymes-en-barcelona-diez-medidas': 'ciberseguretat-per-a-pimes-a-barcelona-i-badalona-deu-mesures',
  'he-hecho-clic-en-un-phishing-que-hacer-ahora': 'he-fet-clic-a-un-phishing-que-fer-ara-mateix',
  'ransomware-que-hacer-en-las-primeras-24-horas': 'ransomware-que-fer-en-les-primeres-24-hores',
  'certificaciones-para-empezar-como-analista-soc': 'certificacions-per-comencar-com-a-analista-soc-quines-valen-la-pena',
  'auditar-permisos-de-microsoft-365-en-una-tarde': 'auditar-els-permisos-de-microsoft-365-en-una-tarda',
  'ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano': 'ia-al-soc-que-automatitza-avui-i-que-continua-sent-huma',
  'eventos-de-windows-para-triaje-soc-4624-4625-4688': 'esdeveniments-de-windows-per-al-triatge-soc-4624-4625-4688',
  'kql-para-analistas-soc-consultas-base-defender': 'kql-per-a-analistes-soc-consultes-base-a-defender',
  'ciberataque-o-ciberestafa-en-badalona-a-quien-llamar-y-que-hacer': 'ciberatac-o-ciberestafa-a-badalona-a-qui-trucar-i-que-fer',
  'acceso-condicional-errores-que-bloquean-a-toda-la-empresa': 'acces-condicional-els-errors-que-bloquegen-tota-lempresa',
  'ai-soc-analyst-que-hace-un-agente-y-que-no': 'analista-soc-amb-ia-que-fa-un-agent-i-que-continua-fent-una-persona',
  'asix-o-ciberseguridad-que-estudiar-para-entrar-en-un-soc': 'asix-o-ciberseguretat-que-estudiar-per-entrar-en-un-soc',
  'aviso-del-catalogo-kev-de-cisa-que-hacer-en-48-horas': 'un-avis-del-cataleg-kev-de-cisa-que-fer-les-primeres-48-hores',
  'brecha-de-datos-como-notificar-a-la-aepd-en-72-horas': 'bretxa-de-dades-com-notificar-a-laepd-en-72-hores',
  'como-analizar-un-correo-sospechoso-paso-a-paso': 'com-analitzar-un-correu-sospitos-pas-a-pas-capcaleres-i-enllacos',
  'como-escribir-un-buen-ticket-de-incidente-en-un-soc': 'com-escriure-un-bon-tiquet-d-incident-en-un-soc',
  'como-preparar-la-sc-200-security-operations-analyst': 'com-preparar-la-sc-200-microsoft-security-operations-analyst',
  'consent-phishing-apps-oauth-maliciosas-en-microsoft-365': 'consent-phishing-aplicacions-oauth-malicioses-a-microsoft-365',
  'cuenta-microsoft-365-comprometida-playbook-de-respuesta': 'compte-de-microsoft-365-compromes-playbook-de-resposta',
  'cuentas-break-glass-en-entra-id': 'comptes-break-glass-a-entra-id-com-crear-los-i-vigilar-los',
  'cv-de-analista-soc-junior-estructura-y-ejemplos': 'cv-d-analista-soc-junior-estructura-i-exemples',
  'defender-for-office-365-safe-links-y-safe-attachments': 'defender-for-office-365-safe-links-i-safe-attachments-configuracio-base',
  'enriquecer-iocs-con-apis-publicas-en-python': 'enriquir-iocs-amb-apis-publiques-en-python-sense-dades-de-clients',
  'epss-explicado-probabilidad-de-explotacion-de-una-cve': 'epss-explicat-la-probabilitat-que-explotin-una-cve',
  'esquema-nacional-de-seguridad-ens-para-pymes': 'esquema-nacional-de-seguretat-ens-per-a-pimes-per-on-comencar',
  'estafas-de-navidad-paqueteria-tiendas-falsas-y-bizum': 'estafes-de-nadal-paqueteria-botigues-falses-i-bizum',
  'evidencias-y-cadena-de-custodia-en-un-incidente': 'evidencies-i-cadena-de-custodia-en-un-incident-per-a-no-forenses',
  'falsos-positivos-en-un-soc-como-reducirlos': 'falsos-positius-en-un-soc-com-reduir-los-sense-perdre-deteccions',
  'fin-de-soporte-de-windows-10-que-hacer-con-los-equipos-que-quedan': 'final-del-suport-de-windows-10-que-fer-amb-els-equips-que-queden',
  'gestion-de-parches-en-una-pyme-un-proceso-mensual': 'gestio-de-pedacos-en-una-pime-un-proces-mensual-que-es-soste',
  'home-lab-de-soc-gratis-wazuh-y-sysmon-en-una-tarde': 'home-lab-de-soc-gratis-wazuh-sysmon-en-una-tarda',
  'intune-baseline-de-seguridad-para-portatiles-de-pyme': 'intune-baseline-de-seguretat-per-als-portatils-duna-pime',
  'ioc-ioa-y-ttp-que-es-cada-cosa': 'ioc-ioa-i-ttp-que-es-cada-cosa-i-quin-fer-servir-en-cacar',
  'iso-27001-ens-y-soc-2-cual-te-piden': 'iso-27001-ens-i-soc-2-quin-et-demanen-i-quin-et-conve',
  'mis-datos-salen-en-una-filtracion-que-hacer': 'les-meves-dades-surten-en-una-filtracio-que-fer-en-30-minuts',
  'mitre-attack-para-analistas-junior-como-usarlo': 'mitre-attack-per-a-analistes-junior-com-fer-lo-servir-de-debo',
  'movimiento-lateral-en-windows-eventos-4648-4672-5140': 'moviment-lateral-a-windows-els-esdeveniments-4648-4672-i-5140',
  'nis2-checklist-para-pymes-proveedoras': 'nis2-checklist-per-a-pimes-proveidores-dentitats-obligades',
  'passkeys-en-microsoft-365-guia-de-despliegue-para-pymes': 'passkeys-a-microsoft-365-guia-de-desplegament-per-a-una-pime',
  'password-spraying-en-entra-id-que-ver-en-los-sign-in-logs': 'password-spraying-a-entra-id-que-mirar-als-registres-d-inici-de-sessio',
  'pegar-logs-en-un-chatbot-que-datos-no-deben-salir': 'enganxar-logs-en-un-xatbot-quines-dades-no-han-de-sortir-de-lempresa',
  'portfolio-de-analista-soc-junior-que-ensenar': 'portfoli-d-analista-soc-junior-que-ensenyar-i-que-no',
  'powershell-para-analistas-soc-comandos-de-cada-semana': 'powershell-per-a-analistes-soc-10-comandes-que-faig-servir-cada-setmana',
  'prompt-injection-en-agentes-que-es-y-como-se-mitiga': 'prompt-injection-en-agents-que-es-i-com-es-mitiga',
  'que-es-un-siem-y-como-elegir-uno-para-una-pyme': 'que-es-un-siem-i-com-triar-ne-un-per-a-una-pime',
  'que-vigilar-en-2027-tendencias-de-ciberseguridad-para-pymes': 'que-vigilar-el-2027-7-tendencies-de-ciberseguretat-que-afecten-les-pimes',
  'revisiones-de-acceso-en-entra-id-la-limpieza-trimestral': 'revisions-dacces-a-entra-id-la-neteja-trimestral',
  'sbom-para-pymes-saber-que-software-tienes': 'sbom-per-a-pimes-saber-quin-programari-tens-abans-de-la-propera-log4shell',
  'soar-o-scripts-cuando-automatizar-un-runbook': 'soar-o-scripts-quan-automatitzar-un-runbook',
  'sysmon-configuracion-minima-para-triaje': 'sysmon-la-configuracio-minima-que-si-aporta-en-un-triatge',
  'threat-hunting-con-kql-cinco-hipotesis-para-empezar': 'threat-hunting-amb-kql-5-hipotesis-per-comencar',
  'turnos-y-guardias-en-un-soc-24x7': 'torns-i-guardies-en-un-soc-24x7-com-es-de-veritat',
  'balance-incibe-2025-lo-que-dicen-las-cifras': 'balanc-dincibe-del-2025-el-que-diuen-les-xifres',
  'brecha-de-laliga-noviembre-2026-que-paso-y-que-aprender': 'bretxa-de-laliga-novembre-2026-que-va-passar-i-que-aprendre',
  'cve-2026-123890-vcenter-me-afecta-que-hacer': 'cve-2026-123890-vcenter-m-afecta-que-cal-fer',
  'patch-tuesday-noviembre-2026-que-parchear-primero': 'patch-tuesday-novembre-2026-que-pedacar-primer',
  'reglas-asr-de-defender-como-pasar-de-auditoria-a-bloqueo-sin-romper-nada': 'regles-asr-de-defender-com-passar-d-auditoria-a-bloqueig-sense-trencar-res',
  'sigue-windows-10-recibiendo-actualizaciones-de-seguridad-si-hasta-octubre-de-2027': 'segueix-windows-10-rebent-actualitzacions-de-seguretat-si-fins-a-l-octubre-de-2027',
  'colonial-pipeline-como-una-vpn-antigua-sin-mfa-paro-un-oleoducto': 'colonial-pipeline-com-una-vpn-antiga-sense-mfa-va-aturar-un-oleoducte',
  'kerberoasting-despues-de-rc4-que-cambia-y-como-detectarlo-con-el-evento-4769': 'kerberoasting-despres-de-rc4-que-canvia-i-com-detectar-lo-amb-l-esdeveniment-4769',
};

/**
 * Mapa articulo ES -> articulo EN. Misma fuente de verdad que el de CA: la
 * clave es siempre el slug espanol, el articulo "ancla" del grupo. Solo hay
 * 11 articulos en ingles (posts.en.json); el resto no tiene version EN y no
 * declara hreflang a ella.
 */
export const POST_TRANSLATIONS_EN: Readonly<Record<string, string>> = {
  'reglamento-de-ia-de-la-ue-que-obliga-a-una-pyme': 'eu-ai-act-what-a-small-business-using-ai-must-do',
  'ciberseguridad-2026-lo-que-cambio-para-una-pyme': 'cybersecurity-2026-what-changed-for-a-small-business',
  'ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano': 'ai-in-the-soc-what-it-automates-today-and-what-stays-human',
  'eventos-de-windows-para-triaje-soc-4624-4625-4688': 'windows-events-for-soc-triage-4624-4625-4688',
  'kql-para-analistas-soc-consultas-base-defender': 'kql-for-soc-analysts-base-queries-in-defender',
  'active-directory-los-primeros-diez-cambios-en-cualquier-dominio-nuevo': 'active-directory-first-ten-changes-on-any-new-domain',
  'comprobar-si-una-contrasena-esta-filtrada-sin-enviarsela-a-nadie': 'check-if-a-password-leaked-without-sending-it-to-anyone',
  'xdr-vs-siem-vs-edr-diferencias-en-un-soc': 'xdr-vs-siem-vs-edr-differences-in-a-soc',
  'mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta': 'phishing-resistant-mfa-why-sms-is-no-longer-enough',
  'que-hace-un-analista-soc-un-dia-de-trabajo-real': 'what-does-a-soc-analyst-do-a-real-workday',
  'he-hecho-clic-en-un-phishing-que-hacer-ahora': 'clicked-a-phishing-link-what-to-do-now',
  'ciberseguridad-para-pymes-en-barcelona-diez-medidas': 'cybersecurity-for-small-businesses-in-barcelona-ten-measures',
  'ciberataque-o-ciberestafa-en-badalona-a-quien-llamar-y-que-hacer': 'cyberattack-or-online-scam-in-badalona-who-to-call-and-what-to-do',
  'acceso-condicional-errores-que-bloquean-a-toda-la-empresa': 'conditional-access-mistakes-that-lock-out-the-whole-company',
  'acceso-condicional-microsoft-365-politicas-base': 'conditional-access-microsoft-365-baseline-policies',
  'ai-soc-analyst-que-hace-un-agente-y-que-no': 'ai-soc-analyst-what-an-agent-does-and-what-a-person-still-does',
  'asix-o-ciberseguridad-que-estudiar-para-entrar-en-un-soc': 'asix-or-cybersecurity-what-to-study-to-get-into-a-soc',
  'auditar-permisos-de-microsoft-365-en-una-tarde': 'audit-microsoft-365-permissions-in-one-afternoon',
  'automatizar-el-informe-semanal-del-soc-con-python': 'automating-the-weekly-soc-report-with-python',
  'aviso-del-catalogo-kev-de-cisa-que-hacer-en-48-horas': 'cisa-kev-alert-what-to-do-in-the-first-48-hours',
  'blue-team-hub-por-que-quite-el-cristal-esmerilado': 'blue-team-hub-why-i-removed-the-frosted-glass-from-my-own-tool',
  'brecha-de-datos-como-notificar-a-la-aepd-en-72-horas': 'data-breach-how-to-notify-the-aepd-within-72-hours',
  'business-email-compromise-senales-en-microsoft-365': 'business-email-compromise-signals-in-microsoft-365',
  'certificaciones-para-empezar-como-analista-soc': 'certifications-to-start-as-soc-analyst',
  'clasificar-phishing-en-el-navegador-sin-mandar-la-url': 'classifying-phishing-in-the-browser-without-sending-the-url',
  'como-analizar-un-correo-sospechoso-paso-a-paso': 'how-to-analyze-a-suspicious-email-step-by-step-headers-and-links',
  'como-escribir-un-buen-ticket-de-incidente-en-un-soc': 'how-to-write-a-good-incident-ticket-in-a-soc',
  'como-preparar-la-sc-200-security-operations-analyst': 'how-to-prepare-for-sc-200-security-operations-analyst',
  'consent-phishing-apps-oauth-maliciosas-en-microsoft-365': 'consent-phishing-malicious-oauth-apps-in-microsoft-365',
  'cuenta-microsoft-365-comprometida-playbook-de-respuesta': 'compromised-microsoft-365-account-response-playbook',
  'cuentas-break-glass-en-entra-id': 'break-glass-accounts-in-entra-id-create-and-monitor',
  'cv-de-analista-soc-junior-estructura-y-ejemplos': 'junior-soc-analyst-resume-structure-and-examples',
  'de-soporte-tecnico-a-soc-lo-que-cambio-no-fue-el-puesto': 'from-tech-support-to-soc-what-changed-was-not-the-job-title',
  'defender-for-office-365-safe-links-y-safe-attachments': 'defender-for-office-365-safe-links-safe-attachments-baseline',
  'el-desacuerdo-entre-clasificadores-pierde-contra-algo-mas-simple': 'classifier-disagreement-loses-to-something-far-simpler',
  'enriquecer-iocs-con-apis-publicas-en-python': 'enriching-iocs-with-public-apis-in-python-no-customer-data',
  'epss-explicado-probabilidad-de-explotacion-de-una-cve': 'epss-explained-probability-a-cve-will-be-exploited',
  'errores-de-configuracion-cloud-mas-comunes': 'most-common-cloud-misconfigurations',
  'esquema-nacional-de-seguridad-ens-para-pymes': 'spain-ens-security-scheme-for-small-businesses',
  'estafas-de-navidad-paqueteria-tiendas-falsas-y-bizum': 'christmas-scams-parcel-delivery-fake-shops-and-bizum',
  'evidencias-y-cadena-de-custodia-en-un-incidente': 'evidence-and-chain-of-custody-in-an-incident',
  'falsos-positivos-en-un-soc-como-reducirlos': 'false-positives-in-a-soc-how-to-reduce-them-without-losing-detections',
  'fin-de-soporte-de-windows-10-que-hacer-con-los-equipos-que-quedan': 'windows-10-end-of-support-what-to-do-with-the-machines-you-have-left',
  'gestion-de-parches-en-una-pyme-un-proceso-mensual': 'patch-management-small-business-monthly-process',
  'hardening-fortigate-antes-de-dar-un-despliegue-por-bueno': 'fortigate-hardening-what-i-check-before-signing-off-a-deployment',
  'home-lab-de-soc-gratis-wazuh-y-sysmon-en-una-tarde': 'free-soc-home-lab-wazuh-sysmon-in-one-afternoon',
  'intune-baseline-de-seguridad-para-portatiles-de-pyme': 'intune-security-baseline-for-small-business-laptops',
  'ioc-ioa-y-ttp-que-es-cada-cosa': 'ioc-ioa-and-ttp-what-each-one-is-and-which-to-use-when-hunting',
  'iso-27001-ens-y-soc-2-cual-te-piden': 'iso-27001-ens-soc-2-which-one-to-choose',
  'joiner-mover-leaver-cuentas-huerfanas': 'orphaned-accounts-joiner-mover-leaver-failure',
  'lo-que-da-tiempo-a-aprender-en-24-horas-de-hackathon': 'what-you-learn-building-a-water-sensor-in-24-hours',
  'minimo-privilegio-en-microsoft-entra-id': 'least-privilege-in-microsoft-entra-id-in-practice',
  'mis-datos-salen-en-una-filtracion-que-hacer': 'my-data-is-in-a-leak-what-to-do-in-30-minutes',
  'mitre-attack-para-analistas-junior-como-usarlo': 'mitre-attack-for-junior-analysts-how-to-actually-use-it',
  'movimiento-lateral-en-windows-eventos-4648-4672-5140': 'lateral-movement-in-windows-events-4648-4672-and-5140',
  'nis2-checklist-para-pymes-proveedoras': 'nis2-checklist-for-small-businesses-that-supply-regulated-entities',
  'nis2-en-espana-estado-octubre-2026': 'nis2-in-spain-status-october-2026',
  'passkeys-en-microsoft-365-guia-de-despliegue-para-pymes': 'passkeys-in-microsoft-365-rollout-guide-for-small-businesses',
  'password-spraying-en-entra-id-que-ver-en-los-sign-in-logs': 'password-spraying-in-entra-id-what-to-look-for-in-the-sign-in-logs',
  'pegar-logs-en-un-chatbot-que-datos-no-deben-salir': 'pasting-logs-into-a-chatbot-what-data-must-never-leave-your-company',
  'portfolio-de-analista-soc-junior-que-ensenar': 'junior-soc-analyst-portfolio-what-to-show-and-what-not',
  'powershell-para-analistas-soc-comandos-de-cada-semana': 'powershell-for-soc-analysts-10-commands-i-use-every-week',
  'priorizar-cves-sin-fiarse-solo-del-cvss': 'prioritizing-cves-without-relying-on-cvss-alone',
  'prompt-injection-en-agentes-que-es-y-como-se-mitiga': 'prompt-injection-in-agents-what-it-is-and-how-to-mitigate-it',
  'que-es-un-siem-y-como-elegir-uno-para-una-pyme': 'what-is-a-siem-and-how-to-choose-one-for-a-small-business',
  'que-vigilar-en-2027-tendencias-de-ciberseguridad-para-pymes': 'what-to-watch-in-2027-7-cybersecurity-trends-that-affect-small-businesses',
  'ransomware-que-hacer-en-las-primeras-24-horas': 'ransomware-what-to-do-first-24-hours',
  'revisiones-de-acceso-en-entra-id-la-limpieza-trimestral': 'access-reviews-in-entra-id-the-quarterly-cleanup',
  'revocar-un-token-sin-derribar-la-sesion-entera': 'revoking-a-token-without-tearing-down-the-whole-session',
  'sbom-para-pymes-saber-que-software-tienes': 'sbom-for-small-businesses-know-your-software-before-next-log4shell',
  'secretos-en-repositorios-como-se-filtran-y-como-evitarlo': 'secrets-in-repositories-how-they-leak-and-how-to-prevent-it',
  'soar-o-scripts-cuando-automatizar-un-runbook': 'soar-or-scripts-when-to-automate-a-runbook',
  'spf-dkim-dmarc-de-p-none-a-p-reject': 'spf-dkim-dmarc-from-p-none-to-p-reject',
  'sysmon-configuracion-minima-para-triaje': 'sysmon-the-minimum-configuration-that-pays-off-in-triage',
  'threat-hunting-con-kql-cinco-hipotesis-para-empezar': 'threat-hunting-with-kql-5-hypotheses-to-get-started',
  'triaje-de-alertas-en-un-soc-en-que-orden-mirar': 'soc-alert-triage-what-to-look-at-first',
  'turnos-y-guardias-en-un-soc-24x7': 'shifts-and-on-call-in-a-24x7-soc',
  'vigilar-el-catalogo-kev-de-cisa-sin-servidor': 'monitoring-the-cisa-kev-catalog-without-keeping-a-server-running',
  'balance-incibe-2025-lo-que-dicen-las-cifras': 'incibe-2025-review-what-the-numbers-say-and-what-they-dont',
  'brecha-de-laliga-noviembre-2026-que-paso-y-que-aprender': 'laliga-breach-november-2026-what-happened-and-what-to-learn',
  'cve-2026-123890-vcenter-me-afecta-que-hacer': 'cve-2026-123890-vcenter-am-i-affected-and-what-to-do',
  'patch-tuesday-noviembre-2026-que-parchear-primero': 'november-2026-patch-tuesday-what-to-patch-first',
  'reglas-asr-de-defender-como-pasar-de-auditoria-a-bloqueo-sin-romper-nada': 'defender-asr-rules-how-to-go-from-audit-to-block-without-breaking-anything',
  'sigue-windows-10-recibiendo-actualizaciones-de-seguridad-si-hasta-octubre-de-2027': 'is-windows-10-still-getting-security-updates-yes-until-october-2027',
  'colonial-pipeline-como-una-vpn-antigua-sin-mfa-paro-un-oleoducto': 'colonial-pipeline-how-an-old-vpn-without-mfa-shut-down-a-pipeline',
  'kerberoasting-despues-de-rc4-que-cambia-y-como-detectarlo-con-el-evento-4769': 'kerberoasting-after-rc4-what-changes-and-how-to-detect-it-with-event-4769',
};

const ES_BY_CA: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(POST_TRANSLATIONS_CA).map(([es, ca]) => [ca, es]),
);

const ES_BY_EN: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(POST_TRANSLATIONS_EN).map(([es, en]) => [en, es]),
);

export function enSlugFor(esSlug: string): string | undefined {
  return POST_TRANSLATIONS_EN[esSlug];
}

export function caSlugFor(esSlug: string): string | undefined {
  return POST_TRANSLATIONS_CA[esSlug];
}

export function esSlugFor(caSlug: string): string | undefined {
  return ES_BY_CA[caSlug];
}

export type PostLang = 'es' | 'ca' | 'en';

/**
 * Slugs de un articulo en cada idioma (solo los PUBLICADOS en este build),
 * o undefined si no tiene ninguna traduccion publicada. La version espanola
 * es el ancla, pero tambien se exige que este publicada. `published` son los
 * slugs que la API devuelve de verdad por idioma: si el mapa dice que existe
 * una version pero todavia no se ha importado a la base de datos, no se
 * anuncia (un hreflang a una pagina que no existe es peor que no ponerlo).
 */
export function postGroup(
  lang: PostLang,
  slug: string,
  published: { es: ReadonlySet<string>; ca?: ReadonlySet<string>; en?: ReadonlySet<string> },
): Partial<Record<PostLang, string>> | undefined {
  const es = lang === 'es' ? slug : lang === 'ca' ? esSlugFor(slug) : ES_BY_EN[slug];
  if (!es || !published.es.has(es)) return undefined;
  const ca = caSlugFor(es);
  const en = enSlugFor(es);
  const group: Partial<Record<PostLang, string>> = { es };
  if (ca && published.ca?.has(ca)) group.ca = ca;
  if (en && published.en?.has(en)) group.en = en;
  return Object.keys(group).length > 1 ? group : undefined;
}

const POST_PREFIX: Record<PostLang, string> = { es: '/blog/post/', ca: '/ca/blog/post/', en: '/en/blog/post/' };

/**
 * Alternos hreflang de un articulo, o undefined si no tiene traduccion
 * publicada. Es RECIPROCO: las paginas ES, CA y EN de un mismo articulo
 * obtienen exactamente el mismo conjunto (cada una se lista a si misma y a
 * las demas), porque todas pasan por postGroup con los mismos publicados.
 */
export function postAlternates(
  lang: PostLang,
  slug: string,
  publishedCa: ReadonlySet<string>,
  publishedEn: ReadonlySet<string> = new Set(),
  // Por defecto, todos los slugs ES del mapa; las paginas pasan los publicados de verdad.
  publishedEs: ReadonlySet<string> = new Set(Object.keys(POST_TRANSLATIONS_CA)),
): Partial<Record<Lang, string>> | undefined {
  const group = postGroup(lang, slug, { es: publishedEs, ca: publishedCa, en: publishedEn });
  if (!group) return undefined;
  const out: Partial<Record<Lang, string>> = {};
  for (const l of ['es', 'ca', 'en'] as const) {
    if (group[l]) out[l] = `${POST_PREFIX[l]}${group[l]}/`;
  }
  return out;
}
