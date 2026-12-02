import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  sourceType,
  sourceKind,
  linkAttrs,
  evidenceAnchor,
  permalink,
  initEvidenceCopy,
  nextIndex,
  columnsOf,
  initEvidenceTable,
  isOnSite,
  filterStatus,
  focusables,
} from './evidence';

const TABLE = `
  <main id="main">
    <div data-evt>
      <ul data-evt-list>
        <li id="e-05"><a href="#experiencia" data-evt-cell="E-05" data-family="experience" data-family-label="Experiencia"
          data-name="Analista" data-issuer="Dagram" data-year="2026" data-symbol="An" data-source="Seccion">E-05</a></li>
        <li id="e-01"><a href="https://www.credly.com/badges/x" data-evt-cell="E-01" data-family="certification"
          data-family-label="Certificacion" data-name="Azure" data-issuer="Microsoft" data-year="2026" data-symbol="Az" data-source="Credly">E-01</a></li>
        <li id="e-03"><a href="/a.pdf" data-evt-cell="E-03" data-family="certification" data-family-label="Certificacion"
          data-name="Vision" data-issuer="Trend" data-year="" data-symbol="Va" data-source="PDF">E-03</a></li>
        <li id="e-12"><a href="https://github.com/x" data-evt-cell="E-12" data-family="project" data-family-label="Proyecto"
          data-name="CREM" data-issuer="" data-year="" data-symbol="Cr" data-source="GitHub">E-12</a></li>
      </ul>
      <ul data-evt-legend>
        <li data-family="all" data-label="Todo"><span class="evt-key">Todo <b>4</b></span></li>
        <li data-family="certification" data-label="Certificaciones"><span class="evt-key">Cert <b>2</b></span></li>
        <li data-family="tool"></li>
      </ul>
      <p role="status" data-evt-status data-template="Mostrando {n} de {m}: {f}"></p>
      <div data-evt-sheet hidden data-label-issuer="Emisor" data-label-company="Empresa"
        data-label-verify="Verificar" data-label-view="Ver en la pagina">
        <span data-evt-sheet-ref></span><button type="button" data-evt-close>Cerrar</button>
        <strong data-evt-sheet-symbol></strong><span data-evt-sheet-id></span><span data-evt-sheet-year></span>
        <h2 data-evt-sheet-name></h2>
        <dl>
          <div data-evt-row="family"><dt>Familia</dt><dd></dd></div>
          <div data-evt-row="issuer"><dt>Emisor</dt><dd></dd></div>
          <div data-evt-row="year"><dt>Ano</dt><dd></dd></div>
          <div data-evt-row="source"><dt>Fuente</dt><dd></dd></div>
          <div><dt>Enlace</dt><dd><a href="#perfil" data-evt-sheet-perma data-evidence-copy=""><span>Enlace permanente: </span><span data-evt-sheet-perma-text>#</span></a></dd></div>
        </dl>
        <a href="#perfil" data-evt-verify>Verificar</a>
        <p data-evidence-live data-copied-text="Copiado:"></p>
      </div>
    </div>
  </main>`;

function mountTable(hash = '') {
  history.replaceState(null, '', `/${hash}`);
  document.body.innerHTML = TABLE;
  const writeText = vi.fn().mockResolvedValue(undefined);
  const api = initEvidenceTable(document, { columns: () => 2, clipboard: { writeText } })!;
  const cell = (id: string) => document.querySelector<HTMLAnchorElement>(`[data-evt-cell="${id}"]`)!;
  const sheet = document.querySelector<HTMLElement>('[data-evt-sheet]')!;
  const key = (el: Element, k: string) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  return { api, cell, sheet, key, writeText };
}

describe('nextIndex()', () => {
  it('flechas, Home y End dentro de los limites', () => {
    expect(nextIndex(0, 'ArrowRight', 5, 3)).toBe(1);
    expect(nextIndex(1, 'ArrowLeft', 5, 3)).toBe(0);
    expect(nextIndex(0, 'ArrowDown', 5, 3)).toBe(3);
    expect(nextIndex(4, 'ArrowUp', 5, 3)).toBe(1);
    expect(nextIndex(3, 'Home', 5, 3)).toBe(0);
    expect(nextIndex(0, 'End', 5, 3)).toBe(4);
  });
  it('null fuera de los limites o con otra tecla', () => {
    expect(nextIndex(4, 'ArrowRight', 5, 3)).toBeNull();
    expect(nextIndex(0, 'ArrowLeft', 5, 3)).toBeNull();
    expect(nextIndex(3, 'ArrowDown', 5, 3)).toBeNull();
    expect(nextIndex(1, 'ArrowUp', 5, 3)).toBeNull();
    expect(nextIndex(0, 'a', 5, 3)).toBeNull();
  });
  it('columnas < 1 cuentan como 1', () => {
    expect(nextIndex(0, 'ArrowDown', 5, 0)).toBe(1);
  });
});

describe('columnsOf()', () => {
  it('cuenta las pistas del grid y cae a 1 sin layout', () => {
    const el = document.createElement('div');
    el.style.gridTemplateColumns = '10px 10px 10px';
    document.body.appendChild(el);
    expect(columnsOf(el)).toBe(3);
    el.style.gridTemplateColumns = '';
    expect(columnsOf(el)).toBe(1);
    el.remove();
  });
});

describe('sourceKind()', () => {
  it.each([
    ['#experiencia', 'section'],
    ['https://www.credly.com/badges/a', 'credly'],
    ['/a.pdf', 'pdf'],
    ['/certificaciones/First%20Certificate.jpg', 'image'],
    ['https://github.com/eduolihez/x', 'github'],
    ['/apps/nowait/', 'page'],
    ['https://example.com/', 'web'],
  ])('%s -> %s', (href, kind) => {
    expect(sourceKind(href)).toBe(kind);
  });
});

describe('initEvidenceTable()', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    history.replaceState(null, '', '/');
  });

  it('sin tabla o ya iniciada devuelve null', () => {
    document.body.innerHTML = '<p></p>';
    expect(initEvidenceTable()).toBeNull();
    mountTable();
    expect(initEvidenceTable(document)).toBeNull();
  });

  it('sin lista o sin ficha devuelve null', () => {
    document.body.innerHTML = '<div data-evt></div>';
    expect(initEvidenceTable(document)).toBeNull();
  });

  it('clic abre la ficha con los datos de la celda, permalink y foco en cerrar', () => {
    const { cell, sheet, api } = mountTable();
    cell('E-01').click();
    expect(api.isOpen()).toBe(true);
    expect(sheet.hidden).toBe(false);
    expect(sheet.parentElement).toBe(document.body);
    expect(sheet.dataset.family).toBe('certification');
    expect(sheet.querySelector('[data-evt-sheet-name]')!.textContent).toBe('Azure');
    expect(sheet.querySelector('[data-evt-sheet-ref]')!.textContent).toBe('E-01 · Certificacion');
    expect(sheet.querySelector('[data-evt-row="issuer"] dt')!.textContent).toBe('Emisor');
    const verify = sheet.querySelector<HTMLAnchorElement>('[data-evt-verify]')!;
    expect(verify.getAttribute('href')).toBe('https://www.credly.com/badges/x');
    expect(verify.target).toBe('_blank');
    expect(cell('E-01').getAttribute('aria-current')).toBe('true');
    expect(document.querySelector('main')!.hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(sheet.querySelector('[data-evt-close]'));
    expect(location.hash).toBe('#e-01');
  });

  it('ficha de puesto: etiqueta Empresa; sin ano oculta la fila; fuente local sin target', () => {
    const { cell, sheet, api } = mountTable();
    api.open('E-05');
    expect(sheet.querySelector('[data-evt-row="issuer"] dt')!.textContent).toBe('Empresa');
    api.open('E-03');
    expect(sheet.querySelector<HTMLElement>('[data-evt-row="year"]')!.hidden).toBe(true);
    expect(sheet.querySelector<HTMLAnchorElement>('[data-evt-verify]')!.hasAttribute('target')).toBe(false);
    expect(cell('E-05').hasAttribute('aria-current')).toBe(false);
  });

  it('Esc cierra, devuelve el foco a la celda, quita inert y el hash', () => {
    const { cell, sheet, key, api } = mountTable();
    cell('E-01').click();
    key(sheet, 'Escape');
    expect(api.isOpen()).toBe(false);
    expect(document.activeElement).toBe(cell('E-01'));
    expect(document.querySelector('main')!.hasAttribute('inert')).toBe(false);
    expect(cell('E-01').hasAttribute('aria-current')).toBe(false);
    expect(location.hash).toBe('');
    api.close(); // cerrar dos veces no falla
  });

  it('boton cerrar y clic fuera cierran', () => {
    const { cell, sheet, api } = mountTable();
    cell('E-01').click();
    sheet.querySelector<HTMLButtonElement>('[data-evt-close]')!.click();
    expect(api.isOpen()).toBe(false);
    cell('E-01').click();
    document.body.click();
    expect(api.isOpen()).toBe(false);
  });

  it('Verificar con fuente #seccion cierra la ficha; con fuente externa no', () => {
    const { sheet, api } = mountTable();
    api.open('E-01');
    sheet.querySelector<HTMLAnchorElement>('[data-evt-verify]')!.dispatchEvent(new MouseEvent('click', { cancelable: true }));
    expect(api.isOpen()).toBe(true);
    api.open('E-05');
    sheet.querySelector<HTMLAnchorElement>('[data-evt-verify]')!.click();
    expect(api.isOpen()).toBe(false);
  });

  it('flechas dentro de la ficha recorren las celdas (con vuelta)', () => {
    const { sheet, key, api } = mountTable();
    api.open('E-12');
    key(sheet, 'ArrowRight');
    expect(sheet.querySelector('[data-evt-sheet-id]')!.textContent).toBe('E-05');
    key(sheet, 'ArrowLeft');
    expect(sheet.querySelector('[data-evt-sheet-id]')!.textContent).toBe('E-12');
    key(sheet, 'Tab'); // otra tecla: nada
    expect(api.isOpen()).toBe(true);
  });

  it('clic con modificador deja la navegacion normal', () => {
    const { cell, api } = mountTable();
    cell('E-01').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));
    expect(api.isOpen()).toBe(false);
  });

  it('teclado en la tabla: flechas mueven el foco segun las columnas', () => {
    const { cell, key } = mountTable();
    cell('E-05').focus();
    key(cell('E-05'), 'ArrowRight');
    expect(document.activeElement).toBe(cell('E-01'));
    key(cell('E-01'), 'ArrowDown');
    expect(document.activeElement).toBe(cell('E-12'));
    key(cell('E-12'), 'ArrowDown'); // fuera: no se mueve
    expect(document.activeElement).toBe(cell('E-12'));
  });

  it('Enter abre la ficha (el enlace emite click)', () => {
    const { cell, api } = mountTable();
    cell('E-03').focus();
    cell('E-03').click();
    expect(api.isOpen()).toBe(true);
  });

  it('permalink #e-nn al cargar abre la ficha; uno inexistente no', () => {
    expect(mountTable('#e-03').api.isOpen()).toBe(true);
    document.body.innerHTML = '';
    expect(mountTable('#e-99').api.isOpen()).toBe(false);
  });

  it('hashchange a otro permalink abre esa celda', () => {
    const { api, sheet } = mountTable();
    history.replaceState(null, '', '/#e-12');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(api.isOpen()).toBe(true);
    expect(sheet.querySelector('[data-evt-sheet-id]')!.textContent).toBe('E-12');
  });

  it('la leyenda pasa a botones y filtra por familia; pulsar de nuevo vuelve a todo', () => {
    const { cell } = mountTable();
    const btns = [...document.querySelectorAll<HTMLButtonElement>('[data-evt-legend] button')];
    expect(btns.map((b) => b.dataset.family)).toEqual(['all', 'certification']);
    expect(btns[0].getAttribute('aria-pressed')).toBe('true');
    btns[1].click();
    expect(cell('E-05').closest('li')!.hidden).toBe(true);
    expect(cell('E-01').closest('li')!.hidden).toBe(false);
    expect(btns[1].getAttribute('aria-pressed')).toBe('true');
    expect(btns[0].getAttribute('aria-pressed')).toBe('false');
    btns[1].click();
    expect(cell('E-05').closest('li')!.hidden).toBe(false);
    expect(btns[0].getAttribute('aria-pressed')).toBe('true');
  });

  it('abrir una celda filtrada quita el filtro', () => {
    const { cell, api } = mountTable();
    api.filter('project');
    expect(cell('E-01').closest('li')!.hidden).toBe(true);
    api.open('E-01');
    expect(cell('E-01').closest('li')!.hidden).toBe(false);
    expect(api.open('E-77')).toBe(false);
  });

  it('el enlace de la ficha copia el permalink', async () => {
    const { sheet, writeText, api } = mountTable();
    api.open('E-12');
    const perma = sheet.querySelector<HTMLAnchorElement>('[data-evt-sheet-perma]')!;
    expect(perma.getAttribute('href')).toBe('#e-12');
    perma.click();
    await flush();
    expect(writeText).toHaveBeenCalledWith(permalink(window.location.href, 'E-12'));
  });

  it('el boton dice Verificar solo con fuente externa o archivo; en la propia web, Ver en la pagina', () => {
    const { sheet, api } = mountTable();
    const verify = sheet.querySelector<HTMLAnchorElement>('[data-evt-verify]')!;
    api.open('E-01');
    expect(verify.textContent).toBe('Verificar');
    api.open('E-03');
    expect(verify.textContent).toBe('Verificar');
    api.open('E-05');
    expect(verify.textContent).toBe('Ver en la pagina');
  });

  it('isOnSite: secciones y paginas locales si; PDF y externas no', () => {
    expect(isOnSite('#habilidades')).toBe(true);
    expect(isOnSite('/apps/nowait/')).toBe(true);
    expect(isOnSite('/a.pdf')).toBe(false);
    expect(isOnSite('https://github.com/x')).toBe(false);
  });

  it('un segundo init (otro DOM) desengancha los oyentes globales del anterior', () => {
    const first = mountTable().api;
    const second = mountTable().api; // vuelve a pintar el DOM e inicia de nuevo
    history.replaceState(null, '', '/#e-12');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(second.isOpen()).toBe(true);
    expect(first.isOpen()).toBe(false);
    // Clic fuera: solo reacciona el init vigente (el antiguo no tiene ficha abierta).
    document.body.click();
    expect(second.isOpen()).toBe(false);
  });

  it('filtrar anuncia "Mostrando N de M: familia" en la region status', () => {
    mountTable();
    const status = document.querySelector('[data-evt-status]')!;
    const btns = [...document.querySelectorAll<HTMLButtonElement>('[data-evt-legend] button')];
    btns[1].click();
    expect(status.textContent).toBe('Mostrando 2 de 4: Certificaciones');
    btns[1].click();
    expect(status.textContent).toBe('Mostrando 4 de 4: Todo');
  });

  it('filterStatus sustituye los huecos', () => {
    expect(filterStatus('Showing {n} of {m}: {f}', 3, 20, 'Tools')).toBe('Showing 3 of 20: Tools');
  });

  it('Tab y Mayus+Tab dan la vuelta dentro de la ficha', () => {
    const { sheet, api } = mountTable();
    api.open('E-01');
    const items = focusables(sheet);
    expect(items[0]).toBe(sheet.querySelector('[data-evt-close]'));
    const last = items[items.length - 1];
    const tab = (shiftKey: boolean) =>
      sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }));
    last.focus();
    expect(tab(false)).toBe(false); // preventDefault
    expect(document.activeElement).toBe(items[0]);
    expect(tab(true)).toBe(false);
    expect(document.activeElement).toBe(last);
    items[1].focus();
    expect(tab(false)).toBe(true); // en medio: el navegador sigue solo
  });

  it('focusables ignora lo que esta dentro de [hidden]', () => {
    document.body.innerHTML = '<div id="r"><a href="#a">a</a><div hidden><button>b</button></div><button disabled>c</button></div>';
    expect(focusables(document.getElementById('r')!).map((e) => e.textContent)).toEqual(['a']);
  });

  it('el permalink conserva su prefijo accesible y las celdas no llevan aria-haspopup', () => {
    const { sheet, cell, api } = mountTable();
    api.open('E-12');
    const perma = sheet.querySelector('[data-evt-sheet-perma]')!;
    expect(perma.textContent).toBe(`Enlace permanente: ${permalink(`${location.host}${location.pathname}`, 'E-12')}`);
    expect(cell('E-12').hasAttribute('aria-haspopup')).toBe(false);
  });

  it('usa navigator.clipboard por defecto', () => {
    document.body.innerHTML = TABLE;
    expect(initEvidenceTable()).not.toBeNull();
  });
});

describe('linkAttrs()', () => {
  it('externo https: pestana nueva con noopener noreferrer', () => {
    expect(linkAttrs('https://www.credly.com/x')).toEqual({
      external: true,
      target: '_blank',
      rel: 'noopener noreferrer',
    });
  });
  it('archivo local: misma pestana y sin rel', () => {
    expect(linkAttrs('/certificaciones/a.pdf')).toEqual({ external: false });
  });
});

describe('evidenceAnchor() / permalink()', () => {
  it('pasa el id a minusculas', () => {
    expect(evidenceAnchor('E-03')).toBe('e-03');
  });
  it('sustituye un hash previo', () => {
    expect(permalink('https://eduolihez.com/en/#contacto', 'E-01')).toBe('https://eduolihez.com/en/#e-01');
  });
  it('anade el hash si no habia', () => {
    expect(permalink('https://eduolihez.com/', 'E-02')).toBe('https://eduolihez.com/#e-02');
  });
});

function setup(live = true) {
  document.body.innerHTML = `
    <a id="a" href="#e-01" data-evidence-copy="E-01">E-01</a>
    <a id="b" href="#e-02" data-evidence-copy="E-02">E-02</a>
    ${live ? '<p data-evidence-live data-copied-text="Copiado:"></p>' : ''}
  `;
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('initEvidenceCopy()', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('copia el permalink y lo anuncia en la region viva', async () => {
    setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(initEvidenceCopy(document, { writeText })).toBe(2);
    document.getElementById('b')!.click();
    await flush();
    expect(writeText).toHaveBeenCalledWith(permalink(window.location.href, 'E-02'));
    expect(document.querySelector('[data-evidence-live]')!.textContent).toBe(
      `Copiado: ${permalink(window.location.href, 'E-02')}`,
    );
  });

  it('es idempotente: no duplica oyentes', async () => {
    setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    initEvidenceCopy(document, { writeText });
    expect(initEvidenceCopy(document, { writeText })).toBe(0);
    document.getElementById('a')!.click();
    await flush();
    expect(writeText).toHaveBeenCalledTimes(1);
  });

  it('si el portapapeles rechaza, no anuncia nada', async () => {
    setup();
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    initEvidenceCopy(document, { writeText });
    document.getElementById('a')!.click();
    await flush();
    expect(document.querySelector('[data-evidence-live]')!.textContent).toBe('');
  });

  it('sin portapapeles no hace nada (el ancla sigue funcionando)', () => {
    setup();
    initEvidenceCopy(document, undefined);
    expect(() => document.getElementById('a')!.click()).not.toThrow();
    expect(document.querySelector('[data-evidence-live]')!.textContent).toBe('');
  });

  it('sin region viva copia igual', async () => {
    setup(false);
    const writeText = vi.fn().mockResolvedValue(undefined);
    initEvidenceCopy(document, { writeText });
    document.getElementById('a')!.click();
    await flush();
    expect(writeText).toHaveBeenCalledTimes(1);
  });

  it('usa document y navigator.clipboard por defecto', () => {
    setup();
    expect(initEvidenceCopy()).toBe(2);
  });
});

describe('sourceType()', () => {
  it('Credly para credly.com (https)', () => {
    expect(sourceType('https://www.credly.com/badges/abc')).toBe('Credly');
  });
  it('PDF para archivos .pdf locales o remotos', () => {
    expect(sourceType('/certificaciones/THM-R3JSJHVXSI.pdf')).toBe('PDF');
    expect(sourceType('https://x.com/a.PDF#page=2')).toBe('PDF');
  });
  it('null si no es ninguna de las dos (no inventa tipo)', () => {
    expect(sourceType('https://example.com/x')).toBeNull();
    expect(sourceType('http://www.credly.com/x')).toBeNull();
    expect(sourceType('')).toBeNull();
  });
});
