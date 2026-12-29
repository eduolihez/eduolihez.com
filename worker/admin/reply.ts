/**
 * reply.ts - Enlace `mailto:` para responder a un mensaje del buzon. Pura.
 * ---------------------------------------------------------------------------
 * Nombre, asunto y mensaje los escribe un desconocido: todo va por
 * encodeURIComponent, asi que no puede anadir campos (`&bcc=`) ni destinatarios.
 * El mensaje se cita solo en extracto y el enlace entero no pasa de MAILTO_MAX
 * (hay programas de correo que cortan o ignoran enlaces mas largos).
 */
import type { MessageRow } from './inbox';
import { dayMedium } from './time';

export const MAILTO_MAX = 1800;
const TO_MAX = 400;
const SUBJECT_MAX = 400;
const NAME_MAX = 300;
/** Misma forma que exige el formulario de contacto (worker/contact.ts). */
const EMAIL_RE = /^([^\s@<>()[\]\\,;:"]+)@([^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,})$/;
const MORE = encodeURIComponent('…');

/** Sin controles (salvo tabulador y salto) ni marcas de direccion; un sustituto suelto romperia encodeURIComponent. */
function clean(s: string): string {
  return s
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
}
const oneLine = (s: string) => clean(s).replace(/\s+/g, ' ').trim();

/** Codifica `text` sin pasar de `max` caracteres ya codificados; si no cabe, corta por caracteres enteros y anade «…». */
function fit(text: string, max: number): string {
  const whole = encodeURIComponent(text);
  if (whole.length <= max) return whole;
  let out = '';
  // «\r\n» va junto: cortar en medio dejaria un %0D suelto.
  for (const [ch] of text.matchAll(/\r\n|[\s\S]/gu)) {
    const e = encodeURIComponent(ch);
    if (out.length + e.length + MORE.length > max) break;
    out += e;
  }
  return out + MORE;
}

function dayIn(lang: 'ca' | 'en-GB', sec: number): string {
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(sec * 1000);
}

/** Lo que va antes y despues del nombre en la linea de la cita. */
function quoteLine(lang: string, sec: number): [string, string] {
  if (lang === 'en') return [`On ${dayIn('en-GB', sec)}, `, ' wrote:'];
  if (lang === 'ca') {
    const day = dayIn('ca', sec);
    return [`${/^(1|11) /.test(day) ? "L'" : 'El '}${day}, `, ' va escriure:'];
  }
  return [`El ${dayMedium(sec)}, `, ' escribió:'];
}

/** null si la direccion no tiene forma valida (o no cabe): el panel la ensena como texto, sin boton. */
export function mailto(m: Pick<MessageRow, 'email' | 'name' | 'subject' | 'message' | 'lang' | 'created_at'>): string | null {
  const addr = clean(m.email) === m.email ? EMAIL_RE.exec(m.email) : null;
  if (!addr) return null;
  const to = `${encodeURIComponent(addr[1]!)}@${encodeURIComponent(addr[2]!)}`;
  if (to.length > TO_MAX) return null;
  const s = oneLine(m.subject);
  const subject = fit(/^re:/i.test(s) ? s : `Re: ${s}`.trim(), SUBJECT_MAX);
  const [before, after] = quoteLine(m.lang, m.created_at);
  const intro = `${encodeURIComponent(`\r\n\r\n${before}`)}${fit(oneLine(m.name), NAME_MAX)}${encodeURIComponent(`${after}\r\n`)}`;
  const head = `mailto:${to}?subject=${subject}&body=${intro}`;
  const quote = clean(m.message).split('\n').map((l) => `> ${l}`).join('\r\n');
  return head + fit(quote, MAILTO_MAX - head.length);
}
