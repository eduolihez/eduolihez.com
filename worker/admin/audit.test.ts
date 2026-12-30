// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTestDb } from '../test-db';
import { isMissingTable } from '../db';
import { AUDIT_RETENTION_DAYS, countAudit, isAuditAction, lastPurge, listAudit, purgeOldAudit, recordAudit } from './audit';

const NOW = new Date('2026-12-02T10:00:00Z');
const T = Math.floor(NOW.getTime() / 1000);
let db: ReturnType<typeof makeTestDb>;
const rows = () => db.raw.prepare('SELECT at, actor, action, app_slug, detail FROM admin_audit ORDER BY id').all();

beforeEach(() => {
  db = makeTestDb();
});
afterEach(() => vi.restoreAllMocks());

describe('recordAudit', () => {
  it('guarda la fila con la hora, el actor y el detalle en JSON', async () => {
    expect(await recordAudit(db, { actor: 'edu@example.com', action: 'app.origins_update', app_slug: 'a', detail: { before: 1, after: 2 } }, () => NOW)).toBe(true);
    expect(rows()).toEqual([{ at: T, actor: 'edu@example.com', action: 'app.origins_update', app_slug: 'a', detail: '{"before":1,"after":2}' }]);
  });
  it('sin detalle guarda NULL', async () => {
    await recordAudit(db, { actor: 'x@y.z', action: 'app.key_rotate', app_slug: 'a' }, () => NOW);
    expect((rows()[0] as { detail: unknown }).detail).toBeNull();
  });
  it('con la tabla ausente no lanza: devuelve false y avisa sin actor ni detalle', async () => {
    db.raw.exec('DROP TABLE admin_audit');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await recordAudit(db, { actor: 'secreto@example.com', action: 'app.create', app_slug: 'a', detail: { origins: 3 } })).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    const msg = String(warn.mock.calls[0][0]);
    expect(msg).toContain('app.create');
    expect(msg).toContain('falta la tabla admin_audit');
    expect(msg).not.toContain('secreto@example.com');
    expect(msg).not.toContain('origins');
  });
  it('tolera un fallo asincrono de run() (como D1 real)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const warn = vi.mocked(console.warn);
    const fake = { prepare: () => ({ bind: () => ({ run: () => Promise.reject(new Error('D1_ERROR secreto@example.com')) }) }) } as never;
    expect(await recordAudit(fake, { actor: 'a', action: 'app.delete', app_slug: null })).toBe(false);
    expect(String(warn.mock.calls[0][0])).toBe('[admin] auditoria no registrada (app.delete): error de D1');
  });
});

describe('purgeOldAudit', () => {
  it(`borra las filas de mas de ${AUDIT_RETENTION_DAYS} dias y conserva las recientes`, async () => {
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action) VALUES (?, 'a', 'app.create'), (?, 'a', 'app.delete'), (?, 'a', 'app.key_rotate')").run(T - 401 * 86400, T - 399 * 86400, T - 10);
    expect(await purgeOldAudit(db, () => NOW)).toBe(true);
    expect(rows().map((r: unknown) => (r as { action: string }).action)).toEqual(['app.delete', 'app.key_rotate']);
  });
  it('con la tabla ausente no lanza', async () => {
    db.raw.exec('DROP TABLE admin_audit');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await purgeOldAudit(db, () => NOW)).toBe(false);
    expect(String(warn.mock.calls[0][0])).toContain('purga de auditoria omitida');
  });
  it('con D1 roto avisa con texto fijo, sin el mensaje del error', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = { prepare() { throw new Error('D1_ERROR secreto@example.com'); } } as never;
    expect(await purgeOldAudit(broken, () => NOW)).toBe(false);
    expect(String(warn.mock.calls[0][0])).toBe('[admin] purga de auditoria omitida: error de D1');
  });
});

describe('consultas de auditoria', () => {
  beforeEach(() => {
    db.raw.exec("INSERT INTO apps (slug, display_name) VALUES ('viva', 'Viva')");
    const ins = db.raw.prepare('INSERT INTO admin_audit (at, actor, action, app_slug) VALUES (?, ?, ?, ?)');
    ins.run(T - 30, 'a', 'app.create', 'viva');
    ins.run(T - 20, 'a', 'app.delete', 'muerta');
    ins.run(T - 10, 'a', 'app.key_rotate', 'viva');
  });
  it('cuenta y lista con filtros, de la mas reciente a la mas antigua, marcando si el proyecto existe', async () => {
    expect(await countAudit(db, { accion: null, proyecto: null })).toBe(3);
    expect(await countAudit(db, { accion: 'app.create', proyecto: null })).toBe(1);
    expect(await countAudit(db, { accion: null, proyecto: 'viva' })).toBe(2);
    expect(await countAudit(db, { accion: 'app.delete', proyecto: 'viva' })).toBe(0);
    const all = await listAudit(db, { accion: null, proyecto: null }, 50, 0);
    expect(all.map((r) => [r.action, r.app_exists])).toEqual([['app.key_rotate', 1], ['app.delete', 0], ['app.create', 1]]);
    expect((await listAudit(db, { accion: null, proyecto: null }, 1, 1)).map((r) => r.action)).toEqual(['app.delete']);
  });
  it('las limpiezas diarias no salen ni cuentan sin filtro, y si al filtrarlas; el total cuadra pagina a pagina', async () => {
    const ins = db.raw.prepare('INSERT INTO admin_audit (at, actor, action, app_slug) VALUES (?, ?, ?, ?)');
    // Intercaladas con lo de Edu: si solo se excluyeran de la lista, las paginas saldrian cojas.
    for (let d = 0; d < 60; d++) ins.run(T - 15 - d, 'sistema', d % 10 ? 'cron.ok' : 'cron.fail', null);
    for (let i = 0; i < 52; i++) ins.run(T - 100 - i, 'a', 'message.read', null);
    const todo = { accion: null, proyecto: null };
    expect(await countAudit(db, todo)).toBe(55);
    const p1 = await listAudit(db, todo, 50, 0);
    const p2 = await listAudit(db, todo, 50, 50);
    expect([p1.length, p2.length]).toEqual([50, 5]);
    expect([...p1, ...p2].filter((r) => r.action.startsWith('cron.'))).toEqual([]);
    expect(await countAudit(db, { accion: null, proyecto: 'viva' })).toBe(2);
    expect(await countAudit(db, { accion: 'cron.ok', proyecto: null })).toBe(54);
    expect(await countAudit(db, { accion: 'cron.fail', proyecto: null })).toBe(6);
    expect((await listAudit(db, { accion: 'cron.fail', proyecto: null }, 1, 0))[0]).toMatchObject({ at: T - 15, actor: 'sistema', action: 'cron.fail', app_slug: null, app_exists: 0 });
  });
  it('isMissingTable distingue la tabla ausente de otros errores', async () => {
    db.raw.exec('DROP TABLE admin_audit');
    const err = await countAudit(db, { accion: null, proyecto: null }).catch((e) => e);
    expect(isMissingTable(err)).toBe(true);
    expect(isMissingTable(new Error('otra cosa'))).toBe(false);
    expect(isMissingTable('no such table: x')).toBe(true);
  });
  it('isAuditAction solo admite las acciones conocidas', () => {
    expect(isAuditAction('app.create')).toBe(true);
    expect(isAuditAction('app.origins_update')).toBe(true);
    expect(isAuditAction('cron.ok')).toBe(true);
    expect(isAuditAction('cron.fail')).toBe(true);
    expect(isAuditAction('app.otra')).toBe(false);
    expect(isAuditAction(null)).toBe(false);
  });
});

describe('lastPurge', () => {
  const add = (at: number, action: string, detail: string | null = null) =>
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action, detail) VALUES (?, 'sistema', ?, ?)").run(at, action, detail);
  it('sin ninguna limpieza apuntada devuelve null, aunque haya otras acciones', async () => {
    add(T - 5, 'app.create');
    expect(await lastPurge(db)).toBeNull();
  });
  it('devuelve la mas reciente, no la ultima insertada', async () => {
    add(T - 10, 'cron.ok');
    add(T - 86410, 'cron.fail', '{"fallos":"mensajes"}');
    expect(await lastPurge(db)).toEqual({ at: T - 10, failed: null });
  });
  it('si fallo, dice que limpiezas; a igual hora manda la ultima apuntada', async () => {
    add(T - 10, 'cron.ok');
    add(T - 10, 'cron.fail', '{"fallos":"mensajes, eventos"}');
    expect(await lastPurge(db)).toEqual({ at: T - 10, failed: ['mensajes', 'eventos'] });
  });
  it.each([null, 'roto{', '{"fallos":3}', '{}', 'null'])('un fallo con detalle ilegible (%s) sigue siendo un fallo', async (detail) => {
    add(T - 10, 'cron.fail', detail);
    expect(await lastPurge(db)).toEqual({ at: T - 10, failed: [] });
  });
  it('sin la tabla devuelve null; con otro error de D1 lanza', async () => {
    db.raw.exec('DROP TABLE admin_audit');
    expect(await lastPurge(db)).toBeNull();
    const broken = { prepare() { throw new Error('D1_ERROR'); } } as never;
    await expect(lastPurge(broken)).rejects.toThrow('D1_ERROR');
  });
});
