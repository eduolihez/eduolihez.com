// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initNameLetters } from './nameLetters';

const enter = (el: Element, pointerType = 'mouse') => {
  const e = new Event('pointerenter');
  Object.defineProperty(e, 'pointerType', { value: pointerType });
  el.dispatchEvent(e);
};

const name = () => document.querySelector<HTMLElement>('[data-letters]')!;
const letters = () => [...name().querySelectorAll<HTMLElement>('.letter')];

beforeEach(() => {
  document.body.innerHTML = '<h1 data-letters><span><b>Edu</b>ardo</span> <span>Olivares</span></h1>';
  initNameLetters();
});
afterEach(() => {
  document.body.innerHTML = '';
});

describe('initNameLetters', () => {
  it('no toca el HTML hasta que pasa el ratón', () => {
    expect(letters()).toHaveLength(0);
  });

  it('parte el nombre en letras sin cambiar el texto', () => {
    enter(name());
    expect(letters()).toHaveLength(15);
    expect(letters().map((l) => l.dataset.char).join('')).toBe('EduardoOlivares');
    expect(name().textContent).toBe('Eduardo Olivares');
    expect(name().querySelector('b')!.textContent).toBe('Edu');
  });

  it('no vuelve a partir aunque entre otra vez o se inicie dos veces', () => {
    initNameLetters();
    enter(name());
    enter(name());
    expect(letters()).toHaveLength(15);
    expect(name().querySelectorAll('.letter .letter')).toHaveLength(0);
  });

  it('ignora el toque', () => {
    enter(name(), 'touch');
    expect(letters()).toHaveLength(0);
  });
});
