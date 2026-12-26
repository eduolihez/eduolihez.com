/**
 * seasons.ts - Calendario de decoraciones de la web.
 * ---------------------------------------------------------------------------
 * Cada temporada dice cuando esta activa y que efecto cae por la pantalla.
 * Todo el arte es propio (lib/art.ts): ni emojis ni recursos de terceros.
 *
 * Para anadir una: una entrada en SEASONS. Nada mas. Solo hay una activa a la
 * vez: manda la de mayor `priority` y, si empatan, la primera de la lista.
 * Se puede previsualizar cualquiera con ?deco=<id> en la URL (?nieve = Navidad).
 */
import type { Lang } from '../i18n/ui';
import type { ArtId } from './art';

export interface ArtSpec {
  art: ArtId;
  /** Color principal del dibujo; los que llevan colores propios (bandera, planeta) lo ignoran. */
  color?: string;
}

export type Effect =
  | { kind: 'snow' }
  /** Dibujos propios que caen girando por la pantalla. */
  | { kind: 'sprites'; sprites: ArtSpec[] }
  /** Cohetes que suben y estallan, con estos colores (saturados: se ven en claro y oscuro). */
  | { kind: 'fireworks'; palette: string[] };

export interface Season {
  id: string;
  effect: Effect;
  /** Si coinciden dos, gana la mayor: 3 fechas de uno o dos dias, 2 rangos de varios (Carnaval, Pascua, Halloween), 1 meses y Navidad. */
  priority: number;
  /** Rango [inicio, fin] del ano indicado, ambos incluidos, como numero aaaammdd. */
  range: (year: number) => [number, number];
}

export const PAUSE_LABEL: Record<Lang, string> = {
  es: 'Pausar animaciones',
  en: 'Pause animations',
  ca: 'Pausar animacions',
};
export const RESUME_LABEL: Record<Lang, string> = {
  es: 'Reanudar animaciones',
  en: 'Resume animations',
  ca: 'Reprendre animacions',
};

// ---------------------------------------------------------------------------
// Fechas
// ---------------------------------------------------------------------------

const ymd = (y: number, m: number, d: number) => y * 10000 + m * 100 + d;

/** Domingo de Pascua (algoritmo de Meeus/Jones/Butcher). */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

const dayNumber = (d: Date) => ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());

/** Dia (aaaammdd) que cae `offset` dias despues de la Pascua. */
const fromEaster = (year: number, offset: number) => {
  const e = easterSunday(year);
  return dayNumber(new Date(e.getFullYear(), e.getMonth(), e.getDate() + offset));
};

/** Dia del mes del n-esimo `weekday` (0 = domingo ... 6 = sabado). */
export function nthWeekday(year: number, month: number, weekday: number, n: number): number {
  const first = new Date(year, month - 1, 1).getDay();
  return 1 + ((weekday - first + 7) % 7) + 7 * (n - 1);
}

/** Dia 256 del ano: 13 de septiembre, o 12 si es bisiesto. */
export const programmersDay = (year: number) => dayNumber(new Date(year, 0, 256));

const fixedDay = (m: number, d: number) => (y: number): [number, number] => [ymd(y, m, d), ymd(y, m, d)];


// ---------------------------------------------------------------------------
// Datos
// ---------------------------------------------------------------------------

const CONFETTI: ArtSpec[] = [
  { art: 'confetti', color: '#e63946' },
  { art: 'confetti', color: '#1f4fbf' },
  { art: 'confetti', color: '#f2b705' },
  { art: 'confetti', color: '#2f9e57' },
  { art: 'confetti', color: '#c026d3' },
  { art: 'ribbon', color: '#e63946' },
  { art: 'ribbon', color: '#1f4fbf' },
];

export const SEASONS: Season[] = [
  {
    id: 'navidad',
    effect: { kind: 'snow' },
    priority: 1,
    range: (y) => [ymd(y, 12, 1), ymd(y + 1, 1, 6)],
  },
  {
    id: 'reyes',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'star', color: '#f2b705' },
        { art: 'star', color: '#ff9f1c' },
      ],
    },
    priority: 3,
    range: (y) => [ymd(y, 1, 5), ymd(y, 1, 6)],
  },
  {
    id: 'nochevieja',
    effect: { kind: 'fireworks', palette: ['#f5a300', '#e8590c', '#7c4dff', '#1ea7fd'] },
    priority: 3,
    range: (y) => [ymd(y, 12, 31), ymd(y + 1, 1, 1)],
  },
  {
    id: 'datos',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'padlock', color: '#1631e0' },
        { art: 'padlock', color: '#5b7bff' },
      ],
    },
    priority: 3,
    range: fixedDay(1, 28),
  },
  {
    id: 'carnaval',
    effect: { kind: 'sprites', sprites: CONFETTI },
    priority: 2,
    range: (y) => [fromEaster(y, -52), fromEaster(y, -47)],
  },
  {
    id: 'internet-segura',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'globe', color: '#1631e0' },
        { art: 'globe', color: '#2a9d8f' },
      ],
    },
    priority: 3,
    range: (y) => [ymd(y, 2, nthWeekday(y, 2, 2, 2)), ymd(y, 2, nthWeekday(y, 2, 2, 2))],
  },
  {
    id: 'sanvalentin',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'heart', color: '#e0245e' },
        { art: 'heart', color: '#ff7aa2' },
      ],
    },
    priority: 3,
    range: fixedDay(2, 14),
  },
  {
    id: 'mujer',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'petal', color: '#8e44ad' },
        { art: 'petal', color: '#b57edc' },
      ],
    },
    priority: 3,
    range: fixedDay(3, 8),
  },
  {
    id: 'pi',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'pi', color: '#1631e0' },
        { art: 'pi', color: '#7c4dff' },
      ],
    },
    priority: 3,
    range: fixedDay(3, 14),
  },
  {
    id: 'stpatrick',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'shamrock', color: '#2f9e57' },
        { art: 'shamrock', color: '#5cb85c' },
        { art: 'shamrock', color: '#1e8449' },
      ],
    },
    priority: 3,
    range: fixedDay(3, 17),
  },
  {
    id: 'padre',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'tie', color: '#1f4fbf' },
        { art: 'tie', color: '#2a9d8f' },
      ],
    },
    priority: 3,
    range: fixedDay(3, 19),
  },
  {
    id: 'backup',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'disk', color: '#1f4fbf' },
        { art: 'disk', color: '#2a9d8f' },
      ],
    },
    priority: 3,
    range: fixedDay(3, 31),
  },
  {
    id: 'aprilfools',
    effect: { kind: 'sprites', sprites: CONFETTI },
    priority: 3,
    range: fixedDay(4, 1),
  },
  {
    id: 'pascua',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'egg', color: '#e76f9a' },
        { art: 'egg', color: '#4db6ac' },
        { art: 'egg', color: '#f2b705' },
        { art: 'egg', color: '#7c9cff' },
      ],
    },
    priority: 2,
    range: (y) => [fromEaster(y, -2), fromEaster(y, 1)],
  },
  {
    id: 'earthday',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'leaf', color: '#2f9e57' },
        { art: 'leaf', color: '#7bc96f' },
        { art: 'earth', color: '#000' },
      ],
    },
    priority: 3,
    range: fixedDay(4, 22),
  },
  {
    id: 'santjordi',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'petal', color: '#d62839' },
        { art: 'petal', color: '#f06a79' },
      ],
    },
    priority: 3,
    range: fixedDay(4, 23),
  },
  {
    id: 'madre',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'flower', color: '#e76f9a' },
        { art: 'flower', color: '#f4a6c0' },
        { art: 'heart', color: '#e0245e' },
      ],
    },
    priority: 3,
    range: (y) => [ymd(y, 5, nthWeekday(y, 5, 0, 1)), ymd(y, 5, nthWeekday(y, 5, 0, 1))],
  },
  {
    id: 'starwars',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'star', color: '#f2b705' },
        { art: 'star', color: '#ff9f1c' },
      ],
    },
    priority: 3,
    range: fixedDay(5, 4),
  },
  {
    id: 'password',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'asterisk', color: '#1631e0' },
        { art: 'asterisk', color: '#2f9e57' },
      ],
    },
    priority: 3,
    range: (y) => [ymd(y, 5, nthWeekday(y, 5, 4, 1)), ymd(y, 5, nthWeekday(y, 5, 4, 1))],
  },
  {
    id: 'internet-dia',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'wifi', color: '#1631e0' },
        { art: 'wifi', color: '#2a9d8f' },
      ],
    },
    priority: 3,
    range: fixedDay(5, 17),
  },
  {
    id: 'santjoan',
    effect: { kind: 'fireworks', palette: ['#ff6a00', '#ff2d55', '#ffb300', '#e91e63'] },
    priority: 3,
    range: (y) => [ymd(y, 6, 23), ymd(y, 6, 24)],
  },
  {
    id: 'independence',
    effect: { kind: 'fireworks', palette: ['#d62839', '#1f4fbf', '#f5a300'] },
    priority: 3,
    range: fixedDay(7, 4),
  },
  {
    id: 'diada',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'confetti', color: '#fcdd09' },
        { art: 'confetti', color: '#da121a' },
        { art: 'ribbon', color: '#fcdd09' },
        { art: 'ribbon', color: '#da121a' },
      ],
    },
    priority: 3,
    range: fixedDay(9, 11),
  },
  {
    id: 'programador',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'bit0', color: '#2f9e57' },
        { art: 'bit1', color: '#2f9e57' },
        { art: 'bit0', color: '#1631e0' },
        { art: 'bit1', color: '#1631e0' },
      ],
    },
    priority: 3,
    range: (y) => [programmersDay(y), programmersDay(y)],
  },
  {
    id: 'ciber-mes',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'shield', color: '#1631e0' },
        { art: 'shield', color: '#2f9e57' },
      ],
    },
    priority: 1,
    range: (y) => [ymd(y, 10, 1), ymd(y, 10, 31)],
  },
  {
    id: 'halloween',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'pumpkin', color: '#f28c28' },
        { art: 'bat', color: '#5b2a86' },
        { art: 'leaf', color: '#c0501e' },
        { art: 'bat', color: '#3b2a5a' },
      ],
    },
    priority: 2,
    range: (y) => [ymd(y, 10, 24), ymd(y, 11, 1)],
  },
  {
    id: 'bonfire',
    effect: { kind: 'fireworks', palette: ['#ff6a00', '#ffb300', '#ff2d55'] },
    priority: 3,
    range: fixedDay(11, 5),
  },
  {
    id: 'thanksgiving',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'maple', color: '#d2691e' },
        { art: 'maple', color: '#b5471b' },
        { art: 'maple', color: '#e8a33d' },
        { art: 'pumpkin', color: '#f28c28' },
      ],
    },
    priority: 3,
    range: (y) => [ymd(y, 11, nthWeekday(y, 11, 4, 4)), ymd(y, 11, nthWeekday(y, 11, 4, 4))],
  },
  {
    id: 'seguridad-informatica',
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'prompt', color: '#2f9e57' },
        { art: 'prompt', color: '#1631e0' },
      ],
    },
    priority: 3,
    range: fixedDay(11, 30),
  },
];

// ---------------------------------------------------------------------------
// Consulta
// ---------------------------------------------------------------------------

export function seasonById(id: string): Season | undefined {
  return SEASONS.find((s) => s.id === id);
}

/** Temporada activa en `date` (hora local), o undefined. La de mayor prioridad si coinciden varias. */
export function activeSeason(date: Date = new Date()): Season | undefined {
  const year = date.getFullYear();
  const today = dayNumber(date);
  let best: Season | undefined;
  for (const s of SEASONS) {
    // El ano anterior cubre las que cruzan el 31 de diciembre (Navidad).
    for (const y of [year - 1, year]) {
      const [from, to] = s.range(y);
      if (today >= from && today <= to && (!best || s.priority > best.priority)) best = s;
    }
  }
  return best;
}
