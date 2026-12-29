// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { MAILTO_MAX, mailto } from './reply';

const T = Math.floor(new Date('2026-12-28T10:00:00Z').getTime() / 1000);
const base = { email: 'ana@example.com', name: 'Ana', subject: 'Hola', message: 'Buenas', lang: 'es', created_at: T };
const url = (over: Partial<typeof base> = {}) => mailto({ ...base, ...over })!;
/** Lo que entiende el programa de correo: destinatario y campos ya descodificados. */
function parse(u: string) {
  const [to, query, ...rest] = u.replace(/^mailto:/, '').split('?');
  expect(rest).toEqual([]);
  const fields = query!.split('&').map((p) => p.split('='));
  expect(fields.map((f) => f[0])).toEqual(['subject', 'body']);
  expect(fields.every((f) => f.length === 2)).toBe(true);
  return { to: decodeURIComponent(to!), subject: decodeURIComponent(fields[0]![1]!), body: decodeURIComponent(fields[1]![1]!) };
}

describe('mailto', () => {
  it('destinatario, asunto con Re: y cita con fecha y nombre', () => {
    expect(parse(url())).toEqual({ to: 'ana@example.com', subject: 'Re: Hola', body: '\r\n\r\nEl 28 de diciembre, Ana escribió:\r\n> Buenas' });
  });
  it('cita en el idioma del mensaje; uno desconocido, en español', () => {
    expect(parse(url({ lang: 'ca' })).body).toContain('El 28 de desembre, Ana va escriure:');
    expect(parse(url({ lang: 'ca', created_at: T - 27 * 86400 })).body).toContain("L'1 de desembre, Ana va escriure:");
    expect(parse(url({ lang: 'en' })).body).toContain('On 28 December, Ana wrote:');
    expect(parse(url({ lang: 'xx' })).body).toContain('El 28 de diciembre, Ana escribió:');
  });
  it('la fecha es la de Madrid', () => {
    const late = Math.floor(new Date('2026-12-28T23:30:00Z').getTime() / 1000);
    for (const [lang, day] of [['es', '29 de diciembre'], ['en', '29 December'], ['ca', '29 de desembre']]) expect(parse(url({ lang: lang!, created_at: late })).body).toContain(day);
  });
  it('sin asunto queda «Re:»; un «Re:» ya puesto no se repite', () => {
    expect(parse(url({ subject: '' })).subject).toBe('Re:');
    expect(parse(url({ subject: 'RE: Hola' })).subject).toBe('RE: Hola');
  });
  it('no deja colar campos ni destinatarios: &, ?bcc=, # y comillas van codificados', () => {
    const evil = `x&bcc=z@evil.test?bcc=z@evil.test#"'<>%0Abcc`;
    const u = url({ subject: evil, name: evil, message: evil });
    expect(u).not.toMatch(/["<>#\s]/);
    const p = parse(u);
    expect(p.to).toBe('ana@example.com');
    expect(p.subject).toBe(`Re: ${evil}`);
    expect(p.body).toContain(`> ${evil}`);
  });
  it('los saltos de línea del asunto y del nombre pasan a espacios; los del mensaje, a líneas citadas', () => {
    const p = parse(url({ subject: 'uno\r\nBcc: z@evil.test', name: 'Ana\nB', message: 'a\r\nb\n\nc' }));
    expect(p.subject).toBe('Re: uno Bcc: z@evil.test');
    expect(p.body).toBe('\r\n\r\nEl 28 de diciembre, Ana B escribió:\r\n> a\r\n> b\r\n> \r\n> c');
  });
  it('quita caracteres de control y de dirección del texto, y aguanta sustitutos sueltos', () => {
    const p = parse(url({ subject: 'a\u0000b\u202Ec', message: 'x\uD800y\u0007z' }));
    expect(p.subject).toBe('Re: abc');
    expect(p.body).toContain('> x\uFFFDyz');
  });
  it('nunca pasa del máximo, ni con todo largo y multibyte, y no parte un emoji', () => {
    expect(MAILTO_MAX).toBe(1800);
    const u = url({ subject: '😀'.repeat(150), name: 'ñ'.repeat(100), message: '😀'.repeat(1500) });
    expect(u.length).toBeLessThanOrEqual(MAILTO_MAX);
    const p = parse(u);
    expect(p.subject).toMatch(/^Re: (😀)+…$/u);
    expect(p.body).toMatch(/> (😀)+…$/u);
    const ascii = url({ message: 'a'.repeat(3000) });
    expect(ascii.length).toBeLessThanOrEqual(MAILTO_MAX);
    expect(ascii.length).toBeGreaterThan(MAILTO_MAX - 20);
  });
  it('al recortar la cita no parte un salto de línea (%0D sin %0A)', () => {
    for (let n = 1600; n < 1700; n++) {
      const u = url({ message: `${'a'.repeat(n)}\nsegunda línea ${'b'.repeat(300)}` });
      expect(u).not.toMatch(/%0D(?!%0A)/);
      expect(u.length).toBeLessThanOrEqual(MAILTO_MAX);
    }
  });
  it('codifica la dirección y deja fuera las que no tienen forma válida o no caben', () => {
    expect(url({ email: "a?b&c=d%0A@example.com" })).toMatch(/^mailto:a%3Fb%26c%3Dd%250A@example\.com\?subject=/);
    for (const email of ['', 'sin-arroba', 'a@b', 'a@b.co,z@evil.test', 'a b@c.co', 'a"b@x.com', 'a@b@c.co', 'a\u202Eb@c.co', 'a\uD800@c.co', `${'ñ'.repeat(200)}@example.com`]) expect(mailto({ ...base, email })).toBeNull();
  });
});
