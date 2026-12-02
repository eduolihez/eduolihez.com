/**
 * evidence.ts - Tabla de pruebas de la portada (E-01...E-nn).
 *
 * - `linkAttrs`: los enlaces externos (https) abren en pestana nueva con
 *   rel="noopener noreferrer"; los archivos locales (/certificaciones/...)
 *   se abren en la misma pestana y sin rel.
 * - `evidenceAnchor` / `permalink`: cada evidencia tiene un ancla propia
 *   (#e-01). Sin JS el ancla ya es un enlace permanente; con JS, ademas, el
 *   enlace de la ficha copia la URL al portapapeles y lo anuncia.
 * - `initEvidenceTable`: mejora progresiva de EvidenceTable.astro. Sin JS cada
 *   celda es un enlace a su fuente y la leyenda una lista. Con JS: abrir la
 *   ficha (clic, Enter o permalink #e-nn al cargar), filtrar por familia,
 *   flechas para recorrer las celdas y Esc para cerrar.
 *
 * No importa config.ts: los datos de cada celda viajan en atributos data-*.
 */

export interface LinkAttrs {
  external: boolean;
  target?: '_blank';
  rel?: 'noopener noreferrer';
}

/** Atributos del enlace "Verificar" segun la URL sea externa o local. */
export function linkAttrs(href: string): LinkAttrs {
  if (/^https?:\/\//i.test(href)) {
    return { external: true, target: '_blank', rel: 'noopener noreferrer' };
  }
  return { external: false };
}

/** Tipo de fuente que ve el visitante: Credly (insignia) o PDF (archivo). Otra cosa: null. */
export function sourceType(href: string): 'Credly' | 'PDF' | null {
  if (/^https:\/\/([a-z0-9-]+\.)*credly\.com\//i.test(href)) return 'Credly';
  if (/\.pdf([?#]|$)/i.test(href)) return 'PDF';
  return null;
}

export type SourceKind = 'credly' | 'pdf' | 'image' | 'github' | 'section' | 'page' | 'web';

/** Tipo de fuente para el texto "Fuente" de la ficha. */
export function sourceKind(href: string): SourceKind {
  if (href.startsWith('#')) return 'section';
  if (sourceType(href) === 'Credly') return 'credly';
  if (sourceType(href) === 'PDF') return 'pdf';
  if (/\.(jpe?g|png|webp)([?#]|$)/i.test(href)) return 'image';
  if (/^https:\/\/github\.com\//i.test(href)) return 'github';
  if (href.startsWith('/')) return 'page';
  return 'web';
}

/** Id del ancla de una evidencia: "E-01" -> "e-01". */
export function evidenceAnchor(id: string): string {
  return id.toLowerCase();
}

/** URL absoluta de una evidencia, sin hash previo: base#e-01. */
export function permalink(base: string, id: string): string {
  return `${base.split('#')[0]}#${evidenceAnchor(id)}`;
}

type Clipboard = Pick<globalThis.Clipboard, 'writeText'> | undefined;

/**
 * Engancha "copiar enlace" a los [data-evidence-copy] de `root`. No impide la
 * navegacion al ancla (sigue siendo un permalink normal). Devuelve cuantos
 * enlaces ha preparado. Idempotente: no duplica oyentes en astro:page-load.
 */
export function initEvidenceCopy(
  root: ParentNode = document,
  clipboard: Clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined,
): number {
  const live = root.querySelector<HTMLElement>('[data-evidence-live]');
  const links = root.querySelectorAll<HTMLAnchorElement>('a[data-evidence-copy]');
  let count = 0;
  links.forEach((a) => {
    if (a.dataset.evidenceReady === '1') return;
    a.dataset.evidenceReady = '1';
    count++;
    a.addEventListener('click', () => {
      if (!clipboard) return;
      const id = a.dataset.evidenceCopy ?? '';
      const url = permalink(window.location.href, id);
      clipboard.writeText(url).then(
        () => {
          if (live) live.textContent = `${live.dataset.copiedText ?? ''} ${url}`.trim();
        },
        () => {
          /* Sin permiso de portapapeles: el ancla ya cambia la URL. */
        },
      );
    });
  });
  return count;
}

/**
 * Celda destino al pulsar una tecla en una rejilla de `count` celdas y `cols`
 * columnas (indices sobre las celdas visibles). null = la tecla no mueve.
 */
export function nextIndex(i: number, key: string, count: number, cols: number): number | null {
  const c = Math.max(1, cols);
  let n: number;
  if (key === 'ArrowRight') n = i + 1;
  else if (key === 'ArrowLeft') n = i - 1;
  else if (key === 'ArrowDown') n = i + c;
  else if (key === 'ArrowUp') n = i - c;
  else if (key === 'Home') n = 0;
  else if (key === 'End') n = count - 1;
  else return null;
  return n >= 0 && n < count ? n : null;
}

/** Columnas reales de la rejilla (CSS grid). 1 si no se puede medir. */
export function columnsOf(el: Element): number {
  const tpl = getComputedStyle(el).gridTemplateColumns || '';
  return tpl.split(' ').filter((s) => s && s !== 'none').length || 1;
}

export interface EvidenceTableApi {
  open(id: string): boolean;
  close(): void;
  filter(family: string): void;
  isOpen(): boolean;
}

export interface EvidenceTableOptions {
  /** Columnas actuales de la rejilla (por defecto se miden con CSS). */
  columns?: () => number;
  clipboard?: Clipboard;
}

const PERMALINK_HASH = /^#e-\d\d$/;

// Oyentes globales (window/document) del init anterior: si la tabla se vuelve
// a pintar (otro DOM en astro:page-load) se desenganchan para no acumularlos.
let bound: AbortController | null = null;

/** Texto de la region viva del filtro: "Mostrando {n} de {m}: {f}". */
export function filterStatus(template: string, n: number, m: number, family: string): string {
  return template.replace('{n}', String(n)).replace('{m}', String(m)).replace('{f}', family);
}

/** Elementos enfocables visibles dentro de `root`, en orden de tabulacion del DOM. */
export function focusables(root: Element): HTMLElement[] {
  return [
    ...root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
  ].filter((el) => !el.closest('[hidden]'));
}

/** Fuente en esta misma web (#seccion o pagina local que no es un archivo). */
export function isOnSite(href: string): boolean {
  const k = sourceKind(href);
  return k === 'section' || k === 'page';
}

/**
 * Engancha la tabla de pruebas dentro de `root`. Devuelve null si no hay tabla
 * o ya estaba enganchada (idempotente en astro:page-load).
 */
export function initEvidenceTable(
  root: ParentNode = document,
  opts: EvidenceTableOptions = {},
): EvidenceTableApi | null {
  const wrap = root.querySelector<HTMLElement>('[data-evt]');
  if (!wrap || wrap.dataset.evtReady === '1') return null;
  const list = wrap.querySelector<HTMLElement>('[data-evt-list]');
  const sheet = wrap.querySelector<HTMLElement>('[data-evt-sheet]');
  if (!list || !sheet) return null;
  wrap.dataset.evtReady = '1';
  bound?.abort();
  bound = new AbortController();
  const { signal } = bound;

  const columns = opts.columns ?? (() => columnsOf(list));
  const cells = [...list.querySelectorAll<HTMLAnchorElement>('a[data-evt-cell]')];
  const q = <T extends Element = HTMLElement>(sel: string) => sheet.querySelector<T>(sel);
  const visible = () => cells.filter((c) => !c.closest('li')?.hidden);
  const byId = (id: string) => cells.find((c) => c.dataset.evtCell === id);

  // La ficha pasa a <body>: asi el resto de la pagina puede quedar inert
  // (foco atrapado) sin dejar inert la propia ficha.
  const doc = sheet.ownerDocument;
  doc.body.appendChild(sheet);
  initEvidenceCopy(sheet, 'clipboard' in opts ? opts.clipboard : navigator.clipboard);

  let current: HTMLAnchorElement | null = null;
  const inerted: Element[] = [];
  const setInert = (on: boolean) => {
    if (!on) {
      inerted.splice(0).forEach((el) => el.removeAttribute('inert'));
      return;
    }
    [...doc.body.children].forEach((el) => {
      if (el === sheet || el.tagName === 'SCRIPT' || el.hasAttribute('inert')) return;
      el.setAttribute('inert', '');
      inerted.push(el);
    });
  };

  const setText = (sel: string, text: string) => {
    const el = q(sel);
    if (el) el.textContent = text;
  };
  const setRow = (name: string, value: string, label?: string) => {
    const row = q(`[data-evt-row="${name}"]`);
    if (!row) return;
    row.hidden = !value;
    const dd = row.querySelector('dd');
    if (dd) dd.textContent = value;
    const dt = row.querySelector('dt');
    if (dt && label) dt.textContent = label;
  };

  const fill = (cell: HTMLAnchorElement) => {
    const d = cell.dataset;
    const id = d.evtCell ?? '';
    sheet.dataset.family = d.family ?? '';
    setText('[data-evt-sheet-ref]', `${id} · ${d.familyLabel ?? ''}`);
    setText('[data-evt-sheet-symbol]', d.symbol ?? '');
    setText('[data-evt-sheet-id]', id);
    setText('[data-evt-sheet-year]', d.year ?? '');
    setText('[data-evt-sheet-name]', d.name ?? '');
    setRow('family', d.familyLabel ?? '');
    const issuerLabel = d.family === 'experience' ? sheet.dataset.labelCompany : sheet.dataset.labelIssuer;
    setRow('issuer', d.issuer ?? '', issuerLabel);
    setRow('year', d.year ?? '');
    setRow('source', d.source ?? '');
    const perma = q<HTMLAnchorElement>('[data-evt-sheet-perma]');
    if (perma) {
      perma.setAttribute('href', `#${evidenceAnchor(id)}`);
      perma.dataset.evidenceCopy = id;
      // Solo el texto visible: el prefijo sr-only da el nombre accesible.
      const text = perma.querySelector('[data-evt-sheet-perma-text]') ?? perma;
      text.textContent = permalink(`${location.host}${location.pathname}`, id);
    }
    const verify = q<HTMLAnchorElement>('[data-evt-verify]');
    if (verify) {
      const href = cell.getAttribute('href') ?? '';
      const attrs = linkAttrs(href);
      verify.setAttribute('href', href);
      // "Verificar" solo para fuentes externas o archivos; en la propia web, "Ver en la pagina".
      const label = isOnSite(href) ? sheet.dataset.labelView : sheet.dataset.labelVerify;
      if (label) verify.textContent = label;
      if (attrs.target && attrs.rel) {
        verify.target = attrs.target;
        verify.rel = attrs.rel;
      } else {
        verify.removeAttribute('target');
        verify.removeAttribute('rel');
      }
    }
  };

  const isOpen = () => !sheet.hidden;

  function filter(family: string) {
    const all = family === 'all';
    cells.forEach((c) => {
      const li = c.closest('li');
      if (li) li.hidden = !all && c.dataset.family !== family;
    });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.family === (all ? 'all' : family))));
    wrap!.dataset.filter = family;
    if (status) {
      const li = wrap!.querySelector<HTMLElement>(`[data-evt-legend] li[data-family="${all ? 'all' : family}"]`);
      status.textContent = filterStatus(status.dataset.template ?? '', visible().length, cells.length, li?.dataset.label ?? family);
    }
  }
  const status = wrap.querySelector<HTMLElement>('[data-evt-status]');

  const open = (id: string): boolean => {
    const cell = byId(id);
    if (!cell) return false;
    if (cell.closest('li')?.hidden) filter('all');
    current?.removeAttribute('aria-current');
    current = cell;
    cell.setAttribute('aria-current', 'true');
    fill(cell);
    wrap.classList.add('is-open');
    if (!isOpen()) {
      setInert(true);
      sheet.hidden = false;
    }
    q('[data-evt-close]')?.focus();
    const hash = `#${evidenceAnchor(id)}`;
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
    return true;
  };

  const close = () => {
    if (!isOpen()) return;
    sheet.hidden = true;
    setInert(false);
    wrap.classList.remove('is-open');
    const cell = current;
    cell?.removeAttribute('aria-current');
    current = null;
    if (PERMALINK_HASH.test(location.hash)) {
      history.replaceState(history.state, '', `${location.pathname}${location.search}`);
    }
    cell?.focus({ preventScroll: true });
  };

  const step = (dir: 1 | -1) => {
    const vis = visible();
    const i = current ? vis.indexOf(current) : -1;
    if (i < 0) return;
    open(vis[(i + dir + vis.length) % vis.length].dataset.evtCell ?? '');
  };

  // --- Leyenda: sin JS es una lista; con JS cada familia es un boton de filtro. ---
  const buttons: HTMLButtonElement[] = [];
  wrap.querySelectorAll<HTMLElement>('[data-evt-legend] li[data-family]').forEach((li) => {
    const key = li.querySelector('.evt-key');
    if (!key) return;
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = key.className;
    btn.dataset.family = li.dataset.family;
    btn.setAttribute('aria-pressed', String(li.dataset.family === 'all'));
    while (key.firstChild) btn.appendChild(key.firstChild);
    key.replaceWith(btn);
    buttons.push(btn);
    btn.addEventListener('click', () => {
      const f = btn.dataset.family ?? 'all';
      filter(btn.getAttribute('aria-pressed') === 'true' ? 'all' : f);
    });
  });
  if (buttons.length) wrap.classList.add('has-filter');

  // --- Eventos ---
  list.addEventListener('click', (e) => {
    const cell = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[data-evt-cell]');
    if (!cell) return;
    const me = e as MouseEvent;
    if (me.button > 0 || me.ctrlKey || me.metaKey || me.shiftKey || me.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    open(cell.dataset.evtCell ?? '');
  });

  list.addEventListener('keydown', (e) => {
    const cell = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[data-evt-cell]');
    if (!cell) return;
    const vis = visible();
    const n = nextIndex(vis.indexOf(cell), e.key, vis.length, columns());
    if (n === null) return;
    e.preventDefault();
    vis[n].focus();
  });

  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // Foco atrapado: Tab y Mayus+Tab dan la vuelta dentro de la ficha.
      const items = focusables(sheet);
      const first = items[0];
      const last = items[items.length - 1];
      const active = doc.activeElement;
      if (e.shiftKey && (active === first || !sheet.contains(active))) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && (active === last || !sheet.contains(active))) {
        e.preventDefault();
        first?.focus();
      }
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  q('[data-evt-close]')?.addEventListener('click', close);
  q('[data-evt-verify]')?.addEventListener('click', (e) => {
    // Fuente en esta misma pagina (#experiencia): se cierra y se deja navegar.
    const href = (e.currentTarget as HTMLAnchorElement).getAttribute('href') ?? '';
    if (href.startsWith('#')) close();
  });
  // Clic fuera de la ficha (el resto esta inert, el clic llega a <body>).
  doc.addEventListener(
    'click',
    (e) => {
      if (isOpen() && !sheet.contains(e.target as Node)) close();
    },
    { signal },
  );

  const fromHash = () => {
    if (!PERMALINK_HASH.test(location.hash)) return;
    const id = location.hash.slice(1).toUpperCase();
    if (current?.dataset.evtCell !== id) open(id);
  };
  window.addEventListener('hashchange', fromHash, { signal });
  fromHash();

  return { open, close, filter, isOpen };
}
