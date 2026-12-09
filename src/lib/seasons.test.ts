import { describe, it, expect } from 'vitest';
import {
  SEASONS,
  CLOSE_LABEL,
  WHAT_LABEL,
  PAUSE_LABEL,
  RESUME_LABEL,
  activeSeason,
  seasonById,
  easterSunday,
  nthWeekday,
  programmersDay,
} from './seasons';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 12);
const idOn = (y: number, m: number, day: number) => activeSeason(d(y, m, day))?.id;

describe('easterSunday()', () => {
  it('calcula la Pascua de varios anos conocidos', () => {
    expect(easterSunday(2026)).toEqual(new Date(2026, 3, 5));
    expect(easterSunday(2027)).toEqual(new Date(2027, 2, 28));
    expect(easterSunday(2028)).toEqual(new Date(2028, 3, 16));
    expect(easterSunday(2024)).toEqual(new Date(2024, 2, 31));
  });
});

describe('nthWeekday()', () => {
  it('2.o martes de febrero de 2027 y 2026', () => {
    expect(nthWeekday(2027, 2, 2, 2)).toBe(9);
    expect(nthWeekday(2026, 2, 2, 2)).toBe(10);
  });
  it('1.er jueves de mayo de 2026 y 2027', () => {
    expect(nthWeekday(2026, 5, 4, 1)).toBe(7);
    expect(nthWeekday(2027, 5, 4, 1)).toBe(6);
  });
});

describe('programmersDay()', () => {
  it('es el 13 de septiembre, o el 12 en bisiesto', () => {
    expect(programmersDay(2027)).toBe(20270913);
    expect(programmersDay(2028)).toBe(20280912);
  });
});

describe('activeSeason()', () => {
  it('Navidad: del 1 de diciembre al 6 de enero, cruzando el ano', () => {
    expect(idOn(2026, 11, 29)).toBeUndefined();
    expect(idOn(2026, 12, 1)).toBe('navidad');
    expect(idOn(2026, 12, 31)).toBe('navidad');
    expect(idOn(2027, 1, 1)).toBe('navidad');
    expect(idOn(2027, 1, 6)).toBe('navidad');
    expect(idOn(2027, 1, 7)).toBeUndefined();
  });

  it('fechas fijas', () => {
    expect(idOn(2027, 1, 28)).toBe('datos');
    expect(idOn(2027, 2, 14)).toBe('sanvalentin');
    expect(idOn(2027, 3, 8)).toBe('mujer');
    expect(idOn(2027, 3, 14)).toBe('pi');
    expect(idOn(2027, 3, 31)).toBe('backup');
    expect(idOn(2027, 4, 23)).toBe('santjordi');
    expect(idOn(2027, 5, 4)).toBe('starwars');
    expect(idOn(2027, 5, 17)).toBe('internet-dia');
    expect(idOn(2027, 6, 28)).toBe('orgullo');
    expect(idOn(2027, 9, 11)).toBe('diada');
    expect(idOn(2027, 11, 30)).toBe('seguridad-informatica');
  });

  it('un dia antes y despues de una fecha de un solo dia no hay nada', () => {
    expect(idOn(2027, 9, 10)).toBeUndefined();
    expect(idOn(2027, 9, 12)).toBeUndefined();
    expect(idOn(2027, 3, 13)).toBeUndefined();
    expect(idOn(2027, 3, 15)).toBeUndefined();
  });

  it('Sant Joan dura dos dias', () => {
    expect(idOn(2027, 6, 22)).toBeUndefined();
    expect(idOn(2027, 6, 23)).toBe('santjoan');
    expect(idOn(2027, 6, 24)).toBe('santjoan');
    expect(idOn(2027, 6, 25)).toBeUndefined();
  });

  it('fechas moviles: Internet Segura, Contrasena y Programador', () => {
    expect(idOn(2027, 2, 9)).toBe('internet-segura');
    expect(idOn(2026, 2, 10)).toBe('internet-segura');
    expect(idOn(2027, 5, 6)).toBe('password');
    expect(idOn(2026, 5, 7)).toBe('password');
    expect(idOn(2027, 9, 13)).toBe('programador');
    expect(idOn(2028, 9, 12)).toBe('programador');
  });

  it('Carnaval va de Dijous Gras a Dimarts, y en 2027 el martes gana Internet Segura', () => {
    expect(idOn(2027, 2, 3)).toBeUndefined();
    expect(idOn(2027, 2, 4)).toBe('carnaval');
    expect(idOn(2027, 2, 8)).toBe('carnaval');
    expect(idOn(2027, 2, 9)).toBe('internet-segura'); // mayor prioridad
    expect(idOn(2027, 2, 10)).toBeUndefined();
    expect(idOn(2026, 2, 12)).toBe('carnaval');
    expect(idOn(2026, 2, 17)).toBe('carnaval');
  });

  it('una fecha de un dia gana a un rango que la contiene', () => {
    expect(idOn(2026, 2, 14)).toBe('sanvalentin'); // dentro del Carnaval de 2026
    expect(idOn(2026, 2, 13)).toBe('carnaval');
    expect(idOn(2038, 4, 23)).toBe('santjordi'); // Viernes Santo de 2038
    expect(idOn(2038, 4, 24)).toBe('pascua');
    expect(idOn(2029, 3, 31)).toBe('backup'); // dentro de la Pascua de 2029
    expect(idOn(2029, 3, 30)).toBe('pascua');
  });

  it('Pascua: de Viernes Santo a Lunes de Pascua', () => {
    expect(idOn(2027, 3, 25)).toBeUndefined();
    expect(idOn(2027, 3, 26)).toBe('pascua');
    expect(idOn(2027, 3, 29)).toBe('pascua');
    expect(idOn(2027, 3, 30)).toBeUndefined();
  });

  it('octubre es el Mes de la Ciberseguridad, salvo Halloween que gana', () => {
    expect(idOn(2027, 10, 1)).toBe('ciber-mes');
    expect(idOn(2027, 10, 23)).toBe('ciber-mes');
    expect(idOn(2027, 10, 24)).toBe('halloween');
    expect(idOn(2027, 10, 31)).toBe('halloween');
    expect(idOn(2027, 11, 1)).toBe('halloween');
    expect(idOn(2027, 11, 2)).toBeUndefined();
  });

  it('sin argumento usa la fecha actual (no lanza)', () => {
    expect(() => activeSeason()).not.toThrow();
  });
});

describe('datos del calendario', () => {
  it('los id son unicos', () => {
    const ids = SEASONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('seasonById encuentra y devuelve undefined si no existe', () => {
    expect(seasonById('diada')?.id).toBe('diada');
    expect(seasonById('nope')).toBeUndefined();
  });

  it('cada explicacion esta completa en es, en y ca', () => {
    const withInfo = SEASONS.filter((s) => s.info);
    expect(withInfo.length).toBeGreaterThanOrEqual(12);
    for (const s of withInfo) {
      for (const lang of ['es', 'en', 'ca'] as const) {
        expect(s.info![lang].title.length, `${s.id}/${lang} titulo`).toBeGreaterThan(3);
        expect(s.info![lang].body.length, `${s.id}/${lang} texto`).toBeGreaterThan(60);
      }
    }
  });

  it('toda temporada con explicacion tiene icono (es el boton)', () => {
    for (const s of SEASONS.filter((x) => x.info)) expect(s.icon || s.iconSvg, s.id).toBeTruthy();
  });

  it('el icono de texto nunca es HTML: solo iconSvg lleva marcado', () => {
    for (const s of SEASONS) {
      if (s.icon) expect(s.icon, s.id).not.toMatch(/<svg|<script|on\w+=/i);
    }
    expect(SEASONS.filter((s) => s.iconSvg).every((s) => s.iconSvg!.startsWith('<svg'))).toBe(true);
  });

  it('los rangos son validos (inicio <= fin) en varios anos', () => {
    for (const s of SEASONS) {
      for (const y of [2026, 2027, 2028, 2029]) {
        const [a, b] = s.range(y);
        expect(a, `${s.id} ${y}`).toBeLessThanOrEqual(b);
      }
    }
  });

  it('las que tienen emojis traen al menos uno', () => {
    for (const s of SEASONS) {
      if (s.effect?.kind === 'glyphs') expect(s.effect.glyphs.length, s.id).toBeGreaterThan(0);
    }
  });

  it('hay etiquetas en los tres idiomas', () => {
    for (const labels of [CLOSE_LABEL, WHAT_LABEL, PAUSE_LABEL, RESUME_LABEL]) {
      expect(Object.keys(labels).sort()).toEqual(['ca', 'en', 'es']);
    }
  });
});
