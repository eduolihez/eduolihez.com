import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CSP, FAVICON, header, icon, page } from './layout';
import { countryCell, flag } from './flags';
import { section, table } from './components';

// Criterio de la CSP (style-src 'self', script-src 'self'): el HTML del marco no
// lleva estilos, manejadores ni scripts en linea, con y sin barra de tareas.
const body = `${header('Resumen', 'eduolihez.com · últimos 30 días', '<a href="/admin">Inicio</a>')}${section('Web', table([{ label: 'País' }, { label: 'Peticiones', num: true }], [['España', '3']]))}`;
const render = (bare = false) => page('Resumen', body, bare ? { bare } : { active: 'mensajes', email: 'e@x.y', inbox: 3 }).text();

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (f: string) => readFileSync(resolve(ROOT, f), 'utf8');

describe('layout del panel', () => {
  it.each([false, true])('bare=%s: sin style=, on*=, <style> ni <script> en linea', async (bare) => {
    const html = await render(bare);
    expect(html).not.toMatch(/\sstyle=/i);
    expect(html).not.toMatch(/\son[a-z]+=/i);
    expect(html).not.toMatch(/<style/i);
    for (const m of html.matchAll(/<script([^>]*)>/gi)) expect(m[1]).toMatch(/\ssrc="\/admin\/_\/admin\.js\?v=/);
  });
  it('cabecera de pagina: miga, h1, subtitulo y acciones; sin ventanas ni barra de titulo', async () => {
    const html = await render();
    expect(html).toContain('<main id="main" class="main"><header class="pagehead"><div><p class="crumb"><a href="/admin">Inicio</a></p><h1>Resumen</h1><p class="sub">eduolihez.com · últimos 30 días</p></div></header><section><h2>Web</h2>');
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).not.toMatch(/win__|taskbar|icons-nav|tb-tray|class="start/);
  });
  it('header(): sin miga ni subtitulo no pinta parrafos vacios; con acciones las envuelve; escapa el titulo', () => {
    expect(header('Hola')).toBe('<header class="pagehead"><div><h1>Hola</h1></div></header>');
    expect(header('<i>', '', '', '<a class="button" href="/x">Ir</a>')).toBe('<header class="pagehead"><div><h1>&lt;i&gt;</h1></div><div class="actions"><a class="button" href="/x">Ir</a></div></header>');
  });
  it('barra lateral: marca, secciones con la activa marcada, contador y sesion; sin JS los botones salen ocultos', async () => {
    const html = await render();
    expect(html).toContain('<aside class="side"><a class="brand" href="/admin"><strong>eduolihez.com</strong>');
    expect(html).toContain('<nav class="nav-wrap" aria-label="Panel">');
    for (const href of ['/admin', '/admin/apps', '/admin/mensajes', '/admin/certificaciones', '/admin/auditoria']) expect(html).toContain(`<a href="${href}"`);
    expect(html).toContain('<a href="/admin/mensajes" aria-current="page">Mensajes <span class="count">3<span class="sr-only"> nuevos</span></span></a>');
    expect(html.match(/aria-current="page"/g)).toHaveLength(2); // barra lateral y menu movil
    expect(html).toContain('<p class="who"><strong>Sesión de Access</strong>e@x.y</p>');
    expect(html).toMatch(/data-open="cmd" hidden/);
    expect(html).toMatch(/data-open="keys" hidden/);
    expect(html).toContain('href="/admin/mensajes.csv" download');
  });
  it('menu movil: <details> con las mismas secciones y su propio formulario de tema (ids distintos)', async () => {
    const html = await render();
    expect(html).toContain('<details class="mtop"><summary><strong>eduolihez · admin</strong>');
    expect(html.match(/<form method="post" action="\/admin\/tema" class="theme">/g)).toHaveLength(2);
    expect(html).toContain('id="tema-l"');
    expect(html).toContain('id="tema-l-m"');
    expect(html.match(/ id="[^"]+"/g)!.filter((v, i, all) => all.indexOf(v) !== i)).toEqual([]);
  });
  it('contador: 0, null o ausente no se pinta; mas de 999 sale como 999+; uno es «nuevo»', async () => {
    for (const inbox of [0, null, undefined]) {
      const html = await page('X', '', { active: 'mensajes', inbox }).text();
      expect(html).not.toContain('class="count"');
      expect(html).toContain('<a href="/admin/mensajes" aria-current="page">Mensajes</a>');
    }
    expect(await page('X', '', { inbox: 1000 }).text()).toContain('999+<span class="sr-only"> nuevos</span>');
    expect(await page('X', '', { inbox: 1 }).text()).toContain('1<span class="sr-only"> nuevo</span>');
  });
  it('sin email la sesion dice Cloudflare Access; el email se escapa', async () => {
    expect(await page('X', '').text()).toContain('<strong>Sesión de Access</strong>Cloudflare Access');
    expect(await page('X', '', { email: '<b>@x' }).text()).toContain('&lt;b&gt;@x');
  });
  it('secciones extra al final con h2 y ancla; el pie solo si hay trozos', async () => {
    const html = await page('X', '<p>cuerpo</p>', { windows: [{ id: 'nuevo', title: 'Nuevo <x>', body: '<p>f</p>' }], statusBar: ['uno', 'dos'] }).text();
    expect(html).toContain('<section id="nuevo" aria-labelledby="nuevo-t"><h2 id="nuevo-t">Nuevo &lt;x&gt;</h2><p>f</p></section><p class="foot"><span>uno</span><span>dos</span></p></main>');
    expect(await page('X', '<p>cuerpo</p>').text()).not.toContain('class="foot"');
  });
  it('paleta y ayuda de atajos: dialogos ocultos con role=dialog; la ayuda ya no habla de ventanas', async () => {
    const html = await render();
    expect(html).toContain('<div class="overlay" id="cmd" hidden>');
    expect(html).toContain('<div class="overlay" id="keys" hidden>');
    expect(html.match(/role="dialog" aria-modal="true"/g)).toHaveLength(2);
    expect(html).not.toMatch(/Minimizar|F6|Alt<\/kbd>/);
  });
  it('CSP: fuentes y scripts propios, nada externo', async () => {
    const r = page('X', '');
    expect(r.headers.get('Content-Security-Policy')).toBe(CSP);
    expect(CSP).toContain("font-src 'self'");
    expect(CSP).toContain("default-src 'none'");
  });
  it('bare: sin barra lateral, sin script y con la hoja minima', async () => {
    const html = await render(true);
    expect(html).not.toContain('class="side"');
    expect(html).not.toContain('mtop');
    expect(html).not.toContain('<script');
    expect(html).toContain('/admin/_/min.css?v=');
    expect(html).toContain('<main id="main" class="bare-main"><div class="bare-box"><div class="bare-top">eduolihez.com · admin</div>');
  });
  it('icon(): SVG decorativo con aria-hidden y el tamano pedido', () => {
    expect(icon('mensajes', 24)).toMatch(/^<svg class="ico" width="24" height="24"[^>]*aria-hidden="true"/);
    expect(icon('error')).toContain('width="18"');
  });

  it.each([false, true])('bare=%s: lleva el favicon en papel como data: URI (la CSP solo permite img-src data:)', async (bare) => {
    const html = await render(bare);
    expect(FAVICON.startsWith('data:image/svg+xml,')).toBe(true);
    expect(FAVICON).toContain('1631e0'); // acento de la web
    expect(decodeURIComponent(FAVICON)).toBe(`data:image/svg+xml,${read('public/favicon-admin.svg').split(/\s+/).join(' ').trim().replace(/> </g, '><').replace(/"/g, "'")}`);
    expect(html).toContain(`<link rel="icon" type="image/svg+xml" href="${FAVICON}">`);
  });
});

describe('banderas del panel', () => {
  it('país conocido: <svg> en línea, aria-hidden, sin <img>, style= ni emoji', () => {
    const html = flag('ES');
    expect(html).toMatch(/^<svg class="flag"[^>]*aria-hidden="true"/);
    expect(html).toContain('#aa151b');
    expect(html).not.toMatch(/<img|\sstyle=|[\u{1F1E6}-\u{1F1FF}]/u);
  });
  it('acepta minúsculas y espacios; cada código dibuja su bandera', () => {
    expect(flag(' fr ')).toBe(flag('FR'));
    expect(flag('FR')).not.toBe(flag('DE'));
  });
  it('código desconocido, Tor, vacío o nombre largo: casilla gris, no rompe', () => {
    for (const n of ['XX', 'T1', '', 'Spain', 'ZZ']) expect(flag(n)).toContain('#8a8f98');
  });
  it('countryCell: bandera + código escapado', () => {
    expect(countryCell('US')).toBe(`${flag('US')}<span class="mono">US</span>`);
    expect(countryCell('<b>')).toContain('&lt;b&gt;');
  });
});
