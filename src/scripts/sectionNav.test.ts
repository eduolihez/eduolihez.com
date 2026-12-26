import { describe, it, expect, vi, afterEach } from 'vitest';
import { initSectionNav } from './sectionNav';

function setup(path = '/') {
  const nav = (cls: string) =>
    `<nav class="${cls}"><a href="${path}#uno">1</a><a href="${path}#dos">2</a><a href="${path}#falta">3</a></nav>`;
  document.body.innerHTML = `${nav('nav--desk')}${nav('nav--mob')}<section id="uno"></section><section id="dos"></section>`;
}

function fakeObserver() {
  const fake = {
    fire: (_changes: Record<string, boolean>) => {},
    observe: vi.fn(),
    disconnect: vi.fn(),
  };
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: IntersectionObserverCallback) {
        fake.fire = (changes) =>
          cb(
            Object.entries(changes).map(
              ([id, isIntersecting]) =>
                ({ target: document.getElementById(id)!, isIntersecting }) as unknown as IntersectionObserverEntry,
            ),
            {} as IntersectionObserver,
          );
      }
      observe = fake.observe;
      disconnect = fake.disconnect;
    },
  );
  return fake;
}

const current = () => [...document.querySelectorAll('[aria-current="true"]')].map((a) => a.getAttribute('href'));

describe('initSectionNav()', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('marca como mucho una seccion, en escritorio y movil, y ninguna al salir', () => {
    const io = fakeObserver();
    setup();
    initSectionNav();
    expect(io.observe).toHaveBeenCalledTimes(2);

    io.fire({ uno: true, dos: false });
    expect(current()).toEqual(['/#uno', '/#uno']);
    io.fire({ dos: true }); // las dos en la franja: gana la de mas abajo
    expect(current()).toEqual(['/#dos', '/#dos']);
    io.fire({ dos: false });
    expect(current()).toEqual(['/#uno', '/#uno']);
    io.fire({ uno: false }); // hero
    expect(current()).toEqual([]);
  });

  it('al reiniciar desconecta el observador anterior', () => {
    const io = fakeObserver();
    setup();
    initSectionNav();
    initSectionNav();
    expect(io.disconnect).toHaveBeenCalled();
  });

  it('no hace nada si los enlaces apuntan a otra pagina', () => {
    const io = fakeObserver();
    setup('/otra/');
    initSectionNav();
    expect(io.observe).not.toHaveBeenCalled();
  });

  it('no hace nada sin IntersectionObserver', () => {
    setup();
    delete (window as { IntersectionObserver?: unknown }).IntersectionObserver;
    expect(() => initSectionNav()).not.toThrow();
    expect(current()).toEqual([]);
  });
});
