import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initCertsFilter } from './certsFilter';
import { applyPins, initCertPins, parsePins, PINS_URL, sortCards } from './certPins';

const card = (key: string, order: number, pinned = false) =>
  `<li class="cert${pinned ? ' cert--pinned' : ''}" data-cert-key="${key}" data-order="${order}" data-group="g" data-text="${key}"><span class="cert__pin"${pinned ? '' : ' hidden'}>Fijada</span><span class="cert__name">${key}</span></li>`;

// Orden de compilacion: b y d fijadas por defecto.
const HTML = `<div data-certs data-preview="2"><div class="certs__tools" hidden><button class="chip" data-filter="all" aria-pressed="true"></button></div>
<ul class="certs__grid">${card('b', 1, true)}${card('d', 3, true)}${card('a', 0)}${card('c', 2)}${card('e', 4)}</ul>
<p class="certs__more"><button data-more></button></p></div>`;
const keys = () => [...document.querySelectorAll('.cert')].map((li) => (li as HTMLElement).dataset.certKey);
const pinned = () => [...document.querySelectorAll('.cert--pinned')].map((li) => (li as HTMLElement).dataset.certKey);
const ok = (pins: unknown) => vi.fn(async () => ({ ok: true, json: async () => ({ pins }) }) as Response);

beforeEach(() => {
  document.body.innerHTML = HTML;
});

describe('parsePins', () => {
  it('accepts a list of strings, normalises and dedupes', () => {
    expect(parsePins({ pins: ['IT Specialist', ' it  specialist ', 'Á'] })).toEqual(['it specialist', 'a']);
  });
  it('accepts the empty list (unpin everything)', () => {
    expect(parsePins({ pins: [] })).toEqual([]);
  });
  it.each([[null], [{}], [{ pins: 'x' }], [{ pins: [1] }], [undefined]])('rejects %j', (body) => {
    expect(parsePins(body)).toBeNull();
  });
});

describe('sortCards', () => {
  it('puts pins first in pin order, then the rest by original order', () => {
    const cards = ['a', 'b', 'c', 'd'].map((key, order) => ({ key, order }));
    expect(sortCards(cards, ['c', 'a']).map((c) => c.key)).toEqual(['c', 'a', 'b', 'd']);
    expect(sortCards(cards, []).map((c) => c.key)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('ignores unknown pins', () => {
    const cards = [{ key: 'a', order: 0 }, { key: 'b', order: 1 }];
    expect(sortCards(cards, ['zzz']).map((c) => c.key)).toEqual(['a', 'b']);
  });
});

describe('applyPins', () => {
  const root = () => document.querySelector<HTMLElement>('[data-certs]')!;
  it('reorders, moves the class and toggles the label', () => {
    expect(applyPins(root(), ['e', 'a'])).toBe(true);
    expect(keys()).toEqual(['e', 'a', 'b', 'c', 'd']);
    expect(pinned()).toEqual(['e', 'a']);
    const labels = [...document.querySelectorAll<HTMLElement>('.cert__pin')].map((t) => !t.hidden);
    expect(labels).toEqual([true, true, false, false, false]);
  });
  it('unpinning everything sends each card back to its original place', () => {
    expect(applyPins(root(), [])).toBe(true);
    expect(keys()).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(pinned()).toEqual([]);
  });
  it('does nothing when the pins are the ones already shown', () => {
    expect(applyPins(root(), ['b', 'd'])).toBe(false);
    expect(keys()).toEqual(['b', 'd', 'a', 'c', 'e']);
  });
  it('reports a change when only the pinned flag differs (same order)', () => {
    expect(applyPins(root(), ['b', 'd', 'a'])).toBe(true);
    expect(keys()).toEqual(['b', 'd', 'a', 'c', 'e']);
    expect(pinned()).toEqual(['b', 'd', 'a']);
  });
  it('returns false without a grid', () => {
    document.body.innerHTML = '<div data-certs></div>';
    expect(applyPins(root(), ['a'])).toBe(false);
  });
});

describe('initCertPins', () => {
  it('asks the Worker, reorders and tells certsFilter to re-read', async () => {
    initCertsFilter();
    const fetchFn = ok(['e']);
    await initCertPins(fetchFn as never);
    expect(fetchFn).toHaveBeenCalledWith(PINS_URL, expect.anything());
    expect(keys()).toEqual(['e', 'a', 'b', 'c', 'd']);
    // Con preview=2, «Todas» solo enseña las dos primeras segun el orden NUEVO.
    const visible = [...document.querySelectorAll<HTMLElement>('.cert')].filter((li) => !li.hidden).map((li) => li.dataset.certKey);
    expect(visible).toEqual(['e', 'a']);
  });
  it('keeps the HTML order on HTTP error, network error or bad JSON', async () => {
    for (const f of [
      vi.fn(async () => ({ ok: false }) as Response),
      vi.fn(async () => { throw new Error('offline'); }),
      vi.fn(async () => ({ ok: true, json: async () => ({ nope: 1 }) }) as Response),
      vi.fn(async () => ({ ok: true, json: async () => { throw new Error('no json'); } }) as unknown as Response),
    ]) {
      document.body.innerHTML = HTML;
      await initCertPins(f as never);
      expect(keys()).toEqual(['b', 'd', 'a', 'c', 'e']);
    }
  });
  it('runs once per page and does nothing without the section', async () => {
    const fetchFn = ok(['a']);
    await initCertPins(fetchFn as never);
    await initCertPins(fetchFn as never);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    document.body.innerHTML = '';
    await initCertPins(fetchFn as never);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
