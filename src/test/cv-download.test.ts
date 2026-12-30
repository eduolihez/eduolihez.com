import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE } from '../config';
import { ui } from '../i18n/ui';

describe('CV descargable', () => {
  it('hay un PDF real por idioma en /public', () => {
    for (const lang of ['es', 'en', 'ca'] as const) {
      const url = SITE.cv[lang];
      expect(url).toBe(`/cv/eduardo-olivares-cv-${lang}.pdf`);
      const file = `public${url}`;
      expect(existsSync(file), file).toBe(true);
      expect(readFileSync(file).subarray(0, 5).toString()).toBe('%PDF-');
    }
  });

  // El recuento de visitas desde el CV depende de este enlace: al reexportar
  // el PDF desde Google Docs se puede perder sin que se note a simple vista.
  it('cada CV enlaza la web por /desde/cv', () => {
    for (const lang of ['es', 'en', 'ca'] as const) {
      const pdf = readFileSync(`public${SITE.cv[lang]}`).toString('latin1');
      expect(pdf, lang).toContain('/URI (https://eduolihez.com/desde/cv)');
    }
  });

  it('los textos del selector existen en los tres idiomas', () => {
    for (const lang of ['es', 'en', 'ca'] as const) {
      for (const k of ['cv.modal.title', 'cv.modal.body', 'cv.modal.current', 'cv.modal.other', 'cv.modal.close']) {
        expect((ui[lang] as Record<string, string>)[k], `${lang} ${k}`).toBeTruthy();
      }
    }
  });
});
