/**
 * decor.ts - Decoracion de temporada.
 * Mira el calendario (lib/seasons.ts) y, si hay una temporada activa:
 *  - marca <html data-season="<id>"> (el CSS usa esto para el arbolito de Navidad),
 *  - lanza el efecto (nieve, dibujos propios cayendo o cohetes),
 *  - pone el icono junto al nombre de la cabecera; si la fecha es poco conocida,
 *    el icono es un boton que abre un panel que la explica.
 * Con ?deco=<id> se fuerza cualquier temporada (previsualizar); ?nieve = Navidad.
 */
import type { Lang } from '../i18n/ui';
import {
  activeSeason,
  seasonById,
  CLOSE_LABEL,
  WHAT_LABEL,
  WIKI_LABEL,
  NEWTAB_LABEL,
  wikiUrl,
  PAUSE_LABEL,
  RESUME_LABEL,
  type Season,
} from '../lib/seasons';
import { artSvg, DEFAULT_COLOR } from '../lib/art';
import { initFireworks } from './fireworks';
import { initSnow } from './snow';

const SLOT_ID = 'season-slot';
const PANEL_ID = 'season-pop';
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

/** Pone el icono en el hueco de la cabecera. Devuelve como retirarlo. */
function mountBadge(season: Season, lang: Lang): () => void {
  const slot = document.getElementById(SLOT_ID);
  if (!slot || !season.icon) return () => {};

  const icon = document.createElement('span');
  icon.className = 'season-badge__icon';
  icon.setAttribute('aria-hidden', 'true');
  // El SVG sale de lib/art.ts (arte propio y estatico), nunca de la URL ni de datos externos.
  icon.innerHTML = artSvg(season.icon.art, season.icon.color ?? DEFAULT_COLOR, 22);

  const info = season.info?.[lang] ?? season.info?.es;
  if (!info) {
    // Solo adorno: sin interaccion.
    const badge = document.createElement('span');
    badge.className = 'season-badge season-badge--static';
    badge.appendChild(icon);
    slot.replaceChildren(badge);
    return () => slot.replaceChildren();
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'season-badge';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', PANEL_ID);
  button.setAttribute('aria-label', `${info.title} (${WHAT_LABEL[lang]})`);
  button.appendChild(icon);

  const panel = document.createElement('div');
  panel.id = PANEL_ID;
  panel.className = 'season-pop';
  panel.hidden = true;
  const title = document.createElement('p');
  title.className = 'season-pop__title';
  title.textContent = info.title;
  const body = document.createElement('p');
  body.className = 'season-pop__body';
  body.textContent = info.body;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'season-pop__close';
  close.textContent = CLOSE_LABEL[lang];
  const actions = document.createElement('div');
  actions.className = 'season-pop__actions';
  const wiki = season.wiki?.[lang] ?? season.wiki?.es;
  if (wiki) {
    // URL construida solo con datos de lib/seasons.ts (nunca de la URL de la pagina).
    const link = document.createElement('a');
    link.className = 'season-pop__wiki';
    link.href = wikiUrl(lang, wiki);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = WIKI_LABEL[lang];
    link.setAttribute('aria-label', `${WIKI_LABEL[lang]} (${NEWTAB_LABEL[lang]})`);
    actions.append(link);
  }
  actions.append(close);
  panel.append(title, body, actions);

  slot.replaceChildren(button, panel);

  const controller = new AbortController();
  const { signal } = controller;
  const setOpen = (open: boolean) => {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => setOpen(panel.hidden), { signal });
  close.addEventListener(
    'click',
    () => {
      setOpen(false);
      button.focus();
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !panel.hidden) {
        setOpen(false);
        button.focus();
      }
    },
    { signal },
  );
  // Si el foco sale del hueco (Tab), el panel se cierra: no debe tapar lo siguiente.
  slot.addEventListener(
    'focusout',
    (e) => {
      if (!panel.hidden && !slot.contains(e.relatedTarget as Node | null)) setOpen(false);
    },
    { signal },
  );
  document.addEventListener(
    'click',
    (e) => {
      if (!panel.hidden && !slot.contains(e.target as Node)) setOpen(false);
    },
    { signal },
  );

  return () => {
    controller.abort();
    slot.replaceChildren();
  };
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
  // Hay un hueco en la barra (escritorio) y otro en el menu desplegable (movil);
  // el CSS muestra el que toca y los dos botones comparten estado.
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
    const inMenu = slot.classList.contains('motion-slot--menu');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'motion-toggle';
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    button.appendChild(icon);
    // En el menu el texto va a la vista; en la barra solo el icono + nombre accesible.
    const text = inMenu ? document.createElement('span') : null;
    if (text) button.appendChild(text);
    paints.push(() => {
      // La banda de habilidades y el arbolito se paran con este atributo (motion.css).
      document.documentElement.toggleAttribute('data-motion-off', off);
      const label = off ? RESUME_LABEL[lang] : PAUSE_LABEL[lang];
      icon.innerHTML = off ? PLAY_SVG : PAUSE_SVG;
      if (text) text.textContent = label;
      else button.setAttribute('aria-label', label);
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

const PAUSE_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" focusable="false" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>';
const PLAY_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" focusable="false" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>';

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
  cleanups.push(mountBadge(season, pageLang()));
  const effect = season.effect;
  if (effect) {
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
  }
  return season;
}

const run = () => {
  mountDecor(new Date(), window.location.search);
};

// Carga normal y navegacion con View Transitions (limpia antes del cambio).
document.addEventListener('DOMContentLoaded', run);
document.addEventListener('astro:page-load', run);
document.addEventListener('astro:before-swap', teardown);
