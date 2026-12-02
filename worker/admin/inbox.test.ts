// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeTestDb } from '../test-db';
import { contactMessagesSince } from './inbox';

const T = Math.floor(new Date('2026-12-02T10:00:00Z').getTime() / 1000);
afterEach(() => vi.restoreAllMocks());

describe('contactMessagesSince', () => {
  it('cuenta los mensajes desde la fecha dada', async () => {
    const db = makeTestDb();
    const ins = db.raw.prepare("INSERT INTO contact_messages (created_at, name, email, message) VALUES (?, 'n', 'a@b.co', 'm')");
    ins.run(T - 40 * 86400);
    ins.run(T - 10);
    expect(await contactMessagesSince(db, T - 30 * 86400)).toBe(1);
  });
  it('tabla ausente: null sin aviso', async () => {
    const db = makeTestDb();
    db.raw.exec('DROP TABLE contact_messages');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await contactMessagesSince(db, 0)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
  it('otro fallo de D1: null con aviso fijo, sin el texto del error (no lanza)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = { prepare() { throw new Error('D1_ERROR secreto@example.com'); } } as never;
    expect(await contactMessagesSince(broken, 0)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toBe('[admin] recuento de mensajes omitido: error de D1');
  });
});
