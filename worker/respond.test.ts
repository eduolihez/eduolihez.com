import { describe, expect, it } from 'vitest';
import { json } from './respond';

describe('json', () => {
  it('lleva nosniff, no-referrer y no-store, y respeta status y extras', async () => {
    const res = json({ ok: true }, 405, { Allow: 'POST' });
    expect(res.status).toBe(405);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('Allow')).toBe('POST');
    expect(await res.json()).toEqual({ ok: true });
  });
  it('status 200 por defecto', () => {
    expect(json({}).status).toBe(200);
  });
});
