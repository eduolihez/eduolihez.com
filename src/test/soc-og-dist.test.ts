import { it, expect } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { describeDist, distPath } from './dist';

/**
 * Las tres paginas "Analista SOC" comparten tarjeta propia (/og/soc/<lang>.png)
 * y el resto de paginas siguen con la de la portada (/og/<lang>.png).
 */
const SOC = [
  { lang: 'es', file: 'analista-soc-barcelona/index.html' },
  { lang: 'en', file: 'en/soc-analyst-barcelona/index.html' },
  { lang: 'ca', file: 'ca/analista-soc-barcelona/index.html' },
];

describeDist('og:image de las paginas SOC', () => {
  it.each(SOC)('$lang usa su tarjeta propia en og:image', ({ lang, file }) => {
    const html = readFileSync(distPath(file), 'utf-8');
    const url = `https://eduolihez.com/og/soc/${lang}.png?v=1`;
    expect(html).toContain(`<meta property="og:image" content="${url}"`);
    expect(html).toContain(`<meta property="og:image:secure_url" content="${url}"`);
  });

  it.each(SOC)('$lang genera un PNG valido', ({ lang }) => {
    const p = distPath(`og/soc/${lang}.png`);
    const buf = readFileSync(p);
    expect(buf.subarray(1, 4).toString()).toBe('PNG');
    expect(statSync(p).size).toBeGreaterThan(5_000);
  });

  it('la portada conserva su tarjeta de siempre', () => {
    const html = readFileSync(distPath('index.html'), 'utf-8');
    expect(html).toContain('<meta property="og:image" content="https://eduolihez.com/og/es.png?v=3"');
  });
});
