/**
 * Logos de las certificaciones, autoalojados (public/img/certs/).
 * - badgeByUrl: insignia de Credly (logo_url del JSON) -> WebP de 160 px.
 * - issuerLogo: marca del emisor para las que no tienen insignia.
 * Sin logo (Cambridge, Federació de Vela, Certiport sin insignia...): la
 * ficha pinta las iniciales del emisor.
 */
export const badgeByUrl: Record<string, string> = {
  'https://images.credly.com/images/4136ced8-75d5-4afb-8677-40b6236e2672/azure-ai-fundamentals-600x600.png': '/img/certs/bfefbcee71.webp',
  'https://images.credly.com/images/af8c6b4e-fc31-47c4-8dcb-eb7a2065dc5b/I2CS__1_.png': '/img/certs/72a191674b.webp',
  'https://images.credly.com/images/e2d12302-10f9-40d4-8ff1-066a7008b61d/blob': '/img/certs/14cfab8671.webp',
  'https://images.credly.com/images/29a6f7a3-2cf6-426c-969d-e432b44532e0/IC3_Digital_Literacy_Levels_1.png': '/img/certs/e61599814f.webp',
  'https://images.credly.com/images/3c4602d8-832e-4a24-b42d-00359ce746f7/ITS-Badges_Python_1200px.png': '/img/certs/95a782bdd7.webp',
  'https://images.credly.com/images/20082fc1-94af-4773-9df0-28856b566748/image.png': '/img/certs/d26301419f.webp',
  'https://images.credly.com/images/453a3ef3-b400-4840-91b1-2f1f5157e015/blob': '/img/certs/f1cddea456.webp',
  'https://images.credly.com/images/7ca06297-1543-4ed2-b9fc-7f0af8635700/blob': '/img/certs/abf3ff261f.webp',
  'https://images.credly.com/images/eb17d3c5-12f5-4be9-87b5-a6ccff62a22b/blob': '/img/certs/56568f8adb.webp',
  'https://images.credly.com/images/22a0ece5-ff05-4594-8320-25e55e9ae203/image.png': '/img/certs/f6d6902a21.webp',
  'https://images.credly.com/images/0dc7965b-8507-4312-9c12-1add6c50fa49/blob': '/img/certs/4f3eac4ddf.webp',
  'https://images.credly.com/images/a30952f3-f354-4233-b02a-690ffe95d190/blob': '/img/certs/b5182e0dca.webp',
  'https://images.credly.com/images/a27867b1-d64f-4890-b577-89f162015407/blob': '/img/certs/5375468578.webp',
  'https://images.credly.com/images/a06a4e98-21bf-49ab-ad70-c61641f26fc8/blob': '/img/certs/6cf0b2a624.webp',
};

export const issuerLogo: Record<string, string> = {
  trendai: '/img/certs/issuer-trendai.svg',
  tryhackme: '/img/certs/issuer-tryhackme.svg',
  'google / santander': '/img/certs/issuer-google.svg',
  linkedin: '/img/certs/issuer-linkedin.svg',
  fortinet: '/img/certs/issuer-fortinet.svg',
  cisco: '/img/certs/issuer-cisco.svg',
};

const INITIALS: Record<string, string> = {
  'cambridge english': 'CE',
  'federació catalana de vela': 'FCV',
  certiport: 'CP',
};

/** Logo local de una certificación, o null si hay que pintar iniciales. */
export function certLogo(c: { logo_url?: string; issuer?: string }): string | null {
  if (c.logo_url && badgeByUrl[c.logo_url]) return badgeByUrl[c.logo_url];
  return issuerLogo[(c.issuer || '').trim().toLowerCase()] ?? null;
}

export function issuerInitials(issuer: string | undefined): string {
  const key = (issuer || '').trim().toLowerCase();
  if (INITIALS[key]) return INITIALS[key];
  const words = (issuer || '').match(/[\p{L}\p{N}]+/gu) || [];
  if (!words.length) return '·';
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
}
