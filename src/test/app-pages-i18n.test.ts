// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import AppPage from '../components/AppPage.astro';
import ProjectLanding from '../components/ProjectLanding.astro';
import { apps } from '../data/apps';

const app = apps[0];

async function render(component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return container.renderToString(component, { props });
}

describe('AppPage y ProjectLanding: copy propio en catalan', () => {
  it('AppPage en ca no cae al castellano', async () => {
    const html = await render(AppPage, { app, lang: 'ca', backHref: '/ca/', backLabel: 'Torna' });
    expect(html).toContain('Com funciona');
    expect(html).not.toContain('Cómo funciona');
    expect(html).not.toContain('Icono de');
  });

  it('AppPage en es y en conserva su copy', async () => {
    expect(await render(AppPage, { app, lang: 'es', backHref: '/', backLabel: 'Volver' })).toContain('Cómo funciona');
    expect(await render(AppPage, { app, lang: 'en', backHref: '/en/', backLabel: 'Back' })).toContain('How it works');
  });

  it('ProjectLanding en ca no cae al castellano', async () => {
    const html = await render(ProjectLanding, { app, lang: 'ca', moreHref: '/ca/', moreLabel: 'Més' });
    expect(html).toContain('Primers passos');
    expect(html).not.toContain('Primeros pasos');
    expect(html).toContain('Et resulta útil?');
    expect(html).not.toContain('¿Te está');
    expect(html).toContain('alt="Icona de ');
    expect(html).not.toContain('Icono de');
  });
});
