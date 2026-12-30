// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { makeTestDb } from '../test-db';
import { auditPage } from './audit-page';
import { detail } from './detail';
import { messageDetail, messagesPage } from './inbox-page';
import { certsPage } from './cert-pins-page';
import { appsList, errorPage } from './pages';
import { settings } from './settings-page';
import { today } from './today-page';
import { web } from './web-page';

// Criterios del marco «Informe» en TODAS las pantallas del panel:
// sin estilos/manejadores/scripts en linea (CSP), una sola h1, tablas con caption
// y th scope, barra lateral con las cinco secciones y nada del escritorio antiguo.
const NOW = new Date('2026-12-05T21:50:00Z');
const T = Math.floor(NOW.getTime() / 1000);
const DAY = 86400;

/** Datos falsos y limpios (sin cadenas tipo XSS: el test busca on*= en el HTML). */
export function seed() {
  const db = makeTestDb();
  const apps: [string, string, number][] = [
    ['app-ejemplo', 'App de ejemplo', 1],
    ['extension-demo', 'Extensión demo', 1],
    ['bot-de-pruebas', 'Bot de pruebas', 0],
  ];
  for (const [slug, name, key] of apps)
    db.raw.prepare('INSERT INTO apps (slug, display_name, key_hash, allowed_origins, key_rotated_at) VALUES (?, ?, ?, ?, ?)').run(slug, name, key ? 'h'.repeat(64) : null, '["https://app.example.com"]', key ? T - DAY : null);
  const types = ['open', 'install', 'update', 'error'];
  let n = 0;
  for (let d = 0; d < 30; d++)
    for (let i = 0; i < 3 + ((d * 7) % 5); i++) {
      const type = types[(d + i) % 4];
      const payload = type === 'error' && i === 0 ? JSON.stringify({ msg: 'TypeError de ejemplo', stack: 'at funcionDeEjemplo (app.example.com/bundle.js:120:11)\n'.repeat(12) }) : JSON.stringify({ version: '2.3.1', os: 'windows' });
      db.raw.prepare('INSERT INTO app_events (app_id, event_id, type, payload, created_at) VALUES (2, ?, ?, ?, ?)').run(`e${n++}`, type, payload, T - d * DAY - i * 3600);
    }
  for (let i = 0; i < 6; i++) db.raw.prepare('INSERT INTO app_events (app_id, event_id, type, payload, created_at) VALUES (3, ?, ?, ?, ?)').run(`x${i}`, 'open', '{}', T - i * DAY);
  const msgs: [string, string, string, string, string][] = [
    ['Persona de ejemplo', 'persona@example.com', 'Presupuesto para una web', 'Hola, quería pedir presupuesto para una web sencilla con blog y formulario de contacto.', 'new'],
    ['Otra persona', 'otra@example.com', 'Colaboración en un vídeo', 'Me gustaría proponerte una colaboración para el canal.', 'read'],
    ['Cliente de prueba', 'cliente@example.com', '', 'Mensaje sin asunto de ejemplo.', 'new'],
  ];
  msgs.forEach(([name, email, subject, message, status], i) =>
    db.raw.prepare('INSERT INTO contact_messages (created_at, name, email, subject, message, lang, status, starred) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(T - i * 5000, name, email, subject, message, 'es', status, i === 1 ? 1 : 0),
  );
  const audit: [string, string | null, string][] = [
    ['app.create', 'app-ejemplo', '{"origins":1}'],
    ['app.key_rotate', 'app-ejemplo', ''],
    ['message.read', null, '{"id":2,"status":"read"}'],
    ['app.delete', 'proyecto-viejo', '{"events":120}'],
  ];
  audit.forEach(([action, slug, d], i) => db.raw.prepare('INSERT INTO admin_audit (at, actor, action, app_slug, detail) VALUES (?, ?, ?, ?, ?)').run(T - i * 3600, 'admin@example.com', action, slug, d || null));
  return db;
}

const days = Array.from({ length: 30 }, (_, i) => new Date((T - (29 - i) * DAY) * 1000).toISOString().slice(0, 10));
const GROUPS = days.map((date, i) => ({
  dimensions: { date },
  sum: { requests: 1800 + ((i * 37) % 400), pageViews: 150 + ((i * 53) % 100), countryMap: [{ clientCountryName: 'ES', requests: 1000 }, { clientCountryName: 'US', requests: 300 }], responseStatusMap: [{ edgeResponseStatus: 200, requests: 1600 }, { edgeResponseStatus: 404, requests: 50 }] },
  uniq: { uniques: 60 + (i % 9) },
}));
const fetchFn = (async () => new Response(JSON.stringify({ data: { viewer: { zones: [{ httpRequests1dGroups: GROUPS }] } } }))) as unknown as typeof fetch;
const deps = { fetchFn, now: () => NOW };
const ENV = { CF_API_TOKEN: 't', CF_ZONE_ID: 'z' } as never;
const U = (p: string) => new URL('https://eduolihez.com' + p);

/** Todas las pantallas, con nombre (lo usa tambien el generador de capturas). */
export async function renderAll(): Promise<[string, Response][]> {
  const db = seed();
  const E = 'admin@example.com';
  return [
    ['hoy', await today(db, deps, E, null, 2)],
    ['hoy-sin-d1', await today(null, deps, E)],
    ['web', await web(ENV, deps, E, null, 2)],
    ['web-sin-datos', await web({}, deps, E, null, 2)],
    ['certificaciones', await certsPage(db, ENV, U('/admin/certificaciones'), E, null, 2)],
    ['proyectos', await appsList(db, deps as never, new URLSearchParams(), E, null, 2)],
    ['proyecto', await detail(db, 'app-ejemplo', deps as never, U('/admin/app/app-ejemplo'), null, E, 2)],
    ['proyecto-eventos', await detail(db, 'app-ejemplo', deps as never, U('/admin/app/app-ejemplo?ver=eventos'), null, E, 2)],
    ['proyecto-ajustes', await detail(db, 'app-ejemplo', deps as never, U('/admin/app/app-ejemplo?ver=ajustes'), null, E, 2)],
    ['mensajes', await messagesPage(db, U('/admin/mensajes'), 0, E, null, 2)],
    ['mensaje', await messageDetail(db, U('/admin/mensaje/1'), 1, 0, E, null, 2)],
    ['auditoria', await auditPage(db, U('/admin/auditoria'), E, null, 2)],
    ['ajustes', await settings(db, deps as never, E, null, 2)],
    ['error404', errorPage(404, 'No encontrado', 'App no encontrada. <a href="/admin/apps">Volver a Apps</a>')],
    ['error403', errorPage(403, 'Prohibido', 'Origen no válido.')],
    ['error403-access', errorPage(403, 'Acceso denegado', 'Falta la sesión de Cloudflare Access o no es válida.', true)],
  ];
}

describe('todas las pantallas del panel', async () => {
  const pages = await Promise.all((await renderAll()).map(async ([n, r]) => [n, r.status, await r.text()] as const));
  it.each(pages)('%s: sin style=, on*=, <style> ni <script> en linea', (_n, _s, html) => {
    expect(html).not.toMatch(/\sstyle\s*=/i);
    expect(html).not.toMatch(/\son[a-z]+\s*=/i);
    expect(html).not.toMatch(/<style[\s>]/i);
    for (const m of html.matchAll(/<script([^>]*)>/gi)) expect(m[1]).toMatch(/\ssrc="\/admin\/_\/admin\.js\?v=/);
  });
  it.each(pages)('%s: una sola h1, tablas con caption y th con scope', (_n, _s, html) => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect((html.match(/<table/g) ?? []).length).toBe((html.match(/<table class="stack" role="table"><caption/g) ?? []).length);
    expect(html).not.toMatch(/<th(?![^>]*scope=)[\s>]/);
  });
  it.each(pages)('%s: ninguna pieza del escritorio antiguo (ventanas, barra de tareas, iconos, bandeja)', (_n, _s, html) => {
    expect(html).not.toMatch(/win__|class="win"|taskbar|icons-nav|tb-tray|tb-tasks|class="start/);
  });
  it.each(pages.filter(([n]) => n !== 'error403-access'))('%s: lateral y barra movil con las mismas secciones', (_n, _s, html) => {
    expect(html.match(/<nav( class="[a-z]+")? aria-label="Principal">/g)).toHaveLength(2);
    for (const l of ['Hoy', 'Mensajes', 'Web', 'Apps', 'Ajustes']) expect(html).toContain(`<span>${l}</span>`);
    for (const nav of ['side', 'bot']) {
      const menu = html.slice(html.indexOf(`class="${nav}"`)).split('</nav>')[0];
      for (const p of ['', '/mensajes', '/web', '/apps', '/ajustes']) expect(menu, nav).toContain(`href="/admin${p}"`);
    }
    expect(html).toMatch(/<main id="main" class="main">(<header class="pagehead">|<div class="panel"><div class="dlg">)/);
  });
  it('403 de Access: sin barra lateral y sin JS, con el codigo en grande', () => {
    const html = pages.find(([n]) => n === 'error403-access')![2];
    expect(html).not.toContain('class="side"');
    expect(html).not.toContain('<script');
    expect(html).toContain('<p class="dlg__code">403</p><h1>Acceso denegado</h1>');
    expect(html).toContain('<a href="/admin">Volver a entrar</a>');
  });
  it('error dentro del panel: caja con barra lateral y sin enlace «Volver a entrar»', () => {
    const html = pages.find(([n]) => n === 'error404')![2];
    expect(html).toContain('class="side"');
    expect(html).toContain('<div class="panel"><div class="dlg">');
    expect(html).not.toContain('Volver a entrar');
  });
  it('contador de nuevos en la barra', () => {
    const html = pages.find(([n]) => n === 'hoy')![2];
    expect(html).toContain('<span>Mensajes</span> <span class="count">2<span class="sr-only"> nuevos</span></span></a>');
  });
  it('Web: trafico y certificaciones comparten titulo y pestañas, con la suya marcada', () => {
    for (const [n, href] of [['web', '/admin/web'], ['web-sin-datos', '/admin/web'], ['certificaciones', '/admin/certificaciones']]) {
      const html = pages.find(([x]) => x === n)![2];
      expect(html, n).toContain('<h1>Web</h1>');
      const tabs = html.slice(html.indexOf('<nav class="tabs"')).split('</nav>')[0];
      expect(tabs.match(/aria-current="page"/g), n).toHaveLength(1);
      expect(tabs, n).toContain(`href="${href}" aria-current="page"`);
    }
  });
  it('ninguna pantalla lleva pie de estado', () => {
    for (const [n, , html] of pages) expect(html, n).not.toContain('class="foot"');
  });
  it('ficha: cada pestaña con lo suyo', () => {
    const of = (n: string) => pages.find(([x]) => x === n)![2];
    expect(of('proyecto')).toContain('id="eventos"');
    expect(of('proyecto')).not.toContain('class="filters"');
    expect(of('proyecto')).not.toContain('danger-zone');
    expect(of('proyecto-eventos')).toContain('class="filters"');
    expect(of('proyecto-eventos')).not.toContain('danger-zone');
    expect(of('proyecto-ajustes')).toContain('danger-zone');
    expect(of('proyecto-ajustes')).not.toContain('class="filters"');
  });
  it('apps: el formulario de alta es una seccion con ancla #nuevo', () => {
    const html = pages.find(([n]) => n === 'proyectos')![2];
    expect(html).toContain('<section id="nuevo" aria-labelledby="nuevo-t"><h2 id="nuevo-t">Nueva app</h2>');
    expect(html).toContain('placeholder="mi-app"');
    expect(html).not.toMatch(/mi-?\s?proyecto/i);
  });
  it('sin mensajes nuevos la barra no pinta contador', async () => {
    const html = await today(seed(), deps, 'e', null, 0).then((r) => r.text());
    expect(html).not.toContain('class="count"');
    expect(html).toContain('<span>Mensajes</span></a>');
  });
});
