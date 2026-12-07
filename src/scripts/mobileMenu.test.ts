import { beforeEach, describe, expect, it } from 'vitest';
import { initMobileMenu } from './mobileMenu';

const menu = (): HTMLDetailsElement => document.querySelector('details.menu')!;
const summary = (): HTMLElement => menu().querySelector('summary')!;

beforeEach(() => {
  document.body.innerHTML = `
    <details class="menu" open>
      <summary>Menu</summary>
      <nav class="nav nav--mob"><a id="a1" href="#casos"><span id="in">Casos</span></a><a id="a2" href="#blog">Blog</a></nav>
    </details>
    <button id="out" type="button">Fuera</button>`;
  initMobileMenu();
});

describe('initMobileMenu', () => {
  it('closes when a link is clicked, without cancelling the navigation', () => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    document.getElementById('in')!.dispatchEvent(event);
    expect(menu().open).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  it('stays open on a click that is not on a link', () => {
    menu().querySelector('nav')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(menu().open).toBe(true);
  });

  it('closes with Escape and gives focus back to the summary', () => {
    document.getElementById('a1')!.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(menu().open).toBe(false);
    expect(document.activeElement).toBe(summary());
  });

  it('ignores Escape while closed and other keys while open', () => {
    const out = document.getElementById('out')!;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(menu().open).toBe(true);
    menu().open = false;
    out.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.activeElement).toBe(out);
  });

  it('closes when focus moves outside the menu', () => {
    const out = document.getElementById('out')!;
    document.getElementById('a2')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: out }));
    expect(menu().open).toBe(false);
  });

  it('stays open when focus moves inside the menu or to nowhere', () => {
    const a1 = document.getElementById('a1')!;
    a1.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.getElementById('a2') }));
    expect(menu().open).toBe(true);
    a1.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(menu().open).toBe(true);
  });

  it('binds only once when called again', () => {
    initMobileMenu();
    expect(menu().dataset.menuReady).toBe('true');
    document.getElementById('a1')!.click();
    expect(menu().open).toBe(false);
  });

  it('rebinds on a new DOM and does nothing on a page without menu', () => {
    document.body.innerHTML = '<p>sin menu</p>';
    expect(() => initMobileMenu()).not.toThrow();
    document.body.innerHTML =
      '<details class="menu" open><summary>M</summary><nav class="nav--mob"><a id="x" href="#a">A</a></nav></details>';
    initMobileMenu();
    document.getElementById('x')!.click();
    expect(menu().open).toBe(false);
  });
});
