/**
 * nameLetters.ts - Parte el nombre ([data-letters]) en letras al primer paso
 * del raton; cada letra se corta en dos bajo el cursor (CSS en motion.css).
 * Hasta entonces el HTML que leen buscadores y lectores de pantalla queda
 * intacto, y con toque no se toca.
 */
function split(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);

  for (const text of texts) {
    text.replaceWith(
      ...[...text.data].map((char) => {
        if (!char.trim()) return char; // los espacios no se cortan
        const span = document.createElement('span');
        span.className = 'letter';
        span.dataset.char = char; // las dos mitades se pintan con ::before y ::after
        span.textContent = char;
        return span;
      }),
    );
  }
}

export function initNameLetters() {
  document.querySelectorAll<HTMLElement>('[data-letters]').forEach((name) => {
    name.addEventListener('pointerenter', onEnter); // repetirlo no duplica el listener
  });
}

function onEnter(event: PointerEvent) {
  const name = event.currentTarget as HTMLElement;
  if (event.pointerType === 'touch' || name.querySelector('.letter')) return;
  split(name);
}

document.addEventListener('DOMContentLoaded', initNameLetters);
document.addEventListener('astro:page-load', initNameLetters);
