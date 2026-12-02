/**
 * messages.ts - Buzon del formulario de contacto en D1 (tabla contact_messages,
 * migracion 0003). Guardar es ADEMAS del aviso por correo: el contacto nunca
 * depende de D1. Todo aqui es best effort y nunca lanza.
 *
 * DATOS PERSONALES: solo nombre, email, asunto, mensaje, idioma y fecha, tal
 * como salen de parseContact (ya recortados). Nada de IP, user-agent, token
 * de Turnstile ni cabeceras. Los avisos de consola nunca llevan esos datos.
 */
import type { D1Like } from './db';
import { MESSAGE_PURGE_DAYS } from './retention';

/** Lo unico que se guarda de un mensaje (mismos campos que ParsedContact). */
export interface StoredFields {
  name: string;
  email: string;
  subject: string;
  message: string;
  lang: string;
}

const missing = (e: unknown) => /no such table/i.test(e instanceof Error ? e.message : String(e));

/**
 * Inserta el mensaje. Devuelve false (y un console.warn fijo, sin datos ni
 * texto del error) si no hay D1, falta la tabla o falla lo que sea.
 * `prepare` va dentro del try: en local lanza al instante si falta la tabla.
 */
export async function saveContactMessage(db: D1Like | undefined, d: StoredFields, at: Date): Promise<boolean> {
  if (!db) return false;
  try {
    await db
      .prepare('INSERT INTO contact_messages (created_at, name, email, subject, message, lang) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(Math.floor(at.getTime() / 1000), d.name, d.email, d.subject, d.message, d.lang)
      .run();
    return true;
  } catch (e) {
    console.warn(missing(e) ? '[contact] mensaje no guardado: falta la tabla contact_messages (migracion 0003)' : '[contact] mensaje no guardado: error de D1');
    return false;
  }
}

/**
 * Borra los mensajes de MAS de 89 dias (los de 89 justos se quedan): con el
 * cron diario ninguno pasa de 90 (ver retention.ts). Nunca lanza.
 */
export async function purgeOldMessages(db: D1Like, now: () => Date = () => new Date()): Promise<boolean> {
  try {
    const limit = Math.floor(now().getTime() / 1000) - MESSAGE_PURGE_DAYS * 86400;
    await db.prepare('DELETE FROM contact_messages WHERE created_at < ?').bind(limit).run();
    return true;
  } catch (e) {
    console.warn(missing(e) ? '[cron] purga de mensajes omitida: falta la tabla contact_messages' : '[cron] purga de mensajes omitida: error de D1');
    return false;
  }
}
