import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { describeDist, distPath } from './dist';

/** La ficha de las tiendas enlaza a la politica por su ancla: tiene que existir en el build. */
describeDist('política de privacidad de NoWait (dist)', () => {
  it.each([
    ['apps/nowait/index.html', 'privacidad', 'Última actualización', '31 de diciembre de 2026'],
    ['en/apps/nowait/index.html', 'privacy', 'Last updated', 'December 31, 2026'],
  ])('%s tiene ancla, fecha, contacto y enlace a unshorten.me', (file, id, label, date) => {
    const html = readFileSync(distPath(file), 'utf8');
    const start = html.indexOf(`<section id="${id}"`);
    expect(start).toBeGreaterThan(-1);
    const section = html.slice(start, html.indexOf('</section>', start));
    expect(section).toContain(label);
    expect(section).toContain(date);
    expect(section).toContain('datetime="2026-12-31"');
    expect(section).toContain('hola@eduolihez.com');
    expect(section).toContain('href="https://unshorten.me/privacy-policy"');
  });

  it('las apps sin fecha ni títulos en sus puntos no los pintan', () => {
    const html = readFileSync(distPath('apps/password-centinel/index.html'), 'utf8');
    expect(html).toContain('app-points');
    expect(html).not.toContain('class="app-updated');
    expect(html).not.toContain('class="app-point-title');
  });
});
