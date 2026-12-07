/**
 * Banner de habilidades (<div data-skillband> en Skills.astro).
 *
 * El carrusel anima solo con CSS. Aqui: el boton de pausa (WCAG 2.2.2: todo lo
 * que se mueve solo y dura mas de 5 s se puede parar) y el detalle de cada
 * grupo. Los enlaces del banner son anclas a los paneles (#skill-N): con JS se
 * abre el panel en su sitio; sin JS el <noscript> de Skills.astro los enseña
 * todos.
 */

let bound: AbortController | null = null;

export function initSkillsBand(): void {
  const band = document.querySelector<HTMLElement>('[data-skillband]');
  const root = band?.closest<HTMLElement>('#habilidades');
  if (!band || !root || band.dataset.skillsReady) return;
  band.dataset.skillsReady = 'true';
  bound?.abort();
  bound = new AbortController();
  const { signal } = bound;

  const panels = [...root.querySelectorAll<HTMLElement>('.skillpanel')];
  // Las tarjetas accesibles (las que tienen aria-controls); las copias del bucle solo se pintan.
  const chips = [...band.querySelectorAll<HTMLElement>('[data-skill][aria-controls]')];
  const allChips = [...band.querySelectorAll<HTMLElement>('[data-skill]')];
  const toggle = band.querySelector<HTMLButtonElement>('[data-toggle]');
  const pauseLabel = toggle?.textContent?.trim() ?? '';
  let open: string | null = null;

  function sync(): void {
    panels.forEach((p) => p.classList.toggle('is-open', p.id === open));
    chips.forEach((c) => c.setAttribute('aria-expanded', String(`skill-${c.dataset.skill}` === open)));
    allChips.forEach((c) => c.classList.toggle('is-open', `skill-${c.dataset.skill}` === open));
    band!.toggleAttribute('data-open', open !== null);
  }

  band.addEventListener(
    'click',
    (e) => {
      const chip = (e.target as Element | null)?.closest<HTMLElement>('[data-skill]');
      if (!chip) return;
      e.preventDefault();
      const id = `skill-${chip.dataset.skill}`;
      open = open === id ? null : id;
      sync();
      if (open) document.getElementById(open)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    { signal },
  );

  root.addEventListener(
    'click',
    (e) => {
      if (!(e.target as Element | null)?.closest('[data-close]')) return;
      const id = open;
      open = null;
      sync();
      chips.find((c) => `skill-${c.dataset.skill}` === id)?.focus();
    },
    { signal },
  );

  root.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && open) {
        const id = open;
        open = null;
        sync();
        chips.find((c) => `skill-${c.dataset.skill}` === id)?.focus();
      }
    },
    { signal },
  );

  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener(
      'click',
      () => {
        const paused = band.toggleAttribute('data-paused');
        toggle.setAttribute('aria-pressed', String(paused));
        toggle.textContent = paused ? (toggle.dataset.play ?? pauseLabel) : pauseLabel;
      },
      { signal },
    );
  }
  sync();
}
