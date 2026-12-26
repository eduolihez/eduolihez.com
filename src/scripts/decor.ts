/**
 * decor.ts - Decoracion de temporada.
 * Mira el calendario (lib/seasons.ts) y, si hay una temporada activa:
 *  - marca <html data-season="<id>">,
 *  - lanza el efecto (nieve, dibujos propios cayendo o cohetes) y su boton de pausa.
 * Sin iconos junto al nombre: la cabecera queda limpia todo el ano.
 * Con ?deco=<id> se fuerza cualquier temporada (previsualizar); ?nieve = Navidad.
 */
import type { Lang } from '../i18n/ui';
import {
  activeSeason,
  seasonById,
  PAUSE_LABEL,
  RESUME_LABEL,
  type Season,
} from '../lib/seasons';
import { initFireworks } from './fireworks';
import { initSnow } from './snow';

const MOTION_KEY = 'decor-motion';

/** Temporada que toca: la forzada por la URL, si es valida, y si no la de la fecha. */
export function pickSeason(date: Date = new Date(), search = ''): Season | undefined {
  const q = new URLSearchParams(search);
  const forced = q.get('deco') ?? (q.has('nieve') ? 'navidad' : null);
  return (forced ? seasonById(forced) : undefined) ?? activeSeason(date);
}

function pageLang(): Lang {
  const l = document.documentElement.lang;
  return l === 'en' || l === 'ca' ? l : 'es';
}

const motionOff = (): boolean => {
  try {
    return localStorage.getItem(MOTION_KEY) === 'off';
  } catch {
    return false;
  }
};

const saveMotion = (off: boolean): void => {
  try {
    if (off) localStorage.setItem(MOTION_KEY, 'off');
    else localStorage.removeItem(MOTION_KEY);
  } catch {
    /* localStorage bloqueado: la eleccion vale solo para esta pagina. */
  }
};

/**
 * Boton para pausar las particulas (WCAG 2.2.2: movimiento de mas de 5 s con un
 * control para pararlo). La eleccion se guarda en localStorage. Con "menos
 * movimiento" no hay particulas y por tanto tampoco boton.
 */
function mountMotionToggle(lang: Lang, onChange: (off: boolean) => void): () => void {
  // Un hueco en el menu (movil) y otro en el pie; los dos botones comparten estado.
  const slots = document.querySelectorAll<HTMLElement>('.motion-slot');
  if (!slots.length || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }

  let off = motionOff();
  const controller = new AbortController();
  const paints: Array<() => void> = [];
  const toggle = () => {
    off = !off;
    saveMotion(off);
    paints.forEach((paint) => paint());
    onChange(off);
  };

  slots.forEach((slot) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'motion-toggle';
    paints.push(() => {
      button.textContent = off ? RESUME_LABEL[lang] : PAUSE_LABEL[lang];
      // La banda de habilidades se para con este atributo (motion.css).
      document.documentElement.toggleAttribute('data-motion-off', off);
    });
    button.addEventListener('click', toggle, { signal: controller.signal });
    slot.replaceChildren(button);
  });
  paints.forEach((paint) => paint());

  return () => {
    controller.abort();
    document.documentElement.removeAttribute('data-motion-off');
    slots.forEach((slot) => slot.replaceChildren());
  };
}

let cleanups: Array<() => void> = [];

/** Retira todo lo que haya montado (antes de cambiar de pagina o al remontar). */
export function teardown(): void {
  cleanups.forEach((c) => c());
  cleanups = [];
  delete document.documentElement.dataset.season;
}

/** Monta la decoracion de `date` (o la forzada en `search`). Devuelve la temporada aplicada. */
export function mountDecor(date: Date = new Date(), search = ''): Season | undefined {
  teardown();
  const season = pickSeason(date, search);
  if (!season) return;
  document.documentElement.dataset.season = season.id;
  const effect = season.effect;
  let stopEffect: (() => void) | undefined;
  const start = () => {
    stopEffect =
      effect.kind === 'fireworks'
        ? initFireworks(effect.palette)
        : initSnow(date, true, effect.kind === 'sprites' ? effect.sprites : undefined);
  };
  const halt = () => {
    stopEffect?.();
    stopEffect = undefined;
  };
  if (!motionOff()) start();
  cleanups.push(halt);
  cleanups.push(mountMotionToggle(pageLang(), (off) => (off ? halt() : start())));
  return season;
}

const run = () => {
  mountDecor(new Date(), window.location.search);
};

// Carga normal y navegacion con View Transitions (limpia antes del cambio).
document.addEventListener('DOMContentLoaded', run);
document.addEventListener('astro:page-load', run);
document.addEventListener('astro:before-swap', teardown);
