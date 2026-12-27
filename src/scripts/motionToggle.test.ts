import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initMotionToggle } from './motionToggle';

const BAND = '<div class="skillband"></div>';
const SLOTS = '<nav><span class="motion-slot"></span></nav><footer><ul><li class="motion-slot"></li></ul></footer>';
const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('.motion-toggle')];
const labels = () => buttons().map((b) => b.textContent);
const off = () => document.documentElement.hasAttribute('data-motion-off');

describe('initMotionToggle()', () => {
  beforeEach(() => {
    document.documentElement.lang = 'es';
    document.body.innerHTML = BAND + SLOTS;
  });
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-motion-off');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('pausa y reanuda; los dos botones comparten estado y la eleccion se guarda', () => {
    initMotionToggle();
    expect(labels()).toEqual(['Pausar animaciones', 'Pausar animaciones']);
    buttons()[0].click();
    expect(off()).toBe(true);
    expect(labels()).toEqual(['Reanudar animaciones', 'Reanudar animaciones']);
    expect(localStorage.getItem('decor-motion')).toBe('off');
    buttons()[1].click();
    expect(off()).toBe(false);
    expect(localStorage.getItem('decor-motion')).toBeNull();
  });

  it('recuerda la pausa de otra visita', () => {
    localStorage.setItem('decor-motion', 'off');
    initMotionToggle();
    expect(off()).toBe(true);
    expect(labels()[0]).toBe('Reanudar animaciones');
  });

  it('la etiqueta sigue el idioma, y cae a es si es otro', () => {
    for (const [lang, label] of [['en', 'Pause animations'], ['ca', 'Pausar animacions'], ['fr', 'Pausar animaciones']]) {
      document.documentElement.lang = lang;
      initMotionToggle();
      expect(labels()[0]).toBe(label);
    }
  });

  it('sin banda de habilidades no hay boton', () => {
    document.body.innerHTML = SLOTS;
    initMotionToggle();
    expect(buttons()).toHaveLength(0);
  });

  it('con "menos movimiento" no hay boton', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })));
    initMotionToggle();
    expect(buttons()).toHaveLength(0);
  });

  it('con localStorage bloqueado sigue funcionando en esta pagina', () => {
    for (const m of ['getItem', 'setItem', 'removeItem'] as const)
      vi.spyOn(Storage.prototype, m).mockImplementation(() => {
        throw new Error('blocked');
      });
    initMotionToggle();
    buttons()[0].click();
    expect(off()).toBe(true);
    buttons()[0].click();
    expect(off()).toBe(false);
  });
});
