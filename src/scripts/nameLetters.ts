/**
 * nameLetters.ts - Parte el nombre ([data-letters]) en letras al primer paso
 * del raton; cada letra se corta en dos bajo el cursor (CSS en motion.css).
 * Hasta entonces el HTML queda intacto, y con toque no se toca. Al partirlo,
 * los lectores de pantalla siguen leyendo el nombre entero (keepReadable).
 */
function split(root: HTMLElement) {
  const fullName = root.textContent!.replace(/\s+/g, ' ').trim();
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
  keepReadable(root, fullName);
}

/** Letras sueltas en inline-block se leen «E d u…»: se ocultan y queda el nombre. */
function keepReadable(root: HTMLElement, fullName: string) {
  if (root.hasAttribute('aria-label') || root.closest('[aria-hidden="true"]')) return;
  for (const child of root.children) child.setAttribute('aria-hidden', 'true');
  const whole = document.createElement('span');
  whole.className = 'sr-only';
  whole.textContent = fullName;
  root.append(whole);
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
