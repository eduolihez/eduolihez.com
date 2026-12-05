// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import CaseCard from '../components/CaseCard.astro';
import CaseList from '../components/CaseList.astro';
import { caseRow } from '../lib/casesPage';
import { featuredCases, type Case } from '../config';

const L = (s: string) => ({ es: s, en: `${s} en`, ca: `${s} ca` });
const synth = (id: string, extra: Partial<Case> = {}): Case => ({
  id,
  kind: 'project',
  title: L(`Titulo ${id}`),
  scope: L('Alcance sintetico'),
  result: L('Resultado sintetico'),
  sources: [
    { label: L('Repositorio'), href: `https://github.com/x/${id}`, kind: 'repo' },
    { label: L('Ficha'), href: '/certificaciones/a.pdf', kind: 'file' },
  ],
  tags: [],
  ...extra,
});

async function render(component: unknown, props: Record<string, unknown>): Promise<string> {
  const c = await AstroContainer.create();
  return c.renderToString(component as never, { props });
}

describe('CaseCard (datos sinteticos)', () => {
  it('pinta tipo, titulo, alcance, resultado, ano y la fuente visible', async () => {
    const html = await render(CaseCard, { row: caseRow(synth('uno', { year: 2025 }), 'es'), lang: 'es' });
    expect(html).toContain('id="uno"');
    expect(html).toContain('Proyecto');
    expect(html).toContain('Titulo uno');
    expect(html).toContain('Alcance sintetico');
    expect(html).toContain('Resultado sintetico');
    expect(html).toContain('2025');
    expect(html).toMatch(/<p class="case-src">\s*<a href="https:\/\/github\.com\/x\/uno" target="_blank" rel="noopener noreferrer"[^>]*>\s*Fuente: Repositorio/);
    expect(html).toMatch(/<details class="case-more">[\s\S]*Más fuentes \(1\)[\s\S]*href="\/certificaciones\/a\.pdf"/);
    expect(html).not.toMatch(/\sstyle="/);
  });

  it('sin ano ni fuentes extra no pinta ni el ano ni el <details>', async () => {
    const one = synth('dos', { sources: [synth('x').sources[1]] });
    const html = await render(CaseCard, { row: caseRow(one, 'en'), lang: 'en' });
    expect(html).not.toContain('case-year');
    expect(html).not.toContain('<details');
    expect(html).toContain('Source: Ficha en');
    expect(html).not.toContain('target="_blank"');
  });
});

describe('CaseList', () => {
  it('una fila por caso, con limite', async () => {
    const list = ['a', 'b', 'c'].map((id) => synth(id));
    const html = await render(CaseList, { lang: 'ca', cases: list, limit: 2 });
    expect(html.match(/<article /g)).toHaveLength(2);
    expect(html).toContain('Projecte');
    expect(html).not.toContain('id="c"');
  });

  it('por defecto pinta los destacados reales (max. 5) y cada uno enlaza a su fuente', async () => {
    const html = await render(CaseList, { lang: 'es' });
    const shown = featuredCases().slice(0, 5);
    expect(html.match(/<article /g)).toHaveLength(shown.length);
    for (const c of shown) {
      const card = html.slice(html.indexOf(`id="${c.id}"`));
      expect(card, c.id).toMatch(new RegExp(`class="case-src">\\s*<a href="${c.sources[0].href.replace(/[.?*+^$()|[\]\\/]/g, '\\$&')}"`));
    }
  });
});

describe('Filas tipograficas (boceto A)', () => {
  it('portada: insignia primero, siempre abierta y sin numeracion de fila', async () => {
    const html = await render(CaseList, { lang: 'es' });
    const first = html.indexOf('<article ');
    expect(html.slice(first, first + 200)).toMatch(/id="phishing-triage" class="case-card type-row type-row--open"/);
    expect(html.match(/type-row--open/g)).toHaveLength(1);
    // Limpieza del rediseno: sin numeros de fila (02.1...) ni de seccion.
    expect(html).not.toContain('type-row__i');
    expect(html).not.toContain('sec-no');
    expect(html).not.toMatch(/>\d{2}\.\d+</);
    expect(html).toContain('14,10');
    expect(html).toContain('22,62');
  });

  it('el titulo enlaza a la primera fuente y avisa de pestana nueva', async () => {
    const html = await render(CaseCard, { row: caseRow(synth('tres'), 'es'), lang: 'es' });
    expect(html).toMatch(/<h3 class="type-row__t">\s*<a href="https:\/\/github\.com\/x\/tres" target="_blank"[^>]*>\s*Titulo tres[\s\S]*?sr-only/);
    expect(html).not.toContain('type-row--open');
  });

  it('accesibilidad: el enlace repetido del detalle no recibe foco y no hay h3 enfocable', async () => {
    const html = await render(CaseCard, { row: caseRow(synth('cuatro'), 'es'), lang: 'es' });
    expect(html).toMatch(/<p class="case-src">\s*<a [^>]*tabindex="-1"/);
    expect(html).not.toMatch(/<h3[^>]*tabindex/);
    expect(html).not.toContain('type-row--plain');
  });

  it('sin fuentes: titulo en texto, sin foco artificial y detalle siempre visible (--plain)', async () => {
    const row = { ...caseRow(synth('cinco'), 'es'), sources: [] };
    const html = await render(CaseCard, { row, lang: 'es' });
    expect(html).toContain('type-row--plain');
    expect(html).not.toContain('tabindex');
    expect(html).not.toContain('case-src');
  });
});
