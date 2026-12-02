/**
 * cron.ts - Tarea diaria (cron de wrangler.jsonc): purga mensajes (89 dias,
 * ver retention.ts), auditoria y eventos (400 dias).
 * Va aparte de index.ts para poder testearla (index.ts importa cloudflare:email).
 * Cada purga va aislada: si una falla, las demas se ejecutan igual. Los
 * mensajes (datos personales) van PRIMERO. Los avisos de consola son fijos.
 */
import { purgeOldAudit } from './admin/audit';
import type { D1Like } from './db';
import { purgeOldEvents } from './ingest';
import { purgeOldMessages } from './messages';

export async function dailyPurge(db: D1Like | undefined, now?: () => Date): Promise<void> {
  if (!db) return;
  const steps: [string, () => Promise<unknown>][] = [
    ['mensajes', () => purgeOldMessages(db, now)],
    ['auditoria', () => purgeOldAudit(db, now)],
    ['eventos', () => purgeOldEvents(db, now)],
  ];
  for (const [name, run] of steps) {
    try {
      await run();
    } catch {
      console.warn(`[cron] purga de ${name} fallida: error de D1`);
    }
  }
}
