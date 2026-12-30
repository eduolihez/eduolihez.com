import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Maquetas de Zeora: HTML estatico de public/, sin componentes que lo vigilen.
const ROOT = 'public/projects/zeora';
const pages = [`${ROOT}/index.html`, ...readdirSync(`${ROOT}/templates`).filter((f) => f.endsWith('.html')).map((f) => `${ROOT}/templates/${f}`)];

describe.each(pages)('%s', (file) => {
  const html = readFileSync(file, 'utf8');

  it('cada campo visible tiene una etiqueta asociada', () => {
    const fields = [...html.matchAll(/<(?:input|select|textarea)\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((tag) => !/type="(?:hidden|submit|button)"/.test(tag));
    const orphans = fields.filter((tag) => {
      if (/\baria-label(?:ledby)?="/.test(tag)) return false;
      const id = tag.match(/\bid="([^"]+)"/)?.[1];
      return !id || !html.includes(`<label for="${id}"`);
    });
    expect(orphans).toEqual([]);
  });

  it('no repite ids', () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it('los titulos no se saltan niveles', () => {
    const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    expect(levels.filter((level, i) => i > 0 && level > levels[i - 1]! + 1)).toEqual([]);
  });
});
