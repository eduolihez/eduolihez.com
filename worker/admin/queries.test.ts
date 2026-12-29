// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { makeTestDb } from '../test-db';
import { appHealth, appStateOf, appStats, appTotals, compareText, eventTypes, getApp, lastEvent, listApps } from './queries';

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

describe('ficha de una app', () => {
  const NOW = at('2026-12-28T12:00:00Z');
  const ago = (days: number) => new Date((NOW - days * 86400) * 1000).toISOString();

  it('getApp y listApps traen la fecha de alta', async () => {
    addApp('bot', '2026-12-20T09:00:00Z');
    expect(await getApp(db, 'bot')).toMatchObject({ created_at: at('2026-12-20T09:00:00Z') });
    expect((await listApps(db, NOW)).find((a) => a.slug === 'bot')).toMatchObject({ created_at: at('2026-12-20T09:00:00Z') });
  });

  it('appTotals: cada periodo con el anterior, sin contar dos veces el borde', async () => {
    const id = addApp('bot');
    for (const d of [1 / 24, 3, 7, 10, 30, 45, 61]) addEvent(id, ago(d));
    addEvent(addApp('otra'), ago(1));
    expect(await appTotals(db, id, NOW)).toEqual({ c24: 1, c7: 3, p7: 1, c30: 5, p30: 1 });
  });
  it('appTotals de una app sin eventos: ceros, no null', async () => {
    expect(await appTotals(db, addApp('nueva'), NOW)).toEqual({ c24: 0, c7: 0, p7: 0, c30: 0, p30: 0 });
  });

  it('lastEvent: el mas reciente de esa app, o null', async () => {
    const id = addApp('bot');
    expect(await lastEvent(db, id)).toBeNull();
    addEvent(id, ago(2));
    addEvent(id, ago(5));
    addEvent(addApp('otra'), ago(1));
    expect(await lastEvent(db, id)).toBe(NOW - 2 * 86400);
  });

  it('eventTypes: tipos de siempre con su recuento, de mas a menos', async () => {
    const id = addApp('bot');
    for (const [n, type] of [[1, 'raro'], [3, 'pedido'], [2, 'app.error']] as const) for (let i = 0; i < n; i++) addEvent(id, ago(200 + i), type);
    addEvent(addApp('otra'), ago(1), 'ajeno');
    expect(await eventTypes(db, id)).toEqual([{ type: 'pedido', n: 3 }, { type: 'app.error', n: 2 }, { type: 'raro', n: 1 }]);
  });
  it('eventTypes: como mucho 100 y solo los que se pueden filtrar', async () => {
    const id = addApp('bot');
    addEvent(id, ago(1), 'Tipo Viejo');
    addEvent(id, ago(2), 'Tipo Viejo');
    for (let i = 0; i < 101; i++) addEvent(id, ago(3), `t${i}`);
    const types = await eventTypes(db, id);
    expect(types).toHaveLength(100);
    expect(types.map((r) => r.type)).not.toContain('Tipo Viejo');
  });

  it('appStateOf: activa, callada o sin estrenar', () => {
    expect(appStateOf(NOW - 7 * 86400, NOW)).toBe('ok');
    expect(appStateOf(NOW - 7 * 86400 - 1, NOW)).toBe('quiet');
    expect(appStateOf(null, NOW)).toBe('new');
  });
});

describe('compareText', () => {
  const NOW = at('2026-12-28T12:00:00Z');
  const old = NOW - 400 * 86400;
  it.each([
    [108, 100, '8 % más'],
    [85, 100, '15 % menos'],
    [100, 100, 'igual que antes'],
    [1001, 1000, 'igual que antes'],
    [0, 4, '100 % menos'],
    [5, 0, 'sin datos antes'],
    [0, 0, 'sin datos antes'],
  ])('%i frente a %i: %s', (now, prev, text) => {
    expect(compareText(now, prev, 7, old, NOW)).toBe(text);
  });
  it('una app mas joven que los dos periodos no se compara', () => {
    const created = NOW - 40 * 86400;
    expect(compareText(50, 10, 30, created, NOW)).toBe('aún no hay con qué comparar');
    expect(compareText(108, 100, 7, created, NOW)).toBe('8 % más');
    expect(compareText(108, 100, 7, NOW - 14 * 86400, NOW)).toBe('8 % más');
  });
});
