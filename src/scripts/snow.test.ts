import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { isSnowSeason, initSnow } from './snow';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 12);

describe('isSnowSeason()', () => {
  it('es true del 20 de diciembre al 31', () => {
    expect(isSnowSeason(d(2026, 12, 20))).toBe(true);
    expect(isSnowSeason(d(2026, 12, 25))).toBe(true);
    expect(isSnowSeason(d(2026, 12, 31))).toBe(true);
  });

  it('es true del 1 al 6 de enero', () => {
    expect(isSnowSeason(d(2027, 1, 1))).toBe(true);
    expect(isSnowSeason(d(2027, 1, 6))).toBe(true);
  });

  it('es false justo antes y justo despues', () => {
    expect(isSnowSeason(d(2026, 12, 19))).toBe(false);
    expect(isSnowSeason(d(2027, 1, 7))).toBe(false);
  });

  it('es false el resto del ano', () => {
    expect(isSnowSeason(d(2026, 7, 15))).toBe(false);
    expect(isSnowSeason(d(2026, 11, 30))).toBe(false);
    expect(isSnowSeason(d(2026, 12, 1))).toBe(false);
  });

  it('sin argumento usa la fecha actual', () => {
    vi.useFakeTimers();
    vi.setSystemTime(d(2026, 12, 24));
    expect(isSnowSeason()).toBe(true);
    vi.setSystemTime(d(2026, 6, 1));
    expect(isSnowSeason()).toBe(false);
    vi.useRealTimers();
  });
});

describe('initSnow()', () => {
  const ctxStub = {
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    setTransform: vi.fn(),
  };

  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctxStub as unknown as CanvasRenderingContext2D,
    );
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const reduce = (matches: boolean) =>
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches })));

  it('fuera de fechas no monta nada', () => {
    reduce(false);
    initSnow(d(2026, 6, 1));
    expect(document.getElementById('snow-canvas')).toBeNull();
  });

  it('en Navidad monta un canvas decorativo que no captura el raton', () => {
    reduce(false);
    initSnow(d(2026, 12, 25));
    const c = document.getElementById('snow-canvas') as HTMLCanvasElement;
    expect(c).not.toBeNull();
    expect(c.getAttribute('aria-hidden')).toBe('true');
    expect(c.style.pointerEvents).toBe('none');
  });

  it('no duplica el canvas si se llama dos veces', () => {
    reduce(false);
    initSnow(d(2026, 12, 25));
    initSnow(d(2026, 12, 25));
    expect(document.querySelectorAll('#snow-canvas')).toHaveLength(1);
  });

  it('con prefers-reduced-motion no monta nada', () => {
    reduce(true);
    initSnow(d(2026, 12, 25));
    expect(document.getElementById('snow-canvas')).toBeNull();
  });

  it('sin matchMedia sigue montando', () => {
    vi.stubGlobal('matchMedia', undefined);
    initSnow(d(2026, 12, 25));
    expect(document.getElementById('snow-canvas')).not.toBeNull();
  });

  it('si no hay contexto 2D retira el canvas', () => {
    reduce(false);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    initSnow(d(2026, 12, 25));
    expect(document.getElementById('snow-canvas')).toBeNull();
  });

  it('anima, y pausa y reanuda con la visibilidad de la pestana', () => {
    reduce(false);
    const raf = vi.fn((cb: FrameRequestCallback) => {
      void cb;
      return 7;
    });
    vi.stubGlobal('requestAnimationFrame', raf);
    initSnow(d(2026, 12, 25));
    expect(raf).toHaveBeenCalledTimes(1);

    // Un fotograma: dibuja y pide el siguiente.
    const cb = raf.mock.calls[0][0];
    cb(1000);
    expect(ctxStub.clearRect).toHaveBeenCalled();
    expect(ctxStub.arc).toHaveBeenCalled();
    expect(raf).toHaveBeenCalledTimes(2);

    // Oculta: cancela. Visible: reanuda.
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancelAnimationFrame).toHaveBeenCalled();
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    // Los listeners de tests anteriores siguen en document: basta con que reanude.
    expect(raf.mock.calls.length).toBeGreaterThanOrEqual(3);
  });

  it('reposiciona los copos que salen por abajo y reajusta al cambiar el tamano', () => {
    reduce(false);
    const raf = vi.fn((cb: FrameRequestCallback) => {
      void cb;
      return 1;
    });
    vi.stubGlobal('requestAnimationFrame', raf);
    initSnow(d(2026, 12, 25));
    const frame = raf.mock.calls[0][0];
    for (let i = 0; i < 2000; i++) frame(i * 16); // sobra para que todos salgan
    expect(ctxStub.arc).toHaveBeenCalled();
    window.dispatchEvent(new Event('resize'));
    expect(ctxStub.setTransform).toHaveBeenCalled();
  });
});
