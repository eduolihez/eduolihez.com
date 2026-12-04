// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { csvField, toCsv } from './csv';

describe('csvField: anti inyeccion de formulas y comillas', () => {
  it.each([
    ['=cmd|\' /C calc\'!A0', `"'=cmd|' /C calc'!A0"`],
    ['+SUM(1,2)', `"'+SUM(1,2)"`],
    ['-2+3', `"'-2+3"`],
    ['@SUM(A1)', `"'@SUM(A1)"`],
    ['\t=1', `"'\t=1"`],
    ['\r=1', `"'\r=1"`],
  ])('%j se prefija con comilla simple', (v, out) => expect(csvField(v)).toBe(out));
  it('comillas internas dobladas', () => expect(csvField('dijo "hola"')).toBe('"dijo ""hola"""'));
  it('comillas y formula a la vez', () => expect(csvField('="x"')).toBe(`"'=""x"""`));
  it('saltos de linea y comas quedan dentro del campo', () => expect(csvField('a,b\r\nc\nd')).toBe('"a,b\r\nc\nd"'));
  it('vacio, null y undefined: campo vacio entrecomillado', () => {
    expect(csvField('')).toBe('""');
    expect(csvField(null)).toBe('""');
    expect(csvField(undefined)).toBe('""');
  });
  it('numeros y texto normal sin prefijo', () => {
    expect(csvField(42)).toBe('"42"');
    expect(csvField('Hola = adiós')).toBe('"Hola = adiós"');
  });
});

describe('toCsv', () => {
  it('filas con CRLF y salto final', () => expect(toCsv([['a', 'b'], [1, '=x']])).toBe(`"a","b"\r\n"1","'=x"\r\n`));
  it('sin filas: solo el salto', () => expect(toCsv([])).toBe('\r\n'));
});
