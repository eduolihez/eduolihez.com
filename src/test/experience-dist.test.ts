import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { describeDist, distPath } from './dist';

/** Ascenso en #experiencia de las portadas ya construidas (dist/). */
const HOMES = [
  ['index.html', 'Ascenso', 'Ene 2026 - Presente'],
  ['en/index.html', 'Promotion', 'Jan 2026 - Present'],
  ['ca/index.html', 'Ascens', 'Gen 2026 - Actualitat'],
];

describeDist('experiencia: ascenso (dist)', () => {
  it.each(HOMES)('%s: Dagram es una sola entrada con los dos puestos', (rel, promo, period) => {
    const html = readFileSync(distPath(rel), 'utf8');
    const exp = html.slice(html.indexOf('id="experiencia"'), html.indexOf('id="habilidades"'));
    const jobs = exp.split('<li class="job"').slice(1);
    const dagram = jobs.filter((j) => j.includes('Dagram'));
    expect(dagram).toHaveLength(1);
    expect(dagram[0]).toMatch(/<h3 class="row__title"[^>]*>\s*Dagram\s*<\/h3>/);
    expect(dagram[0]).toContain(period);
    expect(dagram[0].match(/<h4[\s>]/g)).toHaveLength(2);
    expect(dagram[0].match(new RegExp(`class="job__promo"[^>]*>${promo}<`, 'g'))).toHaveLength(1);
    // Los grupos de un solo puesto no cambian: h3 con puesto y empresa.
    expect(jobs[1]).toContain('class="row__org"');
    expect(jobs[1]).not.toMatch(/<h4[\s>]/);
  });
});
