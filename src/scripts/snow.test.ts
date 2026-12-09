import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { isSnowSeason, initSnow } from './snow';
import type { ArtSpec } from '../lib/seasons';

const SP = (art: ArtSpec['art'], color = '#d62839'): ArtSpec => ({ art, color });

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 12);
const makeCtx = () => ({
  clearRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  drawImage: vi.fn(),
  setTransform: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
});
const XMAS = d(2026, 12, 25);
const JULY = d(2026, 7, 15);

describe('isSnowSeason()', () => {
  afterEach(() => vi.useRealTimers());

  it('es true del 1 de diciembre al 31', () => {
    expect(isSnowSeason(d(2026, 12, 1))).toBe(true);
    expect(isSnowSeason(d(2026, 12, 9))).toBe(true);
    expect(isSnowSeason(d(2026, 12, 25))).toBe(true);
    expect(isSnowSeason(d(2026, 12, 30))).toBe(true);
  });

  it('es true del 2 al 4 de enero (5 y 6 son Reyes; 31-1 Nochevieja)', () => {
    expect(isSnowSeason(d(2027, 1, 2))).toBe(true);
    expect(isSnowSeason(d(2027, 1, 4))).toBe(true);
  });

  it('es false justo antes y justo despues', () => {
    expect(isSnowSeason(d(2026, 11, 30))).toBe(false);
    expect(isSnowSeason(d(2027, 1, 7))).toBe(false);
  });

  it('es false el resto del ano', () => {
    expect(isSnowSeason(d(2026, 7, 15))).toBe(false);
    expect(isSnowSeason(d(2026, 10, 31))).toBe(false);
  });

  it('sin argumento usa la fecha actual', () => {
    vi.useFakeTimers();
    vi.setSystemTime(d(2026, 12, 24));
    expect(isSnowSeason()).toBe(true);
    vi.setSystemTime(d(2026, 6, 1));
    expect(isSnowSeason()).toBe(false);
  });
});

describe('initSnow()', () => {
  let ctxStub = makeCtx();
  let cleanups: Array<(() => void) | undefined> = [];
  let motionListener: ((e: { matches: boolean }) => void) | undefined;

  const mount = (date = XMAS, force = false, sprites?: ArtSpec[]) => {
    const c = initSnow(date, force, sprites);
    cleanups.push(c);
    return c;
  };
  const motion = (matches: boolean) =>
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches,
        addEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => {
          motionListener = cb;
        },
      })),
    );
  const setRaf = () => {
    const raf = vi.fn((cb: FrameRequestCallback) => {
      void cb;
      return 7;
    });
    vi.stubGlobal('requestAnimationFrame', raf);
    return raf;
  };
  const setWindow = (w: number, h: number) => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: w });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: h });
  };

  beforeEach(() => {
    ctxStub = makeCtx();
    cleanups = [];
    motionListener = undefined;
    motion(false);
    setWindow(1024, 768);
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctxStub as unknown as CanvasRenderingContext2D,
    );
  });

  afterEach(() => {
    cleanups.forEach((c) => c?.());
    document.dispatchEvent(new Event('astro:before-swap'));
    document.body.innerHTML = '';
    Reflect.deleteProperty(document, 'hidden');
    Reflect.deleteProperty(window, 'devicePixelRatio');
    window.history.pushState({}, '', '/');
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('fuera de fechas no monta nada', () => {
    expect(mount(JULY)).toBeUndefined();
    expect(document.getElementById('snow-canvas')).toBeNull();
  });

  it('en Navidad monta un canvas decorativo que no captura el raton', () => {
    mount();
    const c = document.getElementById('snow-canvas') as HTMLCanvasElement;
    expect(c).not.toBeNull();
    expect(c.getAttribute('aria-hidden')).toBe('true');
    expect(c.style.pointerEvents).toBe('none');
  });

  it('con force monta aunque no sea temporada', () => {
    mount(JULY, true);
    expect(document.getElementById('snow-canvas')).not.toBeNull();
  });

  it('no duplica el canvas si se llama dos veces', () => {
    mount();
    expect(mount()).toBeUndefined();
    expect(document.querySelectorAll('#snow-canvas')).toHaveLength(1);
  });

  it('con prefers-reduced-motion no monta nada', () => {
    motion(true);
    mount();
    expect(document.getElementById('snow-canvas')).toBeNull();
  });

  it('sin matchMedia sigue montando', () => {
    vi.stubGlobal('matchMedia', undefined);
    mount();
    expect(document.getElementById('snow-canvas')).not.toBeNull();
  });

  it('si no hay contexto 2D retira el canvas', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(mount()).toBeUndefined();
    expect(document.getElementById('snow-canvas')).toBeNull();
  });

  it('el halo se pinta una sola vez (sprite), no por copo y fotograma', () => {
    const raf = setRaf();
    mount();
    expect(ctxStub.arc).toHaveBeenCalledTimes(2); // un sprite por tema
    const frame = raf.mock.calls[0][0];
    frame(1000);
    frame(1017);
    expect(ctxStub.arc).toHaveBeenCalledTimes(2);
    expect(ctxStub.drawImage.mock.calls.length).toBeGreaterThan(100);
  });

  it('la velocidad depende del tiempo y no de los fotogramas', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0); // y=0, r=1.2, speed=0.72, phase=0
    const raf = setRaf();
    mount();
    const frame = raf.mock.calls[0][0];
    frame(1000); // primer fotograma: dt = 1
    const perFrame = ctxStub.drawImage.mock.calls.length;
    const y1 = ctxStub.drawImage.mock.calls[0][2];
    frame(1000 + (1000 / 60) * 2); // dt = 2
    const y2 = ctxStub.drawImage.mock.calls[perFrame][2];
    expect(y1).toBeCloseTo(0.72 - 2.4, 5); // y - medio copo (r*4/2)
    expect(y2 - y1).toBeCloseTo(0.72 * 2, 5);
  });

  it('tras una pausa larga el salto de tiempo se limita', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const raf = setRaf();
    mount();
    const frame = raf.mock.calls[0][0];
    frame(1000);
    const perFrame = ctxStub.drawImage.mock.calls.length;
    const y1 = ctxStub.drawImage.mock.calls[0][2];
    frame(1000 + 60_000);
    const y2 = ctxStub.drawImage.mock.calls[perFrame][2];
    expect(y2 - y1).toBeCloseTo(0.72 * 3, 5); // dt maximo 3
  });

  it('los copos que salen por abajo reaparecen arriba', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // y inicial ~760, cae rapido
    const raf = setRaf();
    mount();
    const frame = raf.mock.calls[0][0];
    for (let i = 0; i < 30; i++) frame(1000 + i * 16);
    const ys = ctxStub.drawImage.mock.calls.map((c) => c[2] as number);
    expect(Math.min(...ys)).toBeLessThan(-5); // reaparecen sobre y = -10 (los iniciales estan en ~760)
  });

  it('pausa y reanuda exactamente con la visibilidad de la pestana', () => {
    const raf = setRaf();
    mount();
    expect(raf).toHaveBeenCalledTimes(1);
    raf.mock.calls[0][0](1000);
    expect(raf).toHaveBeenCalledTimes(2);

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(raf).toHaveBeenCalledTimes(3);
  });

  it('al cambiar el ancho regenera los copos; al cambiar solo el alto, no', () => {
    const raf = setRaf();
    mount();
    const frame = raf.mock.calls[0][0];
    frame(1000);
    const before = ctxStub.drawImage.mock.calls.length; // copos a 1024 px
    expect(before).toBe(85);

    setWindow(1024, 600); // barra de direcciones del movil
    window.dispatchEvent(new Event('resize'));
    ctxStub.drawImage.mockClear();
    frame(1016);
    expect(ctxStub.drawImage.mock.calls.length).toBe(before);

    setWindow(400, 600);
    window.dispatchEvent(new Event('resize'));
    ctxStub.drawImage.mockClear();
    frame(1032);
    expect(ctxStub.drawImage.mock.calls.length).toBe(33);
    expect(ctxStub.setTransform).toHaveBeenCalledTimes(3);
  });

  it('pinta copos azules en tema claro y blancos en oscuro, segun data-theme', () => {
    const raf = setRaf();
    mount();
    const frame = raf.mock.calls[0][0];
    document.documentElement.setAttribute('data-theme', 'light');
    frame(1000);
    const light = ctxStub.drawImage.mock.calls[0][0];
    document.documentElement.setAttribute('data-theme', 'dark');
    frame(1016);
    const dark = ctxStub.drawImage.mock.calls[85][0];
    document.documentElement.removeAttribute('data-theme');
    expect(light).not.toBe(dark);
  });

  it('sin data-theme sigue al sistema', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((q: string) => ({ matches: q.includes('color-scheme'), addEventListener: vi.fn() })),
    );
    const raf = setRaf();
    mount();
    const frame = raf.mock.calls[0][0];
    frame(1000);
    const systemDark = ctxStub.drawImage.mock.calls[0][0];
    document.documentElement.setAttribute('data-theme', 'light');
    frame(1016);
    const forcedLight = ctxStub.drawImage.mock.calls[85][0];
    document.documentElement.removeAttribute('data-theme');
    expect(systemDark).not.toBe(forcedLight);
  });

  it('la opacidad crece con el tamano del copo', () => {
    const rnd = vi.spyOn(Math, 'random');
    const raf = setRaf();
    rnd.mockReturnValue(0); // r minimo
    mount();
    const frame = raf.mock.calls[0][0];
    frame(1000);
    const small = (ctxStub as unknown as { globalAlpha: number }).globalAlpha;
    expect(small).toBeCloseTo(0.45 + (1.2 / 3.2) * 0.5, 5);
    expect(small).toBeLessThan(0.95);
  });

  it('con dibujos pinta un sprite por dibujo, mas grande que un copo, y no usa el halo', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0); // r=1.2, g=0
    const raf = setRaf();
    const created = vi.spyOn(document, 'createElement');
    mount(XMAS, true, [SP('pumpkin'), SP('bat')]);
    // Un canvas de pantalla + uno por sprite (64 px).
    const sprites = created.mock.results
      .map((r) => r.value)
      .filter((el: HTMLElement) => el instanceof HTMLCanvasElement && el.width === 64);
    expect(sprites).toHaveLength(2);
    expect(ctxStub.arc).not.toHaveBeenCalled(); // sin circulos de nieve
    raf.mock.calls[0][0](1000);
    expect(ctxStub.drawImage.mock.calls[0][3]).toBeCloseTo(1.2 * 4 * 2.4, 5);
  });

  it('los dibujos giran al caer: se pintan con translate + rotate', () => {
    const raf = setRaf();
    mount(XMAS, true, [SP('heart')]);
    raf.mock.calls[0][0](1000);
    expect(ctxStub.translate).toHaveBeenCalled();
    expect(ctxStub.rotate).toHaveBeenCalled();
    expect(ctxStub.save).toHaveBeenCalled();
    expect(ctxStub.restore).toHaveBeenCalled();
  });

  it('los copos de nieve no giran', () => {
    const raf = setRaf();
    mount();
    raf.mock.calls[0][0](1000);
    expect(ctxStub.rotate).not.toHaveBeenCalled();
  });

  it('con varios dibujos, las particulas reparten los tres sprites', () => {
    let i = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => (i++ % 10) / 10);
    const raf = setRaf();
    mount(XMAS, true, [SP('heart'), SP('star'), SP('leaf')]);
    raf.mock.calls[0][0](1000);
    const sprites = new Set(ctxStub.drawImage.mock.calls.map((c) => c[0]));
    expect(sprites.size).toBe(3);
  });

  it('con dibujos hay un tercio de particulas que con nieve', () => {
    const raf = setRaf();
    mount(XMAS, true, [SP('pumpkin')]);
    raf.mock.calls[0][0](1000);
    expect(ctxStub.drawImage.mock.calls.length).toBe(28); // 85 / 3 a 1024 px
  });

  it('con una lista de dibujos vacia usa la nieve de siempre', () => {
    mount(XMAS, true, []);
    expect(ctxStub.arc).toHaveBeenCalledTimes(2);
  });

  it('si un dibujo no puede pintarse (sin contexto 2D), retira el canvas', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(mount(XMAS, true, [SP('pumpkin')])).toBeUndefined();
    expect(document.getElementById('snow-canvas')).toBeNull();
  });

  it('limita la densidad de pixeles a 2', () => {
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 3 });
    mount();
    const c = document.getElementById('snow-canvas') as HTMLCanvasElement;
    expect(c.width).toBe(1024 * 2);
  });

  it('sin devicePixelRatio usa 1', () => {
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 0 });
    mount();
    const c = document.getElementById('snow-canvas') as HTMLCanvasElement;
    expect(c.width).toBe(1024);
  });

  it('la funcion de limpieza retira canvas y listeners, y es idempotente', () => {
    const raf = setRaf();
    const cleanup = mount()!;
    ctxStub.setTransform.mockClear();
    cleanup();
    cleanup();
    expect(document.getElementById('snow-canvas')).toBeNull();
    expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('resize'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(ctxStub.setTransform).not.toHaveBeenCalled();
    expect(raf).toHaveBeenCalledTimes(1);
  });

  it('si piden menos movimiento con la pagina abierta, se retira', () => {
    mount();
    motionListener!({ matches: false });
    expect(document.getElementById('snow-canvas')).not.toBeNull();
    motionListener!({ matches: true });
    expect(document.getElementById('snow-canvas')).toBeNull();
  });
});
