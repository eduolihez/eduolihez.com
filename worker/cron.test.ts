// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { alertFailedPurge, dailyPurge } from './cron';
import { purgeOldMessages } from './messages';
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
    await expect(dailyPurge(db, () => NOW)).resolves.toEqual(['auditoria']);
    expect(n(db, 'app_events')).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });
  it('mensajes: borra los de mas de 89 dias y conserva los de 89 justos (ninguno pasa de 90 con el cron diario)', async () => {
    const db = makeTestDb();
    const ins = db.raw.prepare("INSERT INTO contact_messages (created_at, name, email, message) VALUES (?, ?, 'a@b.co', 'm')");
    ins.run(T - 89 * 86400, 'justo89');
    ins.run(T - 89 * 86400 - 1, 'pasado');
    ins.run(T - 90 * 86400, 'justo90');
    ins.run(T - 200 * 86400, 'viejo');
    ins.run(T - 10, 'nuevo');
    await dailyPurge(db, () => NOW);
    expect((db.raw.prepare('SELECT name FROM contact_messages ORDER BY id').all() as { name: string }[]).map((r) => r.name)).toEqual(['justo89', 'nuevo']);
  });
  it('sin tabla de mensajes purga lo demas, avisa sin datos y no lanza', async () => {
    const db = makeTestDb();
    db.raw.exec('DROP TABLE contact_messages');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    db.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) VALUES (1, 'old-event-1', 'x', ?)").run(OLD);
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action) VALUES (?, 'a', 'app.create')").run(OLD);
    await expect(dailyPurge(db, () => NOW)).resolves.toEqual(['mensajes']);
    expect(n(db, 'app_events')).toBe(0);
    expect(n(db, 'admin_audit')).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toContain('contact_messages');
  });
  it('purgeOldMessages con D1 roto avisa con texto fijo y devuelve false', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = { prepare() { throw new Error('D1_ERROR secreto@example.com'); } };
    expect(await purgeOldMessages(broken)).toBe(false);
    expect(JSON.stringify(warn.mock.calls)).not.toContain('secreto');
  });
  it('si la purga de eventos lanza, mensajes y auditoria se purgan igual; mensajes primero y aviso fijo', async () => {
    const db = makeTestDb();
    db.raw.prepare("INSERT INTO contact_messages (created_at, name, email, message) VALUES (?, 'viejo', 'a@b.co', 'm'), (?, 'nuevo', 'a@b.co', 'm')").run(T - 200 * 86400, T - 10);
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action) VALUES (?, 'a', 'app.create')").run(OLD);
    const sqls: string[] = [];
    const flaky = {
      prepare(sql: string) {
        sqls.push(sql);
        if (sql.includes('app_events')) throw new Error('D1_ERROR secreto@example.com');
        return db.prepare(sql);
      },
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(dailyPurge(flaky, () => NOW)).resolves.toEqual(['eventos']);
    expect(sqls[0]).toContain('contact_messages');
    expect((db.raw.prepare('SELECT name FROM contact_messages').all() as { name: string }[]).map((r) => r.name)).toEqual(['nuevo']);
    expect(n(db, 'admin_audit')).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(warn.mock.calls)).not.toContain('secreto');
  });
  it('sin D1 no hace nada', async () => {
    await expect(dailyPurge(undefined)).resolves.toEqual([]);
  });
});

describe('alertFailedPurge', () => {
  const env = (send = vi.fn(async (_m: unknown) => undefined)) => ({ send, env: { EMAIL: { send }, CONTACT_TO: 'a@b.co', CONTACT_FROM: 'web@b.co' } });
  const make = (from: string, to: string, raw: string) => ({ from, to, raw });
  it('dailyPurge dice que ha fallado, y el aviso lo cuenta', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const db = makeTestDb();
    db.raw.exec('DROP TABLE contact_messages');
    const failed = await dailyPurge(db, () => NOW);
    expect(failed).toEqual(['mensajes']);
    const t = env();
    await alertFailedPurge(failed, t.env, make, NOW);
    const msg = t.send.mock.calls[0][0] as { raw: string; to: string };
    expect(msg.to).toBe('a@b.co');
    expect(msg.raw).toContain('Subject: [eduolihez.com] Limpieza diaria fallida: mensajes');
  });
  it('sin fallos o sin correo configurado no envia nada', async () => {
    const t = env();
    await alertFailedPurge([], t.env, make);
    await alertFailedPurge(['eventos'], { ...t.env, CONTACT_TO: undefined }, make);
    expect(t.send).not.toHaveBeenCalled();
    expect(await dailyPurge(undefined)).toEqual([]);
  });
  it('si el correo falla no lanza', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const t = env(vi.fn(async () => Promise.reject(new Error('x'))));
    await expect(alertFailedPurge(['eventos'], t.env, make)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });
});
