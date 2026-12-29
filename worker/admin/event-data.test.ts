// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { eventData, payloadCell, PAYLOAD_PREVIEW } from './event-data';

const text = (html: string) => html.replace(/<[^>]+>/g, '');

describe('eventData', () => {
  it('objeto plano: clave y valor en una linea', () => {
    const html = eventData('{"pedido":1042,"canal":"web","ok":true,"nota":null}');
    expect(text(html)).toBe('pedido: 1042, canal: web, ok: true, nota: null');
    expect(html).toContain('<span class="k">pedido</span>');
    expect(html).not.toContain('<pre>');
  });
  it('escapa claves y valores', () => {
    const html = eventData('{"<b>k":"<script>alert(1)</script>"}');
    expect(html).not.toMatch(/<script|<b>/);
    expect(html).toContain('&lt;b&gt;k');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
  it.each(['[1,2]', '{"a":{"b":1}}', '{"a":[1]}', '"hola"', '7', 'null', '{roto', '{}'])('%s sale tal cual', (raw) => {
    expect(eventData(raw)).toBe(payloadCell(raw));
  });
  it.each(['{"user":1234567890123456789}', '{"n":0.12345678901234567891}'])('no cambia las cifras de %s', (raw) => {
    expect(text(eventData(raw))).toBe(raw.replace(/"/g, '&quot;'));
  });
  it.each(['{"user":1234567890123456800}', '{"n":-9007199254740992}'])('un entero que pudo llegar redondeado no se da por bueno: %s', (raw) => {
    expect(eventData(raw)).toBe(payloadCell(raw));
  });
  it('el mayor entero exacto si se lee', () => {
    expect(text(eventData('{"n":9007199254740991}'))).toBe('n: 9007199254740991');
  });
  it('sin datos: igual que antes', () => {
    expect(eventData(null)).toBe('<pre></pre>');
  });
  it('mas de 600 caracteres: recortado y completo en <details>', () => {
    const raw = JSON.stringify({ a: 'x'.repeat(PAYLOAD_PREVIEW) });
    expect(eventData(raw)).toBe(payloadCell(raw));
    expect(eventData(raw)).toContain('<details><summary>Ver completo (608 caracteres)</summary>');
  });
});
