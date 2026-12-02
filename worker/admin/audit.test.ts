// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTestDb } from '../test-db';
import { isMissingTable } from '../db';
import { AUDIT_RETENTION_DAYS, countAudit, isAuditAction, listAudit, purgeOldAudit, recordAudit } from './audit';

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
  it('isMissingTable distingue la tabla ausente de otros errores', async () => {
    db.raw.exec('DROP TABLE admin_audit');
    const err = await countAudit(db, { accion: null, proyecto: null }).catch((e) => e);
    expect(isMissingTable(err)).toBe(true);
    expect(isMissingTable(new Error('otra cosa'))).toBe(false);
    expect(isMissingTable('no such table: x')).toBe(true);
  });
  it('isAuditAction solo admite las cuatro acciones', () => {
    expect(isAuditAction('app.create')).toBe(true);
    expect(isAuditAction('app.origins_update')).toBe(true);
    expect(isAuditAction('app.otra')).toBe(false);
    expect(isAuditAction(null)).toBe(false);
  });
});
