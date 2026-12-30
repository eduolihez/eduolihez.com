import { describe, it, expect } from 'vitest';
import { GET } from '../../pages/sitemap.xml';
import type { APIContext } from 'astro';

// No mockeamos git log a proposito: igual que llms.txt.test.ts no mockea
// config/experience/skills/faq, aqui el riesgo real es que gitLastMod() deje
// de encontrar el repo o alguno de los paths que le pasa sitemap.xml.ts
// cambie de sitio -- eso solo se nota si la prueba corre contra el git de
// verdad, no contra un mock que siempre "funciona".

describe('GET /sitemap.xml', () => {
  it('responde XML valido con cache publica', async () => {
    const response = await GET({} as APIContext);
    expect(response).toBeInstanceOf(Response);
    expect(response.headers.get('Content-Type')).toContain('application/xml');
    expect(response.headers.get('Cache-Control')).toContain('public');
  });

  it('declara hreflang es/en/ca/x-default en las paginas traducidas', async () => {
    const body = await (await GET({} as APIContext)).text();
    expect(body).toContain('<loc>https://eduolihez.com/</loc>');
    expect(body).toContain('hreflang="es"');
    expect(body).toContain('hreflang="en"');
    expect(body).toContain('hreflang="ca"');
    expect(body).toContain('hreflang="x-default"');
  });

  it('lista las rutas nuevas de casos con hreflang y no las de evidencias', async () => {
    const body = await (await GET({} as APIContext)).text();
    const es = body.indexOf('<loc>https://eduolihez.com/casos/</loc>');
    expect(es).toBeGreaterThan(-1);
    const entry = body.slice(es, es + 600);
    expect(entry).toContain('hreflang="es" href="https://eduolihez.com/casos/"');
    expect(entry).toContain('hreflang="en" href="https://eduolihez.com/en/cases/"');
    expect(entry).toContain('hreflang="ca" href="https://eduolihez.com/ca/casos/"');
    expect(body).toContain('<loc>https://eduolihez.com/en/cases/</loc>');
    expect(body).toContain('<loc>https://eduolihez.com/ca/casos/</loc>');
    expect(body).not.toMatch(/evidencias|\/evidence|evidencies/);
  });

  it('declara los tres indices del blog con hreflang es/en/ca/x-default reciprocos', async () => {
    const body = await (await GET({} as APIContext)).text();
    for (const loc of ['/blog/', '/en/blog/', '/ca/blog/']) {
      const start = body.indexOf(`<loc>https://eduolihez.com${loc}</loc>`);
      expect(start).toBeGreaterThan(-1);
      const blogEntry = body.slice(start, start + 600);
      expect(blogEntry).toContain('hreflang="es" href="https://eduolihez.com/blog/"');
      expect(blogEntry).toContain('hreflang="en" href="https://eduolihez.com/en/blog/"');
      expect(blogEntry).toContain('hreflang="ca" href="https://eduolihez.com/ca/blog/"');
      expect(blogEntry).toContain('hreflang="x-default" href="https://eduolihez.com/blog/"');
    }
  });

  it('no emite priority ni changefreq (deprecados, Google los ignora)', async () => {
    const body = await (await GET({} as APIContext)).text();
    expect(body).not.toContain('<priority>');
    expect(body).not.toContain('<changefreq>');
  });

  it('cada URL lleva un lastmod con formato YYYY-MM-DD', async () => {
    const body = await (await GET({} as APIContext)).text();
    const lastmods = [...body.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
    expect(lastmods.length).toBeGreaterThan(0);
    for (const d of lastmods) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('incluye las paginas de proyecto', async () => {
    const body = await (await GET({} as APIContext)).text();
    expect(body).toContain('<loc>https://eduolihez.com/projects/</loc>');
  });

  it('incluye las paginas de las extensiones con hreflang es/en (sin ca)', async () => {
    const body = await (await GET({} as APIContext)).text();
    expect(body).toContain('<loc>https://eduolihez.com/apps/password-centinel/</loc>');
    expect(body).toContain('<loc>https://eduolihez.com/en/apps/password-centinel/</loc>');
    expect(body).toContain('<loc>https://eduolihez.com/apps/prompt-master/</loc>');
    expect(body).toContain('<loc>https://eduolihez.com/apps/nowait/</loc>');
  });
});

describe('GET /sitemap.xml - politica de privacidad', () => {
  it('declara /privacy/ con hreflang es/en/ca', async () => {
    const body = await (await GET({} as APIContext)).text();
    const start = body.indexOf('<loc>https://eduolihez.com/privacy/</loc>');
    expect(start).toBeGreaterThan(-1);
    const entry = body.slice(start, start + 600);
    expect(entry).toContain('hreflang="en" href="https://eduolihez.com/en/privacy/"');
    expect(entry).toContain('hreflang="ca" href="https://eduolihez.com/ca/privacitat/"');
  });
});
