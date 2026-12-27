/**
 * Proyectos en movil: el destacado y tres mas, y el resto tras «Ver mas». El
 * HTML los trae todos: sin JS, al imprimir y en pantallas anchas se ven
 * enteros (el plegado es de formal.css, solo en movil).
 */
export function initProjectsMore(): void {
  const btn = document.querySelector<HTMLButtonElement>('[data-projects-more]');
  const list = btn?.closest('section')?.querySelector('ul.grid');
  if (!btn || !list) return;
  list.classList.add('is-folded');
  btn.hidden = false;
  btn.addEventListener('click', () => {
    const first = [...list.children].find((li) => !li.getClientRects().length);
    list.classList.remove('is-folded');
    btn.hidden = true;
    first?.querySelector('a')?.focus({ preventScroll: true });
  });
}

initProjectsMore();
