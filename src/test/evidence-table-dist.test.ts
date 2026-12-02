import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { describeDist, distPath } from './dist';
import { evidence } from '../config';

/**
 * Tabla de pruebas en las portadas ya construidas (dist/). Se salta sin build
 * en local y falla en CI sin build (ver dist.ts).
 */
const HOMES = ['index.html', 'en/index.html', 'ca/index.html'];

describeDist('tabla de pruebas en las portadas (dist)', () => {
  it.each(HOMES)('%s: una celda por evidencia, con href y permalink', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const section = html.slice(html.indexOf('id="perfil"'));
    for (const e of evidence) {
      expect(html, e.id).toContain(`id="${e.id.toLowerCase()}"`);
      const cell = new RegExp(`<a [^>]*href="[^"]+"[^>]*data-evt-cell="${e.id}"`);
      expect(section, e.id).toMatch(cell);
    }
    expect(section.match(/data-evt-cell="/g)).toHaveLength(evidence.length);
  });

  it.each(HOMES)('%s: sin style= en linea ni raya en la portada', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html).not.toMatch(/\sstyle="/);
    const perfil = html.slice(html.indexOf('id="perfil"'), html.indexOf('</section>', html.indexOf('id="perfil"')));
    expect(perfil).not.toContain('—');
  });

  it.each(HOMES)('%s: conserva #perfil, el aviso de disponibilidad y la lectura de ajustes', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html).toMatch(/<section id="perfil"[^>]*data-settings="\/data\/settings\.(es|en|ca)\.json"/);
    expect(html).toContain('id="hero-status"');
  });
});
