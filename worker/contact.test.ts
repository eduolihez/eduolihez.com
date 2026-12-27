import { describe, expect, it, vi } from 'vitest';
import { buildMime, handleContact, isValidEmail, parseContact, stripCtl, type ContactEnv } from './contact';

const GOOD = { name: 'Ana', email: 'ana@example.com', subject: '[Oferta]', message: 'Hola\nmundo', lang: 'es', turnstileToken: 'tok' };

function req(body: unknown, headers: Record<string, string> = {}, method = 'POST') {
  return new Request('https://eduolihez.com/api/contact', {
    method,
    headers: { 'Content-Type': 'application/json', Origin: 'https://eduolihez.com', 'CF-Connecting-IP': '1.2.3.4', ...headers },
    body: method === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
}
function setup(over: Partial<ContactEnv> = {}, turnstileOk = true) {
  const send = vi.fn().mockResolvedValue(undefined);
  const env: ContactEnv = {
    EMAIL: { send },
    TURNSTILE_SECRET: 's3cret',
    CONTACT_TO: 'dest@example.com',
    CONTACT_FROM: 'web@example.com',
    ...over,
  };
  const fetchFn = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: turnstileOk, 'error-codes': turnstileOk ? [] : ['invalid-input-response'] })));
  const makeMessage = vi.fn((from: string, to: string, raw: string) => ({ from, to, raw }));
  return { env, send, fetchFn, deps: { makeMessage, fetchFn: fetchFn as unknown as typeof fetch, now: () => new Date('2026-12-01T10:00:00Z') } };
}

describe('helpers', () => {
  it('stripCtl elimina saltos y controles', () => {
    expect(stripCtl('a\r\nBcc: x@y.z')).toBe('a Bcc: x@y.z');
    expect(stripCtl(null)).toBe('');
  });
  it('isValidEmail', () => {
    expect(isValidEmail('a@b.co')).toBe(true);
    for (const bad of ['', 'a@b', 'a b@c.de', 'a@b.c', '<a@b.com>', 'a@b.com,c@d.com']) expect(isValidEmail(bad)).toBe(false);
  });
  it('parseContact exige campos y recorta longitudes', () => {
    expect(parseContact({})).toEqual({ error: 'Faltan campos obligatorios.' });
    expect(parseContact({ ...GOOD, email: 'nope' })).toEqual({ error: 'Email no valido.' });
    const r = parseContact({ ...GOOD, name: 'x'.repeat(500), message: 'm'.repeat(9000), lang: 'fr' });
    expect('data' in r && r.data.name.length).toBe(100);
    expect('data' in r && r.data.message.length).toBe(3000);
    expect('data' in r && r.data.lang).toBe('');
  });
  it('buildMime codifica UTF-8 y no permite inyectar cabeceras', () => {
    const p = parseContact({ ...GOOD, name: 'Aña\r\nBcc: evil@x.com', subject: 'Hola\r\nBcc: evil@x.com' });
    if (!('data' in p)) throw new Error('x');
    const { raw, subject } = buildMime(p.data, { from: 'web@example.com', to: 'dest@example.com', prefix: '[P] ', ip: '1.1.1.1', ua: 'UA', at: new Date('2026-12-01T10:00:00Z'), messageId: 'id1' });
    const head = raw.split('\r\n\r\n')[0]!;
    expect(head).not.toMatch(/^Bcc:/im);
    expect(head).toContain('Content-Transfer-Encoding: base64');
    expect(head).toContain('Reply-To:');
    expect(subject.startsWith('[P] Aña Bcc')).toBe(true);
    const bodyB64 = raw.split('\r\n\r\n')[1]!.replace(/\s+/g, '');
    const text = new TextDecoder().decode(Uint8Array.from(atob(bodyB64), (c) => c.charCodeAt(0)));
    expect(text).toContain('Hola\r\nmundo'.replace('Hola', 'Hola'));
  });
});

describe('handleContact', () => {
  it('405 si no es POST', async () => {
    const { env, deps } = setup();
    const res = await handleContact(req(null, {}, 'GET'), env, deps);
    expect(res.status).toBe(405);
  });
  it('403 con origen ajeno', async () => {
    const { env, deps, send } = setup();
    const res = await handleContact(req(GOOD, { Origin: 'https://evil.example' }), env, deps);
    expect(res.status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });
  it('503 si el formulario esta desactivado', async () => {
    const { env, deps } = setup({ CONTACT_ENABLED: '0' });
    expect((await handleContact(req(GOOD), env, deps)).status).toBe(503);
  });
  it('422 con JSON invalido o campos vacios', async () => {
    const { env, deps } = setup();
    expect((await handleContact(req('{no'), env, deps)).status).toBe(422);
    expect((await handleContact(req('[1]'), env, deps)).status).toBe(422);
    expect((await handleContact(req({ ...GOOD, message: '' }), env, deps)).status).toBe(422);
    expect((await handleContact(req({ ...GOOD, email: 'x' }), env, deps)).status).toBe(422);
  });
  it('honeypot: responde ok sin enviar', async () => {
    const { env, deps, send } = setup();
    const res = await handleContact(req({ ...GOOD, website: 'http://spam' }), env, deps);
    expect(res.status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });
  it('500 sin secreto de Turnstile (el cliente cae a Formspree)', async () => {
    const { env, deps } = setup({ TURNSTILE_SECRET: undefined });
    expect((await handleContact(req(GOOD), env, deps)).status).toBe(500);
  });
  it('403 si Turnstile rechaza o falta el token', async () => {
    const bad = setup({}, false);
    expect((await handleContact(req(GOOD), bad.env, bad.deps)).status).toBe(403);
    const ok = setup();
    expect((await handleContact(req({ ...GOOD, turnstileToken: '' }), ok.env, ok.deps)).status).toBe(403);
    expect(ok.fetchFn).not.toHaveBeenCalled();
  });
  it('429 si el limitador lo deniega; un fallo del limitador no bloquea', async () => {
    const denied = setup({ CONTACT_LIMITER: { limit: async () => ({ success: false }) } });
    expect((await handleContact(req(GOOD), denied.env, denied.deps)).status).toBe(429);
    const broken = setup({ CONTACT_LIMITER: { limit: async () => { throw new Error('x'); } } });
    expect((await handleContact(req(GOOD), broken.env, broken.deps)).status).toBe(200);
  });
  it('500 (y no 403) si quien falla es Turnstile: asi el cliente usa Formspree y el mensaje no se pierde', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const reply = (codes: string[]) => vi.fn(async () => new Response(JSON.stringify({ success: false, 'error-codes': codes })));
    const down = vi.fn(async () => {
      throw new Error('red');
    });
    const html = vi.fn(async () => new Response('<h1>502</h1>'));
    for (const fetchFn of [down, html, reply(['internal-error']), reply(['invalid-input-secret'])]) {
      const { env, deps, send } = setup();
      expect((await handleContact(req(GOOD), env, { ...deps, fetchFn: fetchFn as never })).status).toBe(500);
      expect(send).not.toHaveBeenCalled();
    }
    const { env, deps } = setup();
    expect((await handleContact(req(GOOD), env, { ...deps, fetchFn: reply(['timeout-or-duplicate']) as never })).status).toBe(403);
  });
  it('B2: el limitador va antes de Turnstile (429 no llama a siteverify)', async () => {
    const limit = vi.fn().mockResolvedValue({ success: false });
    const { env, deps, fetchFn } = setup({ CONTACT_LIMITER: { limit } });
    expect((await handleContact(req(GOOD), env, deps)).status).toBe(429);
    expect(limit).toHaveBeenCalledWith({ key: '1.2.3.4' });
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it('B2: honeypot y validacion de forma no gastan cupo', async () => {
    const limit = vi.fn().mockResolvedValue({ success: true });
    const { env, deps } = setup({ CONTACT_LIMITER: { limit } });
    await handleContact(req({ ...GOOD, website: 'x' }), env, deps);
    await handleContact(req({ ...GOOD, email: 'x' }), env, deps);
    expect(limit).not.toHaveBeenCalled();
  });
  it('B2: si el limitador falla (fail-open) sigue a Turnstile', async () => {
    const { env, deps, fetchFn } = setup({ CONTACT_LIMITER: { limit: async () => { throw new Error('x'); } } });
    expect((await handleContact(req(GOOD), env, deps)).status).toBe(200);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
  it('B3: el 403 de Turnstile no expone codigos; van a console.warn', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { env, deps } = setup({}, false);
    const res = await handleContact(req(GOOD), env, deps);
    expect(res.status).toBe(403);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).not.toHaveProperty('detail');
    expect(JSON.stringify(body)).not.toContain('invalid-input-response');
    expect(warn).toHaveBeenCalledWith('contact: Turnstile rechazado', 'invalid-input-response');
    warn.mockRestore();
  });
  it('B1: las respuestas (ok y error) llevan nosniff y no-referrer', async () => {
    const { env, deps } = setup();
    for (const res of [await handleContact(req(GOOD), env, deps), await handleContact(req(null, {}, 'GET'), env, deps)]) {
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.headers.get('Referrer-Policy')).toBe('no-referrer');
    }
  });
  it('envia el aviso y responde ok', async () => {
    const { env, deps, send, fetchFn } = setup();
    const res = await handleContact(req(GOOD), env, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(send).toHaveBeenCalledTimes(1);
    const msg = send.mock.calls[0]![0] as { from: string; to: string; raw: string };
    expect(msg.from).toBe('web@example.com');
    expect(msg.to).toBe('dest@example.com');
    expect(msg.raw).toContain('Reply-To: Ana <ana@example.com>');
    const body = fetchFn.mock.calls[0]![1].body as URLSearchParams;
    expect(body.get('secret')).toBe('s3cret');
    expect(body.get('remoteip')).toBe('1.2.3.4');
  });
  it('500 si falla el envio o falta configuracion', async () => {
    const failing = setup();
    failing.send.mockRejectedValueOnce(new Error('smtp'));
    expect((await handleContact(req(GOOD), failing.env, failing.deps)).status).toBe(500);
    const noTo = setup({ CONTACT_TO: undefined });
    expect((await handleContact(req(GOOD), noTo.env, noTo.deps)).status).toBe(500);
  });
});
