import { describe, expect, it } from 'vitest';
import { stripScripts, stripTags } from './stripTags';

describe('stripTags', () => {
  it('deja solo el texto', () => {
    expect(stripTags('<p>Hola <strong class="x">mundo</strong></p>')).toBe('Hola mundo');
    expect(stripTags('sin etiquetas')).toBe('sin etiquetas');
  });

  it('no deja una etiqueta montada con los restos de otra', () => {
    expect(stripTags('<scr<b>ipt>alert(1)</scr</b>ipt>')).not.toMatch(/<[^>]*>/);
  });

  it('respeta un «menor que» suelto', () => {
    expect(stripTags('si a < b, sigue')).toBe('si a < b, sigue');
  });
});

describe('stripScripts', () => {
  it('quita el bloque entero, tambien con espacios en el cierre', () => {
    expect(stripScripts('a<script>x()</script >b<STYLE media="all">p{}</STYLE\n>c')).toBe('abc');
  });

  it('no deja un script montado con los restos de otro', () => {
    expect(stripScripts('<scr<script></script>ipt>x()</script>')).toBe('');
  });

  it('no toca lo que no es script ni style', () => {
    expect(stripScripts('<p>uno</p>')).toBe('<p>uno</p>');
  });
});
