import type { Lang } from '../i18n/ui';

const TEXT: Record<Lang, (profile: string, cv: string) => string> = {
  es: (profile, cv) => `Si quieres saber en qué trabajo, aquí tienes mi ${profile} y mi ${cv}.`,
  en: (profile, cv) => `If you want to know what I work on, here are my ${profile} and my ${cv}.`,
  ca: (profile, cv) => `Si vols saber en què treballo, aquí tens el meu ${profile} i el meu ${cv}.`,
};

/** Línea con el perfil y el CV que va a mitad del artículo. El botón lo abre `scripts/cvModal.ts`. */
export function midCtaHtml(lang: Lang, profileHref: string): string {
  const profile = `<a href="${profileHref}">${lang === 'en' ? 'SOC profile' : 'perfil SOC'}</a>`;
  const cv = '<button type="button" data-cv-open aria-haspopup="dialog" aria-controls="cv-modal">CV</button>';
  return `<p class="post-mid-cta">${TEXT[lang](profile, cv)}</p>`;
}

/** Mete `cta` antes del h2 central. Con menos de 3 secciones el texto es corto y se queda igual. */
export function insertMidCta(html: string, cta: string): string {
  const heads = [...html.matchAll(/<h2[\s>]/g)];
  if (heads.length < 3) return html;
  const at = heads[Math.floor(heads.length / 2)].index;
  return html.slice(0, at) + cta + html.slice(at);
}
