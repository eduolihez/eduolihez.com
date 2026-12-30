/**
 * Prueba de humo de la web publicada: abre las paginas clave en un navegador
 * real y falla si algo no carga, hay errores de JS o de CSP, queda contenido
 * oculto o hay scroll horizontal. La lanza .github/workflows/smoke.yml tras
 * cada despliegue. A mano: node scripts/smoke.mjs [https://eduolihez.com]
 */
import { chromium } from 'playwright';

const BASE = (process.argv[2] ?? 'https://eduolihez.com').replace(/\/$/, '');
const PAGES = ['/', '/en/', '/ca/', '/blog/', '/casos/', '/projects/', '/apps/nowait/', '/sobre-esta-web/'];
// Endpoints: el codigo esperado sin enviar nada ni iniciar sesion.
const STATUS = { '/api/contact': 405, '/api/events': 405, '/no-existe-smoke': 404, '/sitemap.xml': 200, '/llms.txt': 200 };

const browser = await chromium.launch();
const problems = [];

async function check(path, page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    // Turnstile y la analitica son de terceros y fallan a proposito ante un navegador automatizado.
    if (m.type() === 'error' && !/cloudflare|Failed to load resource/i.test(m.text())) errors.push(m.text());
  });
  const res = await page.goto(BASE + path, { waitUntil: 'load', timeout: 30_000 });
  if (res?.status() !== 200) errors.push(`HTTP ${res?.status()}`);
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 40));
    }
  });
  await page.waitForTimeout(900);
  const { hidden, overflow, h1 } = await page.evaluate(() => ({
    hidden: [...document.querySelectorAll('.is-pending')].filter((e) => e.offsetParent && !e.parentElement.closest('details:not([open])')).length,
    overflow: document.documentElement.scrollWidth - innerWidth,
    h1: document.querySelectorAll('h1').length,
  }));
  if (hidden) errors.push(`${hidden} bloques sin mostrar`);
  if (overflow > 0) errors.push(`scroll horizontal de ${overflow} px`);
  if (h1 !== 1) errors.push(`${h1} h1`);
  errors.forEach((e) => problems.push(`${path}: ${e.slice(0, 200)}`));
}

const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
// Sin esto, cada despliegue sumaria estas paginas como visitas en Web Analytics.
await context.route(/cloudflareinsights\.com/, (route) => route.abort());
await Promise.all(PAGES.map(async (path) => {
  try {
    await check(path, await context.newPage());
  } catch (e) {
    problems.push(`${path}: ${String(e).slice(0, 200)}`);
  }
}));
for (const [path, expected] of Object.entries(STATUS)) {
  const res = await context.request.get(BASE + path, { maxRedirects: 0 }).catch((e) => ({ status: () => String(e) }));
  if (res.status() !== expected) problems.push(`${path}: esperaba ${expected}, llego ${res.status()}`);
}
await browser.close();

if (problems.length) {
  console.error(`[smoke] ${problems.length} problemas en ${BASE}:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`[smoke] OK: ${PAGES.length} paginas y ${Object.keys(STATUS).length} rutas en ${BASE}`);
