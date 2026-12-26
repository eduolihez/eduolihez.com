/**
 * Filtros de la rejilla de certificaciones (<div data-certs> en Certifications.astro).
 *
 * El HTML trae las certificaciones todas visibles (sin JS se leen enteras).
 * Aqui se muestran las herramientas (chips por emisor y buscador), se pliega a
 * las primeras `data-preview` y se actualiza el aviso «Mostrando n de total».
 */

export interface CertState {
  group: string; // 'all' o clave del emisor
  query: string;
  expanded: boolean;
}

export interface CertItem {
  group: string;
  text: string;
}

/** Indices visibles segun el estado. Con filtro o busqueda activos no se pliega. */
export function visibleIndexes(items: CertItem[], state: CertState, preview: number): number[] {
  const q = state.query.trim().toLowerCase();
  const filtering = state.group !== 'all' || q !== '';
  const hits = items.flatMap((it, i) =>
    (state.group === 'all' || it.group === state.group) && (q === '' || it.text.includes(q)) ? [i] : [],
  );
  return filtering || state.expanded ? hits : hits.slice(0, preview);
}

let bound: AbortController | null = null;

export function initCertsFilter(): void {
  const root = document.querySelector<HTMLElement>('[data-certs]');
  if (!root || root.dataset.certsReady) return;
  root.dataset.certsReady = 'true';
  bound?.abort();
  bound = new AbortController();
  const { signal } = bound;

  // Las tarjetas pueden cambiar de orden despues (certPins.ts): se relee en `certs:reorder`.
  let lis: HTMLElement[] = [];
  let items: CertItem[] = [];
  function readItems(): void {
    lis = [...root!.querySelectorAll<HTMLElement>('.cert')];
    items = lis.map((li) => ({ group: li.dataset.group ?? '', text: li.dataset.text ?? '' }));
  }
  readItems();
  const preview = Number(root.dataset.preview) || 12;
  const tools = root.querySelector<HTMLElement>('.certs__tools');
  const moreWrap = root.querySelector<HTMLElement>('.certs__more');
  const moreBtn = root.querySelector<HTMLButtonElement>('[data-more]');
  const status = root.querySelector<HTMLElement>('.certs__status');
  const input = root.querySelector<HTMLInputElement>('input[type="search"]');
  const chips = [...root.querySelectorAll<HTMLButtonElement>('.chip[data-filter]')];
  const state: CertState = { group: 'all', query: '', expanded: false };

  function render(): void {
    const shown = new Set(visibleIndexes(items, state, preview));
    lis.forEach((li, i) => {
      li.hidden = !shown.has(i);
    });
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === state.group)));
    const filtering = state.group !== 'all' || state.query.trim() !== '';
    if (moreWrap) moreWrap.hidden = filtering || items.length <= preview;
    if (moreBtn) moreBtn.setAttribute('aria-expanded', String(state.expanded));
    if (status) {
      status.hidden = !filtering;
      status.textContent = filtering ? `${shown.size} / ${items.length}` : '';
    }
  }

  chips.forEach((chip) =>
    chip.addEventListener(
      'click',
      () => {
        state.group = chip.dataset.filter ?? 'all';
        root.dataset.touched = 'true';
        render();
      },
      { signal },
    ),
  );
  input?.addEventListener(
    'input',
    () => {
      state.query = input.value;
      root.dataset.touched = 'true';
      render();
    },
    { signal },
  );
  moreBtn?.addEventListener(
    'click',
    () => {
      state.expanded = !state.expanded;
      root.dataset.touched = 'true'; // motion.css funde las tarjetas solo tras interactuar
      render();
    },
    { signal },
  );

  root.addEventListener(
    'certs:reorder',
    () => {
      readItems();
      render();
    },
    { signal },
  );

  if (tools) tools.hidden = false;
  render();
}
