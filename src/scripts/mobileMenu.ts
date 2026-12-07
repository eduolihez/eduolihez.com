/**
 * Menu movil de la cabecera (<details class="menu"> en Header.astro).
 *
 * Sin JS el <details> ya abre y cierra solo; esto anade lo que falta para que
 * se comporte como un menu: se cierra al pulsar un enlace (son anclas de la
 * misma pagina, asi que no hay navegacion que lo cierre), con Esc (el foco
 * vuelve al summary) y cuando el foco sale del menu.
 */

let bound: AbortController | null = null;

export function initMobileMenu(): void {
  const menu = document.querySelector<HTMLDetailsElement>('details.menu');
  if (!menu || menu.dataset.menuReady) return;
  menu.dataset.menuReady = 'true';
  bound?.abort();
  bound = new AbortController();
  const { signal } = bound;
  const summary = menu.querySelector('summary');

  menu.addEventListener(
    'click',
    (e) => {
      // Sin preventDefault: el ancla tiene que seguir llevando a su seccion.
      if ((e.target as Element | null)?.closest?.('.nav--mob a')) menu.open = false;
    },
    { signal },
  );

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      summary?.focus();
    },
    { signal },
  );

  menu.addEventListener(
    'focusout',
    (e) => {
      // relatedTarget null (clic en zona no enfocable, o Safari, que no enfoca
      // el enlace al pulsarlo) no cierra: si no, se perderia el propio clic.
      const next = e.relatedTarget;
      if (next instanceof Node && !menu.contains(next)) menu.open = false;
    },
    { signal },
  );
}
