import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import './postTitleTransition';

// jsdom no navega: se cancela despues de que haya corrido el listener delegado.
const noNavigation = (e: Event) => e.preventDefault();

beforeAll(() => window.addEventListener('click', noNavigation));
afterAll(() => window.removeEventListener('click', noNavigation));

beforeEach(() => {
  document.body.innerHTML = `
    <h1 class="post-title">Actual</h1>
    <h2><a id="es" href="/blog/post/uno/"><span>Uno</span></a></h2>
    <h2><a id="en" href="/en/blog/post/two/">Two</a></h2>
    <h2><a id="ca" href="/ca/blog/post/tres/">Tres</a></h2>
    <h2><a id="index" href="/blog/">Blog</a></h2>
    <h2><a id="empty" href="/blog/post/">Sin slug</a></h2>
    <h2><a id="blank" href="/blog/post/uno/" target="_blank">Nueva pestana</a></h2>
    <aside class="post-related"><ul><li><a id="related" href="/blog/post/dos/">Dos</a></li></ul></aside>
    <ol><li><a id="toc" href="/blog/post/uno/#seccion-1">Indice</a></li></ol>
    <nav><a id="lang" href="/en/blog/post/uno/">EN</a></nav>
    <p id="text">Sin enlace <a id="inline" href="/blog/post/uno/">en parrafo</a></p>`;
});

const get = (sel: string) => document.querySelector<HTMLElement>(sel)!;
const click = (sel: string, init: MouseEventInit = {}) =>
  get(sel).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
const marked = () => [...document.querySelectorAll('.vt-title')].map((el) => el.id);

describe('postTitleTransition', () => {
  it.each(['es', 'en', 'ca', 'related'])('marks the clicked post link %s', (id) => {
    click(`#${id}`);
    expect(marked()).toEqual([id]);
  });

  it('marks the link when the click lands on a child', () => {
    click('#es span');
    expect(marked()).toEqual(['es']);
  });

  it('keeps a single marked link', () => {
    click('#es');
    click('#en');
    expect(marked()).toEqual(['en']);
  });

  it.each(['#index', '#empty', '#blank', '#text', '#toc', '#lang', '#inline'])('ignores %s', (sel) => {
    click(sel);
    expect(marked()).toEqual([]);
  });

  it.each([{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }])(
    'ignores a modified or secondary click %o',
    (init) => {
      click('#es', init);
      expect(marked()).toEqual([]);
    },
  );

  it('ignores a click already prevented', () => {
    get('#es').addEventListener('click', (e) => e.preventDefault());
    click('#es');
    expect(marked()).toEqual([]);
  });

  it('cleans up on pageshow, with or without a marked link', () => {
    window.dispatchEvent(new Event('pageshow'));
    click('#es');
    window.dispatchEvent(new Event('pageshow'));
    expect(marked()).toEqual([]);
  });
});
