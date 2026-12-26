import { describe, it, expect, vi, afterEach } from 'vitest';
import { initReveal } from './reveal';

/** Crea elementos con el top indicado (el DOM de test no calcula layout). */
function setup(tops: number[]): HTMLElement[] {
  document.body.innerHTML = tops.map((_, i) => (i % 2 ? '<div data-reveal></div>' : '<div class="reveal"></div>')).join('');
  return [...document.body.children].map((el, i) => {
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ top: tops[i] } as DOMRect);
    return el as HTMLElement;
  });
}

function fakeObserver() {
  const fake = {
    fire: (_els: Element[], _isIntersecting = true, _bottoms: number[] = []) => {},
    options: undefined as IntersectionObserverInit | undefined,
    observe: vi.fn(),
    unobserve: vi.fn(),
  };
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        fake.options = options;
        fake.fire = (els, isIntersecting = true, bottoms = []) =>
          cb(
            els.map(
              (target, i) =>
                ({ target, isIntersecting, boundingClientRect: { bottom: bottoms[i] ?? 100 } }) as unknown as IntersectionObserverEntry,
            ),
            {} as IntersectionObserver,
          );
      }
      observe = fake.observe;
      unobserve = fake.unobserve;
    },
  );
  return fake;
}

const BELOW = window.innerHeight + 100;

describe('initReveal()', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('no hace nada si no hay elementos en la pagina', () => {
    const io = fakeObserver();
    initReveal();
    expect(io.observe).not.toHaveBeenCalled();
  });

  it('lo visible al cargar no se toca', () => {
    const io = fakeObserver();
    const [a, b] = setup([0, window.innerHeight - 10]);
    initReveal();
    expect(a.className).toBe('reveal');
    expect(b.className).toBe('');
    expect(io.observe).not.toHaveBeenCalled();
  });

  it('lo de abajo queda pendiente hasta que el observer dispara', () => {
    const io = fakeObserver();
    const [a, b] = setup([BELOW, BELOW]);
    initReveal();
    expect(a.classList.contains('is-pending')).toBe(true);
    expect(b.classList.contains('is-pending')).toBe(true);
    expect(io.options).toEqual({ threshold: 0, rootMargin: '100000px 0px -40px 0px' });

    io.fire([a], false);
    expect(a.classList.contains('is-pending')).toBe(true);

    io.fire([a]);
    expect(a.classList.contains('is-pending')).toBe(false);
    expect(a.classList.contains('is-visible')).toBe(true);
    expect(io.unobserve).toHaveBeenCalledWith(a);
    expect(b.classList.contains('is-pending')).toBe(true);
  });

  it('una segunda inicializacion no vuelve a ocultar lo ya mostrado', () => {
    const io = fakeObserver();
    const [a] = setup([BELOW]);
    initReveal();
    io.fire([a]);
    initReveal();
    expect(a.classList.contains('is-pending')).toBe(false);
  });

  it('escalona cada tanda de 50 en 50 ms, con tope en 250 ms', () => {
    const io = fakeObserver();
    const els = setup(Array(8).fill(BELOW));
    initReveal();
    io.fire(els);
    expect(els.map((el) => el.style.getPropertyValue('--reveal-delay'))).toEqual(
      [0, 50, 100, 150, 200, 250, 250, 250].map((ms) => `${ms}ms`),
    );
  });

  it('tras un salto de ancla, lo que queda por encima no retrasa lo visible', () => {
    const io = fakeObserver();
    const els = setup(Array(4).fill(BELOW));
    initReveal();
    io.fire(els, true, [-900, -300, 200, 400]);
    expect(els.every((el) => el.classList.contains('is-visible'))).toBe(true);
    expect(els.slice(2).map((el) => el.style.getPropertyValue('--reveal-delay'))).toEqual(['0ms', '50ms']);
  });

  it('pone is-done al acabar su propia animacion, no la de un hijo', () => {
    const io = fakeObserver();
    const [a] = setup([BELOW]);
    a.innerHTML = '<span></span>';
    initReveal();
    io.fire([a]);

    a.firstElementChild?.dispatchEvent(new Event('animationend', { bubbles: true }));
    expect(a.classList.contains('is-done')).toBe(false);

    a.dispatchEvent(new Event('animationend'));
    expect(a.classList.contains('is-done')).toBe(true);
    expect(a.classList.contains('is-visible')).toBe(true);
  });

  it('si tiene el foco dentro, se muestra sin animar', () => {
    const io = fakeObserver();
    const [a, b] = setup([BELOW, BELOW]);
    a.innerHTML = '<a href="#x">x</a>';
    initReveal();
    a.querySelector('a')!.focus();
    io.fire([a, b]);
    expect(a.classList.contains('is-done')).toBe(true);
    expect(b.classList.contains('is-done')).toBe(false);
  });

  it('con prefers-reduced-motion no marca nada', () => {
    const io = fakeObserver();
    const [a] = setup([BELOW]);
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    initReveal();
    expect(a.className).toBe('reveal');
    expect(io.observe).not.toHaveBeenCalled();
  });

  it('sin IntersectionObserver no marca nada', () => {
    const [a] = setup([BELOW]);
    const original = window.IntersectionObserver;
    // @ts-expect-error -- simula un navegador sin soporte
    delete window.IntersectionObserver;
    try {
      initReveal();
      expect(a.className).toBe('reveal');
    } finally {
      window.IntersectionObserver = original;
    }
  });
});
