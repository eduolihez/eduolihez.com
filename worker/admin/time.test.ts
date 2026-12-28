// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { addDays, dayLong, dayMedium, dayShort, dayStart, lastDays, madridDay, madridTime } from './time';

const at = (iso: string) => Date.parse(iso) / 1000;

describe('horas de Madrid', () => {
  it('madridTime suma una hora en invierno y dos en verano', () => {
    expect(madridTime(at('2026-12-05T21:50:00Z'))).toBe('2026-12-05 22:50');
    expect(madridTime(at('2026-07-01T21:50:00Z'))).toBe('2026-07-01 23:50');
  });
  it('madridTime escribe la medianoche como 00:00 y cambia de dia', () => {
    expect(madridTime(at('2026-12-05T23:00:00Z'))).toBe('2026-12-06 00:00');
  });
  it('madridDay usa el dia de Madrid, no el de UTC', () => {
    expect(madridDay(at('2026-07-01T21:59:59Z'))).toBe('2026-07-01');
    expect(madridDay(at('2026-07-01T22:00:00Z'))).toBe('2026-07-02');
  });
  it('dayStart es la medianoche de Madrid', () => {
    expect(dayStart('2026-12-02')).toBe(at('2026-12-01T23:00:00Z'));
    expect(dayStart('2026-07-02')).toBe(at('2026-07-01T22:00:00Z'));
  });
  it('los dias del cambio de hora duran 23 y 25 horas', () => {
    expect(dayStart('2026-03-30') - dayStart('2026-03-29')).toBe(23 * 3600);
    expect(dayStart('2026-10-26') - dayStart('2026-10-25')).toBe(25 * 3600);
  });
  it('addDays cruza meses y anos', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('lastDays no repite ni se salta dias al cambiar la hora', () => {
    // 23:30 del 25-oct (dia de 25 h): restar 86400 repetiria el dia 25.
    expect(lastDays(at('2026-10-25T22:30:00Z'), 3)).toEqual(['2026-10-23', '2026-10-24', '2026-10-25']);
    // 00:30 del 30-mar: restar 86400 se saltaria el 29 (dia de 23 h).
    expect(lastDays(at('2026-03-29T22:30:00Z'), 3)).toEqual(['2026-03-28', '2026-03-29', '2026-03-30']);
  });
  it('nombres de dia en espanol', () => {
    expect(dayLong(at('2026-12-28T10:00:00Z'))).toBe('Lunes, 28 de diciembre');
    expect(dayMedium(at('2026-12-19T23:30:00Z'))).toBe('20 de diciembre');
    expect(dayShort('2026-11-29')).toBe('29 nov');
    expect(dayShort('2026-09-01')).toBe('1 sep');
  });
});
