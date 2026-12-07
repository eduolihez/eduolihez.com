import { describe, expect, it } from 'vitest';
import { buildToc, tocLabel } from './postToc';

describe('tocLabel', () => {
  it('quita la numeracion inicial del titular', () => {
    expect(tocLabel('1. Administradores (30 minutos)')).toBe('Administradores (30 minutos)');
    expect(tocLabel('02) MFA')).toBe('MFA');
  });
  it('deja intacto un titular sin numerar', () => {
    expect(tocLabel('Preguntas frecuentes')).toBe('Preguntas frecuentes');
    expect(tocLabel('2026 en cifras')).toBe('2026 en cifras');
  });
  it('no deja el texto vacio', () => {
    expect(tocLabel('1. ')).toBe('1. ');
  });
});

describe('buildToc', () => {
  it('anade ids a los h2 sin atributos y no cambia su texto', () => {
    const { html, toc } = buildToc('<h2>1. A &amp; B</h2><p>x</p><h2 class="k">No</h2><h2><em>C</em></h2>');
    expect(html).toBe('<h2 id="seccion-1">1. A &amp; B</h2><p>x</p><h2 class="k">No</h2><h2 id="seccion-2"><em>C</em></h2>');
    expect(toc).toEqual([
      { id: 'seccion-1', text: 'A & B' },
      { id: 'seccion-2', text: 'C' },
    ]);
  });
  it('no decodifica dos veces: &amp;lt; queda como &lt;, no como <', () => {
    expect(buildToc('<h2>Usa &amp;lt;b&amp;gt; y &amp;amp; &lt;i&gt;</h2>').toc[0].text).toBe('Usa &lt;b&gt; y &amp; <i>');
  });
  it('sin h2 devuelve indice vacio', () => {
    expect(buildToc('<p>hola</p>').toc).toEqual([]);
  });
});
