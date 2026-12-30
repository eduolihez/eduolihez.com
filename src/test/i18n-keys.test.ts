import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ui } from '../i18n/ui';

// `npm run typecheck` no mira dentro de los .astro: una clave mal escrita en
// t('...') pasa sin aviso y deja el texto (o el aria-label) vacio en la web.
const usedKeys = (source: string) =>
  [...source.matchAll(/\bt\(\s*['"]([\w-]+(?:\.[\w-]+)+)['"]/g)].map((m) => m[1]!);

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map((f) => `src/${f.replaceAll('\\', '/')}`)
  .filter((f) => /\.(astro|ts)$/.test(f) && !f.endsWith('.test.ts'));

describe('claves de traduccion', () => {
  it('detecta las claves con comillas simples y dobles', () => {
    expect(usedKeys(`t('a.b') t("c.d-e") at('x.y') t(key)`)).toEqual(['a.b', 'c.d-e']);
  });

  it('todas las que se usan en el codigo existen en los tres idiomas', () => {
    const missing = files.flatMap((file) =>
      usedKeys(readFileSync(file, 'utf8')).flatMap((key) =>
        (['es', 'en', 'ca'] as const)
          .filter((lang) => !(ui[lang] as Record<string, string>)[key])
          .map((lang) => `${file}: ${key} (${lang})`),
      ),
    );
    expect(missing).toEqual([]);
  });

  it('el recorrido encuentra ficheros y claves', () => {
    expect(files.flatMap((f) => usedKeys(readFileSync(f, 'utf8'))).length).toBeGreaterThan(100);
  });
});
