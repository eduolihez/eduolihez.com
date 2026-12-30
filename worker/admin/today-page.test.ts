// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { D1Like } from '../db';
import { makeTestDb } from '../test-db';
import { today } from './today-page';

const at = (iso: string) => Date.parse(iso) / 1000;
const NOW = new Date('2026-12-28T12:00:00Z');
const T = NOW.getTime() / 1000;
const DAY = 86400;
const E = 'admin@example.com';
let db: ReturnType<typeof makeTestDb>;
beforeEach(() => void (db = makeTestDb()));

const addApp = (slug: string, name: string, created = '2026-01-01T00:00:00Z') =>
  Number(db.raw.prepare('INSERT INTO apps (slug, display_name, created_at) VALUES (?, ?, ?)').run(slug, name, at(created)).lastInsertRowid);
const addEvents = (app: number, sec: number, n = 1, type = 'uso') => {
  for (let i = 0; i < n; i++) db.raw.prepare('INSERT INTO app_events (app_id, event_id, type, created_at) VALUES (?, ?, ?, ?)').run(app, crypto.randomUUID(), type, sec);
};
const addMessage = (name: string, subject: string, sec: number, status = 'new') =>
  db.raw.prepare('INSERT INTO contact_messages (created_at, name, email, subject, message, status) VALUES (?, ?, ?, ?, ?, ?)').run(sec, name, 'x@example.com', subject, 'Hola', status);
const addPurge = (sec: number, fallos?: string | null) =>
  db.raw
    .prepare("INSERT INTO admin_audit (at, actor, action, detail) VALUES (?, 'sistema', ?, ?)")
    .run(sec, fallos === undefined ? 'cron.ok' : 'cron.fail', fallos ? JSON.stringify({ fallos }) : null);
/** D1 que falla en las consultas cuyo SQL casa con `re`. */
const failing = (re: RegExp, msg = 'D1_ERROR: secreto-interno'): D1Like =>
  ({ prepare: (sql: string) => { if (re.test(sql)) throw new Error(msg); return db.prepare(sql); } }) as unknown as D1Like;

const html = async (inbox: number | null = 0, d: D1Like | null = db) => (await today(d, { now: () => NOW }, E, null, inbox)).text();
const block = (h: string, id: string) => h.match(new RegExp(`<section aria-labelledby="${id}">.*?</section>`, 's'))?.[0] ?? '';
const pend = async (inbox?: number | null, d?: D1Like | null) => block(await html(inbox, d), 'pe-t');
const estado = async (inbox?: number | null, d?: D1Like | null) => block(await html(inbox, d), 'es-t');

describe('Hoy: cabecera', () => {
  it('titulo Hoy y la fecha de Madrid', async () => {
    const h = await html();
    expect(h).toContain('<h1>Hoy</h1>');
    expect(h).toContain('Lunes, 28 de diciembre');
  });
  it('nunca llama a Cloudflare', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    await html();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('Hoy: Pendiente', () => {
  it('mensajes sin leer, con el ultimo remitente y asunto', async () => {
    addMessage('Marta Soler', 'Charla <para> el instituto', T - 60);
    addMessage('Otra', 'Antiguo', T - 600);
    addMessage('Leida', 'Ya leido', T, 'read');
    const p = await pend(2);
    expect(p).toContain('href="/admin/mensajes?estado=new"');
    expect(p).toContain('2 mensajes sin leer');
    expect(p).toContain('El último, de Marta Soler: Charla &lt;para&gt; el instituto');
  });
  it('un solo mensaje y sin asunto', async () => {
    addMessage('Ana', '', T);
    const p = await pend(1);
    expect(p).toContain('1 mensaje sin leer');
    expect(p).toContain('De Ana, sin asunto');
  });
  it.each([[6, false], [8, true], [31, true]])('app con el ultimo evento hace %i dias', async (d, quiet) => {
    addEvents(addApp('notas', 'Notas'), T - d * DAY);
    const p = await pend();
    expect(p.includes(`Notas lleva ${d} días sin enviar nada`)).toBe(quiet);
    expect(p.includes('href="/admin/app/notas"')).toBe(quiet);
    expect(p.includes('Nada pendiente')).toBe(!quiet);
  });
  it.each([[90, 'Antes enviaba unos 3 eventos al día'], [30, 'Antes enviaba alrededor de un evento al día'], [2, 'Antes enviaba menos de un evento al día']])('media con %i eventos en 30 dias', async (n, text) => {
    const app = addApp('notas', 'Notas');
    for (let i = 0; i < n; i++) addEvents(app, T - 9 * DAY - Math.floor((i * 29.5 * DAY) / (n - 1)));
    expect(await pend()).toContain(text);
  });
  it('app sin estrenar: no es pendiente y el texto no dice que todas envien', async () => {
    addApp('pelis', 'Pelis');
    const p = await pend();
    expect(p).not.toContain('Pelis');
    expect(p).toContain('Nada pendiente. No hay mensajes sin leer y ninguna app está callada.');
  });
  it('todas las apps activas: lo dice', async () => {
    addEvents(addApp('bot', 'Bot'), T);
    expect(await pend()).toContain('Nada pendiente. No hay mensajes sin leer y todas las apps envían datos.');
  });
  it('si no se sabe cuantos mensajes hay, no dice «Nada pendiente»', async () => {
    const p = await pend(null);
    expect(p).not.toContain('Nada pendiente');
    expect(p).toContain('No se han podido leer los mensajes');
  });
  it('si falla el detalle del ultimo mensaje, queda el recuento', async () => {
    const p = await pend(3, failing(/FROM contact_messages/));
    expect(p).toContain('3 mensajes sin leer');
    expect(p).not.toContain('secreto-interno');
  });
  it('la limpieza al dia no es algo pendiente', async () => {
    addPurge(at('2026-12-28T03:17:00Z'));
    expect(await pend()).toContain('Nada pendiente. No hay mensajes sin leer.');
  });
  it('la limpieza de hoy con fallos: dice cual y enlaza a esas filas', async () => {
    addPurge(at('2026-12-28T03:17:00Z'), 'mensajes, auditoria');
    const p = await pend();
    expect(p).toContain('<a class="row todo" href="/admin/auditoria?accion=cron.fail"><b>La limpieza diaria ha fallado</b>');
    expect(p).toContain('<p>Hoy a las 04:17 no se pudo limpiar: mensajes, auditoría</p>');
    expect(p).not.toContain('Nada pendiente');
  });
  it('la limpieza retrasada: dice cuando fue la ultima y enlaza a las que fueron bien', async () => {
    addPurge(at('2026-12-26T03:17:00Z'));
    const p = await pend();
    expect(p).toContain('<a class="row todo" href="/admin/auditoria?accion=cron.ok"><b>La limpieza diaria va con retraso</b>');
    expect(p).toContain('<p>Última pasada el 26 de diciembre a las 04:17</p>');
    expect(p).not.toContain('Nada pendiente');
  });
  it('orden: mensajes, limpieza y apps calladas', async () => {
    addMessage('Ana', 'Hola', T);
    addPurge(at('2026-12-26T03:17:00Z'));
    addEvents(addApp('tres', 'Tres'), at('2026-12-18T10:00:00Z'));
    const p = await pend(1);
    const pos = ['mensaje sin leer', 'limpieza diaria', 'Tres lleva'].map((x) => p.indexOf(x));
    expect(pos.every((n) => n > 0)).toBe(true);
    expect(pos).toEqual([...pos].sort((a, b) => a - b));
  });
  it('si no se puede leer la limpieza, no dice «Nada pendiente»', async () => {
    const p = await pend(0, failing(/FROM admin_audit/));
    expect(p).toContain('No se ha podido leer la limpieza diaria');
    expect(p).not.toContain('Nada pendiente');
    expect(p).not.toContain('secreto-interno');
  });
  it('si fallan las apps, salen los mensajes y un aviso', async () => {
    addMessage('Ana', 'Hola', T);
    const h = await html(1, failing(/FROM apps/));
    expect(block(h, 'pe-t')).toContain('1 mensaje sin leer');
    expect(block(h, 'pe-t')).toContain('No se han podido leer las apps');
    expect(block(h, 'es-t')).toContain('Formulario');
    expect(h).not.toContain('secreto-interno');
  });
});

describe('Hoy: Estado', () => {
  it('formulario: recuento de la tabla y envios fallidos', async () => {
    for (let i = 0; i < 3; i++) addMessage('A', 'b', T - i);
    addEvents(1, T - 60, 1, 'contact_failed');
    addEvents(1, T, 1, 'contact_sent');
    const s = await estado();
    expect(s).toContain('3 mensajes en 30 días, 1 envío fallido');
    expect(s).toContain('Funciona');
  });
  it('formulario: un mensaje antiguo no tapa los fallos recientes', async () => {
    addMessage('A', 'b', T - 29 * DAY);
    addEvents(1, T - 29 * DAY, 1, 'contact_sent');
    addEvents(1, T - 3600, 20, 'contact_failed');
    const s = await estado();
    expect(s).toContain('1 mensaje en 30 días, 20 envíos fallidos');
    expect(s).toContain('Con fallos');
  });
  it('formulario: con los mensajes borrados, un fallo ya superado no es un aviso', async () => {
    addEvents(1, T - 2 * DAY, 1, 'contact_failed');
    addEvents(1, T - DAY, 1, 'contact_sent');
    const s = await estado();
    expect(s).toContain('0 mensajes en 30 días, 1 envío fallido');
    expect(s).toContain('Funciona');
  });
  it('formulario: solo fallos y ningun mensaje es un aviso', async () => {
    addEvents(1, T, 2, 'contact_failed');
    const s = await estado();
    expect(s).toContain('0 mensajes en 30 días, 2 envíos fallidos');
    expect(s).toContain('Con fallos');
    expect(s).not.toContain('Funciona');
  });
  it('sin la tabla de mensajes cuenta los eventos', async () => {
    db.raw.exec('DROP TABLE contact_messages');
    addEvents(1, T, 4, 'contact_sent');
    expect(await estado(null)).toContain('4 mensajes en 30 días');
  });
  it('formulario con D1 en error: aviso y las apps siguen', async () => {
    addEvents(addApp('bot', 'Bot'), T, 2);
    const s = await estado(0, failing(/LIKE 'contact%'/));
    expect(s).toContain('No se ha podido leer el estado del formulario');
    expect(s).toContain('2 eventos en 24 horas');
  });
  it('limpieza de hoy: al dia, entre el formulario y las apps', async () => {
    addEvents(addApp('bot', 'Bot'), T);
    addPurge(at('2026-12-28T03:17:00Z'));
    const s = await estado();
    expect(s).toContain('<b><span class="dot" aria-hidden="true"></span>Limpieza diaria</b><p>Última pasada hoy a las 04:17</p><span class="muted">Al día</span>');
    expect(s.indexOf('Formulario')).toBeLessThan(s.indexOf('Limpieza diaria'));
    expect(s.indexOf('Limpieza diaria')).toBeLessThan(s.indexOf('/admin/app/bot'));
  });
  it('limpieza: hasta 26 horas va al dia y un segundo despues, retrasada', async () => {
    addPurge(T - 26 * 3600);
    expect(await estado()).toContain('<p>Última pasada ayer a las 11:00</p><span class="muted">Al día</span>');
    db.raw.exec('DELETE FROM admin_audit');
    addPurge(T - 26 * 3600 - 1);
    const s = await estado();
    expect(s).toContain('<b><span class="dot w" aria-hidden="true"></span>Limpieza diaria</b><p>Última pasada ayer a las 10:59</p><span class="tag-warn">Retrasada</span>');
  });
  it('limpieza con fallos: cuales, y manda la ultima pasada', async () => {
    addPurge(at('2026-12-27T03:17:00Z'));
    addPurge(at('2026-12-28T03:17:00Z'), 'mensajes');
    expect(await estado()).toContain('<p>Hoy a las 04:17 no se pudo limpiar: mensajes</p><span class="tag-warn">Con fallos</span>');
    addPurge(at('2026-12-28T03:18:00Z'));
    expect(await estado()).toContain('Al día');
  });
  it('limpieza con fallos y sin detalle: lo dice sin nombres', async () => {
    addPurge(at('2026-12-28T03:17:00Z'), null);
    expect(await estado()).toContain('<p>Hoy a las 04:17 no se pudo limpiar todo</p>');
  });
  it('limpieza con fallos y ademas retrasada: cuenta las dos cosas', async () => {
    addPurge(at('2026-12-25T03:17:00Z'), 'eventos');
    const h = await html();
    expect(block(h, 'es-t')).toContain('<p>Última pasada el 25 de diciembre a las 04:17, y no se pudo limpiar: eventos</p><span class="tag-warn">Retrasada</span>');
    expect(block(h, 'pe-t')).toContain('href="/admin/auditoria?accion=cron.fail"><b>La limpieza diaria va con retraso</b>');
  });
  it('limpieza sin apuntar todavia (o sin la tabla): sin datos y sin avisar', async () => {
    const row = '<b><span class="dot o" aria-hidden="true"></span>Limpieza diaria</b><p>Todavía no hay ninguna pasada apuntada</p><span class="muted">Sin datos</span>';
    expect(await estado()).toContain(row);
    expect(await pend()).toContain('Nada pendiente');
    db.raw.exec('DROP TABLE admin_audit');
    expect(await estado()).toContain(row);
  });
  it('limpieza con D1 en error: aviso, y el formulario y las apps siguen', async () => {
    addEvents(addApp('bot', 'Bot'), T, 2);
    const s = await estado(0, failing(/FROM admin_audit/));
    expect(s).toContain('No se ha podido leer la limpieza diaria');
    expect(s).toContain('Formulario');
    expect(s).toContain('2 eventos en 24 horas');
    expect(s).not.toContain('secreto-interno');
  });
  it('activa, activa sin eventos hoy, callada y sin estrenar', async () => {
    addEvents(addApp('uno', 'Uno'), T, 1);
    addEvents(addApp('dos', 'Dos'), at('2026-12-25T10:00:00Z'));
    addEvents(addApp('tres', 'Tres'), at('2026-12-18T23:30:00Z')); // ya es 19 en Madrid
    addApp('cuatro', 'Cuatro', '2026-12-20T09:00:00Z');
    const s = await estado();
    for (const x of ['1 evento en 24 horas', 'Último evento el 25 de diciembre', 'Último evento el 19 de diciembre', 'Creada el 20 de diciembre, ningún evento todavía', '<span class="muted">Activa</span>', '<span class="tag-warn">Callada</span>', '<span class="muted">Sin estrenar</span>']) expect(s).toContain(x);
  });
  it('una fecha de hace mas de un año lleva el año', async () => {
    addApp('vieja', 'Vieja', '2025-03-02T09:00:00Z');
    expect(await estado()).toContain('Creada el 2 de marzo de 2025');
  });
  it('la propia web no sale como app', async () => {
    expect(await estado()).not.toContain('/admin/app/eduolihez-web');
  });
});

describe('Hoy: sin D1', () => {
  it('503 con aviso, sin bloques', async () => {
    const res = await today(null, { now: () => NOW }, E);
    expect(res.status).toBe(503);
    const h = await res.text();
    expect(h).toContain('falta el binding D1');
    expect(h).not.toContain('Nada pendiente');
    expect(h).not.toContain('<section');
  });
});
