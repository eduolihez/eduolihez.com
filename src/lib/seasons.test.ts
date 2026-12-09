import { ART } from './art';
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
  wikiUrl,
  WIKI_LABEL,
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
    expect(idOn(2026, 12, 30)).toBe('navidad');
    expect(idOn(2026, 12, 31)).toBe('nochevieja');
    expect(idOn(2027, 1, 1)).toBe('nochevieja');
    expect(idOn(2027, 1, 2)).toBe('navidad');
    expect(idOn(2027, 1, 5)).toBe('reyes');
    expect(idOn(2027, 1, 6)).toBe('reyes');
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

describe('fechas moviles y empates', () => {
  it('Accion de Gracias: 4.o jueves de noviembre', () => {
    expect(nthWeekday(2026, 11, 4, 4)).toBe(26);
    expect(nthWeekday(2027, 11, 4, 4)).toBe(25);
    expect(idOn(2026, 11, 26)).toBe('thanksgiving');
  });
  it('Dia de la Madre: 1.er domingo de mayo (incluye que el dia 1 ya sea el buscado)', () => {
    expect(nthWeekday(2025, 5, 0, 1)).toBe(4);
    expect(nthWeekday(2026, 5, 0, 1)).toBe(3);
    expect(nthWeekday(2025, 5, 4, 1)).toBe(1); // jueves 1 de mayo de 2025
    expect(idOn(2026, 5, 3)).toBe('madre');
  });
  it('empates de prioridad 3: gana el primero de la lista y es estable', () => {
    expect(idOn(2025, 5, 4)).toBe('madre'); // madre y starwars
    expect(idOn(2028, 5, 4)).toBe('starwars'); // starwars y password
    expect(idOn(2031, 5, 4)).toBe('madre');
  });
  it('Nochevieja y Reyes mantienen el arbolito de Navidad (lo pone el CSS por data-season)', () => {
    expect(idOn(2026, 12, 31)).toBe('nochevieja');
    expect(idOn(2027, 1, 6)).toBe('reyes');
  });
});

describe('wikiUrl()', () => {
  it('articulo directo: espacios a guion bajo y caracteres escapados', () => {
    expect(wikiUrl('es', 'Día de π')).toBe('https://es.wikipedia.org/wiki/D%C3%ADa_de_%CF%80');
    expect(wikiUrl('en', "April Fools' Day")).toBe("https://en.wikipedia.org/wiki/April_Fools'_Day");
  });
  it('con ? abre la busqueda del idioma', () => {
    expect(wikiUrl('ca', "?Dia d'Internet Segur")).toBe(
      "https://ca.wikipedia.org/w/index.php?search=Dia%20d'Internet%20Segur",
    );
  });
  it('la etiqueta existe en los tres idiomas', () => {
    expect(Object.keys(WIKI_LABEL).sort()).toEqual(['ca', 'en', 'es']);
  });
});

describe('datos del calendario', () => {
  it('toda temporada con explicacion lleva Wikipedia en los tres idiomas, y solo ellas', () => {
    for (const s of SEASONS) {
      if (!s.info) {
        expect(s.wiki, s.id).toBeUndefined();
        continue;
      }
      for (const l of ['es', 'en', 'ca'] as const) {
        expect(s.wiki?.[l], `${s.id}/${l}`).toBeTruthy();
        expect(wikiUrl(l, s.wiki![l]), `${s.id}/${l}`).toMatch(
          new RegExp(String.raw`^https://${l}\.wikipedia\.org/(wiki/|w/index\.php\?search=)[^\s<>"]+$`),
        );
      }
    }
  });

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
    for (const s of SEASONS.filter((x) => x.info)) expect(s.icon, s.id).toBeTruthy();
  });

  it('todo tiene al menos un minimo de decoracion (icono o efecto)', () => {
    for (const s of SEASONS) expect(s.icon || s.effect, s.id).toBeTruthy();
  });

  it('solo las fechas muy obvias van sin explicacion', () => {
    const obvias = SEASONS.filter((s) => !s.info).map((s) => s.id).sort();
    expect(obvias).toEqual(['carnaval', 'halloween', 'madre', 'navidad', 'nochevieja', 'orgullo', 'padre', 'pascua', 'reyes', 'sanvalentin']);
  });

  it('el arte referenciado existe y ninguna cadena lleva emojis ni HTML', () => {
    const EMOJI = /\p{Extended_Pictographic}|️|‍/u;
    for (const s of SEASONS) {
      const specs = [s.icon, ...(s.effect?.kind === 'sprites' ? s.effect.sprites : [])].filter(Boolean);
      for (const sp of specs) {
        expect(Object.keys(ART), s.id).toContain(sp!.art);
        expect(sp!.color ?? '', s.id).toMatch(/^(#[0-9a-f]{3,8})?$/i);
      }
      for (const lang of ['es', 'en', 'ca'] as const) {
        const t = s.info?.[lang];
        if (t) {
          expect(t.title + t.body, `${s.id}/${lang}`).not.toMatch(EMOJI);
          expect(t.title + t.body, `${s.id}/${lang}`).not.toMatch(/[<>]/);
        }
      }
    }
  });

  it('los rangos son validos (inicio <= fin) en varios anos', () => {
    for (const s of SEASONS) {
      for (const y of [2026, 2027, 2028, 2029]) {
        const [a, b] = s.range(y);
        expect(a, `${s.id} ${y}`).toBeLessThanOrEqual(b);
      }
    }
  });

  it('los efectos traen dibujos o colores', () => {
    for (const s of SEASONS) {
      const e = s.effect;
      if (e?.kind === 'sprites') expect(e.sprites.length, s.id).toBeGreaterThan(0);
      if (e?.kind === 'fireworks') expect(e.palette.length, s.id).toBeGreaterThan(0);
    }
  });

  it('Sant Joan, Nochevieja, 4 de julio y Bonfire Night llevan cohetes', () => {
    for (const id of ['santjoan', 'nochevieja', 'independence', 'bonfire']) {
      expect(seasonById(id)?.effect?.kind, id).toBe('fireworks');
    }
  });

  it('el Orgullo es solo la bandera de seis franjas, sin efecto', () => {
    const o = seasonById('orgullo')!;
    expect(o.icon?.art).toBe('prideflag');
    expect(o.effect).toBeUndefined();
    expect(o.info).toBeUndefined();
  });

  it('hay etiquetas en los tres idiomas', () => {
    for (const labels of [CLOSE_LABEL, WHAT_LABEL, PAUSE_LABEL, RESUME_LABEL]) {
      expect(Object.keys(labels).sort()).toEqual(['ca', 'en', 'es']);
    }
  });
});
