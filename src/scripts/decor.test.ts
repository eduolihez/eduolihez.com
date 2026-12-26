import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { SEASONS } from '../lib/seasons';
import { pickSeason, mountDecor, teardown } from './decor';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 12);

function setupDom(lang = 'es') {
  document.documentElement.lang = lang;
  document.body.innerHTML = '<header><a class="brand">x</a><nav><span class="motion-slot"></span></nav></header><footer><ul><li class="motion-slot"></li></ul></footer>';
}

describe('decor', () => {
  const ctx = {
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    drawImage: vi.fn(),
    setTransform: vi.fn(),
    fillText: vi.fn(),
  };

  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn() })));
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D,
    );
    setupDom();
  });

  afterEach(() => {
    localStorage.clear();
    teardown();
    document.body.innerHTML = '';
    document.documentElement.lang = '';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('boton de pausa', () => {
    it('marca <html> para parar tambien la banda, y teardown lo quita', () => {
      mountDecor(d(2027, 12, 20));
      const toggle = document.querySelector<HTMLButtonElement>('.motion-toggle')!;
      const off = () => document.documentElement.hasAttribute('data-motion-off');
      expect(off()).toBe(false);
      toggle.click();
      expect(off()).toBe(true);
      toggle.click();
      expect(off()).toBe(false);
      toggle.click();
      teardown();
      expect(off()).toBe(false);
    });
  });

  describe('pickSeason()', () => {
    it('usa la fecha', () => {
      expect(pickSeason(d(2027, 9, 11))?.id).toBe('diada');
      expect(pickSeason(d(2027, 7, 15))).toBeUndefined();
    });
    it('?deco fuerza una temporada, y ?nieve es Navidad', () => {
      expect(pickSeason(d(2027, 7, 15), '?deco=diada')?.id).toBe('diada');
      expect(pickSeason(d(2027, 7, 15), '?nieve')?.id).toBe('navidad');
    });
    it('un ?deco que no existe cae a la fecha', () => {
      expect(pickSeason(d(2027, 9, 11), '?deco=nope')?.id).toBe('diada');
      expect(pickSeason(d(2027, 7, 15), '?deco=nope')).toBeUndefined();
    });
  });

  describe('mountDecor()', () => {
    it('fuera de temporada no pone nada', () => {
      expect(mountDecor(d(2027, 7, 15))).toBeUndefined();
      expect(document.documentElement.dataset.season).toBeUndefined();
      expect(document.querySelector('.motion-toggle')).toBeNull();
      expect(document.getElementById('snow-canvas')).toBeNull();
    });

    it('Navidad: marca <html> y lanza la nieve', () => {
      mountDecor(d(2026, 12, 25));
      expect(document.documentElement.dataset.season).toBe('navidad');
      expect(document.getElementById('snow-canvas')).not.toBeNull();
    });

    it('ninguna temporada anade nada junto al nombre', () => {
      for (const { id } of SEASONS) {
        setupDom();
        mountDecor(d(2027, 7, 15), `?deco=${id}`);
        expect(document.documentElement.dataset.season, id).toBe(id);
        expect(document.querySelector('header')!.firstElementChild!.outerHTML, id).toBe('<a class="brand">x</a>');
        expect(document.querySelector('header svg, header img, footer svg'), id).toBeNull();
      }
    });

    it('con efecto de dibujos: particulas', () => {
      mountDecor(d(2027, 2, 14)); // san valentin
      expect(document.getElementById('snow-canvas')).not.toBeNull();
    });

    it('con cohetes (Sant Joan) monta el canvas de fuegos, no el de nieve', () => {
      mountDecor(d(2027, 6, 23));
      expect(document.getElementById('fireworks-canvas')).not.toBeNull();
      expect(document.getElementById('snow-canvas')).toBeNull();
    });

    it('sin hueco en la cabecera no falla (solo efecto)', () => {
      document.body.innerHTML = '';
      expect(() => mountDecor(d(2027, 2, 14))).not.toThrow();
      expect(document.getElementById('snow-canvas')).not.toBeNull();
    });

    it('con "menos movimiento" no hay particulas', () => {
      vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn() })));
      mountDecor(d(2027, 2, 14));
      expect(document.getElementById('snow-canvas')).toBeNull();
    });

    it('?deco monta cualquier temporada fuera de fecha', () => {
      mountDecor(d(2027, 7, 15), '?deco=backup');
      expect(document.documentElement.dataset.season).toBe('backup');
    });

    it('remontar no duplica nada', () => {
      mountDecor(d(2027, 9, 11));
      mountDecor(d(2027, 9, 11));
      expect(document.querySelectorAll('#snow-canvas')).toHaveLength(1);
      expect(document.querySelectorAll('.motion-toggle')).toHaveLength(2);
    });

    it('remontar en otra fecha quita la decoracion anterior', () => {
      mountDecor(d(2026, 12, 25));
      mountDecor(d(2027, 7, 15));
      expect(document.getElementById('snow-canvas')).toBeNull();
      expect(document.documentElement.dataset.season).toBeUndefined();
    });
  });

  describe('boton de pausa de las animaciones', () => {
    const toggle = () => document.querySelector<HTMLButtonElement>('footer .motion-toggle');
    const menuToggle = () => document.querySelector<HTMLButtonElement>('nav .motion-toggle');
    const canvas = () => document.getElementById('snow-canvas');

    it('hay boton cuando hay particulas, y no cuando no las hay', () => {
      mountDecor(d(2026, 12, 25));
      expect(toggle()).not.toBeNull();
      expect(toggle()!.textContent).toBe('Pausar animaciones');
      mountDecor(d(2027, 7, 15)); // sin temporada
      expect(toggle()).toBeNull();
    });

    it('no hay boton con "menos movimiento" (tampoco hay particulas)', () => {
      vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn() })));
      mountDecor(d(2026, 12, 25));
      expect(toggle()).toBeNull();
    });

    it('pausa y reanuda, guarda la eleccion y cambia el nombre accesible', () => {
      mountDecor(d(2026, 12, 25));
      expect(canvas()).not.toBeNull();
      toggle()!.click();
      expect(canvas()).toBeNull();
      expect(localStorage.getItem('decor-motion')).toBe('off');
      expect(toggle()!.textContent).toBe('Reanudar animaciones');
      toggle()!.click();
      expect(canvas()).not.toBeNull();
      expect(localStorage.getItem('decor-motion')).toBeNull();
      expect(toggle()!.textContent).toBe('Pausar animaciones');
    });

    it('si el visitante ya las habia pausado, no arrancan y el boton ofrece reanudar', () => {
      localStorage.setItem('decor-motion', 'off');
      mountDecor(d(2026, 12, 25));
      expect(canvas()).toBeNull();
      expect(toggle()!.textContent).toBe('Reanudar animaciones');
      expect(document.documentElement.dataset.season).toBe('navidad');
    });

    it('en el menu (movil) el boton comparte estado con el del pie', () => {
      mountDecor(d(2026, 12, 25));
      expect(menuToggle()!.textContent).toBe('Pausar animaciones');
      menuToggle()!.click();
      expect(canvas()).toBeNull();
      expect(menuToggle()!.textContent).toBe('Reanudar animaciones');
      expect(toggle()!.textContent).toBe('Reanudar animaciones');
      toggle()!.click();
      expect(canvas()).not.toBeNull();
      expect(menuToggle()!.textContent).toBe('Pausar animaciones');
    });

    it('la etiqueta sigue el idioma', () => {
      setupDom('ca');
      mountDecor(d(2026, 12, 25));
      expect(toggle()!.textContent).toBe('Pausar animacions');
    });

    it('si localStorage esta bloqueado, sigue funcionando para esta pagina', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      mountDecor(d(2026, 12, 25));
      expect(canvas()).not.toBeNull();
      toggle()!.click(); // pausa
      expect(canvas()).toBeNull();
      toggle()!.click(); // reanuda (removeItem lanza y se ignora)
      expect(canvas()).not.toBeNull();
    });

    it('sin hueco en la cabecera no falla', () => {
      document.body.innerHTML = '';
      expect(() => mountDecor(d(2026, 12, 25))).not.toThrow();
      expect(canvas()).not.toBeNull();
    });

    it('al retirar la decoracion se quita el boton y se paran las particulas', () => {
      mountDecor(d(2026, 12, 25));
      teardown();
      expect(toggle()).toBeNull();
      expect(menuToggle()).toBeNull();
      expect(canvas()).toBeNull();
    });
  });

  describe('eventos de pagina', () => {
    it('astro:before-swap retira la decoracion', () => {
      mountDecor(d(2026, 12, 25));
      document.dispatchEvent(new Event('astro:before-swap'));
      expect(document.getElementById('snow-canvas')).toBeNull();
      expect(document.documentElement.dataset.season).toBeUndefined();
    });

    it('DOMContentLoaded y astro:page-load montan con la fecha real y la URL', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(d(2027, 9, 11));
      document.dispatchEvent(new Event('DOMContentLoaded'));
      expect(document.documentElement.dataset.season).toBe('diada');
      teardown();
      window.history.pushState({}, '', '/?deco=backup');
      document.dispatchEvent(new Event('astro:page-load'));
      expect(document.documentElement.dataset.season).toBe('backup');
      window.history.pushState({}, '', '/');
      vi.useRealTimers();
    });
  });
});
