/**
 * «Pausar animaciones»: para la banda de habilidades (WCAG 2.2.2: algo que se
 * mueve solo mas de 5 s necesita un control que lo pare). Los botones salen en
 * los huecos .motion-slot (menu y pie) solo en paginas con banda y sin «menos
 * movimiento». La eleccion se recuerda. motion.css para la banda con
 * html[data-motion-off].
 */
const KEY = 'decor-motion';
const LABELS = {
  es: ['Pausar animaciones', 'Reanudar animaciones'],
  en: ['Pause animations', 'Resume animations'],
  ca: ['Pausar animacions', 'Reprendre animacions'],
};

const stored = (): boolean => {
  try {
    return localStorage.getItem(KEY) === 'off';
  } catch {
    return false;
  }
};

const save = (off: boolean): void => {
  try {
    if (off) localStorage.setItem(KEY, 'off');
    else localStorage.removeItem(KEY);
  } catch {
    /* localStorage bloqueado: la eleccion vale solo para esta pagina. */
  }
};

export function initMotionToggle(): void {
  if (!document.querySelector('.skillband') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const [pause, resume] = LABELS[root.lang as keyof typeof LABELS] ?? LABELS.es;
  let off = stored();

  const buttons = [...document.querySelectorAll<HTMLElement>('.motion-slot')].map((slot) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'motion-toggle';
    button.addEventListener('click', () => {
      off = !off;
      save(off);
      paint();
    });
    slot.replaceChildren(button);
    return button;
  });

  function paint(): void {
    root.toggleAttribute('data-motion-off', off);
    buttons.forEach((b) => (b.textContent = off ? resume : pause));
  }
  paint();
}

initMotionToggle();
