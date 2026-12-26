/**
 * Transicion del titulo de la lista al articulo: el enlace pulsado hacia un
 * post recibe .vt-title. motion.css le da el view-transition-name de
 * .post-title y se lo quita al titulo actual (dos iguales la anulan). Todo el
 * estilo va en CSS para no pasar del presupuesto de JS.
 */
const POST_PATH = /\/blog\/post\/[^/]/;

/** Desmarca el enlace (tambien al volver desde la bfcache). */
const reset = () => document.querySelector('.vt-title')?.classList.remove('vt-title');

addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element).closest('a');
  if (!link || link.target === '_blank' || !POST_PATH.test(link.pathname)) return;

  reset();
  link.classList.add('vt-title');
});

addEventListener('pageshow', reset);
