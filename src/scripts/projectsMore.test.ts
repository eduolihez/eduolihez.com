import { afterEach, describe, expect, it } from 'vitest';
import { initProjectsMore } from './projectsMore';

const item = (id: string) => `<li><a id="${id}" href="#">${id}</a></li>`;
const btn = () => document.querySelector<HTMLButtonElement>('[data-projects-more]')!;
const list = () => document.querySelector('ul')!;

describe('initProjectsMore()', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('pliega al cargar; al pulsar muestra todo, quita el boton y lleva el foco al primero que estaba oculto', () => {
    document.body.innerHTML = `<section><ul class="grid">${['a', 'b', 'c'].map(item).join('')}</ul><button data-projects-more hidden></button></section>`;
    // jsdom no calcula layout: los dos primeros se ven, el tercero no.
    [...list().children].forEach((li, i) => (li.getClientRects = () => ({ length: i < 2 ? 1 : 0 }) as DOMRectList));
    initProjectsMore();
    expect(list().classList.contains('is-folded')).toBe(true);
    expect(btn().hidden).toBe(false);
    btn().click();
    expect(list().classList.contains('is-folded')).toBe(false);
    expect(btn().hidden).toBe(true);
    expect(document.activeElement?.id).toBe('c');
  });

  it('sin boton no pliega nada', () => {
    document.body.innerHTML = `<section><ul class="grid">${item('a')}</ul></section>`;
    initProjectsMore();
    expect(list().className).toBe('grid');
  });
});
