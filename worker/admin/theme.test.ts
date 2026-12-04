import { describe, expect, it } from 'vitest';
import { applyTheme, backTo, readTheme, themeAction, themeCookie, themeControl } from './theme';

const HTTPS = new URL('https://eduolihez.com/admin/tema');
const HTTP = new URL('http://localhost:8787/admin/tema');
const reqWith = (headers: Record<string, string>, u = HTTPS) => new Request(u, { method: 'POST', headers });
const form = (v: string) => {
  const f = new FormData();
  f.set('tema', v);
  return f;
};

describe('cookie de tema', () => {
  it('lee light y dark; lo demas (o ausente) es sistema', () => {
    expect(readTheme(reqWith({ Cookie: 'a=1; __Host-theme=dark' }), HTTPS)).toBe('dark');
    expect(readTheme(reqWith({ Cookie: '__Host-theme=light' }), HTTPS)).toBe('light');
    expect(readTheme(reqWith({ Cookie: '__Host-theme=<script>' }), HTTPS)).toBeNull();
    expect(readTheme(reqWith({ Cookie: 'theme=dark' }), HTTPS)).toBeNull();
    expect(readTheme(reqWith({}), HTTPS)).toBeNull();
    expect(readTheme(reqWith({ Cookie: 'theme=dark' }, HTTP), HTTP)).toBe('dark');
  });
  it('https: __Host-, Secure, HttpOnly, SameSite=Strict, Path=/ y un año; sistema la borra', () => {
    const c = themeCookie(HTTPS, 'dark');
    expect(c).toBe('__Host-theme=dark; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=31536000');
    expect(themeCookie(HTTPS, null)).toBe('__Host-theme=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');
  });
  it('http local: sin prefijo ni Secure', () => {
    expect(themeCookie(HTTP, 'light')).toBe('theme=light; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000');
  });
});

describe('vuelta tras cambiar el tema', () => {
  it('Referer del panel en el mismo origen: misma ruta y query', () => {
    expect(backTo(reqWith({ Referer: 'https://eduolihez.com/admin/mensajes?estado=new' }), HTTPS)).toBe('/admin/mensajes?estado=new');
    expect(backTo(reqWith({ Referer: 'https://eduolihez.com/admin' }), HTTPS)).toBe('/admin');
  });
  it.each([
    'https://evil.example/admin',
    '//evil.example/admin',
    'https://eduolihez.com/blog',
    'https://eduolihez.com/administrador',
    'https://eduolihez.com/admin/_/admin.css',
    'no es una url',
  ])('redireccion abierta o fuera del panel (%s): /admin', (ref) => {
    expect(backTo(reqWith({ Referer: ref }), HTTPS)).toBe('/admin');
  });
  it('sin Referer: /admin', () => expect(backTo(reqWith({}), HTTPS)).toBe('/admin'));
});

describe('POST /admin/tema', () => {
  it('dark: 303 y cookie; system: 303 y cookie borrada', () => {
    const r = themeAction(reqWith({ Referer: 'https://eduolihez.com/admin/apps' }), HTTPS, form('dark'));
    expect(r.status).toBe(303);
    expect(r.headers.get('Location')).toBe('/admin/apps');
    expect(r.headers.get('Set-Cookie')).toContain('__Host-theme=dark;');
    expect(themeAction(reqWith({}), HTTPS, form('system')).headers.get('Set-Cookie')).toContain('Max-Age=0');
  });
  it('valor no valido: 422 sin cookie', () => {
    const r = themeAction(reqWith({}), HTTPS, form('rosa'));
    expect(r.status).toBe(422);
    expect(r.headers.get('Set-Cookie')).toBeNull();
  });
});

describe('control y aplicacion del tema', () => {
  it('el boton activo lleva aria-pressed=true', () => {
    expect(themeControl(null)).toContain('value="system" aria-pressed="true"');
    expect(themeControl('dark')).toContain('value="dark" aria-pressed="true"');
    expect(themeControl('dark')).toContain('value="system" aria-pressed="false"');
  });
  const html = (body: string) => new Response(`<!doctype html><html lang="es"><body>${body}</body></html>`, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-A': '1' } });
  it('pinta data-theme en <html> y marca el control, conservando estado y cabeceras', async () => {
    const r = await applyTheme(html(themeControl(null)), 'dark');
    const t = await r.text();
    expect(t).toContain('<html lang="es" data-theme="dark">');
    expect(t).toContain('value="dark" aria-pressed="true"');
    expect(r.status).toBe(404);
    expect(r.headers.get('X-A')).toBe('1');
  });
  it('sistema o respuesta no HTML: la misma respuesta', async () => {
    const a = html('x');
    expect(await applyTheme(a, null)).toBe(a);
    const css = new Response('a{}', { headers: { 'Content-Type': 'text/css' } });
    expect(await applyTheme(css, 'dark')).toBe(css);
  });
});
