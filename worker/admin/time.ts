/**
 * time.ts - Horas y dias del panel en Europe/Madrid (el Worker vive en UTC).
 * Los dias son texto 'YYYY-MM-DD'; los instantes, epoch en segundos. Funciones puras.
 * El dia del cambio de hora dura 23 o 25 horas: nunca se suma 86400 para pasar de dia.
 */

const TZ = 'Europe/Madrid';
const PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
const WEEKDAY = new Intl.DateTimeFormat('es-ES', { timeZone: TZ, weekday: 'long' });
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function parts(sec: number): Record<string, string> {
  return Object.fromEntries(PARTS.formatToParts(new Date(sec * 1000)).map((p) => [p.type, p.value]));
}
/** Dia 'YYYY-MM-DD' como medianoche UTC, en segundos (solo para cuentas de calendario). */
const utcOf = (day: string) => Date.parse(`${day}T00:00:00Z`) / 1000;

/** Dia de Madrid, 'YYYY-MM-DD'. */
export function madridDay(sec: number): string {
  const p = parts(sec);
  return `${p.year.padStart(4, '0')}-${p.month}-${p.day}`;
}

/** 'YYYY-MM-DD HH:MM' en hora de Madrid. */
export function madridTime(sec: number): string {
  const p = parts(sec);
  return `${madridDay(sec)} ${p.hour}:${p.minute}`;
}

/** Instante en que empieza ese dia en Madrid. */
export function dayStart(day: string): number {
  const utc = utcOf(day);
  const p = parts(utc);
  // Diferencia con UTC a esa hora: vale para la medianoche, porque la hora cambia a la 01:00 UTC.
  const local = Date.parse(`${madridDay(utc)}T${p.hour}:${p.minute}:${p.second}Z`) / 1000;
  return utc - (local - utc);
}

/** Ese dia mas `n` (negativo, hacia atras). */
export function addDays(day: string, n: number): string {
  return new Date((utcOf(day) + n * 86400) * 1000).toISOString().slice(0, 10);
}

/** Los `n` ultimos dias de Madrid hasta el de `sec` incluido, del mas antiguo al mas nuevo. */
export function lastDays(sec: number, n: number): string[] {
  const today = madridDay(sec);
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}

/** '20 de diciembre', dia de Madrid. */
export function dayMedium(sec: number): string {
  const [, m, d] = madridDay(sec).split('-').map(Number);
  return `${d} de ${MONTHS[m - 1]}`;
}

/** 'Lunes, 28 de diciembre', dia de Madrid. */
export function dayLong(sec: number): string {
  const w = WEEKDAY.format(new Date(sec * 1000));
  return `${w[0].toUpperCase()}${w.slice(1)}, ${dayMedium(sec)}`;
}

/** '29 nov' a partir de 'YYYY-MM-DD' (sin zona: sirve tambien para los dias UTC de Cloudflare). */
export function dayShort(day: string): string {
  const [, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

/** Fecha corta para una lista: la hora si es de hoy, «ayer» o el dia («25 dic»). */
export function whenShort(sec: number, now: number): string {
  const day = madridDay(sec);
  const today = madridDay(now);
  if (day === today) return madridTime(sec).slice(11);
  return day === addDays(today, -1) ? 'ayer' : dayShort(day);
}

/** La misma fecha en una frase: «Hoy a las 19:35», «El 25 de diciembre a las 19:35». */
export function whenLong(sec: number, now: number): string {
  const day = madridDay(sec);
  const today = madridDay(now);
  const hour = madridTime(sec).slice(11);
  const when = day === today ? 'Hoy' : day === addDays(today, -1) ? 'Ayer' : `El ${dayMedium(sec)}`;
  return `${when} a ${hour.startsWith('01') ? 'la' : 'las'} ${hour}`;
}

/** «20 de diciembre»; con el año si queda tan lejos que confunde. */
export function whenDay(sec: number, now: number): string {
  return dayMedium(sec) + (now - sec > 300 * 86400 ? ` de ${madridDay(sec).slice(0, 4)}` : '');
}

/** Dia y hora para una fila: «hoy 20:37», «25 nov 19:35», «25 nov 2025 19:35». */
export function whenRow(sec: number, now: number): string {
  const day = madridDay(sec);
  const today = madridDay(now);
  const year = day.slice(0, 4) === today.slice(0, 4) ? '' : ` ${day.slice(0, 4)}`;
  const when = day === today ? 'hoy' : day === addDays(today, -1) ? 'ayer' : dayShort(day) + year;
  return `${when} ${madridTime(sec).slice(11)}`;
}
