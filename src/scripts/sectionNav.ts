/**
 * sectionNav.ts - Marca en el menu (escritorio y movil) la seccion de la
 * portada que se esta leyendo, con aria-current="true". Como mucho una; en el
 * hero, ninguna. En otras paginas los enlaces apuntan fuera y no hace nada.
 */
let observer: IntersectionObserver | undefined;

export function initSectionNav(): void {
  observer?.disconnect();
  if (!('IntersectionObserver' in window)) return;

  // Seccion -> sus enlaces. El orden del menu es el de la portada.
  const links = new Map<Element, HTMLAnchorElement[]>();
  document.querySelectorAll<HTMLAnchorElement>('.nav--desk a, .nav--mob a').forEach((a) => {
    if (a.pathname !== location.pathname) return;
    const section = document.getElementById(a.hash.slice(1));
    if (section) links.set(section, [...(links.get(section) ?? []), a]);
  });
  if (!links.size) return;

  const inBand = new Set<Element>();
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => (e.isIntersecting ? inBand.add(e.target) : inBand.delete(e.target)));
      const active = [...links.keys()].filter((s) => inBand.has(s)).pop();
      links.forEach((anchors, section) =>
        anchors.forEach((a) =>
          section === active ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'),
        ),
      );
    },
    // Franja fina a media altura: la seccion que la cruza es la activa.
    { rootMargin: '-45% 0px -54% 0px' },
  );
  links.forEach((_, section) => observer!.observe(section));
}
