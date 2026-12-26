/**
 * reveal.ts - Animacion de aparicion al hacer scroll.
 * Solo lo que esta por debajo de la pantalla queda "is-pending"; al entrar pasa
 * a "is-visible" y al acabar su animacion a "is-done" (CSS en motion.css).
 * Sin este script, con "menos movimiento" o sin IntersectionObserver no se
 * marca nada y todo se ve.
 */
export function initReveal() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  const below = [...document.querySelectorAll<HTMLElement>('.reveal, [data-reveal]')].filter(
    (el) => !el.classList.contains('is-visible') && el.getBoundingClientRect().top > window.innerHeight,
  );
  if (below.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      let i = 0; // orden en la tanda, sin contar lo que un salto de ancla deja por encima
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry) => {
          const el = entry.target as HTMLElement;
          el.style.setProperty('--reveal-delay', `${Math.min(i, 5) * 50}ms`);
          if (entry.boundingClientRect.bottom > 0) i++;
          // Los animationend de los hijos burbujean: solo cuenta el propio.
          el.addEventListener('animationend', (e) => {
            if (e.target === el) el.classList.add('is-done');
          });
          el.classList.remove('is-pending');
          el.classList.add('is-visible');
          if (el.matches(':focus-within')) el.classList.add('is-done'); // con el foco dentro no se anima
          observer.unobserve(el); // solo una vez
        });
    },
    // Margen superior enorme: un salto de ancla marca tambien lo que queda arriba.
    { threshold: 0, rootMargin: '100000px 0px -40px 0px' },
  );

  below.forEach((el) => {
    el.classList.add('is-pending');
    observer.observe(el);
  });
}

// Se ejecuta tanto en carga normal como al navegar con View Transitions.
document.addEventListener('DOMContentLoaded', initReveal);
document.addEventListener('astro:page-load', initReveal);
