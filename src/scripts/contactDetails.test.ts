import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initContactDetails, openForHash, revealDetails } from './contactDetails';

const details = (): HTMLDetailsElement => document.querySelector('details.ct-more')!;

beforeEach(() => {
  history.replaceState(null, '', '#');
  document.body.innerHTML = `
    <p id="fuera">fuera</p>
    <details class="ct-more" id="ct">
      <summary>Escribir</summary>
      <form id="contact-form"><p id="contact-feedback"></p></form>
    </details>`;
  Element.prototype.scrollIntoView = vi.fn();
});

describe('revealDetails', () => {
  it('opens the closed details that contains the element', () => {
    expect(revealDetails(document.getElementById('contact-feedback'))).toBe(true);
    expect(details().open).toBe(true);
  });

  it('does nothing if already open, outside a details or null', () => {
    details().open = true;
    expect(revealDetails(document.getElementById('contact-feedback'))).toBe(false);
    expect(revealDetails(document.getElementById('fuera'))).toBe(false);
    expect(revealDetails(null)).toBe(false);
  });
});

describe('openForHash', () => {
  it('opens and scrolls to a target inside the details', () => {
    expect(openForHash(details(), '#contact-form')).toBe(true);
    expect(details().open).toBe(true);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('ignores empty, unknown, outside, self and malformed hashes', () => {
    for (const h of ['', '#', '#nada', '#fuera', '#ct', '#%E0']) {
      expect(openForHash(details(), h)).toBe(false);
    }
    expect(details().open).toBe(false);
  });

  it('does not scroll when the details was already open', () => {
    details().open = true;
    expect(openForHash(details(), '#contact-form')).toBe(false);
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });
});

describe('initContactDetails', () => {
  it('opens on load when the URL already targets the form', () => {
    history.replaceState(null, '', '#contact-form');
    initContactDetails(details());
    expect(details().open).toBe(true);
  });

  it('opens on a later hashchange, and binds only once', () => {
    initContactDetails(details());
    initContactDetails(details());
    expect(details().open).toBe(false);
    history.replaceState(null, '', '#contact-form');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(details().open).toBe(true);
  });

  it('does nothing without the details', () => {
    expect(() => initContactDetails(null)).not.toThrow();
  });
});
