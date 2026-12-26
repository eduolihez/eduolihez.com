import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import './postTitleTransition';

// jsdom no navega: se cancela despues de que haya corrido el listener delegado.
const noNavigation = (e: Event) => e.preventDefault();

beforeAll(() => window.addEventListener('click', noNavigation));
afterAll(() => window.removeEventListener('click', noNavigation));

beforeEach(() => {
  document.body.innerHTML = `
    <h1 class="post-title">Actual</h1>
    <a id="es" href="/blog/post/uno/"><span>Uno</span></a>
    <a id="en" href="/en/blog/post/two/">Two</a>
    <a id="ca" href="/ca/blog/post/tres/">Tres</a>
    <a id="index" href="/blog/">Blog</a>
    <a id="empty" href="/blog/post/">Sin slug</a>
    <a id="blank" href="/blog/post/uno/" target="_blank">Nueva pestana</a>
    <p id="text">Sin enlace</p>`;
});

const get = (sel: string) => document.querySelector<HTMLElement>(sel)!;
const click = (sel: string, init: MouseEventInit = {}) =>
  get(sel).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
const marked = () => [...document.querySelectorAll('.vt-title')].map((el) => el.id);

describe('postTitleTransition', () => {
  it.each(['es', 'en', 'ca'])('marks the clicked post link %s', (id) => {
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

  it.each(['#index', '#empty', '#blank', '#text'])('ignores %s', (sel) => {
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
