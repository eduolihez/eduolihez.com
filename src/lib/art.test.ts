import { describe, it, expect, vi } from 'vitest';
import { ART, artSvg, paintArt, rectPath, DEFAULT_COLOR, type ArtId } from './art';

const EMOJI = /\p{Extended_Pictographic}|️|‍/u;
const ids = Object.keys(ART) as ArtId[];

describe('art', () => {
  it('cada dibujo produce un SVG valido, sin emojis ni scripts', () => {
    for (const id of ids) {
      const svg = artSvg(id, '#123456');
      expect(svg, id).toMatch(/^<svg viewBox="0 0 24 24"/);
      expect(svg, id).toMatch(/<\/svg>$/);
      expect(svg, id).not.toMatch(EMOJI);
      expect(svg, id).not.toMatch(/<script|on\w+=|href=/i);
    }
  });

  it('el color principal llega al dibujo y el tamano es configurable', () => {
    expect(artSvg('heart', '#abcdef')).toContain('#abcdef');
    expect(artSvg('heart', '#abcdef', 40)).toContain('width="40"');
    expect(artSvg('heart')).toContain(DEFAULT_COLOR);
  });

  it('un color que no sea #hex se sustituye por el de por defecto (nada va a innerHTML sin validar)', () => {
    const svg = artSvg('heart', '"><script>alert(1)</script>', Number.NaN);
    expect(svg).not.toContain('script');
    expect(svg).toContain(DEFAULT_COLOR);
    expect(svg).toContain('width="24"');
  });

  it('la bandera del Orgullo tiene sus seis franjas con los colores clasicos', () => {
    const svg = artSvg('prideflag');
    expect(svg.match(/<rect/g)).toHaveLength(6);
    for (const c of ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787']) expect(svg).toContain(c);
  });

  it('cubre path, circle y rect con rotacion, trazo y opacidad', () => {
    expect(artSvg('shamrock', '#0a0')).toContain('rotate(120 12 12)');
    expect(artSvg('padlock')).toContain('stroke-linecap="round"');
    expect(artSvg('saber')).toContain('opacity="0.3"');
    expect(artSvg('earth')).toContain('<circle');
    expect(artSvg('disk')).toContain('rx="2.2"');
  });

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
