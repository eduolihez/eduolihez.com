import { describe, it, expect } from 'vitest';
import { ui } from './ui';
import { useTranslations } from './utils';

// T16: el pie usa el rol localizado (no SITE.jobTitle, en ingles) y el bloque
// de autor del post tiene paridad ES/EN/CA.
describe('ui T16', () => {
  it('hero.role difiere por idioma (el pie no muestra ingles en ES/CA)', () => {
    const es = useTranslations('es')('hero.role');
    const en = useTranslations('en')('hero.role');
    const ca = useTranslations('ca')('hero.role');
    expect(es).toBe('Analista SOC · Cloud Security e IAM · Seguridad de la IA y red teaming de LLM');
    expect(ca).toBe('Analista SOC · Cloud Security i IAM · Seguretat de la IA i red teaming de LLM');
    expect(en).toBe('SOC Analyst · Cloud Security & IAM · AI Security & LLM Red Teaming');
  });

  it.each(['post.author.title', 'post.author.body', 'post.author.profile', 'post.author.contact'])(
    'clave %s presente y no vacia en los 3 idiomas',
    (key) => {
      for (const l of ['es', 'en', 'ca'] as const) {
        const v = (ui[l] as Record<string, string>)[key];
        expect(v && v.length).toBeGreaterThan(0);
      }
    },
  );
});

// Tarea 05: paridad de claves y ninguna traduccion copiada del castellano,
// salvo nombres propios o palabras que son iguales en ese idioma.
describe('ui paridad', () => {
  const SAME_OK: Record<'en' | 'ca', string[]> = {
    en: ['nav.faq', 'nav.blog', 'hero.cta.linkedin', 'projects.filter.openSource', 'projects.badge.openSource', 'contact.email', 'footer.cookies', 'blog.title', 'blog.minutes'],
    ca: [
      'nav.about', 'nav.faq', 'nav.menu', 'nav.language', 'nav.blog', 'nav.main', 'nav.cases',
      'palette.group.language', 'palette.theme.system', 'hero.cta.contact', 'hero.cta.linkedin',
      'post.author.profile', 'post.author.contact', 'experience.current',
      'projects.filter.openSource', 'projects.badge.openSource', 'certs.verify', 'contact.email',
      'consent.title', 'blog.title', 'blog.minutes', 'cases.title',
    ],
  };
  const es = ui.es as Record<string, string>;
  it.each(['en', 'ca'] as const)('%s tiene todas las claves del castellano', (l) => {
    const o = ui[l] as Record<string, string>;
    expect(Object.keys(es).filter((k) => !o[k]?.trim())).toEqual([]);
  });
  it.each(['en', 'ca'] as const)('%s no copia el castellano (salvo excepciones)', (l) => {
    const o = ui[l] as Record<string, string>;
    expect(Object.keys(es).filter((k) => o[k] === es[k] && !SAME_OK[l].includes(k))).toEqual([]);
  });
});

describe('cases.newTab', () => {
  it('presente en los 3 idiomas', () => {
    for (const l of ['es', 'en', 'ca'] as const) {
      expect((ui[l] as Record<string, string>)['cases.newTab']).toBeTruthy();
    }
  });
});
