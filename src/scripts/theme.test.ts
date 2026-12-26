import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  applyTheme,
  effectiveTheme,
  getStoredTheme,
  initThemeToggle,
  setTheme,
  toggleTheme,
} from './theme';

function mockSystemDark(dark: boolean, reduceMotion = false): void {
  window.matchMedia = ((query: string) =>
    ({
      matches: query.includes('dark') ? dark : query.includes('reduced-motion') && reduceMotion,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList) as typeof window.matchMedia;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.head.innerHTML = '<meta name="theme-color" content="#000000">';
  document.body.innerHTML = '';
  mockSystemDark(false);
});

describe('getStoredTheme', () => {
  it('returns "system" when nothing is stored', () => {
    expect(getStoredTheme()).toBe('system');
  });

  it('returns the stored explicit choice', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(getStoredTheme()).toBe('dark');
  });

  it('ignores unknown stored values', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    expect(getStoredTheme()).toBe('system');
  });

  it('falls back to "system" when storage throws', () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new Error('blocked');
    };
    try {
      expect(getStoredTheme()).toBe('system');
    } finally {
      Storage.prototype.getItem = original;
    }
  });
});

describe('effectiveTheme', () => {
  it('follows the system when the preference is "system"', () => {
    mockSystemDark(true);
    expect(effectiveTheme('system')).toBe('dark');
    mockSystemDark(false);
    expect(effectiveTheme('system')).toBe('light');
  });

  it('ignores the system when the choice is explicit', () => {
    mockSystemDark(true);
    expect(effectiveTheme('light')).toBe('light');
    mockSystemDark(false);
    expect(effectiveTheme('dark')).toBe('dark');
  });
});

describe('applyTheme', () => {
  it('sets data-theme for explicit choices', () => {
    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('removes data-theme for "system" so CSS follows prefers-color-scheme', () => {
    document.documentElement.dataset.theme = 'dark';
    applyTheme('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('updates the theme-color meta to match the effective theme', () => {
    applyTheme('dark');
    const dark = document.querySelector('meta[name="theme-color"]')?.getAttribute('content');
    applyTheme('light');
    const light = document.querySelector('meta[name="theme-color"]')?.getAttribute('content');
    expect(dark).not.toBe(light);
  });
});

describe('setTheme', () => {
  it('persists an explicit choice and applies it', () => {
    setTheme('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('clears the stored value when going back to "system"', () => {
    setTheme('dark');
    setTheme('system');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('still applies the theme when storage throws', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error('quota');
    };
    try {
      setTheme('dark');
      expect(document.documentElement.dataset.theme).toBe('dark');
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});

describe('toggleTheme', () => {
  it('flips from the effective light theme to dark', () => {
    mockSystemDark(false);
    expect(toggleTheme()).toBe('dark');
    expect(getStoredTheme()).toBe('dark');
  });

  it('flips from the effective dark theme (system) to light', () => {
    mockSystemDark(true);
    expect(toggleTheme()).toBe('light');
    expect(getStoredTheme()).toBe('light');
  });

  it('flips an explicit choice', () => {
    setTheme('dark');
    expect(toggleTheme()).toBe('light');
  });
});

describe('initThemeToggle', () => {
  it('toggles on click and reflects state in aria-pressed', () => {
    document.body.innerHTML = '<button data-theme-toggle aria-pressed="false"></button>';
    mockSystemDark(false);
    initThemeToggle();
    const btn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]')!;
    btn.click();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    btn.click();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
  });

  it('is idempotent: re-initialising does not double the click handler', () => {
    document.body.innerHTML = '<button data-theme-toggle aria-pressed="false"></button>';
    mockSystemDark(false);
    initThemeToggle();
    initThemeToggle();
    document.querySelector<HTMLButtonElement>('[data-theme-toggle]')!.click();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('does nothing when there is no toggle in the page', () => {
    expect(() => initThemeToggle()).not.toThrow();
  });
});

describe('theme toggle view transition', () => {
  const root = document.documentElement;
  let pending: { resolve: () => void; reject: (e: Error) => void }[] = [];
  const start = vi.fn((update: () => void) => {
    update();
    const finished = new Promise<void>((resolve, reject) => pending.push({ resolve, reject }));
    return { finished };
  });

  beforeEach(() => {
    pending = [];
    start.mockClear();
    Object.assign(document, { startViewTransition: start });
    document.body.innerHTML = '<button data-theme-toggle aria-pressed="false"></button>';
    const btn = document.querySelector('button')!;
    btn.getBoundingClientRect = () => ({ x: 100, y: 10, width: 40, height: 20 }) as DOMRect;
    initThemeToggle();
  });
  afterEach(() => {
    delete (document as Partial<Document>).startViewTransition;
    root.classList.remove('theme-vt');
    root.removeAttribute('style');
  });

  const click = () => document.querySelector('button')!.click();
  const flush = () => new Promise((r) => setTimeout(r));

  it('wraps the change and grows from the button centre', async () => {
    click();
    expect(start).toHaveBeenCalledTimes(1);
    expect(root.dataset.theme).toBe('dark');
    expect(document.querySelector('button')!.getAttribute('aria-pressed')).toBe('true');
    expect(root.classList.contains('theme-vt')).toBe(true);
    expect(root.style.getPropertyValue('--vt-x')).toBe('120px');
    expect(root.style.getPropertyValue('--vt-y')).toBe('20px');

    pending[0].resolve();
    await flush();
    expect(root.classList.contains('theme-vt')).toBe(false);
    expect(root.style.getPropertyValue('--vt-x')).toBe('');
    expect(root.style.getPropertyValue('--vt-y')).toBe('');
  });

  it('cleans up when the transition rejects', async () => {
    click();
    pending[0].reject(new Error('skipped'));
    await flush();
    expect(root.classList.contains('theme-vt')).toBe(false);
  });

  it('keeps the class while a newer transition is still running', async () => {
    click();
    click();
    pending[0].resolve();
    await flush();
    expect(root.classList.contains('theme-vt')).toBe(true);
    pending[1].resolve();
    await flush();
    expect(root.classList.contains('theme-vt')).toBe(false);
  });

  it('changes directly with reduced motion', () => {
    mockSystemDark(false, true);
    click();
    expect(start).not.toHaveBeenCalled();
    expect(root.dataset.theme).toBe('dark');
    expect(root.classList.contains('theme-vt')).toBe(false);
  });

  it('changes directly without startViewTransition', () => {
    delete (document as Partial<Document>).startViewTransition;
    click();
    expect(root.dataset.theme).toBe('dark');
    expect(root.classList.contains('theme-vt')).toBe(false);
  });
});

describe('theme-color alignment', () => {
  const read = (f: string) => readFileSync(resolve(process.cwd(), f), 'utf8');
  const tokens = read('src/styles/tokens.css');
  const light = /:root\s*\{[^}]*?--bg:\s*(#[0-9a-f]{6})/i.exec(tokens)?.[1];
  const dark = /data-theme='dark'\]\s*\{[^}]*?--bg:\s*(#[0-9a-f]{6})/i.exec(tokens)?.[1];

  it('reads both --bg values from tokens.css', () => {
    expect(light).toBeTruthy();
    expect(dark).toBeTruthy();
  });

  it('matches --bg in BaseLayout, theme-init.js, theme.ts and cover.ts', () => {
    expect(read('src/layouts/BaseLayout.astro')).toContain(`name="theme-color" content="${light}"`);
    const init = read('public/theme-init.js');
    expect(init).toContain(`'${light}'`);
    expect(init).toContain(`'${dark}'`);
    const ts = read('src/scripts/theme.ts');
    expect(ts).toContain(`light: '${light}'`);
    expect(ts).toContain(`dark: '${dark}'`);
    expect(read('src/lib/cover.ts')).toContain(`bg: '${dark}'`);
  });
});
