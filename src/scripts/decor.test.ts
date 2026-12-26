import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { pickSeason, mountDecor, teardown } from './decor';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 12);

function setupDom(lang = 'es') {
  document.documentElement.lang = lang;
  document.body.innerHTML = '<div class="brand-wrap"><span id="season-slot"></span><a class="brand">x</a><span class="motion-slot motion-slot--bar"></span></div><nav><span class="motion-slot motion-slot--menu"></span></nav>';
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

  const slot = () => document.getElementById('season-slot')!;
  const button = () => slot().querySelector<HTMLButtonElement>('button.season-badge');
  const panel = () => document.getElementById('season-pop') as HTMLElement | null;

  describe('boton de pausa', () => {
    it('marca <html> para parar tambien la banda y el arbolito, y teardown lo quita', () => {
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
      expect(slot().children).toHaveLength(0);
      expect(document.getElementById('snow-canvas')).toBeNull();
    });

    it('Navidad: marca <html>, lanza la nieve y no pone boton (el arbolito va por CSS)', () => {
      mountDecor(d(2026, 12, 25));
      expect(document.documentElement.dataset.season).toBe('navidad');
      expect(document.getElementById('snow-canvas')).not.toBeNull();
      expect(slot().children).toHaveLength(0);
    });

    it('fecha poco conocida: icono como boton cerrado con su explicacion', () => {
      mountDecor(d(2027, 9, 11));
      const b = button()!;
      expect(b).not.toBeNull();
      expect(b.getAttribute('aria-expanded')).toBe('false');
      expect(b.getAttribute('aria-controls')).toBe('season-pop');
      expect(b.getAttribute('aria-label')).toBe('Diada Nacional de Cataluña (¿qué es?)');
      expect(b.querySelector('svg')).not.toBeNull(); // la senyera
      expect(panel()!.hidden).toBe(true);
      expect(panel()!.textContent).toContain('1714');
      expect(document.getElementById('snow-canvas')).not.toBeNull(); // confeti de la Diada
    });

    it('el texto sigue el idioma de la pagina (en y ca) y cae a es si es otro', () => {
      setupDom('en');
      mountDecor(d(2027, 9, 11));
      expect(button()!.getAttribute('aria-label')).toBe("Catalonia's National Day (Diada) (what is this?)");
      expect(slot().querySelector('.season-pop__close')!.textContent).toBe('Close');
      setupDom('ca');
      mountDecor(d(2027, 9, 11));
      expect(slot().querySelector('.season-pop__close')!.textContent).toBe('Tanca');
      setupDom('fr');
      mountDecor(d(2027, 9, 11));
      expect(slot().querySelector('.season-pop__close')!.textContent).toBe('Cerrar');
    });

    it('el icono es un SVG propio, sin emojis', () => {
      mountDecor(d(2027, 9, 13)); // programador
      const icon = slot().querySelector('.season-badge__icon')!;
      expect(icon.querySelector('svg')).not.toBeNull();
      expect(icon.textContent).toBe('');
    });

    it('fecha sin explicacion: icono estatico, sin boton', () => {
      mountDecor(d(2027, 3, 19)); // dia del padre
      expect(button()).toBeNull();
      const badge = slot().querySelector('.season-badge--static')!;
      expect(badge.querySelector('svg')).not.toBeNull();
      expect(badge.querySelector('[aria-hidden="true"]')).not.toBeNull();
    });

    it('el panel lleva un enlace a Wikipedia en el idioma de la pagina, que abre fuera', () => {
      document.documentElement.lang = 'ca';
      mountDecor(d(2027, 9, 11)); // diada
      const a = panel()!.querySelector('a.season-pop__wiki') as HTMLAnchorElement;
      expect(a.href).toBe('https://ca.wikipedia.org/wiki/Diada_Nacional_de_Catalunya');
      expect(a.target).toBe('_blank');
      expect(a.rel).toBe('noopener noreferrer');
      expect(a.textContent).toBe('Més a la Viquipèdia');
      expect(a.getAttribute('aria-label')).toBe('Més a la Viquipèdia (s’obre en una pestanya nova)');
      document.documentElement.lang = 'es';
    });

    it('con el foco en el enlace de Wikipedia el panel no se cierra', () => {
      mountDecor(d(2027, 9, 11));
      button()!.click();
      const a = panel()!.querySelector('a.season-pop__wiki') as HTMLElement;
      a.focus();
      a.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: panel()!.querySelector('button') }));
      expect(panel()!.hidden).toBe(false);
    });

    it('Orgullo: la bandera de seis franjas, sin boton ni particulas', () => {
      mountDecor(d(2027, 6, 28));
      expect(button()).toBeNull();
      expect(slot().querySelectorAll('svg rect')).toHaveLength(6);
      expect(document.getElementById('snow-canvas')).toBeNull();
      expect(document.getElementById('fireworks-canvas')).toBeNull();
    });

    it('con efecto de dibujos: icono y particulas', () => {
      mountDecor(d(2027, 2, 14)); // san valentin
      expect(document.getElementById('snow-canvas')).not.toBeNull();
      expect(slot().querySelector('svg')).not.toBeNull();
    });

    it('con cohetes (Sant Joan) monta el canvas de fuegos, no el de nieve', () => {
      mountDecor(d(2027, 6, 23));
      expect(document.getElementById('fireworks-canvas')).not.toBeNull();
      expect(document.getElementById('snow-canvas')).toBeNull();
    });

    it('el boton de pausa usa SVG, no emojis', () => {
      document.body.insertAdjacentHTML('beforeend', '<span class="motion-slot motion-slot--bar"></span>');
      mountDecor(d(2027, 2, 14));
      const t = document.querySelector('.motion-toggle')!;
      expect(t.querySelector('svg')).not.toBeNull();
      expect(t.textContent).not.toMatch(/[\u{23F8}\u{25B6}]/u);
    });

    it('sin hueco en la cabecera no falla (solo efecto)', () => {
      document.body.innerHTML = '';
      expect(() => mountDecor(d(2027, 2, 14))).not.toThrow();
      expect(document.getElementById('snow-canvas')).not.toBeNull();
    });

    it('con "menos movimiento" no hay particulas pero si icono', () => {
      vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn() })));
      mountDecor(d(2027, 2, 14));
      expect(document.getElementById('snow-canvas')).toBeNull();
      expect(slot().querySelector('svg')).not.toBeNull();
    });

    it('?deco monta cualquier temporada fuera de fecha', () => {
      mountDecor(d(2027, 7, 15), '?deco=backup');
      expect(document.documentElement.dataset.season).toBe('backup');
      expect(button()).not.toBeNull();
    });

    it('remontar no duplica nada', () => {
      mountDecor(d(2027, 9, 11));
      mountDecor(d(2027, 9, 11));
      expect(document.querySelectorAll('button.season-badge')).toHaveLength(1);
      expect(document.querySelectorAll('#season-pop')).toHaveLength(1);
    });

    it('remontar en otra fecha quita la decoracion anterior', () => {
      mountDecor(d(2026, 12, 25));
      mountDecor(d(2027, 7, 15));
      expect(document.getElementById('snow-canvas')).toBeNull();
      expect(document.documentElement.dataset.season).toBeUndefined();
    });
  });

  describe('boton de pausa de las animaciones', () => {
    const toggle = () => document.querySelector<HTMLButtonElement>('.motion-slot--bar .motion-toggle');
    const menuToggle = () => document.querySelector<HTMLButtonElement>('.motion-slot--menu .motion-toggle');
    const canvas = () => document.getElementById('snow-canvas');

    it('hay boton cuando hay particulas, y no cuando no las hay', () => {
      mountDecor(d(2026, 12, 25));
      expect(toggle()).not.toBeNull();
      expect(toggle()!.getAttribute('aria-label')).toBe('Pausar animaciones');
      mountDecor(d(2027, 6, 28)); // orgullo: sin efecto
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
      expect(toggle()!.getAttribute('aria-label')).toBe('Reanudar animaciones');
      expect(toggle()!.innerHTML).toContain('<path');
      toggle()!.click();
      expect(canvas()).not.toBeNull();
      expect(localStorage.getItem('decor-motion')).toBeNull();
      expect(toggle()!.getAttribute('aria-label')).toBe('Pausar animaciones');
      expect(toggle()!.innerHTML).toContain('<rect');
    });

    it('si el visitante ya las habia pausado, no arrancan y el boton ofrece reanudar', () => {
      localStorage.setItem('decor-motion', 'off');
      mountDecor(d(2026, 12, 25));
      expect(canvas()).toBeNull();
      expect(toggle()!.getAttribute('aria-label')).toBe('Reanudar animaciones');
      // El icono de temporada sigue (solo se paran las particulas).
      expect(document.documentElement.dataset.season).toBe('navidad');
    });

    it('en el menu (movil) el boton muestra el texto y comparte estado con el de la barra', () => {
      mountDecor(d(2026, 12, 25));
      expect(menuToggle()!.textContent).toBe('Pausar animaciones');
      expect(menuToggle()!.hasAttribute('aria-label')).toBe(false);
      menuToggle()!.click();
      expect(canvas()).toBeNull();
      expect(menuToggle()!.textContent).toBe('Reanudar animaciones');
      expect(toggle()!.getAttribute('aria-label')).toBe('Reanudar animaciones');
      toggle()!.click();
      expect(canvas()).not.toBeNull();
      expect(menuToggle()!.textContent).toBe('Pausar animaciones');
    });

    it('la etiqueta sigue el idioma', () => {
      setupDom('ca');
      mountDecor(d(2026, 12, 25));
      expect(toggle()!.getAttribute('aria-label')).toBe('Pausar animacions');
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
      document.body.innerHTML = '<span id="season-slot"></span>';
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

  describe('panel', () => {
    beforeEach(() => mountDecor(d(2027, 9, 11)));

    it('el boton abre y cierra el panel y actualiza aria-expanded', () => {
      button()!.click();
      expect(panel()!.hidden).toBe(false);
      expect(button()!.getAttribute('aria-expanded')).toBe('true');
      button()!.click();
      expect(panel()!.hidden).toBe(true);
      expect(button()!.getAttribute('aria-expanded')).toBe('false');
    });

    it('Cerrar lo cierra y devuelve el foco al boton', () => {
      button()!.click();
      slot().querySelector<HTMLButtonElement>('.season-pop__close')!.click();
      expect(panel()!.hidden).toBe(true);
      expect(document.activeElement).toBe(button());
    });

    it('Escape lo cierra y devuelve el foco; Escape con el panel cerrado no hace nada', () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(panel()!.hidden).toBe(true);
      button()!.click();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
      expect(panel()!.hidden).toBe(false);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(panel()!.hidden).toBe(true);
      expect(document.activeElement).toBe(button());
    });

    it('un clic fuera lo cierra; dentro del hueco no', () => {
      button()!.click();
      panel()!.querySelector('p')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(panel()!.hidden).toBe(false);
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(panel()!.hidden).toBe(true);
      // Cerrado: otro clic fuera no hace nada.
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(panel()!.hidden).toBe(true);
    });

    it('el panel se cierra cuando el foco sale del hueco (Tab) y no si se queda dentro', () => {
      button()!.click();
      const closeBtn = slot().querySelector<HTMLButtonElement>('.season-pop__close')!;
      button()!.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: closeBtn }));
      expect(panel()!.hidden).toBe(false);
      closeBtn.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
      expect(panel()!.hidden).toBe(true);
      // Cerrado: otro focusout no hace nada.
      closeBtn.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      expect(panel()!.hidden).toBe(true);
    });

    it('al retirar la decoracion se van los listeners', () => {
      button()!.click();
      const p = panel()!;
      teardown();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(p.hidden).toBe(false); // nadie lo cerro: ya no escucha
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
