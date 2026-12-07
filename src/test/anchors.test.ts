import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Cada ancla que enlazan la cabecera, la paleta, llms.txt y el hero tiene que
// existir como id en el marcado de la portada (src/components).
const ROOT = 'src/components';

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sources(join(dir, e.name)) : e.name.endsWith('.astro') ? [join(dir, e.name)] : [],
  );
}
const markup = sources(ROOT).map((f) => readFileSync(f, 'utf8')).join('\n');
const ids = new Set([...markup.matchAll(/\bid="([a-z0-9-]+)"/g)].map((m) => m[1]));

function anchorsIn(file: string): string[] {
  const src = readFileSync(file, 'utf8');
  return [...src.matchAll(/\}#([a-z0-9-]+)`/g)].map((m) => m[1]);
}

describe('anclas de la portada', () => {
  it.each(['src/components/Palette.astro', 'src/components/Header.astro'])('%s solo enlaza ids existentes', (file) => {
    const anchors = anchorsIn(file);
    expect(anchors.length).toBeGreaterThan(5);
    for (const a of anchors) expect(ids.has(a), `${file} -> #${a}`).toBe(true);
  });

  it('la paleta cubre las ocho secciones en el orden de la portada', () => {
    const order = ['experiencia', 'habilidades', 'casos', 'certificaciones', 'proyectos', 'blog', 'faq', 'contacto'];
    const anchors = anchorsIn('src/components/Palette.astro');
    expect(anchors).toEqual(order);
  });

  it('el enlace del hero y de la paleta a #contacto apuntan a una seccion real', () => {
    expect(ids.has('contacto')).toBe(true);
    expect(readFileSync('src/components/Hero.astro', 'utf8')).toContain('href="#contacto"');
  });
});
