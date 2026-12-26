import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { initBlogList, initStaticBlogFilters, BLOG_PAGE_SIZE, escapeHtml, safeUrl, formatDate } from './blog';

function setupGrid(overrides: Partial<Record<string, string>> = {}) {
  document.body.innerHTML = `
    <div id="blog-status" data-state="loading" class="hidden">
      <span id="blog-status-text"></span>
      <button class="status-retry">Reintentar</button>
    </div>
    <div
      id="blog-grid"
      data-api="/api/posts.php"
      data-loading="Cargando"
      data-empty="No hay articulos"
      data-error="Error al cargar"
      data-lang="es"
      data-detail="/blog/post/"
    ></div>
  `;
  const grid = document.getElementById('blog-grid') as HTMLElement;
  for (const [key, value] of Object.entries(overrides)) {
    grid.dataset[key] = value;
  }
  return grid;
}

function mockFetchOnce(response: { ok: boolean; json?: () => Promise<unknown> }) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValueOnce({
      ok: response.ok,
      json: response.json ?? (() => Promise.resolve([])),
    }),
  );
}

const samplePost = {
  id: 1,
  title: 'Deteccion de phishing con Python',
  slug: 'deteccion-phishing-python',
  summary: 'Como automatizar el triage de correos sospechosos.',
  lang: 'es',
  published_at: '2026-01-15 10:00:00',
};

describe('initBlogList()', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('no hace nada si #blog-grid no existe en la pagina', () => {
    document.body.innerHTML = '';
    expect(() => initBlogList()).not.toThrow();
  });

  it('no vuelve a pedir datos si el grid ya esta cargado (guardia anti-doble-init)', () => {
    const grid = setupGrid({ loaded: '1' });
    mockFetchOnce({ ok: true, json: () => Promise.resolve([samplePost]) });

    initBlogList();

    expect(fetch).not.toHaveBeenCalled();
    expect(grid.children.length).toBe(0);
  });

  it('pinta las tarjetas cuando la API devuelve articulos', async () => {
    const grid = setupGrid();
    mockFetchOnce({ ok: true, json: () => Promise.resolve([samplePost]) });

    initBlogList();
    await vi.waitFor(() => expect(grid.children.length).toBeGreaterThan(0));

    expect(grid.dataset.loaded).toBe('1');
    expect(grid.querySelector('article')).not.toBeNull();
    expect(grid.classList.contains('hidden')).toBe(false);
    const status = document.getElementById('blog-status');
    expect(status?.classList.contains('hidden')).toBe(true);
  });

  it('la fila lleva fecha, minutos y categoria en el meta, y el enlace del titulo', async () => {
    const grid = setupGrid();
    mockFetchOnce({
      ok: true,
      json: () => Promise.resolve([{ ...samplePost, read_minutes: 7, category: 'Automatización' }]),
    });

    initBlogList();
    await vi.waitFor(() => expect(grid.children.length).toBeGreaterThan(0));

    const meta = grid.querySelectorAll('.blog-entry-meta > *');
    expect([...meta].map((n) => n.tagName)).toEqual(['TIME', 'SPAN', 'SPAN']);
    expect(meta[1].textContent).toBe('7 min');
    expect(meta[2].textContent).toBe('Automatización');
    const link = grid.querySelector<HTMLAnchorElement>('h2 .blog-entry-link')!;
    expect(link.getAttribute('href')).toBe('/blog/post/deteccion-phishing-python/');
    expect(grid.querySelector('img')).toBeNull();
  });

  it('sin minutos ni categoria el meta solo lleva la fecha', async () => {
    const grid = setupGrid();
    mockFetchOnce({ ok: true, json: () => Promise.resolve([samplePost]) });

    initBlogList();
    await vi.waitFor(() => expect(grid.children.length).toBeGreaterThan(0));

    expect(grid.querySelectorAll('.blog-entry-meta > *').length).toBe(1);
  });

  it('muestra el estado vacio cuando la API devuelve un array vacio', async () => {
    setupGrid();
    mockFetchOnce({ ok: true, json: () => Promise.resolve([]) });

    initBlogList();

    const status = document.getElementById('blog-status') as HTMLElement;
    await vi.waitFor(() => expect(status.getAttribute('data-state')).toBe('empty'));

    expect(document.getElementById('blog-status-text')?.textContent).toBe('No hay articulos');
    expect(status.classList.contains('hidden')).toBe(false);
  });

  it('muestra el estado de error si la respuesta HTTP no es ok', async () => {
    setupGrid();
    mockFetchOnce({ ok: false });

    initBlogList();

    const status = document.getElementById('blog-status') as HTMLElement;
    await vi.waitFor(() => expect(status.getAttribute('data-state')).toBe('error'));

    expect(document.getElementById('blog-status-text')?.textContent).toBe('Error al cargar');
  });

  it('muestra el estado de error si fetch rechaza (sin red)', async () => {
    setupGrid();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('network down')));

    initBlogList();

    const status = document.getElementById('blog-status') as HTMLElement;
    await vi.waitFor(() => expect(status.getAttribute('data-state')).toBe('error'));
  });

  it('el boton de reintento vuelve a pedir los datos sin duplicar el listener', async () => {
    const grid = setupGrid();
    // Primera carga: falla.
    mockFetchOnce({ ok: false });
    initBlogList();

    const status = document.getElementById('blog-status') as HTMLElement;
    await vi.waitFor(() => expect(status.getAttribute('data-state')).toBe('error'));

    // Reintento: ahora la API responde bien.
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([samplePost]) }),
    );
    status.querySelector<HTMLButtonElement>('.status-retry')?.click();

    await vi.waitFor(() => expect(grid.children.length).toBeGreaterThan(0));
    // Un solo click == una sola llamada a fetch en este segundo mock: si el
    // listener se hubiera registrado dos veces, fetch se habria llamado dos
    // veces con el mismo mockResolvedValueOnce y la segunda habria fallado
    // por falta de valor (mock agotado), rompiendo el test.
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('el reintento vuelve a mostrar el estado de carga en vez de quedarse en error (regresion)', async () => {
    const grid = setupGrid();
    mockFetchOnce({ ok: false });
    initBlogList();

    const status = document.getElementById('blog-status') as HTMLElement;
    await vi.waitFor(() => expect(status.getAttribute('data-state')).toBe('error'));

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({ ok: true, json: () => Promise.resolve([samplePost]) }),
    );
    status.querySelector<HTMLButtonElement>('.status-retry')?.click();

    // setState('loading', ...) se ejecuta de forma sincrona al inicio de
    // loadPosts(), antes de esperar la respuesta de fetch.
    expect(status.getAttribute('data-state')).toBe('loading');
    expect(document.getElementById('blog-status-text')?.textContent).toBe('Cargando');

    await vi.waitFor(() => expect(grid.children.length).toBeGreaterThan(0));
    expect(status.classList.contains('hidden')).toBe(true);
  });
});

describe('initStaticBlogFilters()', () => {
  function setupStaticGrid() {
    document.body.innerHTML = `
      <div id="blog-filters">
        <button type="button" class="blog-filter-btn project-filter-btn is-active" data-filter="all">Todos</button>
        <button type="button" class="blog-filter-btn border-bg-border/60" data-filter="python">python</button>
        <button type="button" class="blog-filter-btn border-bg-border/60" data-filter="soc">soc</button>
      </div>
      <div id="blog-grid">
        <article data-category="python"><h2>A</h2></article>
        <article data-category="python"><h2>B</h2></article>
        <article data-category="soc"><h2>C</h2></article>
      </div>
    `;
  }

  it('no lanza si faltan los contenedores', () => {
    document.body.innerHTML = '';
    expect(() => initStaticBlogFilters()).not.toThrow();
  });

  it('oculta las tarjetas que no tienen la categoria seleccionada', () => {
    setupStaticGrid();
    initStaticBlogFilters();

    document.querySelector<HTMLButtonElement>('[data-filter="python"]')?.click();

    const articles = [...document.querySelectorAll<HTMLElement>('#blog-grid article')];
    expect(articles.map((a) => a.classList.contains('hidden'))).toEqual([false, false, true]);
  });

  it('vuelve a mostrar todas las tarjetas al elegir "Todos"', () => {
    setupStaticGrid();
    initStaticBlogFilters();

    document.querySelector<HTMLButtonElement>('[data-filter="soc"]')?.click();
    document.querySelector<HTMLButtonElement>('[data-filter="all"]')?.click();

    const articles = [...document.querySelectorAll<HTMLElement>('#blog-grid article')];
    expect(articles.every((a) => !a.classList.contains('hidden'))).toBe(true);
  });

  it('marca como activo solo el boton pulsado', () => {
    setupStaticGrid();
    initStaticBlogFilters();

    const pythonBtn = document.querySelector<HTMLButtonElement>('[data-filter="python"]')!;
    pythonBtn.click();

    expect(pythonBtn.className).toContain('is-active');
    const allBtn = document.querySelector<HTMLButtonElement>('[data-filter="all"]')!;
    expect(allBtn.className).not.toContain('is-active');
  });

  it('ignora clicks fuera de un boton de filtro', () => {
    setupStaticGrid();
    initStaticBlogFilters();
    const filters = document.getElementById('blog-filters')!;

    expect(() => filters.click()).not.toThrow();
  });
});

describe('listado progresivo (initStaticBlogFilters + #blog-show-more)', () => {
  /** n articulos: los pares "python", los impares "soc". */
  function setup(n: number) {
    const arts = Array.from({ length: n }, (_, i) => `<article data-category="${i % 2 ? 'soc' : 'python'}"><h2>P${i}</h2></article>`).join('');
    document.body.innerHTML = `
      <div id="blog-filters">
        <button type="button" class="blog-filter-btn project-filter-btn is-active" data-filter="all">Todos</button>
        <button type="button" class="blog-filter-btn project-filter-btn" data-filter="python">python</button>
      </div>
      <div id="blog-grid">${arts}</div>
      <div id="blog-show-more-wrap" class="hidden">
        <button id="blog-show-more" aria-expanded="false" data-label-more="Ver mas ({n})" data-label-less="Ver menos">x</button>
      </div>`;
    initStaticBlogFilters();
  }
  const hiddenCount = () => document.querySelectorAll('#blog-grid article.hidden').length;
  const btn = () => document.getElementById('blog-show-more') as HTMLButtonElement;
  const wrap = () => document.getElementById('blog-show-more-wrap')!;

  it('rama larga: oculta el exceso (siguen en el DOM) y ofrece "Ver mas (N)"', () => {
    setup(30);
    expect(document.querySelectorAll('#blog-grid article')).toHaveLength(30);
    expect(hiddenCount()).toBe(30 - BLOG_PAGE_SIZE);
    expect(wrap().classList.contains('hidden')).toBe(false);
    expect(btn().textContent).toBe('Ver mas (18)');
    expect(btn().getAttribute('aria-expanded')).toBe('false');
  });

  it('cada pulsacion revela otras 12; al final pasa a "Ver menos" y contrae', () => {
    setup(30);
    btn().click();
    expect(hiddenCount()).toBe(6);
    expect(btn().textContent).toBe('Ver mas (6)');
    btn().click();
    expect(hiddenCount()).toBe(0);
    expect(btn().textContent).toBe('Ver menos');
    expect(btn().getAttribute('aria-expanded')).toBe('true');
    btn().click();
    expect(hiddenCount()).toBe(30 - BLOG_PAGE_SIZE);
    expect(btn().getAttribute('aria-expanded')).toBe('false');
  });

  it('data-touched: no esta al cargar y aparece al filtrar', () => {
    setup(30);
    const grid = document.getElementById('blog-grid')!;
    expect(grid.dataset.touched).toBeUndefined();
    document.querySelector<HTMLButtonElement>('[data-filter="python"]')!.click();
    expect(grid.dataset.touched).toBe('true');
  });

  it('data-touched: aparece tambien con "Ver mas"', () => {
    setup(30);
    btn().click();
    expect(document.getElementById('blog-grid')!.dataset.touched).toBe('true');
  });

  it('rama corta: con <= 12 entradas no hay boton ni se oculta nada', () => {
    setup(BLOG_PAGE_SIZE);
    expect(hiddenCount()).toBe(0);
    expect(wrap().classList.contains('hidden')).toBe(true);
  });

  it('cambiar de categoria reinicia el limite y cuenta solo las de esa categoria', () => {
    setup(40);
    btn().click();
    expect(hiddenCount()).toBe(40 - 2 * BLOG_PAGE_SIZE);
    document.querySelector<HTMLButtonElement>('[data-filter="python"]')!.click();
    // 20 "python": 12 visibles, 8 ocultas + las 20 "soc" ocultas
    expect(hiddenCount()).toBe(28);
    expect(btn().textContent).toBe('Ver mas (8)');
    document.querySelector<HTMLButtonElement>('[data-filter="all"]')!.click();
    expect(hiddenCount()).toBe(40 - BLOG_PAGE_SIZE);
  });
});

describe('escapeHtml()', () => {
  it('escapa las entidades HTML peligrosas', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt;',
    );
    expect(escapeHtml(`"' & <>`)).toBe('&quot;&#39; &amp; &lt;&gt;');
  });

  it('convierte null/undefined en cadena vacia en vez de "null"/"undefined"', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });
});

describe('safeUrl()', () => {
  it('permite http(s) y rutas relativas', () => {
    expect(safeUrl('https://example.com/img.png')).toBe('https://example.com/img.png');
    expect(safeUrl('/img.png')).toBe('/img.png');
  });

  it('bloquea esquemas ejecutables', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(safeUrl('vbscript:msgbox(1)')).toBe('');
  });

  it('devuelve cadena vacia si no es un string', () => {
    expect(safeUrl(null)).toBe('');
    expect(safeUrl(undefined)).toBe('');
  });
});

describe('formatDate()', () => {
  it('devuelve cadena vacia si no hay fecha', () => {
    expect(formatDate('', 'es')).toBe('');
  });

  it('devuelve la cadena original si la fecha no es valida', () => {
    expect(formatDate('no-es-una-fecha', 'es')).toBe('no-es-una-fecha');
  });

  it('formatea una fecha valida sin lanzar', () => {
    const result = formatDate('2026-01-15 10:00:00', 'es');
    expect(result).not.toBe('');
    expect(result).not.toBe('2026-01-15 10:00:00');
  });
});
