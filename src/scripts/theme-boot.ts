import { initThemeToggle } from './theme';

initThemeToggle();
// Safari en iOS solo aplica :active si hay algun listener tactil.
document.addEventListener('touchstart', () => {}, { passive: true });
document.addEventListener('astro:page-load', initThemeToggle);
