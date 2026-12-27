import { describe, it, expect } from 'vitest';
import { GET } from '../../pages/llms.txt';
import { SITE } from '../../config';
import { socAlternates } from '../../data/soc-profile';
import type { APIContext } from 'astro';

// Smoke test para el endpoint que alimenta a las IAs (ver comentario de
// llms.txt.ts). No mockeamos config/experience/skills/faq a proposito: el
// riesgo real es que un cambio en esos archivos rompa el texto generado sin
// que nadie lo note hasta que una IA reciba una respuesta rota o vacia.
//
// IMPORTANTE: este archivo vive fuera de src/pages/ a proposito. Astro trata
// CUALQUIER archivo dentro de src/pages/ como una ruta a compilar; un
// describe()/it() de Vitest ahi dentro rompe `npm run build` porque Astro
// intenta evaluar el modulo como si fuera un endpoint.

describe('GET /llms.txt', () => {
  it('no lista PhishLab (esta en noindex y fuera del sitemap)', async () => {
    const body = await GET({} as APIContext).text();
    expect(body).not.toContain('PhishLab');
    expect(body).not.toContain('/projects/phishlab/');
  });

  it('responde texto plano con cache publica', async () => {
    const response = GET({} as APIContext);
    expect(response).toBeInstanceOf(Response);
    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toContain('public');
  });

  it('incluye la identidad real desde config.ts', async () => {
    const response = GET({} as APIContext);
    const body = await response.text();

    expect(body).toContain(SITE.name);
    expect(body).toContain(SITE.domain);
    expect(body).toContain(SITE.jobTitle);
    expect(body).toContain(SITE.social.linkedin);
  });

  it('enlaza las tres paginas de perfil SOC en el indice y en la lista de paginas', async () => {
    const body = await GET({} as APIContext).text();

    for (const path of Object.values(socAlternates)) {
      const url = `${SITE.domain}${path}`;
      // Una vez como enlace Markdown del indice y otra en "Paginas del sitio".
      expect(body.split(url).length - 1).toBeGreaterThanOrEqual(2);
    }
  });

  it('no deja huecos de plantilla sin rellenar', async () => {
    const response = GET({} as APIContext);
    const body = await response.text();

    // Si un campo cambia de forma en config/experience/skills/faq y deja de
    // existir, la interpolacion de la plantilla lo convierte en uno de estos
    // dos textos en vez de fallar de forma ruidosa -- por eso se comprueban
    // explicitamente en vez de confiar en que un test unitario los detecte.
    expect(body).not.toContain('undefined');
    expect(body).not.toContain('[object Object]');
  });

  it('genera al menos una entrada de experiencia y una de FAQ', async () => {
    const response = GET({} as APIContext);
    const body = await response.text();

    expect(body).toMatch(/## Experiencia profesional\n+### .+/);
    expect(body).toMatch(/## Preguntas frecuentes\n+### .+/);
  });

  it('presenta los dos puestos de Dagram como un ascenso dentro de una sola empresa', async () => {
    const body = await GET({} as APIContext).text();
    const section = body.split('## Experiencia profesional')[1].split('\n## ')[0];

    expect(section.match(/^### .*Dagram.*$/gm)).toEqual([
      '### Dagram — ascenso de Técnico de Ciberseguridad (N1/N2) a Analista de Ciberseguridad (L1/L2)',
    ]);
    const dagram = section.split(/^### /m)[1];
    expect(dagram.match(/^#### .+$/gm)).toEqual([
      '#### Analista de Ciberseguridad (L1/L2)',
      '#### Técnico de Ciberseguridad (N1/N2)',
    ]);
    expect(dagram.match(/^Periodo: /gm)).toHaveLength(2);
    expect(dagram.match(/^Descripción: /gm)).toHaveLength(2);
    expect(dagram.match(/^Tecnologías: /gm)).toHaveLength(2);
    expect(section).toContain('### Técnico IT — Institució Cultural Laietània');
  });

  it('enlaza las fuentes de blog para rastreadores sin JavaScript', async () => {
    // Regresion: la seccion "Paginas del sitio" antes solo apuntaba a
    // sitemap.xml. Ahora tambien debe listar /llms-blog.txt (texto integro
    // de los articulos) y /sitemap-posts.xml (indice de posts), porque el
    // listado del blog se pinta con JavaScript y un rastreador que no lo
    // ejecute veria esas rutas vacias sin estos dos punteros.
    const response = GET({} as APIContext);
    const body = await response.text();

    expect(body).toContain(`${SITE.domain}/llms-blog.txt`);
    expect(body).toContain(`${SITE.domain}/sitemap-posts.xml`);
  });

  it('presenta el foco Cloud Security e IAM, tambien en ingles', async () => {
    // El posicionamiento del perfil es Cloud Security + IAM (igual que el
    // titular de LinkedIn). Si alguien recorta el resumen, una IA volveria a
    // describirle solo como "analista SOC". El bloque en ingles existe porque
    // buena parte de las busquedas de reclutadores se hacen en ingles.
    const response = GET({} as APIContext);
    const body = await response.text();

    expect(body).toContain('## Summary in English');
    expect(body).toMatch(/cloud security, identity and access\s+management \(IAM\)/);
    expect(body).toContain('Cloud Security Foundation');
  });

  it('incluye Blue Team Hub con su dominio externo, no bajo /projects/', async () => {
    // Regresion: a diferencia de los otros 5 proyectos con web propia en
    // este dominio, Blue Team Hub vive en eduolihez.github.io. Si alguien
    // "simplifica" la entrada a SITE.domain + /projects/blue-team-hub/ por
    // consistencia con las demas, la IA citaria una URL que no existe.
    const response = GET({} as APIContext);
    const body = await response.text();

    expect(body).toContain('https://eduolihez.github.io/');
    expect(body).not.toContain(`${SITE.domain}/projects/blue-team-hub`);
  });

  it('abre con un indice de enlaces en el formato de llmstxt.org', async () => {
    const response = GET({} as APIContext);
    const body = await response.text();

    // Debe aparecer antes que las secciones largas de prosa.
    const index = body.indexOf('## Índice');
    expect(index).toBeGreaterThan(-1);
    expect(index).toBeLessThan(body.indexOf('## Identidad'));

    // Formato "- [Titulo](URL): descripcion" para las portadas y los proyectos.
    expect(body).toContain(`- [English](${SITE.domain}/en/):`);
    expect(body).toContain(`- [Català](${SITE.domain}/ca/):`);
    expect(body).toMatch(/- \[Blue Team Hub\]\(https:\/\/eduolihez\.github\.io\/\): .+/);
    expect(body).toMatch(/- \[NoWait\]\(https:\/\/eduolihez\.com\/apps\/nowait\/\): .+/);
  });

  it('escribe el castellano con tildes y eñes (es lo que citan las IAs)', async () => {
    const body = await GET({} as APIContext).text();
    // Formas sin tilde que ya se colaron una vez en este archivo. Las IAs
    // citan el texto tal cual: "gestion" o "Espanol" en una respuesta delatan
    // dejadez justo en el perfil de alguien que se vende por el detalle.
    const unaccented =
      /\b(gestion|colaboracion|informacion|tecnicas?|Espanol|Catala|Ubicacion|Profesion|Formacion|especializacion|automatizo|Ademas|Areas|codigo|catalogo|contrasenas|Extension|paginas|ejecucion|exportacion|Donde esta|Cual es|Estan mas|telefono|dinamica|Indice|integro|articulos)\b/;
    expect(body).not.toMatch(unaccented);
  });
});

describe('GET /llms.txt - politica de privacidad', () => {
  it('lista la politica en los tres idiomas', async () => {
    const body = await GET({} as APIContext).text();
    expect(body).toContain('https://eduolihez.com/privacy/');
    expect(body).toContain('https://eduolihez.com/en/privacy/');
    expect(body).toContain('https://eduolihez.com/ca/privacitat/');
  });
  it('no contiene URLs de plantilla con < o > y todas son absolutas validas', async () => {
    const body = await GET({} as APIContext).text();
    const urls = body.match(/https?:\/\/[^\s)]+/g) ?? [];
    expect(urls.length).toBeGreaterThan(0);
    for (const raw of urls) {
      expect(raw).not.toMatch(/[<>]/);
      expect(() => new URL(raw)).not.toThrow();
    }
    expect(body).not.toMatch(/https:\/\/eduolihez\.com\/[^\s]*[<>]/);
  });
});

describe('GET /llms.txt · casos', () => {
  it('lista los casos con su fuente y sin restos de la tabla', async () => {
    const body = await GET({} as APIContext).text();
    expect(body).toContain('## Casos');
    expect(body).toContain('Fuente: [');
    expect(body).toContain('/casos/');
    expect(body).not.toMatch(/\bE-\d{2}\b/);
    expect(body).not.toMatch(/evidencias/i);
  });

  it('describe la portada con el orden y las anclas actuales', async () => {
    const body = await GET({} as APIContext).text();
    const line = body.split(String.fromCharCode(10)).find((l) => l.startsWith('- [Portada (Español)]')) ?? '';
    const order = ['#experiencia', '#habilidades', '#casos', '#certificaciones', '#proyectos', '#blog', '#faq', '#contacto'];
    const positions = order.map((a) => line.indexOf(a));
    expect(positions.every((p) => p > -1)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});
