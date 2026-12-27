// @vitest-environment node
import { existsSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { OG_FONT } from './ogFonts';

const render = (family: string) =>
  new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="60"><text x="0" y="40" font-family="${family}" font-size="32">Hola 1234</text></svg>`,
    { font: OG_FONT },
  )
    .render()
    .asPng();

describe('fuentes OG', () => {
  it('todos los TTF existen', () => {
    for (const file of OG_FONT.fontFiles) expect(existsSync(file), file).toBe(true);
  });

  it('resvg distingue las dos familias (no cae a una sola por defecto)', () => {
    expect(render('IBM Plex Mono').equals(render('Archivo'))).toBe(false);
  });
});
