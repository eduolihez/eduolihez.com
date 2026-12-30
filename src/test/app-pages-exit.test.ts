// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import AppPage from '../components/AppPage.astro';
import { apps } from '../data/apps';

const unpublished = apps.find((a) => a.id === 'nowait')!;
const published = apps.find((a) => a.links.chromeWebStore || a.links.firefoxAddons)!;

async function render(app: (typeof apps)[number], lang: 'es' | 'en' | 'ca') {
  const container = await AstroContainer.create();
  return container.renderToString(AppPage, { props: { app, lang, backHref: '/projects/', backLabel: 'Volver' } });
}

describe('AppPage: salida cuando la app no está en ninguna tienda', () => {
  it.each([
    ['es', '/projects/', '/#contacto'],
    ['en', '/en/#proyectos', '/en/#contacto'],
    ['ca', '/ca/#proyectos', '/ca/#contacto'],
  ] as const)('en %s ofrece proyectos y contacto', async (lang, projects, contact) => {
    const html = await render(unpublished, lang);
    expect(html).toContain(`href="${projects}" class="btn-primary"`);
    expect(html).toContain(`href="${contact}" class="btn-ghost"`);
  });

  it('una app publicada solo enseña sus tiendas', async () => {
    const html = await render(published, 'es');
    expect(html).not.toContain('#contacto" class="btn-ghost"');
  });
});
