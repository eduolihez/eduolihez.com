import { describe, it, expect, vi } from 'vitest';
import { ART, paintArt, rectPath, type ArtId } from './art';

const ids = Object.keys(ART) as ArtId[];

describe('art', () => {
  it('rectPath genera esquinas rectas o redondeadas', () => {
    expect(rectPath(0, 0, 10, 4)).toBe('M0 0H10V4H0Z');
    expect(rectPath(0, 0, 10, 4, 1)).toContain('Q');
    expect(rectPath(0, 0, 10, 4, 99)).toContain('Q'); // radio acotado
  });

  describe('paintArt()', () => {
    const makeCtx = () => ({
      save: vi.fn(),
      restore: vi.fn(),
      scale: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      globalAlpha: 1,
    });
    class FakePath2D {
      constructor(public d: string) {}
    }

    it('sin Path2D no pinta ni falla', () => {
      vi.stubGlobal('Path2D', undefined);
      const ctx = makeCtx();
      expect(() => paintArt(ctx as never, 'heart', '#f00', 64)).not.toThrow();
      expect(ctx.fill).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });

    it('rellena y contornea las formas rellenas; traza las lineas', () => {
      vi.stubGlobal('Path2D', FakePath2D);
      const ctx = makeCtx();
      paintArt(ctx as never, 'heart', '#f00', 48);
      expect(ctx.scale).toHaveBeenCalledWith(2, 2);
      expect(ctx.fill).toHaveBeenCalled();
      expect(ctx.stroke).toHaveBeenCalled(); // contorno
      const c2 = makeCtx();
      paintArt(c2 as never, 'heart', '#f00', 48, false);
      expect(c2.stroke).not.toHaveBeenCalled();
      const c3 = makeCtx();
      paintArt(c3 as never, 'asterisk', '#00f', 24);
      expect(c3.stroke).toHaveBeenCalled();
      expect(c3.fill).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });

    it('aplica rotacion y opacidad cuando el dibujo las pide', () => {
      vi.stubGlobal('Path2D', FakePath2D);
      const ctx = makeCtx();
      paintArt(ctx as never, 'shamrock', '#0a0', 64);
      expect(ctx.rotate).toHaveBeenCalled();
      vi.unstubAllGlobals();
    });

    it('pinta circulos y rectangulos con todos los dibujos sin lanzar', () => {
      vi.stubGlobal('Path2D', FakePath2D);
      for (const id of ids) expect(() => paintArt(makeCtx() as never, id, '#123', 32), id).not.toThrow();
      vi.unstubAllGlobals();
    });
  });
});
