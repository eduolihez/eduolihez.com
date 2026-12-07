import { describe, expect, it } from 'vitest';
import { badgeByUrl, certLogo, issuerInitials } from './cert-logos';

describe('certLogo', () => {
  it('prefers the self-hosted Credly badge when the cert has one', () => {
    const [url, local] = Object.entries(badgeByUrl)[0];
    expect(certLogo({ logo_url: url, issuer: 'Fortinet' })).toBe(local);
    expect(local).toMatch(/^\/img\/certs\/[0-9a-f]{10}\.webp$/);
  });

  it('falls back to the issuer mark (LinkedIn, Google / Santander, TrendAI)', () => {
    expect(certLogo({ issuer: 'LinkedIn' })).toBe('/img/certs/issuer-linkedin.svg');
    expect(certLogo({ issuer: ' Google / Santander ' })).toBe('/img/certs/issuer-google.svg');
    expect(certLogo({ issuer: 'TrendAI', logo_url: 'https://example.com/unknown.png' })).toBe(
      '/img/certs/issuer-trendai.svg',
    );
  });

  it('returns null when there is neither badge nor issuer mark', () => {
    expect(certLogo({ issuer: 'Cambridge English' })).toBeNull();
    expect(certLogo({})).toBeNull();
  });
});

describe('issuerInitials', () => {
  it('uses the curated initials and derives the rest', () => {
    expect(issuerInitials('Cambridge English')).toBe('CE');
    expect(issuerInitials('Federació Catalana de Vela')).toBe('FCV');
    expect(issuerInitials('Acme')).toBe('AC');
    expect(issuerInitials('Open Academy')).toBe('OA');
    expect(issuerInitials(undefined)).toBe('·');
  });
});
