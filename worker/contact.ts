/**
 * contact.ts - Logica pura del formulario de contacto (sin APIs de workerd).
 * ---------------------------------------------------------------------------
 * Contrato con el cliente (src/components/Contact.astro):
 *   POST /api/contact  { name, email, subject, message, lang, turnstileToken, website }
 *   200 {ok:true} | 403 antibot | 422 validacion | 429 limite | 500 fallo de envio
 * Un 500 hace que el cliente use el respaldo de Formspree: el mensaje no se
 * pierde aunque falle el email.
 *
 * El aviso sale por Cloudflare Email Service (binding send_email) hacia una
 * direccion de destino verificada en Email Routing. Tras enviarlo, una copia
 * minima (nombre, email, asunto, mensaje, idioma y fecha; sin IP ni
 * user-agent) va al buzon del panel en D1 (./messages.ts, 90 dias).
 */
import type { D1Like } from './db';
import { saveContactMessage } from './messages';
import { json } from './respond';

export interface SendEmailLike {
  send(message: unknown): Promise<unknown>;
}
export interface RateLimitLike {
  limit(opts: { key: string }): Promise<{ success: boolean }>;
}
export interface ContactEnv {
  EMAIL?: SendEmailLike;
  CONTACT_LIMITER?: RateLimitLike;
  /** Secreto de Turnstile (wrangler secret / dashboard). Nunca en el repo. */
  TURNSTILE_SECRET?: string;
  /** Destino del aviso: variable del Worker (dashboard), no vive en el repo. */
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
  CONTACT_SUBJECT_PREFIX?: string;
  /** "0" desactiva el formulario (equivale al interruptor del antiguo panel). */
  CONTACT_ENABLED?: string;
  /** Origenes permitidos separados por coma. */
  ALLOWED_ORIGINS?: string;
  /** Buzon del panel (opcional: el contacto funciona igual sin D1). */
  DB?: D1Like;
}
export interface ContactDeps {
  makeMessage: (from: string, to: string, raw: string) => unknown;
  fetchFn?: typeof fetch;
  now?: () => Date;
}

const LANGS = ['es', 'en', 'ca'] as const;
const MAX = { name: 100, email: 150, subject: 150, message: 3000, body: 16_384 } as const;
const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const DEFAULT_ORIGINS = ['https://eduolihez.com', 'https://www.eduolihez.com'];

/** Quita saltos de linea y caracteres de control (anti inyeccion de cabeceras). */
export function stripCtl(v: unknown): string {
  return String(v ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .trim();
}

export function isValidEmail(email: string): boolean {
  return email.length <= MAX.email && /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/.test(email);
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/** Codifica una cabecera con caracteres no ASCII (RFC 2047). */
export function encodeHeader(value: string): string {
  // eslint-disable-next-line no-control-regex
  if (/^[ -~]*$/.test(value)) return value;
  return `=?UTF-8?B?${toBase64(value)}?=`;
}

function base64Body(text: string): string {
  return (toBase64(text).match(/.{1,76}/g) ?? []).join('\r\n');
}

export interface ParsedContact {
  name: string;
  email: string;
  subject: string;
  message: string;
  lang: string;
}

/** Valida y sanea. Devuelve el error (422) o los datos limpios. */
export function parseContact(input: Record<string, unknown>): { error: string } | { data: ParsedContact } {
  const name = stripCtl(input.name).slice(0, MAX.name);
  const email = stripCtl(input.email);
  const subject = stripCtl(input.subject).slice(0, MAX.subject);
  const message = String(input.message ?? '').replace(/\r\n?/g, '\n').trim().slice(0, MAX.message);
  const langIn = typeof input.lang === 'string' ? input.lang : '';
  const lang = (LANGS as readonly string[]).includes(langIn) ? langIn : '';
  if (!name || !email || !message) return { error: 'Faltan campos obligatorios.' };
  if (!isValidEmail(email)) return { error: 'Email no valido.' };
  return { data: { name, email, subject, message, lang } };
}

export interface BuiltMail {
  subject: string;
  raw: string;
}

/** Construye el MIME (texto plano UTF-8) con Reply-To al remitente. */
export function buildMime(
  d: ParsedContact,
  opts: { from: string; to: string; prefix: string; ip: string; ua: string; at: Date; messageId: string },
): BuiltMail {
  const shown = d.subject || 'Nuevo mensaje de contacto';
  // eslint-disable-next-line no-control-regex
  const prefix = opts.prefix.replace(/[\u0000-\u001F\u007F]+/g, ' ');
  const subject = `${prefix}${d.name} — ${shown}`;
  const body = [
    `Nombre:   ${d.name}`,
    `Email:    ${d.email}`,
    `Asunto:   ${d.subject || '(sin asunto)'}`,
    `Idioma:   ${d.lang || 'No indicado'}`,
    `Recibido: ${opts.at.toISOString()}`,
    `IP:       ${opts.ip || '-'}`,
    `Cliente:  ${stripCtl(opts.ua).slice(0, 200) || '-'}`,
    '',
    d.message.replace(/\n/g, '\r\n'),
    '',
  ].join('\r\n');
  const headers = [
    `From: ${encodeHeader('eduolihez.com')} <${opts.from}>`,
    `To: ${opts.to}`,
    `Reply-To: ${encodeHeader(d.name.replace(/["<>]/g, ''))} <${d.email}>`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${opts.at.toUTCString()}`,
    `Message-ID: <${opts.messageId}@${opts.from.split('@')[1] ?? 'localhost'}>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
  ];
  return { subject, raw: `${headers.join('\r\n')}\r\n\r\n${base64Body(body)}\r\n` };
}

/** Codigos que no dicen nada del visitante: el servicio o nuestra clave fallan. */
const TURNSTILE_DOWN = ['verify-unreachable', 'internal-error', 'missing-input-secret', 'invalid-input-secret'];
/** Sin plazo, un siteverify colgado dejaria al visitante esperando. */
const TURNSTILE_TIMEOUT_MS = 6000;

async function verifyTurnstile(secret: string, token: string, ip: string, fetchFn: typeof fetch) {
  if (!token) return { ok: false, codes: ['missing-input-response'] };
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set('remoteip', ip);
  try {
    const res = await fetchFn(TURNSTILE_URL, { method: 'POST', body: form, signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS) });
    const out = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    return { ok: out.success === true, codes: out['error-codes'] ?? [] };
  } catch {
    return { ok: false, codes: ['verify-unreachable'] };
  }
}

export async function handleContact(request: Request, env: ContactEnv, deps: ContactDeps): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Metodo no permitido.' }, 405, { Allow: 'POST' });

  const origins = (env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()) : DEFAULT_ORIGINS).filter(Boolean);
  const origin = request.headers.get('Origin');
  if (origin && !origins.includes(origin)) return json({ error: 'Origen no permitido.' }, 403);

  if (env.CONTACT_ENABLED === '0') return json({ error: 'El formulario esta temporalmente desactivado.' }, 503);

  const len = Number(request.headers.get('Content-Length') ?? '0');
  if (len > MAX.body) return json({ error: 'Mensaje demasiado grande.' }, 422);
  let input: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX.body) return json({ error: 'Mensaje demasiado grande.' }, 422);
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('shape');
    input = parsed as Record<string, unknown>;
  } catch {
    return json({ error: 'Cuerpo no valido.' }, 422);
  }

  // Honeypot: los bots rellenan el campo oculto; fingimos exito sin enviar nada.
  if (input.website) return json({ ok: true });

  const parsed = parseContact(input);
  if ('error' in parsed) return json({ error: parsed.error }, 422);

  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  const fetchFn = deps.fetchFn ?? fetch;

  if (!env.TURNSTILE_SECRET) {
    // Sin secreto el formulario no puede protegerse: 500 => el cliente usa Formspree.
    return json({ error: 'Formulario no configurado.' }, 500);
  }

  // Limite de tasa ANTES de Turnstile: un token falso o reutilizado cuesta una
  // llamada a siteverify por peticion, y sin limite eso se podria repetir sin freno.
  // Va despues del honeypot y de la validacion de forma para no gastar cupo con
  // peticiones invalidas (que no llegan a ningun servicio externo). Fail-open: un
  // fallo del limitador no debe bloquear el contacto legitimo.
  if (env.CONTACT_LIMITER) {
    try {
      const rl = await env.CONTACT_LIMITER.limit({ key: ip || 'unknown' });
      if (!rl.success) return json({ error: 'Demasiados mensajes. Intentalo mas tarde.' }, 429);
    } catch {
      // fail-open
    }
  }

  const ts = await verifyTurnstile(env.TURNSTILE_SECRET, String(input.turnstileToken ?? ''), ip, fetchFn);
  if (!ts.ok) {
    // Los codigos de error de Turnstile no son datos personales: van al log, no al cliente.
    console.warn('contact: Turnstile rechazado', ts.codes.join(','));
    // Si el que falla es Turnstile (o su secreto), no es culpa de quien escribe:
    // 500 para que el cliente use Formspree y el mensaje no se pierda.
    if (ts.codes.some((c) => TURNSTILE_DOWN.includes(c))) return json({ error: 'No se pudo verificar el envio.' }, 500);
    return json({ error: 'Verificacion anti-bot fallida. Recarga e intentalo de nuevo.' }, 403);
  }

  const to = env.CONTACT_TO;
  const from = env.CONTACT_FROM;
  if (!env.EMAIL || !to || !from) return json({ error: 'Formulario no configurado.' }, 500);

  const at = (deps.now ?? (() => new Date()))();
  const mail = buildMime(parsed.data, {
    from,
    to,
    prefix: env.CONTACT_SUBJECT_PREFIX ?? '[Portfolio] ',
    ip,
    ua: request.headers.get('User-Agent') ?? '',
    at,
    messageId: `${at.getTime().toString(36)}.${crypto.randomUUID()}`,
  });
  try {
    await env.EMAIL.send(deps.makeMessage(from, to, mail.raw));
  } catch {
    return json({ error: 'No se pudo enviar el mensaje.' }, 500);
  }
  // Copia en el buzon del panel SOLO tras enviar el correo (si falla el envio,
  // el cliente reenvia por Formspree y no queremos duplicados). Nunca lanza:
  // sin D1 o sin tabla, la respuesta es la misma.
  await saveContactMessage(env.DB, parsed.data, at);
  return json({ ok: true });
}
