// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dailyPurge } from './cron';
import { makeTestDb } from './test-db';

const NOW = new Date('2026-12-02T10:00:00Z');
const T = Math.floor(NOW.getTime() / 1000);
const OLD = T - 401 * 86400;
const n = (db: ReturnType<typeof makeTestDb>, table: string) => (db.raw.prepare(`SELECT COUNT(*) n FROM ${table}`).get() as { n: number }).n;
afterEach(() => vi.restoreAllMocks());

describe('dailyPurge', () => {
  it('purga eventos y auditoria de mas de 400 dias y conserva lo reciente', async () => {
    const db = makeTestDb();
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) VALUES (1, 'old-event-1', 'x', ?), (1, 'new-event-1', 'x', ?)").run(OLD, T - 10);
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action) VALUES (?, 'a', 'app.create'), (?, 'a', 'app.delete')").run(OLD, T - 10);
    await dailyPurge(db, () => NOW);
    expect(n(db, 'app_events')).toBe(1);
    expect(n(db, 'admin_audit')).toBe(1);
  });
  it('sin tabla de auditoria purga los eventos igual y no lanza', async () => {
    const db = makeTestDb();
    db.raw.exec('DROP TABLE admin_audit');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) VALUES (1, 'old-event-1', 'x', ?)").run(OLD);
    await expect(dailyPurge(db, () => NOW)).resolves.toBeUndefined();
    expect(n(db, 'app_events')).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });
  it('sin D1 no hace nada', async () => {
    await expect(dailyPurge(undefined)).resolves.toBeUndefined();
  });
});
