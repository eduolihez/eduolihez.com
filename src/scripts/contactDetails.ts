/**
 * El formulario de contacto va plegado en <details class="ct-more">. Este
 * modulo lo despliega cuando hace falta verlo:
 * - la URL llega (o cambia) con un ancla de dentro, p. ej. #contact-form;
 * - el JS del formulario tiene que mostrar un error dentro (revealDetails).
 */

/** Abre el <details> que contiene `el`, si estaba cerrado. Devuelve si lo abrio. */
export function revealDetails(el: Element | null): boolean {
  const details = el?.closest('details');
  if (!details || details.open) return false;
  details.open = true;
  return true;
}

/**
 * Si `hash` apunta a un elemento dentro de `details`, lo abre y lleva el
 * elemento a la vista (el salto nativo al ancla ya paso con el bloque plegado).
 */
export function openForHash(details: HTMLDetailsElement, hash: string): boolean {
  const id = hash.replace(/^#/, '');
  if (!id) return false;
  let target: HTMLElement | null = null;
  try {
    target = document.getElementById(decodeURIComponent(id));
  } catch {
    return false; // %E0 y similares: ancla mal formada
  }
  if (!target || !details.contains(target) || target === details) return false;
  if (!revealDetails(target)) return false;
  target.scrollIntoView?.({ block: 'start' });
  return true;
}

let bound: AbortController | null = null;

export function initContactDetails(details: HTMLDetailsElement | null): void {
  if (!details || details.dataset.hashReady) return;
  details.dataset.hashReady = 'true';
  bound?.abort();
  bound = new AbortController();
  openForHash(details, location.hash);
  window.addEventListener('hashchange', () => openForHash(details, location.hash), { signal: bound.signal });
}
