/**
 * cron.ts - Tarea diaria (cron de wrangler.jsonc): purga mensajes (89 dias,
 * ver retention.ts), auditoria y eventos (400 dias).
 * Va aparte de index.ts para poder testearla (index.ts importa cloudflare:email).
 * Cada purga va aislada: si una falla, las demas se ejecutan igual. Los
 * mensajes (datos personales) van PRIMERO. Los avisos de consola son fijos.
 */
import { purgeOldAudit } from './admin/audit';
import type { ContactDeps, ContactEnv } from './contact';
import type { D1Like } from './db';
import { purgeOldEvents } from './ingest';
import { purgeOldMessages } from './messages';

/** Devuelve los nombres de las purgas que han fallado (vacio = todo bien). */
export async function dailyPurge(db: D1Like | undefined, now?: () => Date): Promise<string[]> {
  if (!db) return [];
  const failed: string[] = [];
  const steps: [string, () => Promise<unknown>][] = [
    ['mensajes', () => purgeOldMessages(db, now)],
    ['auditoria', () => purgeOldAudit(db, now)],
    ['eventos', () => purgeOldEvents(db, now)],
  ];
  for (const [name, run] of steps) {
    try {
      // Las purgas de mensajes y auditoria no lanzan: devuelven false.
      if ((await run()) === false) failed.push(name);
    } catch {
      failed.push(name);
      console.warn(`[cron] purga de ${name} fallida: error de D1`);
    }
  }
  return failed;
}

/**
 * Correo de aviso si alguna purga falla: los mensajes son datos personales con
 * un plazo maximo prometido, y un console.warn no lo mira nadie. Sin datos: solo
 * que purga ha fallado. Nunca lanza.
 */
export async function alertFailedPurge(
  failed: string[],
  env: Pick<ContactEnv, 'EMAIL' | 'CONTACT_TO' | 'CONTACT_FROM'>,
  makeMessage: ContactDeps['makeMessage'],
  at: Date = new Date(),
): Promise<void> {
  const { EMAIL, CONTACT_TO: to, CONTACT_FROM: from } = env;
  if (!failed.length || !EMAIL || !to || !from) return;
  const raw = [
    `From: eduolihez.com <${from}>`,
    `To: ${to}`,
    `Subject: [eduolihez.com] Limpieza diaria fallida: ${failed.join(', ')}`,
    `Date: ${at.toUTCString()}`,
    `Message-ID: <cron.${at.getTime().toString(36)}@${from.split('@')[1]}>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    `No se ha podido limpiar en D1: ${failed.join(', ')}.`,
    'Se reintenta manana. Si se repite, revisa la base de datos en el panel de Cloudflare.',
    '',
  ].join('\r\n');
  try {
    await EMAIL.send(makeMessage(from, to, raw));
  } catch {
    console.warn('[cron] no se pudo enviar el aviso');
  }
}
