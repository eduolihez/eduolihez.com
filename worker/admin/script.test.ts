import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CSP, page, withApps } from './layout';
import type { NavApp } from './queries';
import { ADMIN_JS, jsHref, jsResponse } from './script';
import { settings } from './settings-page';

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
async function mount(apps: NavApp[] = []) {
  cleanup();
  // Ajustes es la pantalla que lleva los botones reales de la paleta y los atajos.
  const html = (await (await withApps(await settings(null, {}, 'e@x.y'), async () => apps, '/admin/ajustes')).text()).replace('<main id="main" class="main">', (m) => `${m}<input id="campo">`);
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
    expect(CSP).toContain("font-src 'self'");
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
    // Ya no hay gestor de ventanas: el script no toca estilos de ningun elemento.
    expect(ADMIN_JS).not.toMatch(/\.style\b/);
  });
  it('se sirve como JS con nosniff y cache privada', () => {
    const r = jsResponse();
    expect(r.headers.get('Content-Type')).toBe('text/javascript; charset=utf-8');
    expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(r.headers.get('Cache-Control')).toBe('private, max-age=3600');
  });
});

describe('paleta y atajos (jsdom)', () => {
  it('los botones de Ajustes aparecen solo con JS', () => {
    for (const id of ['cmd', 'keys']) expect(document.querySelector<HTMLButtonElement>(`main [data-open="${id}"]`)!.hidden, id).toBe(false);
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
  it('las apps salen en la paleta: al escribir su nombre queda solo esa y Enter la abre', async () => {
    await mount([
      { slug: 'zorro', name: 'Zorro Rojo', state: 'ok' },
      { slug: 'lince', name: 'Lince', state: 'new' },
    ]);
    key('k', { ctrlKey: true });
    const q = $('cmd-q') as HTMLInputElement;
    q.value = 'zorro';
    q.dispatchEvent(new Event('input'));
    const shown = [...document.querySelectorAll<HTMLLIElement>('#cmd-list li')].filter((li) => !li.hidden);
    expect(shown.map((li) => li.textContent)).toEqual(['Zorro Rojo']);
    key('Enter');
    expect(navigated).toEqual(['/admin/app/zorro']);
  });
  it('la busqueda ignora tildes en lo escrito y en el nombre', async () => {
    await mount([
      { slug: 'demo', name: 'Extensión demo', state: 'ok' },
      { slug: 'lince', name: 'Lince', state: 'new' },
    ]);
    key('k', { ctrlKey: true });
    const q = $('cmd-q') as HTMLInputElement;
    const shown = (v: string) => {
      q.value = v;
      q.dispatchEvent(new Event('input'));
      return [...document.querySelectorAll<HTMLLIElement>('#cmd-list li')].filter((li) => !li.hidden).map((li) => li.textContent);
    };
    expect(shown('extension')).toEqual(['Extensión demo']);
    expect(shown('EXTENSIÓN')).toEqual(['Extensión demo']);
    expect(shown('líncé')).toEqual(['Lince']);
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
    expect($('cmd-empty').textContent).toBe('Ningún destino coincide.');
    expect($('cmd-empty').getAttribute('role')).toBe('status');
    q.value = '';
    q.dispatchEvent(new Event('input'));
    expect($('cmd-empty').textContent).toBe('');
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
  it.each([
    ['h', '/admin'],
    ['w', '/admin/web'],
    ['p', '/admin/apps'],
    ['m', '/admin/mensajes'],
    ['c', '/admin/certificaciones'],
    ['a', '/admin/auditoria'],
  ])('g %s lleva a %s aunque el menu cambie', (letra, destino) => {
    document.querySelector('.side')!.remove();
    key('g');
    key(letra);
    expect(navigated).toEqual([destino]);
  });
});

describe('limpieza de la version con ventanas', () => {
  it('borra «admin-ventanas:*» del localStorage y respeta el resto', async () => {
    localStorage.setItem('admin-ventanas:/admin', '{"v":1,"w":{}}');
    localStorage.setItem('admin-ventanas:/admin/app/*', '{"v":1,"w":{}}');
    localStorage.setItem('admin-atajos', '1');
    await mount();
    expect(localStorage.getItem('admin-ventanas:/admin')).toBeNull();
    expect(localStorage.getItem('admin-ventanas:/admin/app/*')).toBeNull();
    expect(localStorage.getItem('admin-atajos')).toBe('1');
  });
  it('sin localStorage (lanza) el script arranca igual', async () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const key2 = vi.spyOn(Storage.prototype, 'key').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    await mount();
    expect($('cmd').hidden).toBe(true);
    spy.mockRestore();
    key2.mockRestore();
  });
  it('sin gestor de ventanas: ni clase wm ni barra de tareas', () => {
    expect(document.documentElement.classList.contains('wm')).toBe(false);
    expect(document.querySelector('.taskbar, .win__bar')).toBeNull();
  });
});
