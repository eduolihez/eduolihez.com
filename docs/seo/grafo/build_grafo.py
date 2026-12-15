# Grafo SEO/GEO de eduolihez.com: N1 (marca) -> N2 (rol, herramientas, zona) -> N3 (temas y zona amplia).
# Genera grafo.json, grafo.md y grafo.html. Valida recuentos (50/100/150), padres y que cada URL exista en dist/.
# Uso: python docs/seo/grafo/build_grafo.py   (desde la raiz del repo, con dist/ construido)
import json, os, sys, html

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..', '..'))
GSC = {r['query']: r for r in json.load(open(os.path.join(ROOT, 'datos', 'gsc-queries-90d.json'), encoding='utf-8'))}

# Destinos (rutas del sitio)
H = {'es': '/', 'en': '/en/', 'ca': '/ca/'}
SOC = {'es': '/analista-soc-barcelona/', 'en': '/en/soc-analyst-barcelona/', 'ca': '/ca/analista-soc-barcelona/'}
BLOG = {'es': '/blog/', 'en': '/en/blog/', 'ca': '/ca/blog/'}
CASOS = {'es': '/casos/', 'en': '/en/cases/', 'ca': '/ca/casos/'}
PROJ = '/projects/'
def post(lang, slug):
    return {'es': '/blog/post/', 'en': '/en/blog/post/', 'ca': '/ca/blog/post/'}[lang] + slug + '/'
P = {  # posts por clave (es, ca, en si existe; None = hueco)
    'pwd': ('comprobar-si-una-contrasena-esta-filtrada-sin-enviarsela-a-nadie', 'comprovar-si-una-contrasenya-esta-filtrada-sense-enviar-la-a-ningu', 'check-if-a-password-leaked-without-sending-it-to-anyone'),
    'triaje': ('triaje-de-alertas-en-un-soc-en-que-orden-mirar', 'triatge-alertes-en-un-soc-en-quin-ordre-mirar', None),
    'phishnav': ('clasificar-phishing-en-el-navegador-sin-mandar-la-url', 'classificar-phishing-al-navegador-sense-enviar-la-url', None),
    'informe': ('automatizar-el-informe-semanal-del-soc-con-python', 'automatitzar-informe-setmanal-del-soc-amb-python', None),
    'cve': ('priorizar-cves-sin-fiarse-solo-del-cvss', 'prioritzar-cve-sense-refiar-se-nomes-del-cvss', None),
    'fortigate': ('hardening-fortigate-antes-de-dar-un-despliegue-por-bueno', 'hardening-de-fortigate-abans-de-donar-un-desplegament-per-bo', None),
    'carrera': ('de-soporte-tecnico-a-soc-lo-que-cambio-no-fue-el-puesto', 'de-suport-tecnic-a-soc-el-que-va-canviar-no-va-ser-el-lloc', None),
    'ad': ('active-directory-los-primeros-diez-cambios-en-cualquier-dominio-nuevo', 'active-directory-els-deu-primers-canvis-en-qualsevol-domini-nou', 'active-directory-first-ten-changes-on-any-new-domain'),
    'kev': ('vigilar-el-catalogo-kev-de-cisa-sin-servidor', 'vigilar-el-cataleg-kev-de-cisa-sense-servidor', None),
    'token': ('revocar-un-token-sin-derribar-la-sesion-entera', 'revocar-un-token-sense-enderrocar-la-sessio-sencera', None),
    'hackathon': ('lo-que-da-tiempo-a-aprender-en-24-horas-de-hackathon', 'el-que-dona-temps-a-aprendre-en-24-hores-de-hackathon', None),
    'clasif': ('el-desacuerdo-entre-clasificadores-pierde-contra-algo-mas-simple', 'el-desacord-entre-classificadors-perd-contra-alguna-cosa-mes-simple', None),
    'mfa': ('mfa-resistente-a-phishing-por-que-el-sms-ya-no-basta', 'mfa-resistent-al-phishing-per-que-sms-ja-no-basta', None),
    'dmarc': ('spf-dkim-dmarc-de-p-none-a-p-reject', 'spf-dkim-i-dmarc-de-p-none-a-p-reject', None),
    'entra': ('minimo-privilegio-en-microsoft-entra-id', 'minim-privilegi-a-microsoft-entra-id', None),
    'xdr': ('xdr-vs-siem-vs-edr-diferencias-en-un-soc', 'xdr-siem-i-edr-diferencies-en-un-soc', None),
    'cloud': ('errores-de-configuracion-cloud-mas-comunes', 'errors-de-configuracio-al-cloud-mes-repetits', None),
    'secretos': ('secretos-en-repositorios-como-se-filtran-y-como-evitarlo', 'secrets-en-repositoris-com-es-filtren-i-com-evitar-ho', None),
    'bec': ('business-email-compromise-senales-en-microsoft-365', 'business-email-compromise-senyals-a-microsoft-365', None),
    'ca365': ('acceso-condicional-microsoft-365-politicas-base', 'acces-condicional-microsoft-365-politiques-base', None),
    'jml': ('joiner-mover-leaver-cuentas-huerfanas', 'joiner-mover-leaver-comptes-orfes', None),
    'nis2': ('nis2-en-espana-estado-octubre-2026', 'nis2-a-espanya-estat-octubre-2026', None),
    'diasoc': ('que-hace-un-analista-soc-un-dia-de-trabajo-real', 'que-fa-un-analista-soc-un-dia-de-feina-real', None),
    'pymes': ('ciberseguridad-para-pymes-en-barcelona-diez-medidas', 'ciberseguretat-per-a-pimes-a-barcelona-i-badalona-deu-mesures', None),
    'clic': ('he-hecho-clic-en-un-phishing-que-hacer-ahora', 'he-fet-clic-a-un-phishing-que-fer-ara-mateix', None),
    'ransom': ('ransomware-que-hacer-en-las-primeras-24-horas', 'ransomware-que-fer-en-les-primeres-24-hores', None),
    'certs': ('certificaciones-para-empezar-como-analista-soc', 'certificacions-per-comencar-com-a-analista-soc-quines-valen-la-pena', None),
    'm365': ('auditar-permisos-de-microsoft-365-en-una-tarde', 'auditar-els-permisos-de-microsoft-365-en-una-tarda', None),
    'kql': ('kql-para-analistas-soc-consultas-base-defender', 'kql-per-a-analistes-soc-consultes-base-a-defender', 'kql-for-soc-analysts-base-queries-in-defender'),
    'eventos': ('eventos-de-windows-para-triaje-soc-4624-4625-4688', 'esdeveniments-de-windows-per-al-triatge-soc-4624-4625-4688', 'windows-events-for-soc-triage-4624-4625-4688'),
    'ia': ('ia-en-el-soc-que-automatiza-hoy-y-que-sigue-siendo-humano', 'ia-al-soc-que-automatitza-avui-i-que-continua-sent-huma', 'ai-in-the-soc-what-it-automates-today-and-what-stays-human'),
}
def pt(key, lang):
    es, ca, en = P[key]
    slug = {'es': es, 'ca': ca, 'en': en}[lang]
    return post(lang, slug) if slug else 'HUECO:' + key + ':' + lang

# Formato: (termino, idioma, intencion, destino, padre, prioridad)
# intencion: nav (navegacional/marca), info, local, comp (comparativa), trans (contratar/ofertas)
N1 = [
    ('eduardo olivares', 'es', 'nav', H['es'], None, 'A'),
    ('edu olivares', 'es', 'nav', H['es'], 'eduardo olivares', 'A'),
    ('eduolihez', 'es', 'nav', H['es'], 'eduardo olivares', 'A'),
    ('eduolihez.com', 'es', 'nav', H['es'], 'eduolihez', 'B'),
    ('eduardo olivares hernández', 'es', 'nav', H['es'], 'eduardo olivares', 'A'),
    ('eduardo olivares ciberseguridad', 'es', 'nav', H['es'], 'eduardo olivares', 'A'),
    ('eduardo olivares analista soc', 'es', 'nav', SOC['es'], 'eduardo olivares', 'A'),
    ('eduardo olivares analista de ciberseguridad', 'es', 'nav', H['es'], 'eduardo olivares', 'A'),
    ('eduardo olivares badalona', 'es', 'nav', H['es'], 'eduardo olivares', 'A'),
    ('eduardo olivares barcelona', 'es', 'nav', H['es'], 'eduardo olivares', 'A'),
    ('eduardo olivares linkedin', 'es', 'nav', H['es'], 'eduardo olivares', 'B'),
    ('eduardo olivares github', 'es', 'nav', PROJ, 'eduardo olivares', 'B'),
    ('eduardo olivares cv', 'es', 'nav', H['es'], 'eduardo olivares', 'B'),
    ('eduardo olivares portfolio', 'es', 'nav', H['es'], 'eduardo olivares', 'B'),
    ('eduardo olivares blog', 'es', 'nav', BLOG['es'], 'eduardo olivares', 'B'),
    ('eduardo olivares certificaciones', 'es', 'nav', H['es'], 'eduardo olivares', 'B'),
    ('eduardo olivares proyectos', 'es', 'nav', PROJ, 'eduardo olivares', 'B'),
    ('edu olivares ciberseguridad', 'es', 'nav', H['es'], 'edu olivares', 'B'),
    ('edu olivares soc', 'es', 'nav', SOC['es'], 'edu olivares', 'B'),
    ('eduardo olivares blue team', 'es', 'nav', H['es'], 'eduardo olivares', 'B'),
    ('eduardo olivares trend vision one', 'es', 'nav', SOC['es'], 'eduardo olivares analista soc', 'C'),
    ('eduardo olivares contacto', 'es', 'nav', H['es'] + '#contacto', 'eduardo olivares', 'B'),
    ('eduardo olivares asir', 'es', 'nav', H['es'], 'eduardo olivares', 'C'),
    ('eduardo olivares analista soc l1 l2', 'es', 'nav', SOC['es'], 'eduardo olivares analista soc', 'B'),
    ('eduardo olivares kql', 'es', 'nav', pt('kql', 'es'), 'eduardo olivares blog', 'C'),
    ('eduardo olivares hackathon', 'es', 'nav', pt('hackathon', 'es'), 'eduardo olivares blog', 'C'),
    ('eduardo olivares youtube', 'es', 'nav', H['es'], 'eduardo olivares', 'C'),
    ('eduardo olivares ciberseguretat', 'ca', 'nav', H['ca'], 'eduardo olivares', 'A'),
    ('eduardo olivares analista de ciberseguretat', 'ca', 'nav', H['ca'], 'eduardo olivares ciberseguretat', 'A'),
    ('edu olivares ciberseguretat', 'ca', 'nav', H['ca'], 'edu olivares', 'B'),
    ('eduardo olivares badalona ciberseguretat', 'ca', 'nav', H['ca'], 'eduardo olivares badalona', 'B'),
    ('eduardo olivares bloc', 'ca', 'nav', BLOG['ca'], 'eduardo olivares blog', 'C'),
    ('eduardo olivares currículum', 'ca', 'nav', H['ca'], 'eduardo olivares cv', 'C'),
    ('eduardo olivares projectes', 'ca', 'nav', PROJ, 'eduardo olivares proyectos', 'C'),
    ('eduardo olivares asix', 'ca', 'nav', H['ca'], 'eduardo olivares asir', 'C'),
    ('eduolihez ciberseguretat', 'ca', 'nav', H['ca'], 'eduolihez', 'C'),
    ('eduardo olivares cybersecurity', 'en', 'nav', H['en'], 'eduardo olivares', 'A'),
    ('eduardo olivares soc analyst', 'en', 'nav', SOC['en'], 'eduardo olivares cybersecurity', 'A'),
    ('eduardo olivares cybersecurity analyst barcelona', 'en', 'nav', H['en'], 'eduardo olivares cybersecurity', 'B'),
    ('edu olivares cybersecurity', 'en', 'nav', H['en'], 'edu olivares', 'B'),
    ('eduardo olivares resume', 'en', 'nav', H['en'], 'eduardo olivares cybersecurity', 'B'),
    ('eduardo olivares blue team analyst', 'en', 'nav', H['en'], 'eduardo olivares cybersecurity', 'C'),
    ('eduolihez github', 'en', 'nav', PROJ, 'eduolihez', 'C'),
    ('eduolihez blog', 'en', 'nav', BLOG['en'], 'eduolihez', 'C'),
    ('eduardo olivares credly', 'en', 'nav', H['en'], 'eduardo olivares cybersecurity', 'C'),
    ('promptmaster', 'en', 'nav', '/apps/prompt-master/', 'eduolihez', 'B'),
    ('nowait eduolihez', 'en', 'nav', '/en/apps/nowait/', 'eduolihez', 'C'),
    ('password centinel', 'en', 'nav', '/en/apps/password-centinel/', 'eduolihez', 'C'),
    ('bincat', 'en', 'nav', PROJ, 'eduolihez', 'C'),
    ('blue team hub esmerilat', 'ca', 'nav', pt('carrera', 'ca').replace(P['carrera'][1], 'blue-team-hub-per-que-vaig-treure-el-vidre-esmerilat'), 'eduolihez', 'C'),
]

N2 = [
    # Rol + zona (es)
    ('analista soc badalona', 'es', 'local', SOC['es'], 'eduardo olivares analista soc', 'A'),
    ('analista soc barcelona', 'es', 'local', SOC['es'], 'eduardo olivares analista soc', 'A'),
    ('analista de ciberseguridad badalona', 'es', 'local', SOC['es'], 'eduardo olivares analista de ciberseguridad', 'A'),
    ('analista de ciberseguridad barcelona', 'es', 'local', SOC['es'], 'eduardo olivares analista de ciberseguridad', 'A'),
    ('soc badalona', 'es', 'local', SOC['es'], 'analista soc badalona', 'A'),
    ('blue team badalona', 'es', 'local', SOC['es'], 'eduardo olivares blue team', 'B'),
    ('blue team barcelona', 'es', 'local', SOC['es'], 'eduardo olivares blue team', 'B'),
    ('analista soc junior barcelona', 'es', 'trans', SOC['es'], 'analista soc barcelona', 'B'),
    ('analista soc l1', 'es', 'info', SOC['es'], 'eduardo olivares analista soc l1 l2', 'B'),
    ('analista soc l2', 'es', 'info', SOC['es'], 'eduardo olivares analista soc l1 l2', 'B'),
    ('analista soc', 'es', 'info', SOC['es'], 'eduardo olivares analista soc', 'A'),
    ('analista ciberseguridad remoto españa', 'es', 'trans', SOC['es'], 'eduardo olivares analista de ciberseguridad', 'C'),
    # Herramientas y competencias (es)
    ('analista trend vision one', 'es', 'info', SOC['es'], 'eduardo olivares trend vision one', 'B'),
    ('triaje de alertas vision one', 'es', 'info', pt('triaje', 'es'), 'analista trend vision one', 'B'),
    ('analista xdr', 'es', 'info', pt('xdr', 'es'), 'analista soc', 'C'),
    ('respuesta a incidentes analista', 'es', 'info', SOC['es'], 'analista soc', 'B'),
    ('kql defender', 'es', 'info', pt('kql', 'es'), 'eduardo olivares kql', 'A'),
    ('consultas kql microsoft defender', 'es', 'info', pt('kql', 'es'), 'kql defender', 'A'),
    ('threat hunting kql', 'es', 'info', pt('kql', 'es'), 'kql defender', 'B'),
    ('acceso condicional microsoft 365', 'es', 'info', pt('ca365', 'es'), 'analista soc', 'B'),
    ('auditoría seguridad microsoft 365', 'es', 'info', pt('m365', 'es'), 'acceso condicional microsoft 365', 'B'),
    ('auditoría seguridad o365', 'es', 'info', pt('m365', 'es'), 'auditoría seguridad microsoft 365', 'B'),
    ('mínimo privilegio entra id', 'es', 'info', pt('entra', 'es'), 'acceso condicional microsoft 365', 'B'),
    ('hardening fortigate', 'es', 'info', pt('fortigate', 'es'), 'analista soc', 'A'),
    ('fortinet nse certificación', 'es', 'info', H['es'] + '#certificaciones', 'eduardo olivares certificaciones', 'C'),
    ('certificaciones analista soc', 'es', 'info', pt('certs', 'es'), 'eduardo olivares certificaciones', 'A'),
    ('mejores cursos de seguridad soc', 'es', 'info', pt('certs', 'es'), 'certificaciones analista soc', 'A'),
    ('certificación soc 1 en españa', 'es', 'info', pt('certs', 'es'), 'certificaciones analista soc', 'C'),
    ('ai-900 azure ai fundamentals', 'es', 'info', H['es'] + '#certificaciones', 'eduardo olivares certificaciones', 'C'),
    ('domina la ia con gemini certificado', 'es', 'info', H['es'] + '#certificaciones', 'eduardo olivares certificaciones', 'C'),
    ('campañas de phishing simulado', 'es', 'info', SOC['es'], 'analista soc', 'B'),
    ('concienciación en ciberseguridad empleados', 'es', 'info', SOC['es'], 'campañas de phishing simulado', 'C'),
    ('automatizar informes soc python', 'es', 'info', pt('informe', 'es'), 'eduardo olivares analista soc', 'B'),
    ('python para analistas soc', 'es', 'info', pt('informe', 'es'), 'automatizar informes soc python', 'B'),
    ('triaje de phishing con ia', 'es', 'info', CASOS['es'], 'eduardo olivares proyectos', 'B'),
    ('ciclo asir ciberseguridad', 'es', 'info', H['es'], 'eduardo olivares asir', 'C'),
    ('de soporte técnico a soc', 'es', 'info', pt('carrera', 'es'), 'eduardo olivares analista soc', 'B'),
    ('portfolio analista soc', 'es', 'info', H['es'], 'eduardo olivares portfolio', 'B'),
    ('casos reales soc', 'es', 'info', CASOS['es'], 'eduardo olivares portfolio', 'C'),
    ('promptmaster extensión', 'es', 'nav', '/apps/prompt-master/', 'promptmaster', 'C'),
    # Rol + zona (ca)
    ('analista soc a badalona', 'ca', 'local', SOC['ca'], 'eduardo olivares analista de ciberseguretat', 'A'),
    ('analista soc a barcelona', 'ca', 'local', SOC['ca'], 'eduardo olivares analista de ciberseguretat', 'A'),
    ('analista de ciberseguretat badalona', 'ca', 'local', SOC['ca'], 'eduardo olivares analista de ciberseguretat', 'A'),
    ('analista de ciberseguretat barcelona', 'ca', 'local', SOC['ca'], 'eduardo olivares analista de ciberseguretat', 'A'),
    ('tècnic de ciberseguretat badalona', 'ca', 'local', SOC['ca'], 'analista de ciberseguretat badalona', 'B'),
    ('blue team catalunya', 'ca', 'local', SOC['ca'], 'eduardo olivares badalona ciberseguretat', 'C'),
    ('triatge d\'alertes soc', 'ca', 'info', pt('triaje', 'ca'), 'analista soc a barcelona', 'B'),
    ('resposta a incidents analista', 'ca', 'info', SOC['ca'], 'analista soc a barcelona', 'C'),
    ('consultes kql defender', 'ca', 'info', pt('kql', 'ca'), 'analista soc a barcelona', 'B'),
    ('accés condicional microsoft 365', 'ca', 'info', pt('ca365', 'ca'), 'analista soc a barcelona', 'C'),
    ('auditar permisos microsoft 365', 'ca', 'info', pt('m365', 'ca'), 'accés condicional microsoft 365', 'C'),
    ('mínim privilegi entra id', 'ca', 'info', pt('entra', 'ca'), 'accés condicional microsoft 365', 'C'),
    ('phishing simulat campanyes', 'ca', 'info', SOC['ca'], 'analista soc a barcelona', 'C'),
    ('conscienciació en ciberseguretat', 'ca', 'info', SOC['ca'], 'phishing simulat campanyes', 'C'),
    ('certificacions analista soc', 'ca', 'info', pt('certs', 'ca'), 'eduardo olivares ciberseguretat', 'B'),
    ('cicle asix ciberseguretat', 'ca', 'info', H['ca'], 'eduardo olivares asix', 'C'),
    ('python per a analistes soc', 'ca', 'info', pt('informe', 'ca'), 'analista soc a barcelona', 'C'),
    ('de suport tècnic a soc', 'ca', 'info', pt('carrera', 'ca'), 'eduardo olivares analista de ciberseguretat', 'C'),
    ('hardening fortigate català', 'ca', 'info', pt('fortigate', 'ca'), 'analista soc a barcelona', 'C'),
    ('portfoli analista de ciberseguretat', 'ca', 'info', H['ca'], 'eduardo olivares analista de ciberseguretat', 'C'),
    ('casos reals soc', 'ca', 'info', CASOS['ca'], 'eduardo olivares projectes', 'C'),
    # Rol + zona (en)
    ('soc analyst barcelona', 'en', 'local', SOC['en'], 'eduardo olivares soc analyst', 'A'),
    ('soc analyst badalona', 'en', 'local', SOC['en'], 'eduardo olivares soc analyst', 'A'),
    ('cybersecurity analyst barcelona', 'en', 'local', SOC['en'], 'eduardo olivares cybersecurity analyst barcelona', 'A'),
    ('cyber security expert barcelona', 'en', 'local', SOC['en'], 'cybersecurity analyst barcelona', 'B'),
    ('blue team analyst barcelona', 'en', 'local', SOC['en'], 'eduardo olivares blue team analyst', 'B'),
    ('junior soc analyst spain', 'en', 'trans', SOC['en'], 'eduardo olivares soc analyst', 'B'),
    ('soc analyst l1 l2', 'en', 'info', SOC['en'], 'eduardo olivares soc analyst', 'B'),
    ('soc analyst', 'en', 'info', SOC['en'], 'eduardo olivares soc analyst', 'A'),
    ('remote soc analyst spain', 'en', 'trans', SOC['en'], 'junior soc analyst spain', 'C'),
    ('trend vision one analyst', 'en', 'info', SOC['en'], 'eduardo olivares soc analyst', 'B'),
    ('vision one alert triage', 'en', 'info', 'HUECO:triaje:en', 'trend vision one analyst', 'B'),
    ('xdr analyst', 'en', 'info', 'HUECO:xdr:en', 'soc analyst', 'C'),
    ('kql for soc analysts', 'en', 'info', pt('kql', 'en'), 'eduardo olivares soc analyst', 'A'),
    ('defender kql queries', 'en', 'info', pt('kql', 'en'), 'kql for soc analysts', 'A'),
    ('defender kql', 'en', 'info', pt('kql', 'en'), 'kql for soc analysts', 'A'),
    ('advanced hunting kql examples', 'en', 'info', pt('kql', 'en'), 'kql for soc analysts', 'B'),
    ('windows event 4624 4625 4688', 'en', 'info', pt('eventos', 'en'), 'kql for soc analysts', 'B'),
    ('incident response analyst spain', 'en', 'trans', SOC['en'], 'soc analyst', 'C'),
    ('phishing triage tool', 'en', 'info', '/en/cases/', 'eduolihez github', 'B'),
    ('phishing simulation campaigns', 'en', 'info', SOC['en'], 'soc analyst', 'C'),
    ('security awareness training program', 'en', 'info', SOC['en'], 'phishing simulation campaigns', 'C'),
    ('microsoft 365 security audit', 'en', 'info', 'HUECO:m365:en', 'soc analyst', 'C'),
    ('conditional access baseline policies', 'en', 'info', 'HUECO:ca365:en', 'microsoft 365 security audit', 'C'),
    ('entra id least privilege', 'en', 'info', 'HUECO:entra:en', 'microsoft 365 security audit', 'C'),
    ('fortigate hardening', 'en', 'info', 'HUECO:fortigate:en', 'soc analyst', 'B'),
    ('fortigate hardening checklist', 'en', 'info', 'HUECO:fortigate:en', 'fortigate hardening', 'B'),
    ('ai-900 certification', 'en', 'info', H['en'] + '#certificaciones', 'eduardo olivares credly', 'C'),
    ('soc analyst certifications', 'en', 'info', 'HUECO:certs:en', 'eduardo olivares credly', 'A'),
    ('soc 1 certification in spain', 'en', 'info', 'HUECO:certs:en', 'soc analyst certifications', 'C'),
    ('soc analyst portfolio', 'en', 'info', H['en'], 'eduardo olivares resume', 'B'),
    ('cybersecurity portfolio example', 'en', 'info', H['en'], 'soc analyst portfolio', 'C'),
    ('python soc report automation', 'en', 'info', 'HUECO:informe:en', 'soc analyst', 'C'),
    ('from help desk to soc analyst', 'en', 'info', 'HUECO:carrera:en', 'soc analyst', 'C'),
    ('prompt master chrome extension', 'en', 'nav', '/en/apps/prompt-master/', 'promptmaster', 'C'),
    ('password leak checker extension', 'en', 'nav', '/en/apps/password-centinel/', 'password centinel', 'C'),
    ('24 hour hackathon lessons', 'en', 'info', 'HUECO:hackathon:en', 'eduolihez blog', 'C'),
    ('skip link shorteners', 'en', 'info', '/en/apps/password-centinel/', 'eduolihez github', 'C'),
    ('cisa kev monitoring serverless', 'en', 'info', 'HUECO:kev:en', 'eduolihez github', 'C'),
    ('ensemble disagreement phishing classifier', 'en', 'info', 'HUECO:clasif:en', 'phishing triage tool', 'C'),
]

N3 = [
    # Zona amplia (es)
    ('ciberseguridad barcelona', 'es', 'local', SOC['es'], 'analista soc barcelona', 'A'),
    ('ciberseguridad badalona', 'es', 'local', 'HUECO:badalona:es', 'analista soc badalona', 'A'),
    ('ciberseguridad para pymes barcelona', 'es', 'local', pt('pymes', 'es'), 'ciberseguridad barcelona', 'A'),
    ('ciberseguridad para pymes badalona', 'es', 'local', 'HUECO:badalona:es', 'ciberseguridad badalona', 'A'),
    ('seguridad digital para empresas badalona', 'es', 'local', 'HUECO:badalona:es', 'ciberseguridad badalona', 'A'),
    ('ciberseguridad para empresas en barcelona', 'es', 'local', pt('pymes', 'es'), 'ciberseguridad barcelona', 'B'),
    ('empresa de ciberseguridad para pymes en barcelona', 'es', 'local', pt('pymes', 'es'), 'ciberseguridad para pymes barcelona', 'B'),
    ('ciberseguridad para pequeñas empresas barcelona', 'es', 'local', pt('pymes', 'es'), 'ciberseguridad para pymes barcelona', 'B'),
    ('seguridad informática barcelona', 'es', 'local', pt('pymes', 'es'), 'ciberseguridad barcelona', 'B'),
    ('seguridad informatica badalona', 'es', 'local', 'HUECO:badalona:es', 'ciberseguridad badalona', 'B'),
    ('firewall badalona', 'es', 'local', pt('fortigate', 'es'), 'ciberseguridad badalona', 'C'),
    ('ciberseguridad sant joan despí', 'es', 'local', pt('pymes', 'es'), 'ciberseguridad barcelona', 'C'),
    ('ciberseguridad santa coloma de gramenet', 'es', 'local', 'HUECO:badalona:es', 'ciberseguridad badalona', 'C'),
    ('ciberseguridad sant adrià de besòs', 'es', 'local', 'HUECO:badalona:es', 'ciberseguridad badalona', 'C'),
    ('ciberseguridad maresme', 'es', 'local', 'HUECO:badalona:es', 'ciberseguridad badalona', 'C'),
    ('ciberataque badalona qué hacer', 'es', 'local', 'HUECO:badalona:es', 'ciberseguridad badalona', 'A'),
    ('denunciar ciberestafa badalona', 'es', 'local', 'HUECO:badalona:es', 'ciberataque badalona qué hacer', 'A'),
    ('soluciones de ciberseguridad para empresas barcelona', 'es', 'local', pt('pymes', 'es'), 'ciberseguridad barcelona', 'C'),
    # Temas (es) con post
    ('xdr vs siem', 'es', 'comp', pt('xdr', 'es'), 'analista xdr', 'A'),
    ('siem vs xdr', 'es', 'comp', pt('xdr', 'es'), 'xdr vs siem', 'A'),
    ('edr vs siem', 'es', 'comp', pt('xdr', 'es'), 'xdr vs siem', 'A'),
    ('siem vs edr', 'es', 'comp', pt('xdr', 'es'), 'xdr vs siem', 'A'),
    ('xdr vs siem vs soar', 'es', 'comp', pt('xdr', 'es'), 'xdr vs siem', 'B'),
    ('siem xdr', 'es', 'comp', pt('xdr', 'es'), 'xdr vs siem', 'B'),
    ('soc siem', 'es', 'info', pt('xdr', 'es'), 'xdr vs siem', 'C'),
    ('ciberseguridad soc', 'es', 'info', pt('diasoc', 'es'), 'analista soc', 'B'),
    ('soc ciberseguridad', 'es', 'info', pt('diasoc', 'es'), 'analista soc', 'B'),
    ('qué hace un analista soc', 'es', 'info', pt('diasoc', 'es'), 'analista soc', 'A'),
    ('que es un analista soc', 'es', 'info', pt('diasoc', 'es'), 'analista soc', 'A'),
    ('analista soc que es', 'es', 'info', pt('diasoc', 'es'), 'analista soc', 'A'),
    ('ia en el soc', 'es', 'info', pt('ia', 'es'), 'analista soc', 'B'),
    ('mfa resistente a phishing', 'es', 'info', pt('mfa', 'es'), 'acceso condicional microsoft 365', 'A'),
    ('cambios de active directory', 'es', 'info', pt('ad', 'es'), 'analista soc', 'A'),
    ('hardening active directory dominio nuevo', 'es', 'info', pt('ad', 'es'), 'cambios de active directory', 'B'),
    ('errores de configuración cloud', 'es', 'info', pt('cloud', 'es'), 'mínimo privilegio entra id', 'A'),
    ('configuraciones erróneas en la nube', 'es', 'info', pt('cloud', 'es'), 'errores de configuración cloud', 'A'),
    ('remediación de configuraciones erróneas en la nube', 'es', 'info', pt('cloud', 'es'), 'errores de configuración cloud', 'B'),
    ('ver si mi contraseña esta filtrada', 'es', 'info', pt('pwd', 'es'), 'campañas de phishing simulado', 'A'),
    ('como saber si mi contraseña esta filtrada', 'es', 'info', pt('pwd', 'es'), 'ver si mi contraseña esta filtrada', 'A'),
    ('he hecho clic en un phishing', 'es', 'info', pt('clic', 'es'), 'campañas de phishing simulado', 'A'),
    ('que hacer si abri un correo phishing', 'es', 'info', pt('clic', 'es'), 'he hecho clic en un phishing', 'A'),
    ('he pinchado en un enlace falso', 'es', 'info', pt('clic', 'es'), 'he hecho clic en un phishing', 'A'),
    ('qué hacer si suplantan tu web con phishing', 'es', 'info', pt('clic', 'es'), 'he hecho clic en un phishing', 'B'),
    ('phishing iniciar sesión', 'es', 'info', pt('clic', 'es'), 'he hecho clic en un phishing', 'C'),
    ('business email compromise que es', 'es', 'info', pt('bec', 'es'), 'auditoría seguridad microsoft 365', 'B'),
    ('business email compromise', 'es', 'info', pt('bec', 'es'), 'business email compromise que es', 'B'),
    ('spf dkim dmarc', 'es', 'info', pt('dmarc', 'es'), 'business email compromise', 'B'),
    ('dmarc p=none', 'es', 'info', pt('dmarc', 'es'), 'spf dkim dmarc', 'B'),
    ('nis2 españa', 'es', 'info', pt('nis2', 'es'), 'ciberseguridad para pymes barcelona', 'A'),
    ('nis2 cuando entra en vigor en españa', 'es', 'info', pt('nis2', 'es'), 'nis2 españa', 'A'),
    ('ransomware qué hacer primeras 24 horas', 'es', 'info', pt('ransom', 'es'), 'respuesta a incidentes analista', 'A'),
    ('secretos en repositorios', 'es', 'info', pt('secretos', 'es'), 'python para analistas soc', 'B'),
    ('evento 4688', 'es', 'info', pt('eventos', 'es'), 'threat hunting kql', 'A'),
    ('evento 4624', 'es', 'info', pt('eventos', 'es'), 'evento 4688', 'A'),
    ('evento 4625', 'es', 'info', pt('eventos', 'es'), 'evento 4688', 'A'),
    ('priorizar cves cvss', 'es', 'info', pt('cve', 'es'), 'respuesta a incidentes analista', 'B'),
    ('catálogo kev cisa', 'es', 'info', pt('kev', 'es'), 'priorizar cves cvss', 'B'),
    ('cuentas huérfanas joiner mover leaver', 'es', 'info', pt('jml', 'es'), 'mínimo privilegio entra id', 'B'),
    ('revocar token sesión entra', 'es', 'info', pt('token', 'es'), 'mínimo privilegio entra id', 'C'),
    ('triaje de alertas soc', 'es', 'info', pt('triaje', 'es'), 'triaje de alertas vision one', 'A'),
    ('clasificar phishing en el navegador', 'es', 'info', pt('phishnav', 'es'), 'triaje de phishing con ia', 'C'),
    ('detectar phishing con ia', 'es', 'info', pt('clasif', 'es'), 'triaje de phishing con ia', 'B'),
    ('qué aprender en un hackathon', 'es', 'info', pt('hackathon', 'es'), 'portfolio analista soc', 'C'),
    # Zona amplia (ca)
    ('ciberseguretat barcelona', 'ca', 'local', SOC['ca'], 'analista soc a barcelona', 'A'),
    ('ciberseguretat badalona', 'ca', 'local', 'HUECO:badalona:ca', 'analista soc a badalona', 'A'),
    ('ciberseguretat per a pimes barcelona', 'ca', 'local', pt('pymes', 'ca'), 'ciberseguretat barcelona', 'A'),
    ('ciberseguretat per a pimes badalona', 'ca', 'local', pt('pymes', 'ca'), 'ciberseguretat badalona', 'A'),
    ('seguretat informàtica badalona', 'ca', 'local', 'HUECO:badalona:ca', 'ciberseguretat badalona', 'B'),
    ('ciberatac badalona què fer', 'ca', 'local', 'HUECO:badalona:ca', 'ciberseguretat badalona', 'A'),
    ('denunciar ciberestafa badalona', 'ca', 'local', 'HUECO:badalona:ca', 'ciberatac badalona què fer', 'B'),
    ('ciberseguretat empreses barcelonès', 'ca', 'local', pt('pymes', 'ca'), 'ciberseguretat barcelona', 'C'),
    ('ciberseguretat santa coloma de gramenet', 'ca', 'local', 'HUECO:badalona:ca', 'ciberseguretat badalona', 'C'),
    ('ciberseguretat maresme', 'ca', 'local', 'HUECO:badalona:ca', 'ciberseguretat badalona', 'C'),
    # Temas (ca)
    ('què fa un analista soc', 'ca', 'info', pt('diasoc', 'ca'), 'analista soc a barcelona', 'A'),
    ('xdr siem edr diferències', 'ca', 'comp', pt('xdr', 'ca'), 'analista soc a barcelona', 'A'),
    ('mfa resistent al phishing', 'ca', 'info', pt('mfa', 'ca'), 'accés condicional microsoft 365', 'B'),
    ('contrasenya filtrada com saber-ho', 'ca', 'info', pt('pwd', 'ca'), 'phishing simulat campanyes', 'A'),
    ('he fet clic a un phishing', 'ca', 'info', pt('clic', 'ca'), 'phishing simulat campanyes', 'A'),
    ('ransomware què fer', 'ca', 'info', pt('ransom', 'ca'), 'resposta a incidents analista', 'B'),
    ('nis2 espanya', 'ca', 'info', pt('nis2', 'ca'), 'ciberseguretat per a pimes barcelona', 'B'),
    ('spf dkim dmarc català', 'ca', 'info', pt('dmarc', 'ca'), 'accés condicional microsoft 365', 'C'),
    ('business email compromise microsoft 365', 'ca', 'info', pt('bec', 'ca'), 'auditar permisos microsoft 365', 'C'),
    ('errors de configuració al núvol', 'ca', 'info', pt('cloud', 'ca'), 'mínim privilegi entra id', 'B'),
    ('active directory primers canvis', 'ca', 'info', pt('ad', 'ca'), 'analista soc a barcelona', 'B'),
    ('secrets en repositoris git', 'ca', 'info', pt('secretos', 'ca'), 'python per a analistes soc', 'C'),
    ('esdeveniments de windows 4624 4625 4688', 'ca', 'info', pt('eventos', 'ca'), 'consultes kql defender', 'B'),
    ('prioritzar cve cvss', 'ca', 'info', pt('cve', 'ca'), 'resposta a incidents analista', 'C'),
    ('catàleg kev cisa', 'ca', 'info', pt('kev', 'ca'), 'prioritzar cve cvss', 'C'),
    ('comptes òrfenes joiner mover leaver', 'ca', 'info', pt('jml', 'ca'), 'mínim privilegi entra id', 'C'),
    ('ia al soc', 'ca', 'info', pt('ia', 'ca'), 'analista soc a barcelona', 'B'),
    ('triatge d\'alertes en un soc', 'ca', 'info', pt('triaje', 'ca'), 'triatge d\'alertes soc', 'B'),
    ('certificacions per començar en ciberseguretat', 'ca', 'info', pt('certs', 'ca'), 'certificacions analista soc', 'B'),
    ('hackathon 24 hores què aprendre', 'ca', 'info', pt('hackathon', 'ca'), 'portfoli analista de ciberseguretat', 'C'),
    ('classificar phishing al navegador', 'ca', 'info', pt('phishnav', 'ca'), 'casos reals soc', 'C'),
    ('revocar un token sense tancar la sessió', 'ca', 'info', pt('token', 'ca'), 'mínim privilegi entra id', 'C'),
    # Zona amplia (en)
    ('cybersecurity barcelona', 'en', 'local', SOC['en'], 'soc analyst barcelona', 'A'),
    ('cyber security badalona', 'en', 'local', SOC['en'], 'soc analyst badalona', 'B'),
    ('cybersecurity for small businesses barcelona', 'en', 'local', 'HUECO:pymes:en', 'cybersecurity barcelona', 'B'),
    ('security operations center barcelona', 'en', 'local', SOC['en'], 'cybersecurity barcelona', 'C'),
    ('cybersecurity jobs barcelona', 'en', 'trans', SOC['en'], 'cybersecurity barcelona', 'C'),
    # Temas (en)
    ('xdr vs siem', 'en', 'comp', 'HUECO:xdr:en', 'xdr analyst', 'A'),
    ('siem vs edr', 'en', 'comp', 'HUECO:xdr:en', 'xdr vs siem', 'A'),
    ('edr vs siem vs xdr', 'en', 'comp', 'HUECO:xdr:en', 'xdr vs siem', 'A'),
    ('xdr vs siem vs soar', 'en', 'comp', 'HUECO:xdr:en', 'xdr vs siem', 'B'),
    ('siem and edr', 'en', 'comp', 'HUECO:xdr:en', 'xdr vs siem', 'B'),
    ('edr vs soc', 'en', 'comp', 'HUECO:xdr:en', 'xdr vs siem', 'C'),
    ('what does a soc analyst do', 'en', 'info', 'HUECO:diasoc:en', 'soc analyst', 'A'),
    ('soc analyst day in the life', 'en', 'info', 'HUECO:diasoc:en', 'what does a soc analyst do', 'A'),
    ('ai soc analyst', 'en', 'info', pt('ia', 'en'), 'soc analyst', 'A'),
    ('ai in the soc', 'en', 'info', pt('ia', 'en'), 'ai soc analyst', 'A'),
    ('phishing resistant mfa', 'en', 'info', 'HUECO:mfa:en', 'conditional access baseline policies', 'A'),
    ('is push mfa phishing-resistant', 'en', 'info', 'HUECO:mfa:en', 'phishing resistant mfa', 'A'),
    ('why sms mfa is not enough', 'en', 'info', 'HUECO:mfa:en', 'phishing resistant mfa', 'B'),
    ('active directory changes', 'en', 'info', pt('ad', 'en'), 'windows event 4624 4625 4688', 'A'),
    ('active directory hardening new domain', 'en', 'info', pt('ad', 'en'), 'active directory changes', 'B'),
    ('check if password leaked', 'en', 'info', pt('pwd', 'en'), 'password leak checker extension', 'A'),
    ('k anonymity password check', 'en', 'info', pt('pwd', 'en'), 'check if password leaked', 'A'),
    ('event id 4688', 'en', 'info', pt('eventos', 'en'), 'windows event 4624 4625 4688', 'B'),
    ('event id 4625 failed logon', 'en', 'info', pt('eventos', 'en'), 'windows event 4624 4625 4688', 'B'),
    ('clicked on a phishing link what to do', 'en', 'info', 'HUECO:clic:en', 'phishing simulation campaigns', 'A'),
    ('business email compromise signs microsoft 365', 'en', 'info', 'HUECO:bec:en', 'microsoft 365 security audit', 'B'),
    ('spf dkim dmarc p=reject', 'en', 'info', 'HUECO:dmarc:en', 'business email compromise signs microsoft 365', 'B'),
    ('dmarc p=none to p=reject', 'en', 'info', 'HUECO:dmarc:en', 'spf dkim dmarc p=reject', 'C'),
    ('nis2 spain', 'en', 'info', 'HUECO:nis2:en', 'cybersecurity for small businesses barcelona', 'B'),
    ('ransomware first 24 hours', 'en', 'info', 'HUECO:ransom:en', 'incident response analyst spain', 'B'),
    ('secrets in git repositories', 'en', 'info', 'HUECO:secretos:en', 'python soc report automation', 'C'),
    ('cloud misconfigurations most common', 'en', 'info', 'HUECO:cloud:en', 'entra id least privilege', 'B'),
    ('cvss prioritization beyond score', 'en', 'info', 'HUECO:cve:en', 'cisa kev monitoring serverless', 'C'),
    ('soc alert triage order', 'en', 'info', 'HUECO:triaje:en', 'vision one alert triage', 'B'),
    ('joiner mover leaver orphaned accounts', 'en', 'info', 'HUECO:jml:en', 'entra id least privilege', 'C'),
    # Ampliacion (cierre del grafo)
    ('mejor certificación para analista soc', 'es', 'info', pt('certs', 'es'), 'certificaciones analista soc', 'B'),
    ('cómo empezar en ciberseguridad sin experiencia', 'es', 'info', pt('carrera', 'es'), 'de soporte técnico a soc', 'B'),
    ('qué es un soc en ciberseguridad', 'es', 'info', pt('diasoc', 'es'), 'analista soc', 'A'),
    ('soc l1 vs l2 diferencias', 'es', 'info', SOC['es'], 'analista soc l2', 'B'),
    ('consultas kql ejemplos', 'es', 'info', pt('kql', 'es'), 'consultas kql microsoft defender', 'B'),
    ('cómo detectar un correo de phishing', 'es', 'info', pt('clic', 'es'), 'campañas de phishing simulado', 'B'),
    ('dmarc p=reject', 'es', 'info', pt('dmarc', 'es'), 'spf dkim dmarc', 'C'),
    ('acceso condicional políticas recomendadas', 'es', 'info', pt('ca365', 'es'), 'acceso condicional microsoft 365', 'B'),
    ('incibe 017 ayuda ciberseguridad', 'es', 'local', 'HUECO:badalona:es', 'ciberseguridad badalona', 'A'),
    ('evento 4625 inicio de sesión fallido', 'es', 'info', pt('eventos', 'es'), 'evento 4688', 'B'),
    ('auditoría permisos microsoft 365', 'es', 'info', pt('m365', 'es'), 'auditoría seguridad microsoft 365', 'B'),
    ('ciberseguretat per a petites empreses', 'ca', 'local', pt('pymes', 'ca'), 'ciberseguretat per a pimes barcelona', 'B'),
    ('agència de ciberseguretat de catalunya incidents', 'ca', 'local', 'HUECO:badalona:ca', 'ciberatac badalona què fer', 'A'),
    ('què és un soc', 'ca', 'info', pt('diasoc', 'ca'), 'què fa un analista soc', 'B'),
    ('consultes kql exemples', 'ca', 'info', pt('kql', 'ca'), 'consultes kql defender', 'C'),
    ('accés condicional polítiques base', 'ca', 'info', pt('ca365', 'ca'), 'accés condicional microsoft 365', 'C'),
    ('how to become a soc analyst', 'en', 'info', 'HUECO:carrera:en', 'from help desk to soc analyst', 'B'),
    ('soc l1 vs l2', 'en', 'info', SOC['en'], 'soc analyst l1 l2', 'B'),
    ('kql queries for threat hunting', 'en', 'info', pt('kql', 'en'), 'advanced hunting kql examples', 'B'),
    ('what to do after a cyberattack spain', 'en', 'local', 'HUECO:badalona:en', 'cyber security badalona', 'A'),
]

# Paginas publicadas el 7-dic que cierran huecos
NUEVAS_EN = {'xdr': 'xdr-vs-siem-vs-edr-differences-in-a-soc', 'mfa': 'phishing-resistant-mfa-why-sms-is-no-longer-enough',
             'diasoc': 'what-does-a-soc-analyst-do-a-real-workday', 'clic': 'clicked-a-phishing-link-what-to-do-now',
             'pymes': 'cybersecurity-for-small-businesses-in-barcelona-ten-measures'}
BADALONA = {'es': 'ciberataque-o-ciberestafa-en-badalona-a-quien-llamar-y-que-hacer',
            'ca': 'ciberatac-o-ciberestafa-a-badalona-a-qui-trucar-i-que-fer',
            'en': 'cyberattack-or-online-scam-in-badalona-who-to-call-and-what-to-do'}
def resolve(url):
    if not url.startswith('HUECO:'):
        return url
    _, key, lang = url.split(':')
    if key == 'badalona':
        return post(lang, BADALONA[lang])
    if lang == 'en' and key in NUEVAS_EN:
        return post('en', NUEVAS_EN[key])
    return url
for _rows in (N1, N2, N3):
    _rows[:] = [(t, l, i, resolve(u), pa, pr) for (t, l, i, u, pa, pr) in _rows]

def validate():
    errs = []
    levels = {'N1': N1, 'N2': N2, 'N3': N3}
    want = {'N1': 50, 'N2': 100, 'N3': 150}
    terms = {}
    for lv, rows in levels.items():
        if len(rows) != want[lv]:
            errs.append(f'{lv}: {len(rows)} terminos (quiero {want[lv]})')
        for r in rows:
            key = (r[0], r[1])
            if key in terms:
                errs.append(f'duplicado: {key}')
            terms[key] = lv
    names = {r[0] for rows in levels.values() for r in rows}
    allowed_parent = {'N1': {'N1'}, 'N2': {'N1', 'N2'}, 'N3': {'N2', 'N3'}}
    lvl_of = {r[0]: lv for lv, rows in levels.items() for r in rows}
    for lv, rows in levels.items():
        for r in rows:
            p = r[4]
            if p is None:
                if r[0] != 'eduardo olivares':
                    errs.append(f'sin padre: {r[0]}')
                continue
            if p not in names:
                errs.append(f'padre inexistente: {r[0]} -> {p}')
            elif lvl_of[p] not in allowed_parent[lv]:
                errs.append(f'padre de nivel raro: {r[0]} ({lv}) -> {p} ({lvl_of[p]})')
            if 'dagram' in r[0].lower():
                errs.append(f'Dagram en el grafo: {r[0]}')
    dist = os.path.join(REPO, 'dist')
    for lv, rows in levels.items():
        for r in rows:
            url = r[3]
            if url.startswith('HUECO:'):
                continue
            path = url.split('#')[0]
            f = os.path.join(dist, path.strip('/'), 'index.html') if path.endswith('/') else os.path.join(dist, path.strip('/'))
            if not os.path.exists(f):
                errs.append(f'URL sin pagina en dist: {r[0]} -> {url}')
    return errs

def build():
    out = []
    for lv, rows in (('N1', N1), ('N2', N2), ('N3', N3)):
        for t, lang, intent, url, parent, prio in rows:
            g = GSC.get(t)
            out.append({'term': t, 'level': lv, 'lang': lang, 'intent': intent, 'target': url, 'parent': parent,
                        'priority': prio, 'source': 'GSC' if g else 'inferido',
                        'gsc': {'impr': g['impressions'], 'clicks': g['clicks'], 'pos': g['position']} if g else None})
    return out

if __name__ == '__main__':
    errs = validate()
    if errs:
        print('\n'.join(errs)); sys.exit(1)
    data = build()
    json.dump(data, open(os.path.join(ROOT, 'grafo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # Markdown
    md = ['# Grafo SEO/GEO de eduolihez.com', '', 'Generado por `build_grafo.py`. N1 = marca (lo más cercano a Edu), N2 = rol, herramientas y zona, N3 = temas y zona amplia.',
          'Fuente: `GSC` = consulta real de los últimos 90 días (impresiones · posición media); `inferido` = sin dato propio, propuesto por relación con el sitio. HUECO = no hay página que lo trabaje todavía.', '']
    for lv in ('N1', 'N2', 'N3'):
        rows = [d for d in data if d['level'] == lv]
        by = {l: sum(1 for d in rows if d['lang'] == l) for l in ('es', 'ca', 'en')}
        md += [f'## {lv} · {len(rows)} términos (es {by["es"]} · ca {by["ca"]} · en {by["en"]})', '', '| Término | Idioma | Intención | Prioridad | Destino | Padre | GSC (impr · pos) |', '|---|---|---|---|---|---|---|']
        for d in rows:
            g = f"{d['gsc']['impr']} · {d['gsc']['pos']}" if d['gsc'] else '—'
            md.append(f"| {d['term']} | {d['lang']} | {d['intent']} | {d['priority']} | `{d['target']}` | {d['parent'] or '—'} | {g} |")
        md.append('')
    holes = sorted({d['target'] for d in data if d['target'].startswith('HUECO')})
    md += ['## Huecos (términos sin página)', ''] + [f'- `{h}`: ' + ', '.join(d['term'] for d in data if d['target'] == h) for h in holes]
    open(os.path.join(ROOT, 'grafo.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    print('OK', {lv: sum(1 for d in data if d['level'] == lv) for lv in ('N1', 'N2', 'N3')},
          'GSC', sum(1 for d in data if d['source'] == 'GSC'), 'huecos', len(holes),
          'idiomas', {l: sum(1 for d in data if d['lang'] == l) for l in ('es', 'ca', 'en')})
