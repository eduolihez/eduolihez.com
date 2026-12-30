// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeTestDb } from '../test-db';
import { contactMessagesSince, countTabs, messageStats, neighbours } from './inbox';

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

describe('countTabs', () => {
  it('cuenta cada pestaña en una sola consulta; buzón vacío, ceros', async () => {
    const db = makeTestDb();
    expect(await countTabs(db)).toEqual({ entrada: 0, new: 0, destacados: 0, archived: 0 });
    const ins = db.raw.prepare("INSERT INTO contact_messages (created_at, name, email, message, status, starred) VALUES (1, 'n', 'a@b.co', 'm', ?, ?)");
    ins.run('new', 0);
    ins.run('new', 1);
    ins.run('read', 0);
    ins.run('archived', 1);
    expect(await countTabs(db)).toEqual({ entrada: 3, new: 2, destacados: 2, archived: 1 });
  });
});

describe('neighbours', () => {
  // ids 1..4; el 2 y el 3 llegan en el mismo segundo: desempata el id.
  const seed = () => {
    const db = makeTestDb();
    const ins = db.raw.prepare("INSERT INTO contact_messages (created_at, name, email, message, status) VALUES (?, ?, 'a@b.co', 'm', ?)");
    ins.run(10, 'A', 'read');
    ins.run(20, 'B', 'new');
    ins.run(20, 'C', 'archived');
    ins.run(30, 'D', 'new');
    return db;
  };
  const TODOS = { estado: 'todos', destacados: false } as const;
  const ENTRADA = { estado: 'entrada', destacados: false } as const;
  it('anterior es el más nuevo y siguiente el más antiguo, con desempate por id', async () => {
    const db = seed();
    expect(await neighbours(db, TODOS, { id: 3, created_at: 20 })).toEqual({ prev: { id: 4, name: 'D' }, next: { id: 2, name: 'B' }, newer: 1 });
    expect(await neighbours(db, TODOS, { id: 2, created_at: 20 })).toEqual({ prev: { id: 3, name: 'C' }, next: { id: 1, name: 'A' }, newer: 2 });
  });
  it('primero sin anterior y último sin siguiente', async () => {
    const db = seed();
    expect((await neighbours(db, TODOS, { id: 4, created_at: 30 })).prev).toBeNull();
    expect((await neighbours(db, TODOS, { id: 1, created_at: 10 })).next).toBeNull();
  });
  it('respeta la pestaña, y sirve aunque el mensaje ya no esté en ella', async () => {
    const db = seed();
    expect(await neighbours(db, ENTRADA, { id: 3, created_at: 20 })).toEqual({ prev: { id: 4, name: 'D' }, next: { id: 2, name: 'B' }, newer: 1 });
    expect((await neighbours(db, ENTRADA, { id: 4, created_at: 30 })).next).toEqual({ id: 2, name: 'B' });
  });
  it('mensaje único: sin vecinos', async () => {
    const db = makeTestDb();
    db.raw.exec("INSERT INTO contact_messages (created_at, name, email, message) VALUES (10, 'A', 'a@b.co', 'm')");
    expect(await neighbours(db, TODOS, { id: 1, created_at: 10 })).toEqual({ prev: null, next: null, newer: 0 });
  });
});

describe('messageStats', () => {
  it('cuenta los del periodo y los del anterior; el borde es del tramo más reciente', async () => {
    const db = makeTestDb();
    const ins = db.raw.prepare("INSERT INTO contact_messages (created_at, name, email, message) VALUES (?, 'n', 'a@b.co', 'm')");
    for (const days of [1, 7, 8, 14, 20]) ins.run(T - days * 86400);
    expect(await messageStats(db, T, 7)).toEqual({ n: 2, prev: 2 });
    expect(await messageStats(db, T, 30)).toEqual({ n: 5, prev: 0 });
  });
  it('buzon vacio: ceros', async () => {
    expect(await messageStats(makeTestDb(), T, 7)).toEqual({ n: 0, prev: 0 });
  });
  it('sin tabla o si D1 falla: null, y el aviso no lleva el texto del error', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const db = makeTestDb();
    db.raw.exec('DROP TABLE contact_messages');
    expect(await messageStats(db, T, 7)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    const broken = { prepare() { throw new Error('D1_ERROR secreto@example.com'); } } as never;
    expect(await messageStats(broken, T, 7)).toBeNull();
    expect(warn.mock.calls).toEqual([['[admin] recuento de mensajes omitido: error de D1']]);
  });
});
