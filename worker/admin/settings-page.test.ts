// @vitest-environment node
// @ts-expect-error jsdom no trae tipos y no se añade @types/jsdom solo para esto
import { JSDOM } from 'jsdom';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeTestDb } from '../test-db';
import { settings } from './settings-page';

const NOW = 1_800_000_000;
const deps = { fetchFn: fetch, now: () => new Date(NOW * 1000) };
let db: ReturnType<typeof makeTestDb>;
const doc = async (res: Response) => new JSDOM(await res.text()).window.document;
const render = async (d: ReturnType<typeof makeTestDb> | null = db) => doc(await settings(d, deps, 'e@x.y'));

const failing = (): never => {
  throw new Error('D1 caida');
};

beforeEach(() => {
  db = makeTestDb();
});

describe('ajustes', () => {
  it('tema, alta de app, atajos, auditoria y sesion', async () => {
    const d = await render();
    expect(d.querySelector('h1')!.textContent).toBe('Ajustes');
    expect([...d.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(expect.arrayContaining(['Tema', 'Apps', 'Auditoría', 'Atajos', 'Sesión']));
    expect(d.querySelectorAll('form.theme')).toHaveLength(1);
    const form = d.querySelector('details form[action="/admin/apps"]')!;
    expect([...form.querySelectorAll('input, textarea')].map((i) => i.getAttribute('name'))).toEqual(['slug', 'display_name', 'origins']);
    expect(d.querySelector('details #nuevo')).not.toBeNull();
    expect(d.querySelector('main a[href="/admin/auditoria"]')).not.toBeNull();
    expect(d.querySelector('main .keys')!.textContent).toContain('Ctrl');
    expect(d.querySelector('main')!.textContent).toContain('e@x.y');
    expect(d.querySelector('.side a[href="/admin/ajustes"]')!.getAttribute('aria-current')).toBe('page');
  });
  it('sin apps ni acciones: lo dice', async () => {
    const text = (await render()).querySelector('main')!.textContent!;
    expect(text).toContain('Todavía no hay apps');
    expect(text).toContain('Todavía no hay acciones');
  });
  it('lista las apps con su estado y solo las 3 ultimas acciones', async () => {
    db.raw.prepare("INSERT INTO apps (slug, display_name) VALUES ('x', 'Equis')").run();
    for (let i = 1; i <= 4; i++) db.raw.prepare("INSERT INTO admin_audit (at, actor, action, app_slug) VALUES (?, 'e@x.y', 'app.create', 'x')").run(NOW - i);
    const d = await render();
    const row = d.querySelector('main a[href="/admin/app/x"]')!.closest('li')!;
    expect(row.textContent).toContain('Equis');
    expect(row.textContent).toContain('sin estrenar');
    expect(d.querySelectorAll('main .rows--audit li')).toHaveLength(3);
  });
  it('sin la tabla de auditoria avisa y el resto sale', async () => {
    db.raw.exec('DROP TABLE admin_audit');
    const d = await render();
    expect(d.querySelector('main')!.textContent).toContain('migración 0002');
    expect(d.querySelector('form.theme')).not.toBeNull();
  });
  it('sin base de datos: 503 con tema y atajos', async () => {
    const res = await settings(null, deps, 'e@x.y');
    expect(res.status).toBe(503);
    const d = await doc(res);
    expect(d.querySelector('form.theme')).not.toBeNull();
    expect(d.querySelector('main')!.textContent).toContain('D1');
  });
  it('no repite el titulo Tema a la vista', async () => {
    const d = await render();
    expect(d.querySelector('.theme p')!.className).toBe('sr-only');
  });
  it('lista cada atajo con su pantalla, tambien sin JS', async () => {
    const text = (await render()).querySelector('main .keys dl')!.textContent!;
    for (const t of ['gh', 'gw', 'gp', 'gm', 'gc', 'ga']) expect(text.replace(/\s/g, '')).toContain(t);
  });
  it('una accion sin detalle no deja un guion colgando', async () => {
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action) VALUES (?, 'e@x.y', 'app.create')").run(NOW);
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action, detail) VALUES (?, 'e@x.y', 'app.delete', '{\"events\":2}')").run(NOW - 1);
    const rows = [...(await render()).querySelectorAll('main .rows--audit li')].map((li) => li.textContent!);
    expect(rows[0]).not.toContain('—');
    expect(rows[1]).toContain('2 eventos borrados');
  });
  it('si falla la consulta de apps, lo avisa y el resto de la pagina sale', async () => {
    const broken = { ...db, prepare: (sql: string) => (/admin_audit/.test(sql) ? db.prepare(sql) : failing()) } as typeof db;
    const d = await render(broken);
    expect(d.querySelector('main')!.textContent).toContain('No se han podido leer las apps');
    expect(d.querySelector('details form[action="/admin/apps"]')).not.toBeNull();
    expect(d.querySelector('main a[href="/admin/auditoria"]')).not.toBeNull();
  });
  it('un fallo de D1 en la auditoria que no es «falta la tabla» no se esconde', async () => {
    const broken = { ...db, prepare: (sql: string) => (/admin_audit/.test(sql) ? failing() : db.prepare(sql)) } as typeof db;
    await expect(settings(broken, deps, 'e@x.y')).rejects.toThrow('D1 caida');
  });
  it('escapa el email de la sesion y el nombre de las apps', async () => {
    db.raw.prepare("INSERT INTO apps (slug, display_name) VALUES ('x', '<b>X</b>')").run();
    const d = await doc(await settings(db, deps, '<b>@x'));
    expect(d.querySelector('main b')).toBeNull();
    expect(d.querySelector('main')!.textContent).toContain('<b>X</b>');
    expect(d.querySelector('main')!.textContent).toContain('<b>@x');
  });
  it('una accion sin etiqueta sale con su nombre interno', async () => {
    db.raw.prepare("INSERT INTO admin_audit (at, actor, action) VALUES (?, 'e@x.y', 'algo.nuevo')").run(NOW);
    expect((await render()).querySelector('main .rows--audit')!.textContent).toContain('algo.nuevo');
  });
  it('pinta el aviso pendiente', async () => {
    const d = await doc(await settings(db, deps, 'e@x.y', { kind: 'ok', msg: 'Hecho' }));
    expect(d.querySelector('main')!.textContent).toContain('Hecho');
  });
});
