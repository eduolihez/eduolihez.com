// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { clearFlashCookie, decodeFlash, encodeFlash, flashName, readFlash, redirect, setFlashCookie } from './flash';

const HTTPS = new URL('https://eduolihez.com/admin');
const HTTP = new URL('http://localhost:8787/admin');
const KEY = 'a'.repeat(64);
const req = (cookie?: string) => new Request(HTTPS, { headers: cookie ? { Cookie: cookie } : {} });

describe('flash', () => {
  it('codifica y decodifica UTF-8 en base64url', () => {
    const v = encodeFlash({ kind: 'ok', msg: 'Orígenes guardados.', key: KEY });
    expect(v).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeFlash(v)).toEqual({ kind: 'ok', msg: 'Orígenes guardados.', key: KEY });
  });
  it('rechaza valores corruptos y kind desconocido; descarta claves mal formadas', () => {
    expect(decodeFlash('%%%')).toBeNull();
    expect(decodeFlash('bm9qc29u')).toBeNull();
    expect(decodeFlash(encodeFlash({ kind: 'raro' as 'ok', msg: 'x' }))).toBeNull();
    expect(decodeFlash(encodeFlash({ kind: 'ok', msg: 1 as unknown as string }))).toBeNull();
    expect(decodeFlash(encodeFlash({ kind: 'error', msg: 'x', key: '<script>' }))).toEqual({ kind: 'error', msg: 'x' });
    expect(decodeFlash(encodeFlash({ kind: 'ok', msg: 'x'.repeat(500) }))!.msg).toHaveLength(300);
  });
  it('deshacer: solo pasan un id entero y un estado conocido, y nada más', () => {
    const f = (undo: unknown) => decodeFlash(encodeFlash({ kind: 'ok', msg: 'x', undo } as never));
    expect(f({ id: 7, estado: 'new' })).toEqual({ kind: 'ok', msg: 'x', undo: { id: 7, estado: 'new' } });
    expect(f({ id: 7, estado: 'read', texto: 'hola' })).toEqual({ kind: 'ok', msg: 'x', undo: { id: 7, estado: 'read' } });
    for (const bad of [null, 'x', { id: '7', estado: 'new' }, { id: 0, estado: 'new' }, { id: 1.5, estado: 'new' }, { id: 1e12, estado: 'new' }, { id: 7, estado: 'archived' }, { id: 7 }])
      expect(f(bad)).toEqual({ kind: 'ok', msg: 'x' });
  });
  it('nombre y atributos segun el protocolo', () => {
    expect(flashName(HTTPS)).toBe('__Host-flash');
    expect(flashName(HTTP)).toBe('flash');
    expect(setFlashCookie(HTTPS, { kind: 'ok', msg: 'x' })).toMatch(/^__Host-flash=\w+; HttpOnly; Secure; SameSite=Strict; Path=\/; Max-Age=30$/);
    expect(setFlashCookie(HTTP, { kind: 'ok', msg: 'x' })).toMatch(/^flash=\w+; HttpOnly; SameSite=Strict; Path=\/; Max-Age=30$/);
    expect(clearFlashCookie(HTTPS)).toBe('__Host-flash=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');
    expect(clearFlashCookie(HTTP)).toBe('flash=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  });
  it('readFlash encuentra la cookie entre otras e ignora la de otro nombre', () => {
    const v = encodeFlash({ kind: 'ok', msg: 'hola' });
    expect(readFlash(req(`a=1; __Host-flash=${v}; b=2`), HTTPS)).toEqual({ present: true, flash: { kind: 'ok', msg: 'hola' } });
    expect(readFlash(req(`flash=${v}; raro`), HTTPS)).toEqual({ present: false, flash: null });
    expect(readFlash(req(), HTTPS)).toEqual({ present: false, flash: null });
  });
  it('redirect da 303 con o sin cookie', () => {
    const a = redirect(HTTPS, '/admin', { kind: 'ok', msg: 'x' });
    expect(a.status).toBe(303);
    expect(a.headers.get('Location')).toBe('/admin');
    expect(a.headers.get('Cache-Control')).toBe('no-store');
    expect(a.headers.get('Set-Cookie')).toContain('__Host-flash=');
    expect(redirect(HTTPS, '/admin').headers.get('Set-Cookie')).toBeNull();
  });
});
