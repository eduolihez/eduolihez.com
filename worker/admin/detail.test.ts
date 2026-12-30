// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { WEB_SLUG } from '../db';
import { makeTestDb } from '../test-db';
import { detail } from './detail';

const NOW = '2026-12-20T21:00:00Z'; // 22:00 en Madrid
const deps = { now: () => new Date(NOW) };
const at = (iso: string) => Date.parse(iso) / 1000;
const DAY = 86400;

let db: ReturnType<typeof makeTestDb>;
beforeEach(() => {
  db = makeTestDb();
});

const addApp = (slug: string, { created = '2026-01-01T12:00:00Z', key = true, origins = '[]', name = slug.toUpperCase() } = {}) =>
  Number(
    db.raw
      .prepare('INSERT INTO apps (slug, display_name, key_hash, allowed_origins, key_rotated_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(slug, name, key ? 'h'.repeat(64) : null, origins, key ? at('2026-12-01T12:00:00Z') : null, at(created)).lastInsertRowid,
  );
const addEvent = (app: number, sec: number, type = 'uso', payload = '{}') =>
  db.raw.prepare('INSERT INTO app_events (app_id, event_id, type, payload, created_at) VALUES (?, ?, ?, ?, ?)').run(app, crypto.randomUUID(), type, payload, sec);

const res = (slug: string, query = '') => detail(db, slug, deps as never, new URL(`https://x.test/admin/app/${slug}${query}`), null, 'admin@example.com');
const html = async (slug: string, query = '') => (await res(slug, query)).text();
const main = (h: string) => /<main[\s\S]*<\/main>/.exec(h)![0];
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sub = (h: string) => text(/<p class="sub">([\s\S]*?)<\/p>/.exec(h)?.[1] ?? '');
const tabs = (h: string) => /<nav class="tabs"[\s\S]*?<\/nav>/.exec(h)![0];
const current = (h: string) => text(/<a [^>]*aria-current="page"[^>]*>[^<]*<\/a>/.exec(tabs(h))![0]);
const rowsOf = (h: string) => h.match(/<li class="ev">[\s\S]*?<\/li>/g) ?? [];

describe('ficha de app: cabecera', () => {
  it('activa: cuando fue el ultimo evento, en las tres pestañas', async () => {
    addEvent(addApp('bot'), at('2026-12-20T19:37:00Z'));
    for (const q of ['', '?ver=eventos', '?ver=ajustes']) expect(sub(await html('bot', q))).toBe('Activa. Último evento hoy a las 20:37');
  });
  it('callada: la fecha del ultimo evento, con el año si queda lejos', async () => {
    addEvent(addApp('bot'), at('2026-12-01T11:05:00Z'));
    expect(sub(await html('bot'))).toBe('Callada. Último evento el 1 de diciembre a las 12:05');
    addEvent(addApp('viejo', { created: '2024-01-01T12:00:00Z' }), at('2025-06-03T11:05:00Z'));
    expect(sub(await html('viejo'))).toBe('Callada. Último evento el 3 de junio de 2025');
  });
  it('sin estrenar: el dia en que se creo', async () => {
    addApp('nueva', { created: '2026-12-18T12:00:00Z' });
    expect(sub(await html('nueva'))).toBe('Sin estrenar. Creada el 18 de diciembre, ningún evento todavía');
  });
  it('sin clave: lo dice en la cabecera', async () => {
    addApp('muda', { created: '2026-12-18T12:00:00Z', key: false });
    expect(sub(await html('muda'))).toBe('Sin estrenar. Creada el 18 de diciembre, ningún evento todavía. Sin clave: todavía no puede enviar eventos');
  });
  it('la web no lleva estado', async () => {
    const r = await res(WEB_SLUG);
    expect(r.status).toBe(200);
    expect(await r.text()).not.toMatch(/<p class="sub">[^<]*(Activa|Callada|Sin estrenar|Sin clave)/);
  });
  it('una app que no existe es 404 en las tres pestañas', async () => {
    for (const q of ['', '?ver=eventos', '?ver=ajustes']) expect((await res('nada', q)).status).toBe(404);
  });
});

describe('ficha de app: pestañas', () => {
  it('origenes: la ayuda va asociada al campo', async () => {
    addApp('bot');
    const h = await html('bot', '?ver=ajustes');
    const id = /<textarea name="origins"[^>]* aria-describedby="([^"]+)"/.exec(h)?.[1];
    expect(id).toBeTruthy();
    expect(h.split(`id="${id}"`)).toHaveLength(2);
    expect(h).toContain(`<span class="hint" id="${id}">Vacío: solo clientes sin navegador`);
  });
  it('cada pestaña pinta lo suyo y no lo de las otras', async () => {
    addEvent(addApp('bot'), at(NOW) - 60);
    const actividad = main(await html('bot'));
    const eventos = main(await html('bot', '?ver=eventos'));
    const ajustes = main(await html('bot', '?ver=ajustes'));
    expect([actividad, eventos, ajustes].map(current)).toEqual(['Actividad', 'Eventos', 'Clave y ajustes']);
    expect([actividad, eventos, ajustes].map((h) => h.includes('class="figs"'))).toEqual([true, false, false]);
    expect([actividad, eventos, ajustes].map((h) => h.includes('name="tipo"'))).toEqual([false, true, false]);
    for (const path of ['/key', '/origins', '/delete'])
      expect([actividad, eventos, ajustes].map((h) => h.includes(`action="/admin/app/bot${path}"`))).toEqual([false, false, true]);
    for (const h of [actividad, eventos, ajustes])
      expect([...tabs(h).matchAll(/href="([^"]*)"/g)].map((m) => m[1])).toEqual(['/admin/app/bot', '/admin/app/bot?ver=eventos', '/admin/app/bot?ver=ajustes']);
  });
  it('un enlace antiguo con filtros y sin ver abre Eventos ya filtrado', async () => {
    const id = addApp('bot');
    addEvent(id, at(NOW) - 60, 'open');
    addEvent(id, at(NOW) - 90, 'close');
    const h = main(await html('bot', '?tipo=open'));
    expect(current(h)).toBe('Eventos');
    expect(rowsOf(h)).toHaveLength(1);
    expect(rowsOf(h)[0]).toContain('open');
  });
  it('la web solo tiene Actividad y Eventos, sin formularios de escritura', async () => {
    const r = await res(WEB_SLUG, '?ver=ajustes');
    expect(r.status).toBe(200);
    const h = main(await r.text());
    expect(current(h)).toBe('Actividad');
    expect(tabs(h).match(/<a /g)).toHaveLength(2);
    expect(h).not.toContain('method="post"');
  });
});

describe('ficha de app: Actividad', () => {
  it('tres cifras, comparadas solo en 7 y 30 dias', async () => {
    const id = addApp('bot');
    const t = at(NOW);
    addEvent(id, t - 60);
    addEvent(id, t - 2 * DAY);
    addEvent(id, t - 8 * DAY);
    for (const d of [40, 41]) addEvent(id, t - d * DAY);
    const figs = text(/<dl class="figs">[\s\S]*?<\/dl>/.exec(await html('bot'))![0]);
    expect(figs).toContain('Últimas 24 horas 1 7 días 2 100 % más');
    expect(figs).toContain('30 días 3 50 % más');
  });
  it('cinco ultimos eventos, enlace al resto y destino del marcador #eventos', async () => {
    const id = addApp('bot');
    for (let i = 0; i < 7; i++) addEvent(id, at('2026-12-20T19:37:00Z') - i * 60, `t${i}`);
    const h = main(await html('bot'));
    expect(rowsOf(h)).toHaveLength(5);
    expect(text(rowsOf(h)[0]!)).toBe('hoy 20:37 t0 {}');
    expect(h).toContain('id="eventos"');
    expect(h).toContain('<a href="/admin/app/bot?ver=eventos">Ver todos los eventos</a>');
    expect(text(/<figure[\s\S]*?<\/figure>/.exec(h)![0])).toContain('Máximo 7, el 20 dic');
  });
  it('sin eventos lo dice, sin maximo ni enlace al resto', async () => {
    addApp('nueva');
    const h = main(await html('nueva'));
    expect(h).toContain('Esta app todavía no ha enviado eventos.');
    expect(h).not.toContain('Máximo');
    expect(h).not.toContain('Ver todos los eventos');
  });
});

describe('ficha de app: Eventos', () => {
  it('el desplegable lleva cada tipo con su recuento y conserva el filtrado aunque ya no exista', async () => {
    const id = addApp('bot');
    addEvent(id, at(NOW) - 60, 'open');
    addEvent(id, at(NOW) - 90, 'open');
    addEvent(id, at(NOW) - 99, 'close');
    const h = main(await html('bot', '?tipo=open'));
    expect(h).toContain('<option value="">Todos</option>');
    expect(h).toContain('<option value="open" selected>open (2)</option>');
    expect(h).toContain('<option value="close">close (1)</option>');
    expect(h).toContain('<input type="hidden" name="ver" value="eventos">');
    expect(main(await html('bot', '?tipo=raro'))).toContain('<option value="raro" selected>raro (0)</option>');
  });
  it('una pagina fuera de rango lleva a la ultima, en la misma pestaña', async () => {
    const id = addApp('bot');
    for (let i = 0; i < 30; i++) addEvent(id, at(NOW) - i * 60);
    const r = await res('bot', '?pagina=999');
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/admin/app/bot?ver=eventos&pagina=2');
  });
  it('los datos del evento salen escapados en Actividad y en Eventos', async () => {
    addEvent(addApp('bot'), at(NOW) - 60, 'uso', '{"n":"<script>alert(1)</script>"}');
    for (const q of ['', '?ver=eventos']) {
      const h = main(await html('bot', q));
      expect(h).not.toContain('<script>');
      expect(h).toContain('&lt;script&gt;');
    }
  });
});

describe('ficha de app: Clave y ajustes', () => {
  it('avisa de cuantos eventos se borran', async () => {
    const id = addApp('bot');
    addEvent(id, at(NOW) - 60);
    addEvent(id, at(NOW) - 90);
    expect(text(main(await html('bot', '?ver=ajustes')))).toContain('Se borran también sus 2 eventos y no se puede deshacer. Escribe «bot» para confirmarlo.');
    addApp('nueva');
    expect(text(main(await html('nueva', '?ver=ajustes')))).toContain('No se puede deshacer. Escribe «nueva» para confirmarlo.');
  });
  it('la clave se genera o se regenera, y solo avisa de la actual si la hay', async () => {
    addApp('bot');
    addApp('muda', { key: false });
    const con = text(main(await html('bot', '?ver=ajustes')));
    const sin = text(main(await html('muda', '?ver=ajustes')));
    expect(con).toContain('Regenerar clave La clave actual deja de funcionar al momento.');
    expect(sin).toContain('Generar clave');
    expect(sin).not.toContain('La clave actual');
    expect(await html('bot', '?ver=ajustes')).toContain('<button class="button-ghost">Regenerar clave</button>');
    expect(await html('muda', '?ver=ajustes')).toContain('<button>Generar clave</button>');
  });
  it('unos origenes guardados que no se entienden no rompen la pestaña', async () => {
    addApp('rota', { origins: '{mal' });
    expect((await res('rota', '?ver=ajustes')).status).toBe(200);
  });
});
