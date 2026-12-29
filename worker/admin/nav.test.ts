// @vitest-environment node
// @ts-expect-error jsdom no trae tipos y no se añade @types/jsdom solo para esto
import { JSDOM } from 'jsdom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTestDb } from '../test-db';
import { page, withApps } from './layout';
import { navApps, type NavApp } from './queries';

const NOW = 1_800_000_000;
const DAY = 86400;
let db: ReturnType<typeof makeTestDb>;

const addApp = (slug: string, name: string, lastAt?: number) => {
  db.raw.prepare('INSERT INTO apps (slug, display_name) VALUES (?, ?)').run(slug, name);
  if (lastAt === undefined) return;
  db.raw.prepare("INSERT INTO app_events (app_id, event_id, type, created_at) SELECT id, ?, 'x', ? FROM apps WHERE slug = ?").run(slug, lastAt, slug);
};
const doc = (html: string) => new JSDOM(html).window.document;
const render = async (apps: () => Promise<NavApp[]>, path = '/admin', active: 'hoy' | 'proyectos' = 'hoy') =>
  (await withApps(page('T', '<h1>T</h1>', { active, email: 'e@x.y' }), apps, path)).text();

beforeEach(() => {
  db = makeTestDb();
});

describe('navApps', () => {
  it('sin apps propias: lista vacia (la web no cuenta)', async () => {
    expect(await navApps(db, NOW)).toEqual([]);
  });
  it('estado por el ultimo evento, ordenadas por nombre', async () => {
    addApp('c-new', 'Gamma');
    addApp('a-ok', 'alfa', NOW - 7 * DAY);
    addApp('b-quiet', 'Beta', NOW - 7 * DAY - 1);
    expect(await navApps(db, NOW)).toEqual([
      { slug: 'a-ok', name: 'alfa', state: 'ok' },
      { slug: 'b-quiet', name: 'Beta', state: 'quiet' },
      { slug: 'c-new', name: 'Gamma', state: 'new' },
    ]);
  });
});

describe('menu', () => {
  it('lateral y barra movil con sus destinos, sin JS', async () => {
    const d = doc(await render(async () => []));
    const hrefs = (sel: string) => [...d.querySelectorAll(sel)].map((a) => a.getAttribute('href'));
    expect(hrefs('.side nav a')).toEqual(['/admin', '/admin/mensajes', '/admin/web', '/admin/apps', '/admin/ajustes']);
    expect(hrefs('nav.bot a')).toEqual(['/admin', '/admin/mensajes', '/admin/web', '/admin/apps', '/admin/ajustes']);
    expect(d.querySelector('nav.bot a[href="/admin/web"]')!.textContent).toBe('Web');
    expect(d.querySelector('.mtop')).toBeNull();
  });
  it('una entrada por app, con su estado en texto y el nombre escapado', async () => {
    const html = await render(async () => [{ slug: 'x', name: '<b>X</b>', state: 'quiet' }]);
    const a = doc(html).querySelector('.side a[href="/admin/app/x"]')!;
    expect(a.textContent).toBe('<b>X</b>, callada');
    expect(a.querySelector('.dot.w')).not.toBeNull();
    expect(html).not.toContain('<b>X</b>');
    expect(html).not.toContain('<!--apps-->');
  });
  it('un nombre con patrones de replace o con el marcador sale literal', async () => {
    const name = "$& $' $$ <!--apps-->";
    const d = doc(await render(async () => [{ slug: 'x', name, state: 'ok' }]));
    const links = d.querySelectorAll('.side a[href="/admin/app/x"]');
    expect(links).toHaveLength(1);
    expect(links[0].textContent).toBe(`${name}, activa`);
  });
  it('en la ficha de una app se marca su entrada y Apps queda como padre', async () => {
    const d = doc(await render(async () => [{ slug: 'x', name: 'X', state: 'ok' }], '/admin/app/x', 'proyectos'));
    expect(d.querySelector('.side a[href="/admin/app/x"]')!.getAttribute('aria-current')).toBe('page');
    for (const nav of ['.side', '.bot']) expect(d.querySelector(`${nav} a[href="/admin/apps"]`)!.getAttribute('aria-current'), nav).toBe('true');
  });
  it('si la consulta falla, la pagina sale sin apps', async () => {
    const html = await render(async () => {
      throw new Error('D1');
    });
    expect(doc(html).querySelector('.side a[href^="/admin/app/"]')).toBeNull();
    expect(html).toContain('<h1>T</h1>');
    expect(doc(html).querySelector('#cmd-list a[href^="/admin/app/"]')).toBeNull();
    expect(html).not.toContain('<!--');
  });
  it('las apps van tambien en la paleta, con una sola consulta y el nombre literal', async () => {
    const name = '<b>x</b> $& $1 <!--apps-->';
    const load = vi.fn(async () => [{ slug: 'x', name, state: 'ok' as const }]);
    const html = await render(load);
    expect(load).toHaveBeenCalledTimes(1);
    expect(doc(html).querySelector('#cmd-list a[href="/admin/app/x"]')!.textContent).toBe(name);
    expect(doc(html).querySelector('.side a[href="/admin/app/x"] .dot + span')!.textContent).toBe(name);
    expect(html).not.toContain('<b>x</b>');
  });
  it('lo que no es HTML del panel no consulta nada', async () => {
    const load = vi.fn(async () => []);
    const csv = new Response('a,b', { headers: { 'Content-Type': 'text/csv' } });
    expect(await withApps(csv, load, '/admin')).toBe(csv);
    const redirect = new Response(null, { status: 303 });
    expect(await withApps(redirect, load, '/admin')).toBe(redirect);
    expect(load).not.toHaveBeenCalled();
  });
});
