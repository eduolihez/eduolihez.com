// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { makeTestDb } from '../test-db';
import { appHealth, appStats } from './queries';

const at = (iso: string) => Date.parse(iso) / 1000;
let db: ReturnType<typeof makeTestDb>;
const addApp = (slug: string, created = '2026-01-01T00:00:00Z') =>
  Number(db.raw.prepare('INSERT INTO apps (slug, display_name, created_at) VALUES (?, ?, ?)').run(slug, slug.toUpperCase(), at(created)).lastInsertRowid);
const addEvent = (app: number, iso: string, type = 'uso') =>
  db.raw.prepare('INSERT INTO app_events (app_id, event_id, type, created_at) VALUES (?, ?, ?, ?)').run(app, crypto.randomUUID(), type, at(iso));
beforeEach(() => void (db = makeTestDb()));

describe('appStats', () => {
  it('cuenta los eventos por dia de Madrid, no de UTC', async () => {
    const id = addApp('demo');
    addEvent(id, '2026-07-01T21:59:00Z'); // 23:59 en Madrid
    addEvent(id, '2026-07-01T22:00:00Z'); // 00:00 del dia 2
    addEvent(id, '2026-07-02T10:00:00Z');
    const { daily } = await appStats(db, id, at('2026-06-01T00:00:00Z'));
    expect(new Map(daily.map((r) => [r.d, r.n]))).toEqual(new Map([['2026-07-01', 1], ['2026-07-02', 2]]));
  });
});

describe('appHealth', () => {
  const NOW = at('2026-12-28T12:00:00Z');
  const one = async (slug: string) => (await appHealth(db, NOW)).find((a) => a.slug === slug)!;

  it('app con el ultimo evento hace 6 dias: activa', async () => {
    addEvent(addApp('bot'), '2026-12-22T12:00:00Z');
    expect((await one('bot')).state).toBe('ok');
  });
  it('justo 7 dias aun es activa; un segundo mas, callada', async () => {
    addEvent(addApp('justa'), '2026-12-21T12:00:00Z');
    addEvent(addApp('pasada'), '2026-12-21T11:59:59Z');
    expect((await one('justa')).state).toBe('ok');
    expect((await one('pasada')).state).toBe('quiet');
  });
  it.each([['hace 8 dias', '2026-12-20T12:00:00Z'], ['hace 31 dias', '2026-11-27T12:00:00Z']])('ultimo evento %s: callada', async (_n, iso) => {
    addEvent(addApp('notas'), iso);
    expect(await one('notas')).toMatchObject({ state: 'quiet', last_at: at(iso), c24: 0 });
  });
  it('sin ningun evento: sin estrenar, con su fecha de alta', async () => {
    addApp('pelis', '2026-12-20T09:00:00Z');
    expect(await one('pelis')).toMatchObject({ state: 'new', last_at: null, created_at: at('2026-12-20T09:00:00Z'), perDay: 0 });
  });
  it('c24 cuenta solo las ultimas 24 horas', async () => {
    const id = addApp('bot');
    for (const iso of ['2026-12-28T11:00:00Z', '2026-12-27T12:00:00Z', '2026-12-27T11:59:59Z']) addEvent(id, iso);
    expect((await one('bot')).c24).toBe(2);
  });
  it('perDay: media de los 30 dias anteriores al ultimo evento, sin contar lo mas viejo', async () => {
    const id = addApp('notas');
    addEvent(id, '2026-06-01T10:00:00Z');
    for (const d of ['16', '17', '18', '19']) for (const h of ['10', '11', '12']) addEvent(id, `2026-12-${d}T${h}:00:00Z`);
    expect((await one('notas')).perDay).toBe(3);
  });
  it('una app callada con miles de eventos no dispara el coste (era cuadratico)', async () => {
    const id = addApp('grande');
    db.raw.exec('BEGIN');
    for (let i = 0; i < 8000; i++) addEvent(id, new Date(Date.parse('2026-12-19T12:00:00Z') - i * 60_000).toISOString());
    db.raw.exec('COMMIT');
    const t0 = performance.now();
    expect((await one('grande')).perDay).toBeCloseTo(8000 / 6);
    expect(performance.now() - t0).toBeLessThan(1000);
  }, 60_000);
  it('la propia web no sale', async () => {
    expect((await appHealth(db, NOW)).map((a) => a.slug)).not.toContain('eduolihez-com');
    expect(await appHealth(db, NOW)).toEqual([]);
  });
});
