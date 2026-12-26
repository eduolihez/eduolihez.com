import { beforeEach, describe, expect, it } from 'vitest';
import { initCertsFilter, visibleIndexes, type CertItem } from './certsFilter';

const items: CertItem[] = [
  { group: 'trendai', text: 'vision one platform trendai' },
  { group: 'fortinet', text: 'nse 1 fortinet' },
  { group: 'fortinet', text: 'nse 2 fortinet' },
  { group: 'otros', text: 'first certificate cambridge english' },
];

describe('visibleIndexes', () => {
  it('folds to the preview when nothing is filtered', () => {
    expect(visibleIndexes(items, { group: 'all', query: '', expanded: false }, 2)).toEqual([0, 1]);
  });
  it('shows everything once expanded', () => {
    expect(visibleIndexes(items, { group: 'all', query: '', expanded: true }, 2)).toEqual([0, 1, 2, 3]);
  });
  it('filters by group and ignores the preview limit', () => {
    expect(visibleIndexes(items, { group: 'fortinet', query: '', expanded: false }, 1)).toEqual([1, 2]);
  });
  it('searches case-insensitively and combines with the group', () => {
    expect(visibleIndexes(items, { group: 'all', query: ' CAMBRIDGE ', expanded: false }, 1)).toEqual([3]);
    expect(visibleIndexes(items, { group: 'fortinet', query: 'nse 2', expanded: false }, 5)).toEqual([2]);
    expect(visibleIndexes(items, { group: 'trendai', query: 'nse', expanded: false }, 5)).toEqual([]);
  });
});

const li = (group: string, text: string) => `<li class="cert" data-group="${group}" data-text="${text}">x</li>`;

beforeEach(() => {
  document.body.innerHTML = `
    <div data-certs data-preview="2">
      <div class="certs__tools" hidden>
        <button class="chip" data-filter="all" aria-pressed="true">Todas</button>
        <button class="chip" data-filter="fortinet" aria-pressed="false">Fortinet</button>
        <input type="search" />
      </div>
      <ul>${li('trendai', 'a trendai')}${li('fortinet', 'b fortinet')}${li('fortinet', 'c fortinet')}${li('otros', 'd otros')}</ul>
      <p class="certs__status" hidden></p>
      <p class="certs__more" hidden><button data-more aria-expanded="false">Ver</button></p>
    </div>`;
  initCertsFilter();
});

const shown = () => [...document.querySelectorAll<HTMLElement>('.cert')].filter((e) => !e.hidden).length;

describe('initCertsFilter', () => {
  it('reveals the tools and folds to the preview', () => {
    expect(document.querySelector<HTMLElement>('.certs__tools')!.hidden).toBe(false);
    expect(shown()).toBe(2);
    expect(document.querySelector<HTMLElement>('.certs__more')!.hidden).toBe(false);
  });
  it('expands with the more button', () => {
    document.querySelector<HTMLButtonElement>('[data-more]')!.click();
    expect(shown()).toBe(4);
    expect(document.querySelector('[data-more]')!.getAttribute('aria-expanded')).toBe('true');
  });
  it('filters with a chip, marks it pressed and reports the count', () => {
    document.querySelector<HTMLButtonElement>('[data-filter="fortinet"]')!.click();
    expect(shown()).toBe(2);
    expect(document.querySelector('[data-filter="fortinet"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('[data-filter="all"]')!.getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelector('.certs__status')!.textContent).toBe('2 / 4');
    expect(document.querySelector<HTMLElement>('.certs__more')!.hidden).toBe(true);
  });
  it('searches while typing', () => {
    const input = document.querySelector<HTMLInputElement>('input')!;
    input.value = 'otros';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(shown()).toBe(1);
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(shown()).toBe(2);
  });
  it('sets data-touched only after the user interacts', () => {
    const root = document.querySelector<HTMLElement>('[data-certs]')!;
    root.dispatchEvent(new Event('certs:reorder'));
    expect(root.dataset.touched).toBeUndefined();
    document.querySelector<HTMLButtonElement>('[data-filter="fortinet"]')!.click();
    expect(root.dataset.touched).toBe('true');
  });
  it.each([
    ['the search box', () => document.querySelector('input')!.dispatchEvent(new Event('input'))],
    ['the more button', () => document.querySelector<HTMLButtonElement>('[data-more]')!.click()],
  ])('sets data-touched from %s', (_name, act) => {
    act();
    expect(document.querySelector<HTMLElement>('[data-certs]')!.dataset.touched).toBe('true');
  });
});
