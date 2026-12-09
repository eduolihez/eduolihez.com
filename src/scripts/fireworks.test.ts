import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { initFireworks } from './fireworks';

const makeCtx = () => ({
  clearRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  setTransform: vi.fn(),
});
const PAL = ['#ff6a00', '#ffb300'];

describe('initFireworks()', () => {
  let ctx = makeCtx();
  let cb: FrameRequestCallback[] = [];
  let motionCb: ((e: { matches: boolean }) => void) | undefined;
  const cleanups: Array<(() => void) | undefined> = [];
  const mount = (p = PAL) => {
    const c = initFireworks(p);
    cleanups.push(c);
    return c;
  };
  const motion = (matches: boolean) =>
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches,
        addEventListener: (_t: string, f: (e: { matches: boolean }) => void) => (motionCb = f),
      })),
    );

  beforeEach(() => {
    ctx = makeCtx();
    cb = [];
    motionCb = undefined;
    motion(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => cb.push(f));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });
  afterEach(() => {
    cleanups.splice(0).forEach((c) => c?.());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  /** Avanza `n` fotogramas de 16 ms. */
  const run = (n: number, from = 0) => {
    for (let i = 1; i <= n; i++) cb.shift()?.(from + i * 16);
  };

  it('monta un canvas fijo, decorativo y sin punteros', () => {
    mount();
    const c = document.getElementById('fireworks-canvas') as HTMLCanvasElement;
    expect(c.getAttribute('aria-hidden')).toBe('true');
    expect(c.style.pointerEvents).toBe('none');
  });

  it('no monta con paleta vacia', () => {
    expect(initFireworks([])).toBeUndefined();
    expect(document.getElementById('fireworks-canvas')).toBeNull();
  });

  it('no monta con "menos movimiento"', () => {
    motion(true);
    expect(mount()).toBeUndefined();
    expect(document.getElementById('fireworks-canvas')).toBeNull();
  });

  it('no monta dos veces', () => {
    mount();
    expect(initFireworks(PAL)).toBeUndefined();
    expect(document.querySelectorAll('#fireworks-canvas')).toHaveLength(1);
  });

  it('sin contexto 2D retira el canvas', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(mount()).toBeUndefined();
    expect(document.getElementById('fireworks-canvas')).toBeNull();
  });

  it('lanza un cohete, sube con estela y estalla en chispas', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    mount();
    run(1);
    expect(ctx.stroke).toHaveBeenCalled(); // estela del cohete
    run(140); // llega a su altura y estalla
    expect(ctx.arc).toHaveBeenCalled(); // chispas
  });

  it('las chispas se apagan y nunca pasan del tope', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    mount();
    let maxArcs = 0;
    for (let i = 1; i <= 2000; i++) {
      ctx.arc.mockClear();
      cb.shift()?.(i * 16);
      maxArcs = Math.max(maxArcs, ctx.arc.mock.calls.length);
    }
    expect(maxArcs).toBeGreaterThan(10); // hubo estallidos
    expect(maxArcs).toBeLessThanOrEqual(500); // MAX_SPARKS
  });

  it('limita los cohetes a la vez', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    mount();
    let maxTrails = 0;
    for (let i = 1; i <= 600; i++) {
      ctx.moveTo.mockClear();
      cb.shift()?.(i * 16);
      maxTrails = Math.max(maxTrails, ctx.moveTo.mock.calls.length);
    }
    expect(maxTrails).toBeGreaterThan(0);
    expect(maxTrails).toBeLessThanOrEqual(4); // MAX_ROCKETS
  });

  it('con la pestana oculta se para y al volver sigue', () => {
    mount();
    run(1);
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancelAnimationFrame).toHaveBeenCalled();
    cb.length = 0;
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cb).toHaveLength(1); // vuelve a pedir un fotograma
  });

  it('al redimensionar se reajusta el canvas', () => {
    mount();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 });
    window.dispatchEvent(new Event('resize'));
    expect((document.getElementById('fireworks-canvas') as HTMLCanvasElement).width).toBe(500);
  });

  it('si el usuario pide menos movimiento mientras corre, se retira', () => {
    mount();
    motionCb?.({ matches: false });
    expect(document.getElementById('fireworks-canvas')).not.toBeNull();
    motionCb?.({ matches: true });
    expect(document.getElementById('fireworks-canvas')).toBeNull();
  });

  it('el cleanup retira el canvas y es idempotente', () => {
    const c = mount()!;
    c();
    expect(document.getElementById('fireworks-canvas')).toBeNull();
    expect(() => c()).not.toThrow();
  });

  it('sin matchMedia funciona igual', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(mount()).toBeTypeOf('function');
  });
});
