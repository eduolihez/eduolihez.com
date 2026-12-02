import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { describeDist, distPath } from './dist';
import { evidence } from '../config';

/**
 * Tabla de pruebas en las portadas ya construidas (dist/). Se salta sin build
 * en local y falla en CI sin build (ver dist.ts).
 */
const HOMES = ['index.html', 'en/index.html', 'ca/index.html'];
const EVIDENCE_PAGES = ['evidencias/index.html', 'en/evidence/index.html', 'ca/evidencies/index.html'];

/** Texto que ve o escucha el visitante: <body> sin scripts ni estilos, mas
 *  aria-label, alt, title y los data-* que la ficha pinta como texto. */
function visibleText(html: string): string {
  const body = html.slice(html.indexOf('<body'));
  const clean = body.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, ' ');
  const attrs = [...clean.matchAll(/\s(?:aria-label|alt|title|placeholder|data-(?:name|issuer|source|family-label|label-[a-z]+))="([^"]*)"/g)].map(
    (m) => m[1],
  );
  const text = clean.replace(/<[^>]+>/g, ' ');
  return `${text} ${attrs.join(' ')}`.replace(/&mdash;|&#8212;|&#x2014;/gi, '—').replace(/\s+/g, ' ');
}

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

  it.each(HOMES)('%s: cada celda tiene aria-label "E-nn, nombre[, ano]" sin el simbolo y sin aria-haspopup', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    for (const e of evidence) {
      const tag = html.match(new RegExp(`<a [^>]*data-evt-cell="${e.id}"[^>]*>`))![0];
      expect(tag, e.id).not.toContain('aria-haspopup');
      const label = /aria-label="([^"]+)"/.exec(tag)![1];
      expect(label.startsWith(`${e.id}, `), label).toBe(true);
      if (e.year) expect(label.endsWith(`, ${e.year}`), label).toBe(true);
      expect(label.split(', ')).not.toContain(e.symbol);
    }
  });

  it.each(HOMES)('%s: celdas en orden E-01..E-20, E-05 ancha, ano ausente como guion corto', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const ids = [...html.matchAll(/data-evt-cell="(E-\d\d)"/g)].map((m) => m[1]);
    expect(ids).toEqual(evidence.map((e) => e.id).sort());
    expect(html).toMatch(/<li id="e-05" class="evt-item evt-wide"/);
    for (const e of evidence.filter((x) => !x.year)) {
      const li = html.slice(html.indexOf(`id="${e.id.toLowerCase()}"`), html.indexOf('</li>', html.indexOf(`id="${e.id.toLowerCase()}"`)));
      expect(li, e.id).toMatch(/class="evt-year" aria-hidden="true">–</);
    }
  });

  it.each(HOMES)('%s: permalink de la ficha con nombre accesible y region status del filtro', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html).toMatch(/data-evt-sheet-perma[^>]*><span class="sr-only">[^<]+: <\/span>/);
    expect(html).toMatch(/role="status"[^>]*data-evt-status[^>]*data-template="[^"]*\{n\}[^"]*\{m\}[^"]*\{f\}"/);
  });

  it.each(HOMES)('%s: sin style= en linea', (rel) => {
    expect(readFileSync(distPath(rel), 'utf8')).not.toMatch(/\sstyle="/);
  });

  it.each(HOMES)('%s: ninguna raya (—) en el texto visible ni en los textos accesibles', (rel) => {
    const text = visibleText(readFileSync(distPath(rel), 'utf8'));
    expect([...text.matchAll(/\S*\s?—\s?\S*/g)].map((m) => m[0])).toEqual([]);
  });

  it.each(EVIDENCE_PAGES)('%s: sin raya, sin style= y con la nota que enlaza a #e-05', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(visibleText(html)).not.toContain('—');
    expect(html).not.toMatch(/\sstyle="/);
    expect(html).toMatch(/<p class="ev-note">[\s\S]*?href="\/((en|ca)\/)?#e-05"/);
  });

  it.each(HOMES)('%s: conserva #perfil, el aviso de disponibilidad y la lectura de ajustes', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html).toMatch(/<section id="perfil"[^>]*data-settings="\/data\/settings\.(es|en|ca)\.json"/);
    expect(html).toContain('id="hero-status"');
  });

  it('visibleText ignora scripts y lee atributos accesibles', () => {
    expect(visibleText('<head>—</head><body><script>a—b</script><p>x</p><i aria-label="y&mdash;z"></i></body>')).toContain(
      'y—z',
    );
    expect(visibleText('<body><script>a—b</script><p>x</p></body>')).not.toContain('—');
  });
});
