/**
 * cron.ts - Tarea diaria (cron de wrangler.jsonc): purga lo que pasa de 400 dias.
 * Va aparte de index.ts para poder testearla (index.ts importa cloudflare:email).
 * Las purgas de auditoria y mensajes nunca lanzan: si su tabla aun no existe, se omiten.
 */
import { purgeOldAudit } from './admin/audit';
import type { D1Like } from './db';
import { purgeOldEvents } from './ingest';
import { purgeOldMessages } from './messages';

export async function dailyPurge(db: D1Like | undefined, now?: () => Date): Promise<void> {
  if (!db) return;
  await purgeOldEvents(db, now);
  await purgeOldAudit(db, now);
  await purgeOldMessages(db, now);
}
