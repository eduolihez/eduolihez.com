import { describe, expect, it } from 'vitest';
import { header, page } from './layout';
import { section, table } from './components';

// Criterio de la CSP (style-src 'self', script-src 'self'): el HTML del marco no
// lleva estilos, manejadores ni scripts en linea, con y sin barra de tareas.
const body = `${header('Resumen', 'eduolihez.com · últimos 30 días', '<a href="/admin">Inicio</a>')}${section('Web', table([{ label: 'País' }, { label: 'Peticiones', num: true }], [['España', '3']]))}`;
const render = (bare = false) => page('Resumen', body, bare ? { bare } : { active: 'mensajes', email: 'e@x.y', inbox: 3 }).text();

describe('layout del panel', () => {
  it.each([false, true])('bare=%s: sin style=, on*=, <style> ni <script> en linea', async (bare) => {
    const html = await render(bare);
    expect(html).not.toMatch(/\sstyle=/i);
    expect(html).not.toMatch(/\son[a-z]+=/i);
    expect(html).not.toMatch(/<style/i);
    for (const m of html.matchAll(/<script([^>]*)>/gi)) expect(m[1]).toMatch(/\ssrc="\/admin\/_\/admin\.js\?v=/);
  });
  it('una ventana principal con la barra de titulo (icono + h1) y el cuerpo', async () => {
    const html = await render();
    expect(html.match(/<section class="win"/g)).toHaveLength(1);
    expect(html).toMatch(/<section class="win" aria-labelledby="win-t"><header class="win__bar"><svg class="ico"[^>]*aria-hidden="true"[^>]*>.*?<\/svg><h1 class="win__title" id="win-t">Resumen<\/h1>/);
    expect(html).toContain('<div class="win__btns" hidden>');
    expect(html).toContain('<div class="win__body"><div class="head"><p class="crumb"><a href="/admin">Inicio</a></p><p class="sub">eduolihez.com · últimos 30 días</p></div><section><h2>Web</h2>');
  });
  it('sin JS: Inicio es <details>, secciones por enlaces, tema por formulario POST', async () => {
    const html = await render();
    expect(html).toContain('<details class="start"><summary class="tb-start">');
    expect(html).toContain('<div class="side"><nav aria-label="Panel"><ul class="tb-tasks">');
    for (const href of ['/admin', '/admin/apps', '/admin/mensajes', '/admin/auditoria']) expect(html).toContain(`<a href="${href}"`);
    expect(html).toContain('<a href="/admin/mensajes" aria-current="page">Mensajes <span class="count">3<span class="sr-only"> nuevos</span></span></a>');
    expect(html.match(/<form method="post" action="\/admin\/tema" class="theme">/g)).toHaveLength(1);
    expect(html).toContain('<p class="session">Sesión de Access: <span class="mono">e@x.y</span></p>');
    // Los botones que solo sirven con JS salen ocultos.
    expect(html).toMatch(/data-open="cmd" hidden/);
    expect(html).toMatch(/data-open="keys" hidden/);
  });
  it('bare: sin barra de tareas, sin script y con la hoja minima', async () => {
    const html = await render(true);
    expect(html).not.toContain('taskbar');
    expect(html).not.toContain('<script');
    expect(html).toContain('/admin/_/min.css?v=');
    expect(html).toContain('<main id="main" class="bare-main"><section class="win"');
  });
});
