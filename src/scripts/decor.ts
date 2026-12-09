/**
 * decor.ts - Decoracion de temporada.
 * Mira el calendario (lib/seasons.ts) y, si hay una temporada activa:
 *  - marca <html data-season="<id>"> (el CSS usa esto para el arbolito de Navidad),
 *  - lanza el efecto (nieve o emojis cayendo, con initSnow),
 *  - pone el icono junto al nombre de la cabecera; si la fecha es poco conocida,
 *    el icono es un boton que abre un panel que la explica.
 * Con ?deco=<id> se fuerza cualquier temporada (previsualizar); ?nieve = Navidad.
 */
import type { Lang } from '../i18n/ui';
import { activeSeason, seasonById, CLOSE_LABEL, type Season } from '../lib/seasons';
import { initSnow } from './snow';

const SLOT_ID = 'season-slot';
const PANEL_ID = 'season-pop';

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
  // Los <svg> del calendario son propios y estaticos; el resto es texto.
  if (season.icon.startsWith('<svg')) icon.innerHTML = season.icon;
  else icon.textContent = season.icon;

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
  button.setAttribute('aria-label', info.title);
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
  panel.append(title, body, close);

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
  if (season.effect) {
    const stop = initSnow(
      date,
      true,
      season.effect.kind === 'glyphs' ? season.effect.glyphs : undefined,
    );
    if (stop) cleanups.push(stop);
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
