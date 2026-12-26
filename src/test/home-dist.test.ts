import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { describeDist, distPath } from './dist';
import { featuredCases } from '../config';

/**
 * Portadas e indice de casos ya construidos (dist/). Se salta sin build en
 * local y falla en CI sin build (ver dist.ts).
 */
const HOMES = ['index.html', 'en/index.html', 'ca/index.html'];
const INDEXES = ['casos/index.html', 'en/cases/index.html', 'ca/casos/index.html'];

function visibleText(html: string): string {
  const body = html.slice(html.indexOf('<body'));
  const clean = body.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, ' ');
  const attrs = [...clean.matchAll(/\s(?:aria-label|alt|title|placeholder)="([^"]*)"/g)].map((m) => m[1]);
  return `${clean.replace(/<[^>]+>/g, ' ')} ${attrs.join(' ')}`.replace(/&mdash;|&#8212;|&#x2014;/gi, '—');
}

describeDist('portada de casos (dist)', () => {
  it.each(HOMES)('%s: un solo H1, orden de secciones y sin restos de la tabla', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    const order = ['id="perfil"', 'id="experiencia"', 'id="casos"', 'id="certificaciones"', 'id="proyectos"', 'id="blog"', 'id="faq"', 'id="contacto"'];
    const pos = order.map((a) => html.indexOf(a));
    for (const p of pos) expect(p).toBeGreaterThan(-1);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
    expect(html).not.toMatch(/data-evt-|E-\d\d|fam\x2dmark/);
    // Un `---` suelto tras el frontmatter de un componente se pinta como texto.
    expect(html).not.toMatch(/>\s*---\s*</);
  });

  it.each(HOMES)('%s: casos de portada = Dagram y Dewi (sin repetir Proyectos), cada uno con su fuente', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const section = html.slice(html.indexOf('id="casos"'), html.indexOf('id="certificaciones"'));
    expect(section).toContain('class="list cols cols--2"');
    const rows = section.split('<li class="row"').slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('id="dagram-analista-ciberseguridad"');
    expect(rows[1]).toContain('id="dewi-app"');
    for (const r of rows) expect(r).toMatch(/class="row__link">\s*<a href="[^"]+"/);
    expect(section).not.toMatch(/id="(phishing-triage|llm-chatbot-pentest|crem-report-generator)"/);
  });

  it.each(HOMES)('%s: Habilidades fundidas dentro de #experiencia', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const exp = html.slice(html.indexOf('id="experiencia"'), html.indexOf('id="casos"'));
    expect(exp).toContain('class="job"');
    expect(exp).toContain('class="skills" id="habilidades"');
    // aria-labelledby solo vale en un elemento con rol: <section>, no <div>.
    expect(exp).toMatch(/<section class="skills" id="habilidades" aria-labelledby="habilidades-title"/);
  });

  it.each(HOMES)('%s: certificaciones en bloques con logo, filtros y enlaces', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const section = html.slice(html.indexOf('id="certificaciones"'), html.indexOf('id="proyectos"'));
    // Todas las certificaciones estan en el HTML estatico (SEO y sin JS).
    expect(section.match(/<li class="cert"/g)!.length).toBeGreaterThanOrEqual(30);
    // Las herramientas nacen ocultas: solo el JS las muestra.
    expect(section).toMatch(/<div class="certs__tools"[^>]*\shidden/);
    expect(section).toContain('data-filter="all"');
    expect(section).toContain('data-filter="trendai"');
    expect(section).toMatch(/<input type="search"[^>]*placeholder="[^"]+"/);
    // Logos autoalojados (insignia o marca), nunca de un tercero.
    const imgs = [...section.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]);
    expect(imgs.length).toBeGreaterThan(20);
    for (const src of imgs) expect(src).toMatch(/^\/img\/certs\//);
    // Las que no tienen logo llevan iniciales.
    expect(section).toContain('class="cert__mono"');
    expect(section).not.toContain('class="strip');
    // Fijadas (src/data/cert-pins.ts): primeras de la rejilla y marcadas.
    const lis = section.split('<li class="cert').slice(1);
    expect(lis[0]).toContain('cert--pinned');
    expect(lis[0]).toContain('Azure AI Fundamentals');
    expect(lis[1]).toContain('cert--pinned');
    expect(lis[1]).toContain('IT Specialist - Python');
    expect(lis[0]).toContain('class="cert__pin"');
    expect(section.match(/<li class="cert cert--pinned"/g)!.length).toBe(2);
    // Cada tarjeta lleva su clave estable y su posicion original; la etiqueta existe en todas (oculta salvo en las fijadas).
    const total = section.match(/<li class="cert[ "]/g)!.length;
    expect(section.match(/data-cert-key="[^"]+"/g)!.length).toBe(total);
    expect(section.match(/data-order="\d+"/g)!.length).toBe(total);
    expect(section.match(/class="cert__pin"/g)!.length).toBe(total);
    expect(section.match(/class="cert__pin" hidden/g)!.length).toBe(total - 2);
    expect(lis[0]).toContain('data-cert-key="microsoft certified: azure ai fundamentals"');
    expect(section).toContain('https://www.credly.com/users/eduolihez');
  });

  it.each(HOMES)('%s: habilidades en banner con un panel por grupo', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const sk = html.slice(html.indexOf('id="habilidades"'), html.indexOf('id="casos"'));
    expect(sk).toContain('data-skillband');
    expect(sk).not.toContain('data-toggle');
    // El banner repite la lista (clon oculto a los lectores) y los paneles llevan todo el detalle.
    expect(sk).toMatch(/class="skillband__track skillband__track--clone"[^>]*aria-hidden="true"/);
    const panels = sk.match(/<section class="skillpanel"/g)!.length;
    expect(panels).toBeGreaterThanOrEqual(5);
    // 2 pistas x 2 vueltas; solo una tarjeta por grupo es accesible (aria-controls, sin tabindex=-1).
    expect(sk.match(/<a class="skillchip" href="#skill-\d+"/g)!.length).toBe(panels * 4);
    expect(sk.match(/<a class="skillchip"[^>]*aria-controls=/g)!.length).toBe(panels);
    expect(sk).toContain('class="skillband__hint--touch"');
    // Banner a sangre: el CSS lo saca de la columna y main recorta el sobrante.
    expect(html).toMatch(/\.skillband__view\{[^}]*width:100vw/);
    expect(html).toMatch(/main:has\(\.skillband\)\{overflow-x:clip\}/);
  });

  it.each(HOMES)('%s: la cabecera tiene el hueco del icono de temporada junto a la marca', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html).toMatch(/<div class="brand-wrap">\s*<span id="season-slot" class="season-slot"><\/span>\s*<a class="brand"/);
    // El arbolito va dentro del enlace, antes del nombre, y oculto por defecto (CSS).
    expect(html).toMatch(/<a class="brand"[^>]*><svg class="brand__tree"[^>]*aria-hidden="true"/);
  });

  it.each(HOMES)('%s: proyectos en rejilla con phishing-triage destacado y la Fig. 1', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const section = html.slice(html.indexOf('id="proyectos"'), html.indexOf('id="blog"'));
    expect(section).toMatch(/<ul class="grid"/);
    const cards = section.split(/<li class="card/).slice(1);
    expect(cards.length).toBeGreaterThan(1);
    const feat = cards[0];
    expect(feat).toMatch(/^ card--feat"/);
    expect(feat).toContain('https://github.com/eduolihez/phishing-triage');
    expect(feat).toMatch(/<figure class="fig1"/);
    expect(feat).toContain('fig1__bar--a');
    expect(feat).toContain('fig1__bar--b');
    expect(feat).toMatch(/role="img" aria-label="[^"]*14[.,]10 ?%[^"]*22[.,]62 ?%/);
    expect(section.match(/card--feat/g)).toHaveLength(1);
    expect(html.match(/class="fig1"/g)).toHaveLength(1);
    // Titulo y boton "Ver codigo": dos enlaces al repo, ambos accesibles (ninguno oculto).
    const featLinks = [...feat.matchAll(/<a [^>]*href="https:\/\/github\.com\/eduolihez\/phishing-triage"[^>]*>/g)].map((m) => m[0]);
    expect(featLinks).toHaveLength(2);
    expect(featLinks.filter((a) => /aria-hidden="true"|tabindex="-1"/.test(a))).toHaveLength(0);
    expect(featLinks.filter((a) => /class="btn btn--primary"/.test(a))).toHaveLength(1);
    // Todas las tarjetas tienen boton de codigo, y Blue Team Hub ademas su demo.
    expect(section.match(/class="btn btn--(primary|secondary)" href="https:\/\/github\.com\//g)!.length).toBe(cards.length);
    expect(section).toMatch(/class="btn btn--secondary" href="https:\/\/eduolihez\.github\.io\/"/);
  });

  it.each(HOMES)('%s: blog en columnas, FAQ compacta y contacto con email gigante', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const blog = html.slice(html.indexOf('id="blog"'), html.indexOf('id="faq"'));
    expect(blog).toMatch(/class="cols cols--3 cols--blog"/);
    expect(blog).toMatch(/<time class="data"[^>]* datetime="\d{4}-\d{2}-\d{2}">\d{2}\.\d{2}\.\d{4}<\/time>/);
    expect(blog).toMatch(/<p class="sec__more"[^>]*>\s*<a href="[^"]*blog\/"/);
    const faq = html.slice(html.indexOf('id="faq"'), html.indexOf('id="contacto"'));
    expect(faq).toMatch(/<div class="faq"[ >]/);
    expect(faq.match(/<details[^>]*>\s*<summary>/g)!.length).toBeGreaterThanOrEqual(4);
    expect(faq).toMatch(/<details class="faq-more"/);
    const contact = html.slice(html.indexOf('id="contacto"'));
    expect(contact).toMatch(/<p class="contact__mail"[^>]*><a href="mailto:[^"]+"[^>]*>[^<]*@<wbr[^>]*>[^<]*<\/a><\/p>/);
    expect(contact).toMatch(/class="contact__alt"/);
    const alt = contact.slice(contact.indexOf('class="contact__alt"'), contact.indexOf('</p>', contact.indexOf('class="contact__alt"')));
    expect(alt).toMatch(/href="\/cv\/eduardo-olivares-cv-(es|en|ca)\.pdf" download/);
    expect(alt).toMatch(/href="\/eduardo-olivares\.vcf" download/);
    expect(contact).toContain('id="contact-form"');
    // El formulario va siempre visible, a la derecha: ni plegado ni oculto.
    expect(contact).not.toContain('class="ct-more"');
    const grid = contact.slice(contact.indexOf('class="contact"'));
    expect(grid.indexOf('class="contact__info"')).toBeLessThan(grid.indexOf('class="ct-form"'));
    expect(grid.indexOf('class="contact__mail"')).toBeLessThan(grid.indexOf('id="contact-form"'));
    const title = contact.match(/<h3 class="ct-form__title"[^>]*>([^<]+)<\/h3>/)?.[1]?.trim();
    const submit = contact.match(/<span id="contact-submit-text"[^>]*>([^<]+)<\/span>/)?.[1]?.trim();
    expect(title).toBeTruthy();
    expect(submit).toBeTruthy();
    expect(title).not.toBe(submit);
    // Ninguna ancestro del formulario es un <details> cerrado.
    expect(contact.slice(0, contact.indexOf('id="contact-form"'))).not.toMatch(/<details[^>]*>(?![\s\S]*<\/details>)/);
  });

  it.each(HOMES)('%s: conserva #perfil con ajustes, #hero-status y el selector de CV', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html).toMatch(/<section id="perfil"[^>]*data-settings="\/data\/settings\.(es|en|ca)\.json"/);
    expect(html).toContain('id="hero-status"');
    expect(html).toMatch(/data-cv-open[^>]*aria-controls="cv-modal"/);
    const hero = html.slice(html.indexOf('id="perfil"'), html.indexOf('id="experiencia"'));
    const cv = hero.match(/<a [^>]*data-cv-open[^>]*>/)?.[0] ?? '';
    expect(cv).toContain('download');
    expect(cv).toContain('aria-haspopup="dialog"');
    expect(cv).toContain('aria-controls="cv-modal"');
  });

  it.each([...HOMES, ...INDEXES])('%s: sin style= en linea ni raya en el texto', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html).not.toMatch(/\sstyle="/);
    expect(visibleText(html)).not.toContain('—');
  });

  it.each(INDEXES)('%s: indice de casos agrupado (h2) con ancla por caso', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    expect(html.match(/<h2[^>]*class="case-group-title"/g)!.length).toBeGreaterThanOrEqual(3);
    expect(html).toContain('id="dewi-app"');
  });

  it.each(HOMES)('%s: cada href="#x" tiene su id en la pagina', (rel) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    const anchors = [...new Set([...html.matchAll(/\shref="#([^"]+)"/g)].map((m) => m[1]))];
    expect(anchors.length).toBeGreaterThan(0);
    const missing = anchors.filter((a) => !ids.has(a));
    expect(missing).toEqual([]);
  });
});
