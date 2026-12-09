/**
 * seasons.ts - Calendario de decoraciones de la web.
 * ---------------------------------------------------------------------------
 * Cada temporada dice cuando esta activa, que icono lleva junto al nombre de
 * la cabecera, que efecto cae por la pantalla y, si la fecha no es obvia, un
 * texto que la explica (el icono pasa a ser un boton "?" con ese texto).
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

export interface SeasonText {
  title: string;
  body: string;
}

export interface Season {
  id: string;
  /** Icono junto al nombre. Sin icono = solo efecto (la Navidad usa el arbolito del Header). */
  icon?: ArtSpec;
  effect?: Effect;
  /** Si coinciden dos, gana la mayor: 3 fechas de uno o dos dias, 2 rangos de varios (Carnaval, Pascua, Halloween), 1 meses y Navidad. */
  priority: number;
  /** Rango [inicio, fin] del ano indicado, ambos incluidos, como numero aaaammdd. */
  range: (year: number) => [number, number];
  /** Si existe, el icono es un boton "?" que abre esta explicacion. Sin ella, la fecha es obvia y solo adorna. */
  info?: Record<Lang, SeasonText>;
  /** Articulo de Wikipedia por idioma (titulo exacto) o `?texto` para abrir la busqueda cuando no hay articulo. Solo con `info`. */
  wiki?: Record<Lang, string>;
}

/** Enlace a Wikipedia en el idioma pedido: articulo directo o busqueda (`?texto`). */
export function wikiUrl(lang: Lang, w: string): string {
  const host = `https://${lang}.wikipedia.org`;
  if (w.startsWith('?')) return `${host}/w/index.php?search=${encodeURIComponent(w.slice(1))}`;
  return `${host}/wiki/${encodeURIComponent(w.replace(/ /g, '_'))}`;
}

export const WIKI_LABEL: Record<Lang, string> = {
  es: 'Más en Wikipedia',
  en: 'More on Wikipedia',
  ca: 'Més a la Viquipèdia',
};

/** Aviso para lectores de pantalla: el enlace abre otra pestana (WCAG G201). */
export const NEWTAB_LABEL: Record<Lang, string> = {
  es: 'se abre en una pestaña nueva',
  en: 'opens in a new tab',
  ca: 's’obre en una pestanya nova',
};

export const CLOSE_LABEL: Record<Lang, string> = { es: 'Cerrar', en: 'Close', ca: 'Tanca' };
/** Sufijo del nombre accesible del boton: dice que abre una explicacion. */
export const WHAT_LABEL: Record<Lang, string> = { es: '¿qué es?', en: 'what is this?', ca: 'què és?' };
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

/** Informacion en los tres idiomas, en una linea cada uno. */
const text = (es: [string, string], en: [string, string], ca: [string, string]): Record<Lang, SeasonText> => ({
  es: { title: es[0], body: es[1] },
  en: { title: en[0], body: en[1] },
  ca: { title: ca[0], body: ca[1] },
});

export const SEASONS: Season[] = [
  {
    id: 'navidad',
    effect: { kind: 'snow' },
    priority: 1,
    range: (y) => [ymd(y, 12, 1), ymd(y + 1, 1, 6)],
  },
  {
    id: 'reyes',
    icon: { art: 'crown', color: '#f2b705' },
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
    icon: { art: 'grapes', color: '#6f42c1' },
    effect: { kind: 'fireworks', palette: ['#f5a300', '#e8590c', '#7c4dff', '#1ea7fd'] },
    priority: 3,
    range: (y) => [ymd(y, 12, 31), ymd(y + 1, 1, 1)],
  },
  {
    id: 'datos',
    icon: { art: 'padlock', color: '#1631e0' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'padlock', color: '#1631e0' },
        { art: 'padlock', color: '#5b7bff' },
      ],
    },
    priority: 3,
    range: fixedDay(1, 28),
    wiki: { es: 'Día de la privacidad de la información', en: 'Data Privacy Day', ca: 'Dia de la Protecció de Dades' },
    info: {
      es: {
        title: 'Día de la Protección de Datos',
        body: 'Se celebra porque el 28 de enero de 1981 se abrió a firma el Convenio 108 del Consejo de Europa, el primer tratado internacional vinculante sobre protección de datos personales. Un buen día para preguntarte quién guarda tus datos y para qué.',
      },
      en: {
        title: 'Data Privacy Day',
        body: 'It marks 28 January 1981, when the Council of Europe opened Convention 108 for signature, the first binding international treaty on personal data protection. A good day to ask who keeps your data and why.',
      },
      ca: {
        title: 'Dia de la Protecció de Dades',
        body: "Se celebra perquè el 28 de gener de 1981 es va obrir a la signatura el Conveni 108 del Consell d'Europa, el primer tractat internacional vinculant sobre protecció de dades personals. Un bon dia per preguntar-te qui guarda les teves dades i per què.",
      },
    },
  },
  {
    id: 'carnaval',
    icon: { art: 'mask', color: '#c026d3' },
    effect: { kind: 'sprites', sprites: CONFETTI },
    priority: 2,
    range: (y) => [fromEaster(y, -52), fromEaster(y, -47)],
  },
  {
    id: 'internet-segura',
    icon: { art: 'globe', color: '#1631e0' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'globe', color: '#1631e0' },
        { art: 'globe', color: '#2a9d8f' },
      ],
    },
    priority: 3,
    range: (y) => [ymd(y, 2, nthWeekday(y, 2, 2, 2)), ymd(y, 2, nthWeekday(y, 2, 2, 2))],
    wiki: { es: '?Día de Internet Segura', en: '?Safer Internet Day', ca: '?Dia d\'Internet Segur' },
    info: {
      es: {
        title: 'Día de Internet Segura',
        body: 'Cada año, el segundo martes de febrero, decenas de países celebran el Safer Internet Day. Nació en 2004 como iniciativa europea y busca que niños, familias y centros educativos usen la red con más criterio y menos riesgos.',
      },
      en: {
        title: 'Safer Internet Day',
        body: 'Every year, on the second Tuesday of February, dozens of countries mark Safer Internet Day. It started in 2004 as a European initiative to help children, families and schools use the web with more judgement and fewer risks.',
      },
      ca: {
        title: "Dia d'Internet Segura",
        body: "Cada any, el segon dimarts de febrer, desenes de països celebren el Safer Internet Day. Va néixer el 2004 com a iniciativa europea i vol que infants, famílies i escoles facin servir la xarxa amb més criteri i menys riscos.",
      },
    },
  },
  {
    id: 'sanvalentin',
    icon: { art: 'heart', color: '#e0245e' },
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
    icon: { art: 'venus', color: '#8e44ad' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'petal', color: '#8e44ad' },
        { art: 'petal', color: '#b57edc' },
      ],
    },
    priority: 3,
    range: fixedDay(3, 8),
    wiki: { es: 'Día Internacional de la Mujer', en: 'International Women\'s Day', ca: 'Dia Internacional de les Dones' },
    info: text(
      ['Día Internacional de la Mujer', 'Cada 8 de marzo se recuerda la lucha por la igualdad de derechos y por que las mujeres participen en todos los ámbitos, la tecnología incluida. La ONU lo reconoce desde 1977.'],
      ['International Women’s Day', 'Every 8 March we remember the fight for equal rights and for women to take part in every field, technology included. The United Nations has recognised it since 1977.'],
      ['Dia Internacional de la Dona', 'Cada 8 de març es recorda la lluita per la igualtat de drets i perquè les dones participin en tots els àmbits, la tecnologia inclosa. L’ONU el reconeix des del 1977.'],
    ),
  },
  {
    id: 'pi',
    icon: { art: 'pi', color: '#1631e0' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'pi', color: '#1631e0' },
        { art: 'pi', color: '#7c4dff' },
      ],
    },
    priority: 3,
    range: fixedDay(3, 14),
    wiki: { es: 'Día de π', en: 'Pi Day', ca: 'Dia Pi' },
    info: {
      es: {
        title: 'Día de Pi',
        body: 'El 14 de marzo se escribe 3/14 en el formato mes/día, como las primeras cifras de π (3,14). Lo propuso Larry Shaw en 1988 en el Exploratorium de San Francisco y desde entonces se celebra con fórmulas y con tartas.',
      },
      en: {
        title: 'Pi Day',
        body: "14 March reads 3/14 in month/day format, like the first digits of π (3.14). Larry Shaw started it in 1988 at the Exploratorium in San Francisco, and it's been celebrated with maths and pie ever since.",
      },
      ca: {
        title: 'Dia de Pi',
        body: "El 14 de març s'escriu 3/14 en el format mes/dia, com les primeres xifres de π (3,14). Ho va proposar Larry Shaw el 1988 a l'Exploratorium de San Francisco i d'aleshores ençà se celebra amb fórmules i amb pastissos.",
      },
    },
  },
  {
    id: 'stpatrick',
    icon: { art: 'shamrock', color: '#2f9e57' },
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
    wiki: { es: 'Día de San Patricio', en: 'Saint Patrick\'s Day', ca: 'Diada de Sant Patrici' },
    info: text(
      ['Día de San Patricio', 'El 17 de marzo Irlanda celebra a su santo patrón y medio mundo se pone algo verde. Según la tradición, San Patricio explicaba la Trinidad con un trébol de tres hojas; de ahí el símbolo.'],
      ['St Patrick’s Day', 'On 17 March Ireland celebrates its patron saint and half the world wears something green. Tradition says St Patrick explained the Trinity with a three-leaf clover, hence the symbol.'],
      ['Dia de Sant Patrici', 'El 17 de març Irlanda celebra el seu sant patró i mig món es posa alguna cosa verda. Segons la tradició, Sant Patrici explicava la Trinitat amb un trèvol de tres fulles; d’aquí el símbol.'],
    ),
  },
  {
    id: 'padre',
    icon: { art: 'tie', color: '#1f4fbf' },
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
    icon: { art: 'disk', color: '#1f4fbf' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'disk', color: '#1f4fbf' },
        { art: 'disk', color: '#2a9d8f' },
      ],
    },
    priority: 3,
    range: fixedDay(3, 31),
    wiki: { es: '?Día Mundial del Backup', en: 'World Backup Day', ca: '?Dia Mundial de la Còpia de Seguretat' },
    info: {
      es: {
        title: 'Día de la Copia de Seguridad',
        body: 'Se celebra el 31 de marzo, justo antes del 1 de abril: la idea es que no seas el inocente que pierde sus datos por no tener copia. Regla básica: 3 copias, en 2 soportes distintos y 1 fuera de casa.',
      },
      en: {
        title: 'World Backup Day',
        body: "It falls on 31 March, right before April Fools' Day: the idea is not to be the fool who loses everything for lack of a backup. Basic rule: 3 copies, on 2 different media, 1 of them off-site.",
      },
      ca: {
        title: 'Dia de la Còpia de Seguretat',
        body: "Se celebra el 31 de març, just abans de l'1 d'abril: la idea és que no siguis l'innocent que perd les dades per no tenir còpia. Regla bàsica: 3 còpies, en 2 suports diferents i 1 fora de casa.",
      },
    },
  },
  {
    id: 'aprilfools',
    icon: { art: 'jester', color: '#7c4dff' },
    effect: { kind: 'sprites', sprites: CONFETTI },
    priority: 3,
    range: fixedDay(4, 1),
    wiki: { es: 'Día de las bromas de abril', en: 'April Fools\' Day', ca: 'Dia d\'enganyar' },
    info: text(
      ['April Fools’ Day', 'El 1 de abril es el día de las bromas en el mundo anglosajón, y nadie sabe bien de dónde sale. Aquí lo más parecido son los Santos Inocentes, el 28 de diciembre. Hoy, si lees algo increíble en internet, dale una segunda vuelta.'],
      ['April Fools’ Day', 'The first of April is prank day in the English-speaking world, and nobody is sure where it comes from. In Spain the closest thing is the Holy Innocents, on 28 December. If you read something unbelievable online today, double-check it.'],
      ['Dia de les Bromes (April Fools’ Day)', 'L’1 d’abril és el dia de les bromes al món anglosaxó, i ningú no sap ben bé d’on surt. Aquí el més semblant són els Innocents, el 28 de desembre. Avui, si llegeixes res d’increïble a internet, mira-te’l dues vegades.'],
    ),
  },
  {
    id: 'pascua',
    icon: { art: 'egg', color: '#e76f9a' },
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
    icon: { art: 'earth' },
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
    wiki: { es: 'Día de la Tierra', en: 'Earth Day', ca: 'Dia de la Terra' },
    info: text(
      ['Día de la Tierra', 'Se celebra cada 22 de abril desde 1970, cuando millones de personas salieron a la calle en Estados Unidos para pedir que se proteja el medio ambiente. Hoy se marca en más de 190 países.'],
      ['Earth Day', 'It is held every 22 April since 1970, when millions of people took to the streets in the United States to ask for the environment to be protected. Today it is marked in more than 190 countries.'],
      ['Dia de la Terra', 'Se celebra cada 22 d’abril des del 1970, quan milions de persones van sortir al carrer als Estats Units per demanar que es protegeixi el medi ambient. Avui es marca en més de 190 països.'],
    ),
  },
  {
    id: 'santjordi',
    icon: { art: 'rose', color: '#d62839' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'petal', color: '#d62839' },
        { art: 'petal', color: '#f06a79' },
      ],
    },
    priority: 3,
    range: fixedDay(4, 23),
    wiki: { es: 'Diada de Sant Jordi', en: 'Saint George\'s Day in Catalonia', ca: 'Diada de Sant Jordi' },
    info: {
      es: {
        title: 'Sant Jordi',
        body: 'El 23 de abril, en Cataluña, se regala una rosa y un libro. Coincide con el Día Internacional del Libro, que la UNESCO fijó en 1995.',
      },
      en: {
        title: "Sant Jordi (St George's Day)",
        body: "On 23 April, Catalonia gives roses and books as gifts. It coincides with the International Day of the Book, which UNESCO set in 1995.",
      },
      ca: {
        title: 'Sant Jordi',
        body: "El 23 d'abril, a Catalunya, es regala una rosa i un llibre. Coincideix amb el Dia Internacional del Llibre, que la UNESCO va fixar el 1995.",
      },
    },
  },
  {
    id: 'madre',
    icon: { art: 'flower', color: '#e76f9a' },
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
    icon: { art: 'saber', color: '#2ea7ff' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'star', color: '#f2b705' },
        { art: 'star', color: '#ff9f1c' },
      ],
    },
    priority: 3,
    range: fixedDay(5, 4),
    wiki: { es: 'Día de Star Wars', en: 'Star Wars Day', ca: 'Dia de la guerra de les galàxies' },
    info: {
      es: {
        title: 'Día de Star Wars',
        body: 'El 4 de mayo, en inglés «May the Fourth», suena casi igual que «May the Force be with you» («que la Fuerza te acompañe»). De ahí sale la fecha: un juego de palabras que los fans convirtieron en fiesta.',
      },
      en: {
        title: 'Star Wars Day',
        body: '4 May, “May the Fourth”, sounds almost like “May the Force be with you”. That pun is where the date comes from, and fans turned it into a holiday.',
      },
      ca: {
        title: 'Dia de Star Wars',
        body: "El 4 de maig, en anglès «May the Fourth», sona gairebé igual que «May the Force be with you» («que la Força t'acompanyi»). D'aquí surt la data: un joc de paraules que els fans han convertit en festa.",
      },
    },
  },
  {
    id: 'password',
    icon: { art: 'key', color: '#d4a017' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'asterisk', color: '#1631e0' },
        { art: 'asterisk', color: '#2f9e57' },
      ],
    },
    priority: 3,
    range: (y) => [ymd(y, 5, nthWeekday(y, 5, 4, 1)), ymd(y, 5, nthWeekday(y, 5, 4, 1))],
    wiki: { es: '?Día Mundial de la Contraseña', en: '?World Password Day', ca: 'Dia Internacional de la Contrasenya' },
    info: {
      es: {
        title: 'Día de la Contraseña',
        body: 'Se celebra el primer jueves de mayo, desde 2013. Es el día de revisar las tuyas: una distinta para cada servicio, largas, en un gestor de contraseñas y con verificación en dos pasos siempre que se pueda.',
      },
      en: {
        title: 'World Password Day',
        body: 'It falls on the first Thursday of May and has been marked since 2013. A good day to check yours: a different one per service, long, stored in a password manager, and with two-step verification wherever possible.',
      },
      ca: {
        title: 'Dia de la Contrasenya',
        body: 'Se celebra el primer dijous de maig, des del 2013. És el dia de revisar les teves: una de diferent per a cada servei, llargues, en un gestor de contrasenyes i amb verificació en dos passos sempre que es pugui.',
      },
    },
  },
  {
    id: 'internet-dia',
    icon: { art: 'wifi', color: '#1631e0' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'wifi', color: '#1631e0' },
        { art: 'wifi', color: '#2a9d8f' },
      ],
    },
    priority: 3,
    range: fixedDay(5, 17),
    wiki: { es: 'Día Mundial de las Telecomunicaciones y la Sociedad de la Información', en: 'World Telecommunication and Information Society Day', ca: 'Dia Mundial de la Societat de la Informació' },
    info: {
      es: {
        title: 'Día de Internet',
        body: 'El 17 de mayo se conmemora la fundación de la Unión Internacional de Telecomunicaciones en 1865, con el primer Convenio Telegráfico. Hoy es el Día Mundial de las Telecomunicaciones y la Sociedad de la Información, y en España se conoce como Día de Internet.',
      },
      en: {
        title: 'Internet Day',
        body: '17 May marks the founding of the International Telecommunication Union in 1865, with the first International Telegraph Convention. Today it is World Telecommunication and Information Society Day, known in Spain simply as Internet Day.',
      },
      ca: {
        title: "Dia d'Internet",
        body: "El 17 de maig es commemora la fundació de la Unió Internacional de Telecomunicacions el 1865, amb el primer Conveni Telegràfic. Avui és el Dia Mundial de les Telecomunicacions i la Societat de la Informació i a Espanya es coneix com a Dia d'Internet.",
      },
    },
  },
  {
    id: 'santjoan',
    icon: { art: 'flame', color: '#f26a1b' },
    effect: { kind: 'fireworks', palette: ['#ff6a00', '#ff2d55', '#ffb300', '#e91e63'] },
    priority: 3,
    range: (y) => [ymd(y, 6, 23), ymd(y, 6, 24)],
    wiki: { es: 'Fiesta de San Juan', en: 'Midsummer', ca: 'Nit de Sant Joan' },
    info: {
      es: {
        title: 'Revetlla de Sant Joan',
        body: 'Cerca del solsticio de verano, la noche del 23 de junio se celebra con hogueras, petardos y cava. En Cataluña es una de las noches grandes del año.',
      },
      en: {
        title: 'Sant Joan Eve',
        body: 'Close to the summer solstice, the night of 23 June is celebrated with bonfires, firecrackers and cava. In Catalonia it is one of the big nights of the year.',
      },
      ca: {
        title: 'Revetlla de Sant Joan',
        body: "Prop del solstici d'estiu, la nit del 23 de juny se celebra amb fogueres, petards i cava. A Catalunya és una de les grans nits de l'any.",
      },
    },
  },
  {
    id: 'orgullo',
    icon: { art: 'prideflag' },
    priority: 3,
    range: fixedDay(6, 28),
  },
  {
    id: 'independence',
    icon: { art: 'burst', color: '#d62839' },
    effect: { kind: 'fireworks', palette: ['#d62839', '#1f4fbf', '#f5a300'] },
    priority: 3,
    range: fixedDay(7, 4),
    wiki: { es: 'Día de la Independencia de los Estados Unidos', en: 'Independence Day (United States)', ca: 'Dia de la Independència dels Estats Units d\'Amèrica' },
    info: text(
      ['Día de la Independencia (EE. UU.)', 'El 4 de julio Estados Unidos celebra la Declaración de Independencia, aprobada ese día de 1776. Hay desfiles, barbacoas y, sobre todo, fuegos artificiales.'],
      ['Independence Day (USA)', 'On 4 July the United States celebrates the Declaration of Independence, approved that day in 1776. Expect parades, barbecues and, above all, fireworks.'],
      ['Dia de la Independència (EUA)', 'El 4 de juliol els Estats Units celebren la Declaració d’Independència, aprovada aquell dia del 1776. Hi ha desfilades, barbacoes i, sobretot, focs artificials.'],
    ),
  },
  {
    id: 'diada',
    icon: { art: 'senyera' },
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
    wiki: { es: 'Día de Cataluña', en: 'National Day of Catalonia', ca: 'Diada Nacional de Catalunya' },
    info: {
      es: {
        title: 'Diada Nacional de Cataluña',
        body: 'El 11 de septiembre se conmemora la caída de Barcelona en 1714, al final de la Guerra de Sucesión Española. Es la fiesta nacional de Cataluña y festivo en toda la comunidad.',
      },
      en: {
        title: "Catalonia's National Day (Diada)",
        body: "11 September marks the fall of Barcelona in 1714, at the end of the War of the Spanish Succession. It is Catalonia's national day and a public holiday across the region.",
      },
      ca: {
        title: 'Diada Nacional de Catalunya',
        body: "L'11 de setembre es commemora la caiguda de Barcelona el 1714, al final de la Guerra de Successió Espanyola. És la festa nacional de Catalunya i és festiu a tot el territori.",
      },
    },
  },
  {
    id: 'programador',
    icon: { art: 'code', color: '#2f9e57' },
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
    wiki: { es: 'Día de los Programadores', en: 'Programmer\'s Day', ca: 'Dia dels programadors' },
    info: {
      es: {
        title: 'Día del Programador',
        body: 'Es el día 256 del año: el 13 de septiembre, o el 12 si el año es bisiesto. Se eligió porque 256 es 2⁸, el número de valores que caben en un byte, y es la mayor potencia de 2 que no pasa de 365.',
      },
      en: {
        title: "Programmers' Day",
        body: "It is the 256th day of the year: 13 September, or 12 September in a leap year. 256 is 2⁸, the number of values that fit in a byte, and it's also the largest power of two below 365.",
      },
      ca: {
        title: 'Dia del Programador',
        body: "És el dia 256 de l'any: el 13 de setembre, o el 12 si l'any és de traspàs. S'hi va triar perquè 256 és 2⁸, el nombre de valors que caben en un byte, i és la potència de 2 més gran que no passa de 365.",
      },
    },
  },
  {
    id: 'ciber-mes',
    icon: { art: 'shield', color: '#1631e0' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'shield', color: '#1631e0' },
        { art: 'shield', color: '#2f9e57' },
      ],
    },
    priority: 1,
    range: (y) => [ymd(y, 10, 1), ymd(y, 10, 31)],
    wiki: { es: '?Mes de la Ciberseguridad', en: 'Cyber Security Awareness Month', ca: '?Mes de la Ciberseguretat' },
    info: {
      es: {
        title: 'Mes de la Ciberseguridad',
        body: 'Octubre es el Mes Europeo de la Ciberseguridad, una campaña de la Unión Europea y ENISA que se repite desde 2012 para enseñar a ciudadanos y empresas a protegerse en internet. Un buen mes para repasar lo básico: actualizaciones, contraseñas y desconfiar de los enlaces raros.',
      },
      en: {
        title: 'Cybersecurity Awareness Month',
        body: 'October is European Cybersecurity Month, an EU and ENISA campaign running since 2012 to teach citizens and companies how to protect themselves online. A good month to revisit the basics: updates, passwords, and distrusting odd links.',
      },
      ca: {
        title: 'Mes de la Ciberseguretat',
        body: "L'octubre és el Mes Europeu de la Ciberseguretat, una campanya de la Unió Europea i ENISA que es repeteix des del 2012 per ensenyar ciutadans i empreses a protegir-se a internet. Un bon mes per repassar el bàsic: actualitzacions, contrasenyes i desconfiar dels enllaços estranys.",
      },
    },
  },
  {
    id: 'halloween',
    icon: { art: 'pumpkin', color: '#f28c28' },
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
    icon: { art: 'rocket', color: '#d62839' },
    effect: { kind: 'fireworks', palette: ['#ff6a00', '#ffb300', '#ff2d55'] },
    priority: 3,
    range: fixedDay(11, 5),
    wiki: { es: 'Noche de Guy Fawkes', en: 'Guy Fawkes Night', ca: 'Nit de Guy Fawkes' },
    info: text(
      ['Bonfire Night', 'El 5 de noviembre, en el Reino Unido, se recuerda la Conspiración de la Pólvora de 1605: pillaron a Guy Fawkes con barriles de pólvora bajo el Parlamento. Hoy se celebra con hogueras y fuegos artificiales.'],
      ['Bonfire Night', 'On 5 November the United Kingdom remembers the Gunpowder Plot of 1605, when Guy Fawkes was caught with barrels of gunpowder under Parliament. Today it means bonfires and fireworks.'],
      ['Bonfire Night', 'El 5 de novembre, al Regne Unit, es recorda la Conspiració de la Pólvora del 1605: van enxampar Guy Fawkes amb barrils de pólvora sota el Parlament. Avui se celebra amb fogueres i focs artificials.'],
    ),
  },
  {
    id: 'thanksgiving',
    icon: { art: 'maple', color: '#d2691e' },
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
    wiki: { es: 'Día de acción de gracias', en: 'Thanksgiving (United States)', ca: 'Dia d\'Acció de Gràcies' },
    info: text(
      ['Acción de Gracias', 'Se celebra en Estados Unidos el cuarto jueves de noviembre. Es una fiesta de la cosecha y de dar las gracias: la familia se junta en una cena grande, con pavo y tarta de calabaza.'],
      ['Thanksgiving', 'It is held in the United States on the fourth Thursday of November. It is a harvest and thank-you holiday: the family gathers for a big dinner, with turkey and pumpkin pie.'],
      ['Acció de Gràcies', 'Se celebra als Estats Units el quart dijous de novembre. És una festa de la collita i de donar les gràcies: la família es troba en un sopar gran, amb gall dindi i pastís de carabassa.'],
    ),
  },
  {
    id: 'seguridad-informatica',
    icon: { art: 'prompt', color: '#2f9e57' },
    effect: {
      kind: 'sprites',
      sprites: [
        { art: 'prompt', color: '#2f9e57' },
        { art: 'prompt', color: '#1631e0' },
      ],
    },
    priority: 3,
    range: fixedDay(11, 30),
    wiki: { es: '?Día Internacional de la Seguridad de la Información', en: '?Computer Security Day', ca: '?Dia de la Seguretat Informàtica' },
    info: {
      es: {
        title: 'Día de la Seguridad Informática',
        body: 'Nació en 1988, el año del gusano Morris, uno de los primeros grandes incidentes de internet. La ACM lo creó para recordar que cualquiera puede ser objetivo y que la prevención empieza por hábitos sencillos.',
      },
      en: {
        title: 'Computer Security Day',
        body: 'It started in 1988, the year of the Morris worm, one of the first major internet incidents. The ACM created it to remind everyone that anyone can be a target and that prevention starts with simple habits.',
      },
      ca: {
        title: 'Dia de la Seguretat Informàtica',
        body: "Va néixer el 1988, l'any del cuc Morris, un dels primers grans incidents d'internet. L'ACM el va crear per recordar que qualsevol pot ser objectiu i que la prevenció comença amb hàbits senzills.",
      },
    },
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
