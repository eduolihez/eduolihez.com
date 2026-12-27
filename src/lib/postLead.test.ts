import { describe, expect, it } from 'vitest';
import { leadRepeatsBody, tidySummary } from './postLead';
import { fetchAllPostSummaries } from './posts';

describe('tidySummary', () => {
  const full = 'Los permisos se acumulan y nadie los revisa hasta que hay un incidente serio.';
  it('deja igual un resumen completo', () => expect(tidySummary(` ${full} `)).toBe(full));
  it('quita la frase a medias, con … o con tres puntos', () => {
    expect(tidySummary(`${full} Es el problema que conté en…`)).toBe(full);
    expect(tidySummary(`${full} I covered this in...`)).toBe(full);
  });
  it('si no queda una frase entera razonable, no lo toca', () => {
    const s = 'Corta. Y luego una frase larguísima que no llega a terminar porque…';
    expect(tidySummary(s)).toBe(s);
  });
});

describe('leadRepeatsBody', () => {
  const lead = 'El acceso condicional es la herramienta más potente de Entra ID.';
  it('detecta el mismo arranque aunque haya etiquetas y entidades', () =>
    expect(leadRepeatsBody(lead, '<h2>x</h2><p class="a">El <strong>acceso condicional</strong> es la herramienta más&nbsp;potente de Entra ID. Y más.</p>')).toBe(true));
  it('no lo es si el texto empieza de otra forma, no hay parrafo o la entradilla es muy corta', () => {
    expect(leadRepeatsBody(lead, '<p>Otra cosa distinta por completo.</p>')).toBe(false);
    expect(leadRepeatsBody(lead, '<h2>Sin parrafos</h2>')).toBe(false);
    expect(leadRepeatsBody('Hola.', '<p>Hola. Que tal</p>')).toBe(false);
  });
});

it.each(['es', 'en', 'ca'] as const)('%s: ningun resumen publicado queda cortado', async (lang) => {
  const cut = (await fetchAllPostSummaries(lang)).filter((p) => /(…|\.\.\.)$/.test(p.summary));
  expect(cut.map((p) => p.slug)).toEqual([]);
});
