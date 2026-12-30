import { it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { DIST, describeDist, distPath, hasDist } from './dist';
import { stripTags } from '../lib/stripTags';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');

/**
 * JSON-LD real del build (dist/). Como blog-index-en.test.ts, se salta si no
 * hay build previo: ejecutar tras `npm run build`.
 *
 * Comprueba el reparto Person completo / Person ligero (tarea 05): el nodo
 * completo con Place, credenciales, etc. solo en portadas y pagina SOC (las que
 * llevan ProfilePage); en posts e indices, uno ligero con el mismo @id.
 */
const POST = distPath('blog/post/acceso-condicional-microsoft-365-politicas-base/index.html');
const HOMES = ['index.html', 'en/index.html', 'ca/index.html'].map(distPath);
const SOC = ['analista-soc-barcelona/index.html', 'en/soc-analyst-barcelona/index.html', 'ca/analista-soc-barcelona/index.html'].map(distPath);
const HEAVY = ['Place', 'EducationalOccupationalCredential', 'PostalAddress', 'OrganizationRole', 'GeoCoordinates'];
const ISO_FULL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

type Node = Record<string, any>;

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return p.endsWith('.html') ? [p] : [];
  });
}

function blocks(file: string): string[] {
  const html = readFileSync(file, 'utf8');
  return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}

function graph(file: string): Node[] {
  return blocks(file).flatMap((b) => {
    const j = JSON.parse(b);
    return j['@graph'] ?? [j];
  });
}

/** Recorre todos los objetos del grafo (anidados incluidos). */
function walk(v: unknown, fn: (o: Node) => void): void {
  if (Array.isArray(v)) v.forEach((x) => walk(x, fn));
  else if (v && typeof v === 'object') {
    fn(v as Node);
    Object.values(v).forEach((x) => walk(x, fn));
  }
}

const person = (g: Node[]) => g.find((n) => n['@type'] === 'Person');
const types = (g: Node[]) => g.map((n) => n['@type']);

describeDist('JSON-LD en dist/', () => {
  it('existe el post de muestra usado por estos tests', () => {
    expect(existsSync(POST), `falta ${POST}: si el slug cambia, actualiza POST`).toBe(true);
  });

  it('un post lleva Person ligero, sin nodos pesados ni ProfilePage', () => {
    const g = graph(POST);
    const p = person(g)!;
    expect(p).toMatchObject({ '@id': 'https://eduolihez.com/#person', name: expect.any(String), url: expect.any(String) });
    expect(types(g)).not.toContain('ProfilePage');
    const json = JSON.stringify(g);
    for (const t of HEAVY) expect(json).not.toContain(`"${t}"`);
    const article = g.find((n) => n['@type'] === 'BlogPosting')!;
    for (const k of ['author', 'publisher']) {
      expect(article[k]).toMatchObject({ '@type': 'Person', '@id': p['@id'], name: p.name, url: p.url });
    }
  });

  it('portadas y pagina SOC conservan Person completo y ProfilePage', () => {
    for (const f of [...HOMES, ...SOC]) {
      const g = graph(f);
      expect(types(g), f).toContain('ProfilePage');
      const p = person(g)!;
      expect(p.hasCredential?.length, f).toBeGreaterThan(0);
      expect(p.homeLocation?.['@type'], f).toBe('Place');
      // Ciclo medio y superior son del mismo centro: alumniOf no lo repite.
      const schools = (p.alumniOf ?? []).map((o: Node) => o.name);
      expect(schools.length, f).toBeGreaterThan(0);
      expect(new Set(schools).size, f).toBe(schools.length);
    }
  });

  it('jobTitle corto por idioma y especialidades en knowsAbout', () => {
    expect(person(graph(POST))!.jobTitle).toBe('Analista SOC');
    expect(person(graph(distPath('en/index.html')))!.jobTitle).toBe('SOC Analyst');
    expect(person(graph(distPath('ca/index.html')))!.jobTitle).toBe('Analista SOC');
    // Coherente con el H1 de la pagina SOC.
    for (const f of SOC) {
      const h1 = stripTags(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(readFileSync(f, 'utf8'))![1]!);
      expect(h1, f).toContain(person(graph(f))!.jobTitle);
    }
    const knows: string[] = person(graph(distPath('index.html')))!.knowsAbout;
    for (const k of ['Cloud Security', 'Email & Collaboration Security', 'AI Security', 'LLM Red Teaming', 'Microsoft 365']) {
      expect(knows).toContain(k);
    }
    expect(new Set(knows).size).toBe(knows.length);
  });

  const all = hasDist ? htmlFiles(DIST) : [];

  it('ningun JSON-LD generado por <Seo /> enlaza a /projects/phishlab/ (noindex)', () => {
    for (const f of all) {
      if (existsSync(join(PUBLIC, f.slice(DIST.length + 1)))) continue;
      // Solo el bloque @graph de <Seo />; el ItemList propio de /projects/ es otro script.
      for (const b of blocks(f).filter((x) => x.includes('"@graph"'))) expect(b, f).not.toContain('/projects/phishlab');
    }
  });

  it('ningun post tiene ProfilePage', () => {
    const posts = all.filter((f) => /[\\/]blog[\\/]post[\\/]/.test(f));
    expect(posts.length).toBeGreaterThan(0);
    for (const f of posts) expect(types(graph(f)), f).not.toContain('ProfilePage');
  });

  it('todos los bloques parsean, sin @id colgantes y fechas de publicacion en ISO 8601 completo', () => {
    for (const f of all) {
      for (const b of blocks(f)) expect(() => JSON.parse(b), f).not.toThrow();
      // HTML estatico copiado de public/ (proyectos sueltos): no pasa por <Seo />
      // y su JSON-LD se mantiene a mano; solo se exige que parsee.
      if (existsSync(join(PUBLIC, f.slice(DIST.length + 1)))) continue;
      const g = graph(f);
      // Cada @id usado fuera de un nodo de primer nivel debe existir como nodo de
      // primer nivel del @graph o ser un objeto descrito (@type y name).
      const top = new Set(g.map((n) => n['@id']).filter((x): x is string => typeof x === 'string'));
      const topNodes = new Set<Node>(g);
      walk(g, (o) => {
        if (typeof o['@id'] !== 'string' || topNodes.has(o)) return;
        // mainEntityOfPage es {@type: WebPage, @id, url}: descrito sin name.
        const described = '@type' in o && ('name' in o || 'url' in o);
        expect(top.has(o['@id']) || described, `${f}: @id colgante ${o['@id']}`).toBe(true);
      });
      walk(g, (o) => {
        // Credenciales: solo el ano de emision (dato real, no se inventa dia).
        if (o['@type'] === 'EducationalOccupationalCredential') return;
        for (const k of ['datePublished', 'dateModified', 'dateCreated']) {
          if (k in o) expect(o[k], `${f}: ${k}`).toMatch(ISO_FULL);
        }
      });
    }
  });
});
