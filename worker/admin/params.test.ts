// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { AUDIT_PAGE_SIZE, auditQuery, escapeLike, eventRange, eventsQuery, MAX_PAGES, pageCount, parseDay, parseAppTab, parseEventFilters, parseAuditFilters, listQuery, parseListFilters, parsePage, SLUG_FILTER_RE } from './params';

const sp = (s: string) => new URLSearchParams(s);

describe('params', () => {
  it('escapeLike escapa barra, % y _', () => {
    expect(escapeLike('a%b_c\\d')).toBe('a\\%b\\_c\\\\d');
    expect(escapeLike("o'k")).toBe("o'k");
  });
  it('parseDay acepta fechas reales y rechaza el resto', () => {
    expect(parseDay('2026-12-02')).toBe(Date.UTC(2026, 11, 1, 23) / 1000);
    expect(parseDay('2024-02-29')).not.toBeNull();
    for (const bad of ['2026-02-30', '2026-13-01', '2026-1-01', '02-12-2026', '', null, '2026-12-02x', '9999-12-31']) expect(parseDay(bad)).toBeNull();
  });
  it('parsePage: enteros >= 1; lo demas se ignora', () => {
    expect(parsePage('3')).toBe(3);
    for (const bad of ['0', '-1', '1.5', 'abc', '', null, '1e3', '9999999999']) expect(parsePage(bad)).toBeNull();
  });
  it('pageCount: minimo 1 y maximo MAX_PAGES', () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(25)).toBe(1);
    expect(pageCount(26)).toBe(2);
    expect(pageCount(1e7)).toBe(MAX_PAGES);
  });
  it('parseEventFilters: tipo valido o ignorado, fechas invalidas con aviso', () => {
    const ok = parseEventFilters(sp('tipo=app.error:x-1&desde=2026-11-01&hasta=2026-11-30&pagina=2'));
    expect(ok).toEqual({ tipo: 'app.error:x-1', desde: '2026-11-01', hasta: '2026-11-30', pagina: 2, warnings: [] });
    const bad = parseEventFilters(sp("tipo=%27%20OR%201%3D1&desde=2026-02-30&hasta=ayer&pagina=x"));
    expect(bad.tipo).toBeNull();
    expect(bad.desde).toBeNull();
    expect(bad.hasta).toBeNull();
    expect(bad.pagina).toBeNull();
    expect(bad.warnings).toHaveLength(2);
    expect(bad.warnings[0]).toContain('«desde»');
    expect(parseEventFilters(sp('tipo=MAYUS')).tipo).toBeNull();
    expect(parseEventFilters(sp('tipo=' + 'a'.repeat(61))).tipo).toBeNull();
    expect(parseEventFilters(sp('')).warnings).toEqual([]);
  });
  it('eventRange: hasta incluye el dia entero', () => {
    expect(eventRange({ desde: '2026-11-01', hasta: '2026-11-01' })).toEqual({ since: Date.UTC(2026, 9, 31, 23) / 1000, until: Date.UTC(2026, 10, 1, 23) / 1000 });
    // Cambio de hora: el 29-mar dura 23 h y el 25-oct, 25 h.
    expect(eventRange({ desde: '2026-03-29', hasta: '2026-03-29' })).toEqual({ since: Date.UTC(2026, 2, 28, 23) / 1000, until: Date.UTC(2026, 2, 29, 22) / 1000 });
    expect(eventRange({ desde: '2026-10-25', hasta: '2026-10-25' })).toEqual({ since: Date.UTC(2026, 9, 24, 22) / 1000, until: Date.UTC(2026, 9, 25, 23) / 1000 });
    expect(eventRange({ desde: null, hasta: null })).toEqual({ since: null, until: null });
  });
  it('eventsQuery conserva filtros y omite la pagina 1', () => {
    expect(eventsQuery({ tipo: null, desde: null, hasta: null })).toBe('?ver=eventos');
    expect(eventsQuery({ tipo: 'a:b', desde: '2026-11-01', hasta: null }, 1)).toBe('?ver=eventos&tipo=a%3Ab&desde=2026-11-01');
    expect(eventsQuery({ tipo: null, desde: null, hasta: '2026-11-30' }, 3)).toBe('?ver=eventos&hasta=2026-11-30&pagina=3');
    expect(eventsQuery({ tipo: 'open', desde: null, hasta: null }, 3)).toBe('?ver=eventos&tipo=open&pagina=3');
  });
  it('parseListFilters: q recortado y clave solo activa|sin', () => {
    expect(parseListFilters(sp('q=%20hola%20&clave=activa'))).toEqual({ q: 'hola', clave: 'activa' });
    expect(parseListFilters(sp('q=&clave=otra'))).toEqual({ q: null, clave: null });
    expect(parseListFilters(sp('q=' + 'x'.repeat(100))).q).toHaveLength(60);
  });
});

describe('pestaña de la ficha', () => {
  it.each([
    ['', 'actividad'],
    ['ver=actividad', 'actividad'],
    ['ver=eventos', 'eventos'],
    ['ver=ajustes', 'ajustes'],
    ['ver=ajustes&tipo=open', 'ajustes'],
    ['ver=loquesea', 'actividad'],
    // Los enlaces de antes de las pestañas solo llevaban filtros.
    ['tipo=open', 'eventos'],
    ['desde=2026-12-01', 'eventos'],
    ['desde=2026-02-30', 'eventos'],
    ['hasta=2026-12-01', 'eventos'],
    ['pagina=2', 'eventos'],
    ['tipo=', 'actividad'],
  ])('?%s abre %s', (query, tab) => {
    expect(parseAppTab(sp(query), false)).toBe(tab);
  });
  it('la web no tiene ajustes', () => {
    expect(parseAppTab(sp('ver=ajustes'), true)).toBe('actividad');
    expect(parseAppTab(sp('ver=eventos'), true)).toBe('eventos');
  });
});

describe('filtros de auditoria', () => {
  const KNOWN = ['app.create', 'app.delete'];
  it('pageCount admite otro tamano de pagina', () => {
    expect(pageCount(50, AUDIT_PAGE_SIZE)).toBe(1);
    expect(pageCount(51, AUDIT_PAGE_SIZE)).toBe(2);
    expect(pageCount(0, AUDIT_PAGE_SIZE)).toBe(1);
  });
  it('parseAuditFilters solo admite acciones conocidas y slugs validos', () => {
    expect(parseAuditFilters(new URLSearchParams('accion=app.create&proyecto=mi-app&pagina=2'), KNOWN)).toEqual({ accion: 'app.create', proyecto: 'mi-app', pagina: 2 });
    expect(parseAuditFilters(new URLSearchParams('accion=app.otra&proyecto=Mal%20Slug&pagina=-1'), KNOWN)).toEqual({ accion: null, proyecto: null, pagina: null });
    expect(parseAuditFilters(new URLSearchParams(''), KNOWN)).toEqual({ accion: null, proyecto: null, pagina: null });
  });
  it('auditQuery conserva filtros y omite la pagina 1', () => {
    expect(auditQuery({ accion: null, proyecto: null })).toBe('');
    expect(auditQuery({ accion: 'app.create', proyecto: null }, 1)).toBe('?accion=app.create');
    expect(auditQuery({ accion: 'app.create', proyecto: 'x1' }, 3)).toBe('?accion=app.create&proyecto=x1&pagina=3');
  });
});

describe('filtros por clic: query de proyectos y slug', () => {
  it('listQuery conserva q y clave, codificados; vacio sin filtros', () => {
    expect(listQuery({ q: null, clave: null })).toBe('');
    expect(listQuery({ q: null, clave: 'activa' })).toBe('?clave=activa');
    expect(listQuery({ q: 'a b&c', clave: 'sin' })).toBe('?q=a+b%26c&clave=sin');
  });
  it('listQuery de lo que devuelve parseListFilters ignora lo inyectado', () => {
    expect(listQuery(parseListFilters(new URLSearchParams('clave=x"><script>&q=%20')))).toBe('');
  });
  it('SLUG_FILTER_RE: solo slugs validos llevan enlace de filtro', () => {
    expect(SLUG_FILTER_RE.test('mi-proyecto')).toBe(true);
    for (const s of ['a', '-x', 'Mayus', 'con espacio', 'x"><', 'a'.repeat(41)]) expect(SLUG_FILTER_RE.test(s), s).toBe(false);
  });
});
