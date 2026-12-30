import { describe, it, expect } from 'vitest';
import { insertMidCta, midCtaHtml } from './midCta';

describe('insertMidCta', () => {
  const cta = '<p class="x">CTA</p>';

  it('lo mete antes del h2 central', () => {
    const html = '<h2 id="a">a</h2><h2 id="b">b</h2><h2 id="c">c</h2><h2 id="d">d</h2>';
    expect(insertMidCta(html, cta)).toBe(`<h2 id="a">a</h2><h2 id="b">b</h2>${cta}<h2 id="c">c</h2><h2 id="d">d</h2>`);
  });

  it('en artículos con menos de 3 secciones no toca nada', () => {
    const html = '<h2>a</h2><p>x</p><h2>b</h2>';
    expect(insertMidCta(html, cta)).toBe(html);
  });
});

describe('midCtaHtml', () => {
  it.each([
    ['es', 'mi <a href="/p/">perfil SOC</a>'],
    ['en', 'my <a href="/p/">SOC profile</a>'],
    ['ca', 'el meu <a href="/p/">perfil SOC</a>'],
  ] as const)('enlaza el perfil y abre el CV en %s', (lang, link) => {
    const html = midCtaHtml(lang, '/p/');
    expect(html).toContain(link);
    expect(html).toContain('data-cv-open');
  });
});
