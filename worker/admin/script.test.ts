import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CSP, header, page } from './layout';
import { ADMIN_JS, jsHref, jsResponse } from './script';

// Ejecuta el script real sobre el HTML real del panel (jsdom). Solo en el test
// se usa new Function: el panel lo carga con <script src> y CSP script-src 'self'.
let navigated: string[] = [];
const onClick = (e: Event) => {
  const a = (e.target as Element).closest?.('a');
  if (a && !e.defaultPrevented) {
    e.preventDefault();
    navigated.push(a.getAttribute('href')!);
  }
};
// Cada montaje quita los listeners del anterior: el document de jsdom se reutiliza.
const added: [string, EventListenerOrEventListenerObject][] = [];
function cleanup() {
  for (const [t, l] of added.splice(0)) document.removeEventListener(t, l);
}
async function mount() {
  cleanup();
  const html = await page('Resumen', '<h1>Hola</h1><input id="campo">', { active: 'resumen', email: 'e@x.y' }).text();
  document.documentElement.innerHTML = new DOMParser().parseFromString(html, 'text/html').documentElement.innerHTML;
  const orig = document.addEventListener;
  document.addEventListener = function (this: Document, t: string, l: EventListenerOrEventListenerObject, o?: boolean | AddEventListenerOptions) {
    added.push([t, l]);
    orig.call(this, t, l, o);
  } as typeof document.addEventListener;
  try {
    new Function(ADMIN_JS)();
  } finally {
    document.addEventListener = orig;
  }
}
const key = (k: string, o: KeyboardEventInit = {}, target: EventTarget = document.activeElement ?? document.body) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }));
const $ = (id: string) => document.getElementById(id)!;

beforeEach(async () => {
  navigated = [];
  localStorage.clear();
  document.addEventListener('click', onClick);
  await mount();
});
afterEach(() => {
  cleanup();
  document.removeEventListener('click', onClick);
});

describe('CSP del panel', () => {
  it('script-src self, sin inline, eval ni origenes externos', () => {
    expect(CSP).toContain("script-src 'self'");
    expect(CSP).toContain("default-src 'none'");
    expect(CSP).not.toMatch(/unsafe-|https?:|\*|data:.*script|connect-src/);
  });
  it('el HTML solo carga el script por src, con defer; sin manejadores inline', async () => {
    const html = await page('X', '<p>x</p>').text();
    expect(html).toContain(`<script src="${jsHref()}" defer></script>`);
    expect(html.match(/<script/g)).toHaveLength(1);
    expect(html).not.toMatch(/<script>|\son[a-z]+=/i);
    expect(await page('X', 'x', { bare: true }).text()).not.toContain('<script');
  });
  it('el script no usa eval, Function, HTML en cadena, red ni estilos en linea', () => {
    expect(ADMIN_JS).not.toMatch(/eval\(|new Function|Function\(|innerHTML|outerHTML|insertAdjacentHTML|document\.write|setAttribute\('style'|cssText|insertRule|import\(/);
    expect(ADMIN_JS).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|setTimeout\('|setInterval\('/);
    expect(ADMIN_JS).not.toMatch(/@|token/i);
    // Solo CSSOM de posicion y orden (style-src 'self' lo permite): nada de .style.otra ni .style = ...
    const uses = ADMIN_JS.match(/\.style\b[.\w]*/g) ?? [];
    expect(uses.length).toBeGreaterThan(0);
    for (const u of uses) expect(u).toMatch(/^\.style\.(left|top|width|height|zIndex)$/);
  });
  it('se sirve como JS con nosniff y cache privada', () => {
    const r = jsResponse();
    expect(r.headers.get('Content-Type')).toBe('text/javascript; charset=utf-8');
    expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(r.headers.get('Cache-Control')).toBe('private, max-age=3600');
  });
});

describe('paleta y atajos (jsdom)', () => {
  it('los botones de la barra aparecen solo con JS', () => {
    expect(document.querySelector<HTMLButtonElement>('[data-open="cmd"]')!.hidden).toBe(false);
  });
  it('Ctrl+K abre la paleta con el foco en la busqueda; Esc cierra y devuelve el foco', () => {
    const brand = document.querySelector<HTMLAnchorElement>('.brand')!;
    brand.focus();
    key('k', { ctrlKey: true });
    expect($('cmd').hidden).toBe(false);
    expect(document.activeElement).toBe($('cmd-q'));
    expect(document.querySelector('#cmd [role="dialog"]')!.getAttribute('aria-modal')).toBe('true');
    key('Escape');
    expect($('cmd').hidden).toBe(true);
    expect(document.activeElement).toBe(brand);
  });
  it('Cmd+K tambien; filtrar y Enter navega al primero que coincide', () => {
    key('k', { metaKey: true });
    const q = $('cmd-q') as HTMLInputElement;
    q.value = 'audi';
    q.dispatchEvent(new Event('input'));
    expect([...document.querySelectorAll<HTMLLIElement>('#cmd-list li')].filter((l) => !l.hidden)).toHaveLength(1);
    key('Enter', {}, q);
    expect(navigated).toEqual(['/admin/auditoria']);
    q.value = 'zzz';
    q.dispatchEvent(new Event('input'));
    expect($('cmd-empty').hidden).toBe(false);
  });
  it('el foco queda atrapado en el dialogo (Tab y Shift+Tab dan la vuelta)', () => {
    key('k', { ctrlKey: true });
    const close = document.querySelector<HTMLButtonElement>('#cmd [data-close]')!;
    close.focus();
    key('Tab');
    expect(document.activeElement).toBe($('cmd-q'));
    key('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(close);
  });
  it('flechas recorren los destinos', () => {
    key('k', { ctrlKey: true });
    key('ArrowDown');
    expect(document.activeElement?.getAttribute('href')).toBe('/admin');
    key('ArrowUp');
    expect(document.activeElement?.getAttribute('href')).toBe('/admin/mensajes.csv');
  });
  it('? abre la ayuda; g + m navega; nada de eso mientras se escribe', () => {
    document.querySelector<HTMLAnchorElement>('.brand')!.focus();
    key('?');
    expect($('keys').hidden).toBe(false);
    key('Escape');
    expect(document.activeElement).toBe(document.querySelector('.brand'));
    key('g');
    key('m');
    expect(navigated).toEqual(['/admin/mensajes']);
    const campo = $('campo');
    campo.focus();
    key('?', {}, campo);
    key('g', {}, campo);
    key('p', {}, campo);
    expect($('keys').hidden).toBe(true);
    expect(navigated).toEqual(['/admin/mensajes']);
  });
  it('g y otra tecla que no es destino: no navega', () => {
    key('g');
    key('x');
    key('p');
    expect(navigated).toEqual([]);
  });
  it('«Atajos activados» apagado: ? y g no hacen nada, Ctrl+K si; se guarda', async () => {
    const t = $('keys-on') as HTMLInputElement;
    t.checked = false;
    t.dispatchEvent(new Event('change'));
    expect(localStorage.getItem('admin-atajos')).toBe('0');
    key('?');
    key('g');
    key('r');
    expect($('keys').hidden).toBe(true);
    expect(navigated).toEqual([]);
    key('k', { ctrlKey: true });
    expect($('cmd').hidden).toBe(false);
    await mount();
    expect(($('keys-on') as HTMLInputElement).checked).toBe(false);
  });
  it('clic fuera del dialogo y boton Cerrar lo cierran', () => {
    key('k', { ctrlKey: true });
    $('cmd').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect($('cmd').hidden).toBe(true);
    document.querySelector<HTMLButtonElement>('[data-open="keys"]')!.click();
    expect($('keys').hidden).toBe(false);
    document.querySelector<HTMLButtonElement>('#keys [data-close]')!.click();
    expect($('keys').hidden).toBe(true);
  });
});

// ---------- Gestor de ventanas (ancho >= 761 px simulado con matchMedia) ----------
describe('gestor de ventanas (jsdom)', () => {
  const origMM = window.matchMedia;
  const origWin = window.addEventListener;
  const wAdded: [string, EventListenerOrEventListenerObject][] = [];
  let wide = true;
  const WKEY = 'admin-ventanas:/admin';

  async function mountWm() {
    cleanup();
    for (const [t, l] of wAdded.splice(0)) window.removeEventListener(t, l);
    document.documentElement.className = '';
    const html = await page('Resumen', header('Resumen') + '<p>Hola</p><input id="campo">', {
      active: 'resumen',
      windows: [
        { id: 'proyectos', title: 'Más activos', icon: 'proyectos', body: '<p>t</p>' },
        { id: 'acerca', title: 'Acerca <del> panel', icon: 'acerca', body: '<button type="button" id="b-acerca">ok</button><input id="in-acerca">' },
      ],
      split: 'main',
    }).text();
    document.documentElement.innerHTML = new DOMParser().parseFromString(html, 'text/html').documentElement.innerHTML;
    window.matchMedia = ((q: string) => ({ ...origMM(q), matches: wide })) as typeof window.matchMedia;
    window.addEventListener = function (this: Window, t: string, l: EventListenerOrEventListenerObject, o?: boolean | AddEventListenerOptions) {
      wAdded.push([t, l]);
      origWin.call(this, t, l, o);
    } as typeof window.addEventListener;
    const orig = document.addEventListener;
    document.addEventListener = function (this: Document, t: string, l: EventListenerOrEventListenerObject, o?: boolean | AddEventListenerOptions) {
      added.push([t, l]);
      orig.call(this, t, l, o);
    } as typeof document.addEventListener;
    try {
      new Function(ADMIN_JS)();
    } finally {
      document.addEventListener = orig;
      window.addEventListener = origWin;
    }
  }
  const w = (id: string) => document.getElementById(id)!;
  const bar = (id: string) => w(id).querySelector<HTMLElement>('.win__bar')!;
  const btn = (id: string, act: string) => w(id).querySelector<HTMLButtonElement>(`[data-act="${act}"]`)!;
  const tab = (id: string) => document.querySelector<HTMLButtonElement>(`.tb-win[aria-controls="${id}"]`);
  const saved = () => JSON.parse(localStorage.getItem(WKEY)!);
  const live = () => document.querySelector('[aria-live="polite"]')!.textContent;
  const ptr = (el: Element, type: string, x: number, y: number) => {
    const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
    Object.defineProperty(e, 'pointerId', { value: 1 });
    Object.defineProperty(e, 'pointerType', { value: 'mouse' });
    el.dispatchEvent(e);
  };
  const dragBar = (id: string, from: [number, number], to: [number, number]) => {
    ptr(bar(id), 'pointerdown', ...from);
    ptr(bar(id), 'pointermove', ...to);
    ptr(bar(id), 'pointerup', ...to);
  };

  beforeEach(async () => {
    wide = true;
    localStorage.clear();
    history.replaceState(null, '', '/admin');
    await mountWm();
  });
  afterEach(() => {
    for (const [t, l] of wAdded.splice(0)) window.removeEventListener(t, l);
    window.matchMedia = origMM;
    document.documentElement.className = '';
    history.replaceState(null, '', '/');
  });

  it('arranca: clase wm, botones visibles, una pestaña por ventana, principal al frente y lista «Ventanas» en Inicio', () => {
    expect(document.documentElement.classList.contains('wm')).toBe(true);
    expect(w('w-principal').querySelector<HTMLElement>('.win__btns')!.hidden).toBe(false);
    expect([...document.querySelectorAll('.tb-win')].map((b) => b.getAttribute('aria-controls'))).toEqual(['w-principal', 'proyectos', 'acerca']);
    expect(document.querySelector('.tb-tasks a[aria-current="page"]')!.closest('li')!.hidden).toBe(true);
    expect(w('w-principal').classList.contains('is-active')).toBe(true);
    expect(+w('w-principal').style.zIndex).toBeGreaterThan(+w('acerca').style.zIndex);
    expect(tab('w-principal')!.classList.contains('is-cur')).toBe(true);
    // Titulo como texto, nunca como HTML
    expect(tab('acerca')!.textContent).toBe('Acerca <del> panel');
    expect(document.querySelector('.tb-win del')).toBeNull();
    const list = [...document.querySelectorAll<HTMLButtonElement>('.start [data-win]')];
    expect(list.map((b) => b.textContent)).toEqual(['Resumen', 'Más activos', 'Acerca <del> panel']);
    // Sin posicion guardada no hay estilo en linea: manda la regla CSS
    expect(w('w-principal').style.left).toBe('');
  });

  it('arrastre con eventos de puntero por la barra de titulo; se guarda; con boton derecho o sobre un boton, no', () => {
    dragBar('acerca', [200, 30], [350, 100]);
    expect(w('acerca').style.left).toBe('150px');
    expect(w('acerca').style.top).toBe('70px');
    expect(w('acerca').classList.contains('drag')).toBe(false);
    expect(saved()).toMatchObject({ v: 1, w: { acerca: { x: 150, y: 70 } } });
    ptr(btn('acerca', 'min'), 'pointerdown', 0, 0);
    ptr(bar('acerca'), 'pointermove', 900, 600);
    expect(w('acerca').style.left).toBe('150px');
  });

  it('clamp al viewport: la barra nunca sale por arriba ni se pierde por los lados', () => {
    dragBar('acerca', [10, 10], [99999, 99999]);
    expect(w('acerca').style.left).toBe(`${innerWidth - 80}px`);
    expect(w('acerca').style.top).toBe(`${innerHeight - 48 - 34}px`);
    dragBar('acerca', [10, 10], [-99999, -99999]);
    expect(w('acerca').style.left).toBe(`${80 - 300}px`);
    expect(w('acerca').style.top).toBe('0px');
  });

  it('z-order: pulsar una ventana la trae al frente y su barra pasa a activa', () => {
    ptr(w('acerca'), 'pointerdown', 5, 5);
    expect(w('acerca').classList.contains('is-active')).toBe(true);
    expect(w('w-principal').classList.contains('is-active')).toBe(false);
    expect(+w('acerca').style.zIndex).toBeGreaterThan(+w('w-principal').style.zIndex);
    expect(tab('acerca')!.classList.contains('is-cur')).toBe(true);
    // z acotado: tras muchos cambios se renumera y no crece sin limite
    for (let i = 0; i < 1500; i++) ptr(w(i % 2 ? 'acerca' : 'proyectos'), 'pointerdown', 5, 5);
    expect(Math.max(...['w-principal', 'proyectos', 'acerca'].map((id) => +w(id).style.zIndex))).toBeLessThanOrEqual(1001);
    expect(+w('acerca').style.zIndex).toBeGreaterThan(+w('proyectos').style.zIndex); // la ultima pulsada (i = 1499) es acerca
  });

  it('minimizar a la barra de tareas y restaurar desde la pestaña', () => {
    btn('acerca', 'min').click();
    expect(w('acerca').hidden).toBe(true);
    expect(w('acerca').classList.contains('is-min')).toBe(true);
    expect(w('acerca').getAttribute('aria-hidden')).toBe('true');
    expect(tab('acerca')!.getAttribute('aria-expanded')).toBe('false');
    expect(tab('acerca')!.getAttribute('aria-label')).toBe('Acerca <del> panel, minimizada');
    expect(document.activeElement).toBe(tab('acerca'));
    expect(live()).toBe('Acerca <del> panel minimizada');
    expect(saved().w.acerca.min).toBe(true);
    tab('acerca')!.click();
    expect(w('acerca').hidden).toBe(false);
    expect(w('acerca').hasAttribute('aria-hidden')).toBe(false);
    expect(w('acerca').classList.contains('is-active')).toBe(true);
    expect(tab('acerca')!.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(w('acerca'));
  });

  it('maximizar y restaurar (boton y doble clic en la barra); maximizada no se arrastra', () => {
    btn('acerca', 'max').click();
    expect(w('acerca').classList.contains('is-max')).toBe(true);
    expect(btn('acerca', 'max').getAttribute('aria-label')).toBe('Restaurar Acerca <del> panel');
    dragBar('acerca', [10, 10], [300, 300]);
    expect(w('acerca').style.left).toBe('');
    bar('acerca').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(w('acerca').classList.contains('is-max')).toBe(false);
    expect(btn('acerca', 'max').getAttribute('aria-label')).toBe('Maximizar Acerca <del> panel');
    expect(live()).toBe('Acerca <del> panel restaurada');
  });

  it('cerrar quita la pestaña; se reabre desde Inicio', () => {
    btn('acerca', 'close').click();
    expect(w('acerca').hidden).toBe(true);
    expect(tab('acerca')).toBeNull();
    expect(live()).toBe('Acerca <del> panel cerrada. Ábrela desde Inicio.');
    expect(document.activeElement).toBe(w('w-principal'));
    document.querySelector<HTMLButtonElement>('.start [data-win="acerca"]')!.click();
    expect(w('acerca').hidden).toBe(false);
    expect(tab('acerca')).not.toBeNull();
    expect(saved().w.acerca.closed).toBe(false);
  });

  it('persistencia: posicion, minimizada y cerrada sobreviven a recargar; posicion ajustada al viewport', async () => {
    dragBar('proyectos', [0, 0], [120, 40]);
    btn('acerca', 'min').click();
    btn('proyectos', 'close').click();
    await mountWm();
    expect(w('acerca').hidden).toBe(true);
    expect(tab('acerca')!.getAttribute('aria-expanded')).toBe('false');
    expect(w('proyectos').hidden).toBe(true);
    expect(tab('proyectos')).toBeNull();
    document.querySelector<HTMLButtonElement>('.start [data-win="proyectos"]')!.click();
    expect([w('proyectos').style.left, w('proyectos').style.top]).toEqual(['120px', '40px']);
    localStorage.setItem(WKEY, JSON.stringify({ v: 1, w: { acerca: { x: 9000, y: -50 } } }));
    await mountWm();
    expect([w('acerca').style.left, w('acerca').style.top]).toEqual([`${innerWidth - 80}px`, '0px']);
  });

  it.each([
    ['JSON roto', '{no es json'],
    ['otra version', JSON.stringify({ v: 2, w: {} })],
    ['sin objeto w', JSON.stringify({ v: 1, w: [] })],
    ['coordenada no finita', '{"v":1,"w":{"acerca":{"x":1e999,"y":0}}}'],
    ['coordenada fuera de limites', JSON.stringify({ v: 1, w: { acerca: { x: 1e9, y: 0 } } })],
    ['solo una coordenada', JSON.stringify({ v: 1, w: { acerca: { x: 10 } } })],
    ['texto en vez de numero', JSON.stringify({ v: 1, w: { acerca: { x: '10', y: 0 } } })],
    ['z fuera de limites', JSON.stringify({ v: 1, w: { acerca: { z: -1 } } })],
    ['bandera no booleana', JSON.stringify({ v: 1, w: { acerca: { closed: 'si' } } })],
    ['entrada no objeto', JSON.stringify({ v: 1, w: { acerca: 3 } })],
    ['demasiado grande', JSON.stringify({ v: 1, w: { acerca: {} }, x: 'a'.repeat(9000) })],
  ])('estado guardado invalido (%s): se borra y el panel arranca limpio', async (_, raw) => {
    localStorage.setItem(WKEY, raw);
    await mountWm();
    expect(document.documentElement.classList.contains('wm')).toBe(true);
    expect(w('acerca').hidden).toBe(false);
    expect(w('acerca').style.left).toBe('');
    expect(localStorage.getItem(WKEY)).not.toBe(raw);
  });

  it('ids desconocidos del estado guardado se descartan', async () => {
    localStorage.setItem(WKEY, JSON.stringify({ v: 1, w: { otra: { closed: true }, acerca: { min: true } } }));
    await mountWm();
    expect(w('acerca').hidden).toBe(true);
    btn('proyectos', 'max').click();
    expect(Object.keys(saved().w)).not.toContain('otra');
  });

  it('teclado: el foco trae al frente; Alt+flechas mueve (Mayus 50 px); Ctrl+M minimiza; Esc cierra salvo escribiendo', () => {
    const b = $('b-acerca');
    b.focus();
    expect(w('acerca').classList.contains('is-active')).toBe(true);
    key('ArrowRight', { altKey: true }, b);
    key('ArrowDown', { altKey: true, shiftKey: true }, b);
    expect([w('acerca').style.left, w('acerca').style.top]).toEqual(['10px', '50px']);
    expect(live()).toBe('Acerca <del> panel en 10, 50');
    key('ArrowLeft', { altKey: true }, b);
    key('ArrowUp', { altKey: true }, b);
    expect([w('acerca').style.left, w('acerca').style.top]).toEqual(['0px', '40px']);
    // En un campo, Esc, Alt+flechas y Ctrl+M son del campo: no se capturan
    const inp = $('in-acerca');
    inp.focus();
    expect(key('Escape', {}, inp)).toBe(true);
    expect(key('ArrowRight', { altKey: true }, inp)).toBe(true);
    expect(key('m', { ctrlKey: true }, inp)).toBe(true);
    expect(w('acerca').hidden).toBe(false);
    expect([w('acerca').style.left, w('acerca').style.top]).toEqual(['0px', '40px']);
    key('m', { ctrlKey: true }, b);
    expect(w('acerca').hidden).toBe(true);
    tab('acerca')!.click();
    b.focus();
    key('Escape', {}, b);
    expect(w('acerca').hidden).toBe(true);
    expect(tab('acerca')).toBeNull();
  });

  it('Esc no cierra la ventana principal (es la pagina); Ctrl+M si la minimiza', () => {
    const link = w('w-principal').querySelector<HTMLButtonElement>('[data-act="max"]')!;
    link.focus();
    expect(key('Escape', {}, link)).toBe(true);
    expect(w('w-principal').hidden).toBe(false);
    expect(tab('w-principal')).not.toBeNull();
    key('m', { ctrlKey: true }, link);
    expect(w('w-principal').hidden).toBe(true);
    expect(w('w-principal').classList.contains('is-min')).toBe(true);
  });

  it('F6 solo se intercepta con dos o mas ventanas visibles', () => {
    btn('acerca', 'close').click();
    btn('proyectos', 'close').click();
    const main = w('w-principal');
    main.focus();
    expect(key('F6', {}, main)).toBe(true);
    expect(document.activeElement).toBe(main);
  });

  it('resize: recoloca sin recrear las pestañas ni mover el foco', async () => {
    localStorage.setItem(WKEY, JSON.stringify({ v: 1, w: { acerca: { x: 9000, y: 10 } } }));
    await mountWm();
    const t0 = tab('proyectos')!;
    t0.focus();
    vi.useFakeTimers();
    try {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(200);
    } finally {
      vi.useRealTimers();
    }
    expect(tab('proyectos')).toBe(t0);
    expect(document.activeElement).toBe(t0);
    expect(w('acerca').style.left).toBe(`${innerWidth - 80}px`);
  });

  it('F6 pasa a la siguiente ventana visible; Alt+I abre y cierra Inicio; Esc lo cierra y devuelve el foco', () => {
    const main = w('w-principal');
    main.focus();
    key('F6', {}, main);
    expect(document.activeElement).toBe(w('proyectos'));
    key('F6', { shiftKey: true }, w('proyectos'));
    expect(document.activeElement).toBe(main);
    const start = document.querySelector<HTMLDetailsElement>('details.start')!;
    key('i', { altKey: true, code: 'KeyI' } as KeyboardEventInit);
    expect(start.open).toBe(true);
    expect(start.contains(document.activeElement)).toBe(true);
    key('Escape');
    expect(start.open).toBe(false);
    expect(document.activeElement).toBe(start.querySelector('summary'));
    key('i', { altKey: true, code: 'KeyI' } as KeyboardEventInit);
    key('i', { altKey: true, code: 'KeyI' } as KeyboardEventInit);
    expect(start.open).toBe(false);
  });

  it('la paleta Ctrl+K y la ayuda siguen igual: Esc cierra el dialogo, no la ventana', () => {
    const b = $('b-acerca');
    b.focus();
    key('k', { ctrlKey: true }, b);
    expect($('cmd').hidden).toBe(false);
    key('Escape');
    expect($('cmd').hidden).toBe(true);
    expect(w('acerca').hidden).toBe(false);
    expect(document.activeElement).toBe(b);
    key('?', {}, b);
    expect($('keys').hidden).toBe(false);
    key('Escape');
    key('g', {}, b);
    key('m', {}, b);
    expect(navigated).toEqual(['/admin/mensajes']);
  });

  it('iconos: clic selecciona sin navegar; doble clic o Intro navegan; «Acerca de» abre su ventana en esta pagina', () => {
    const ico = document.querySelector<HTMLAnchorElement>('.icons .icon[href="/admin/apps"]')!;
    ico.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    expect(ico.classList.contains('is-sel')).toBe(true);
    expect(navigated).toEqual([]);
    ico.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    expect(navigated).toEqual(['/admin/apps']);
    ico.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
    expect(navigated).toEqual(['/admin/apps', '/admin/apps']);
    btn('acerca', 'close').click();
    const about = document.querySelector<HTMLAnchorElement>('.icons .icon[href="/admin#acerca"]')!;
    about.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
    expect(w('acerca').hidden).toBe(false);
    expect(navigated).toHaveLength(2);
    btn('acerca', 'close').click();
    about.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    expect(w('acerca').hidden).toBe(false);
  });

  it('el ancla #id al cargar o al cambiar el hash reabre la ventana', async () => {
    btn('acerca', 'close').click();
    history.replaceState(null, '', '/admin#acerca');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(w('acerca').hidden).toBe(false);
    btn('acerca', 'close').click();
    await mountWm();
    expect(w('acerca').hidden).toBe(false);
  });

  it('por debajo de 761 px: sin gestor, todas las ventanas visibles y sin botones ni pestañas', async () => {
    localStorage.setItem(WKEY, JSON.stringify({ v: 1, w: { acerca: { closed: true }, proyectos: { min: true, x: 50, y: 50 } } }));
    wide = false;
    await mountWm();
    expect(document.documentElement.classList.contains('wm')).toBe(false);
    expect(w('acerca').hidden).toBe(false);
    expect(w('proyectos').hidden).toBe(false);
    expect(w('proyectos').style.left).toBe('');
    expect(w('acerca').querySelector<HTMLElement>('.win__btns')!.hidden).toBe(true);
    expect(document.querySelector('.tb-win')).toBeNull();
    expect(document.querySelector('.tb-tasks a[aria-current="page"]')!.closest('li')!.hidden).toBe(false);
    expect(document.querySelector<HTMLElement>('.start [data-win]')!.closest('ul')!.hidden).toBe(true);
    const b = $('b-acerca');
    b.focus();
    key('Escape', {}, b);
    key('ArrowRight', { altKey: true }, b);
    expect(w('acerca').hidden).toBe(false);
    expect(w('acerca').style.left).toBe('');
    const ico = document.querySelector<HTMLAnchorElement>('.icons .icon[href="/admin/apps"]')!;
    ico.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    expect(navigated).toEqual(['/admin/apps']);
    // El estado guardado no se toca en estrecho
    expect(saved().w.acerca.closed).toBe(true);
  });

  it('sin localStorage (lanza) el gestor funciona en memoria', async () => {
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    Storage.prototype.getItem = () => { throw new Error('bloqueado'); };
    Storage.prototype.setItem = () => { throw new Error('bloqueado'); };
    try {
      await mountWm();
      btn('acerca', 'min').click();
      expect(w('acerca').hidden).toBe(true);
    } finally {
      Storage.prototype.getItem = get;
      Storage.prototype.setItem = set;
    }
  });
});
