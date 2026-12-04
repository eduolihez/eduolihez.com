import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  SITE,
  evidence,
  validateEvidence,
  tableOrder,
  cellName,
  cellAriaLabel,
  fullName,
  WIDE_EVIDENCE_ID,
  symbolKey,
  EVIDENCE_FAMILIES,
  type Evidence,
} from '../config';
import { experiences } from '../data/experience';
import { skillGroups } from '../data/skills';
import certifications from '../../public/data/certifications.json';
import projects from '../../public/data/projects.es.json';

/** Archivo de /public o pagina de src/pages (`/apps/x/` -> apps/x.astro o apps/x/index.astro). */
const localExists = (p: string) => {
  if (existsSync(join(process.cwd(), 'public', p))) return true;
  const base = join(process.cwd(), 'src/pages', p.replace(/\/$/, ''));
  return p.endsWith('/') && (existsSync(`${base}.astro`) || existsSync(join(base, 'index.astro')));
};
const ok: Evidence = { id: 'E-01', kind: 'file', label: 'x', href: '/a.pdf', family: 'certification', symbol: 'Ab' };
const byId = (id: string) => evidence.find((e) => e.id === id)!;

describe('evidence (datos reales)', () => {
  it('es valida: ids y simbolos unicos, anclas conocidas, rutas locales reales, externas https', () => {
    expect(validateEvidence(evidence, localExists)).toEqual([]);
  });
  it('ids correlativos E-01..E-nn sin huecos', () => {
    expect(evidence.map((e) => e.id)).toEqual(evidence.map((_, i) => `E-${String(i + 1).padStart(2, '0')}`));
  });
  it('E-01..E-04 conservan id, etiqueta y enlace publicados', () => {
    expect(evidence.slice(0, 4).map((e) => [e.id, e.label, e.href])).toEqual([
      ['E-01', 'Microsoft Azure AI Fundamentals', 'https://www.credly.com/badges/3010ded8-d149-438c-b041-0da42fc58d09'],
      ['E-02', 'Fortinet NSE', 'https://www.credly.com/users/eduolihez'],
      ['E-03', 'Trend Vision One Platform Advanced', '/certificaciones/TrendAI/TrendAI%20Vision%20One%20Platform%20Advanced.pdf'],
      ['E-04', 'TryHackMe Pre-Security', '/certificaciones/THM-R3JSJHVXSI.pdf'],
    ]);
  });
  it('cabe en la tabla de 7x3 (20 celdas, la primera ocupa dos)', () => {
    expect(evidence).toHaveLength(20);
  });
  it('tiene las cuatro familias', () => {
    for (const f of EVIDENCE_FAMILIES) expect(evidence.some((e) => e.family === f), f).toBe(true);
  });
  it('ningun texto lleva raya (—)', () => {
    for (const e of evidence) {
      expect(`${e.label} ${e.issuer ?? ''} ${Object.values(e.name ?? {}).join(' ')}`).not.toContain('—');
    }
  });
  it('los puestos salen de experience.ts (rol, empresa y ano de inicio)', () => {
    const e = byId('E-05');
    expect(e.name).toBe(experiences[0].role);
    expect(e.issuer).toBe(experiences[0].company);
    expect(e.year).toBe(experiences[0].startDateISO.slice(0, 4));
    expect(experiences[0].current).toBe(true);
  });
  it('las certificaciones nuevas salen de certifications.json tal cual', () => {
    for (const e of evidence.filter((x) => x.family === 'certification' && x.id > 'E-04')) {
      const c = certifications.find((x) => x.credential_url === e.href)!;
      expect(c, e.id).toBeDefined();
      expect([e.label, e.issuer, e.year]).toEqual([c.name, c.issuer, c.issue_date]);
    }
  });
  it('los proyectos salen de projects.es.json con su repositorio; sin ano salvo el premio', () => {
    for (const e of evidence.filter((x) => x.family === 'project')) {
      const p = projects.find((x) => x.repo_url === e.href)!;
      expect(p, e.id).toBeDefined();
      expect(e.label).toBe(p.title);
      if (e.id !== 'E-11') expect(e.year).toBeUndefined();
    }
    expect(byId('E-11').year).toBe(SITE.awards[0].year);
    expect(byId('E-11').issuer).toBe('Hackathon TecnoCampus');
  });
  it('las herramientas existen en skills.ts', () => {
    const items = skillGroups.flatMap((g) => g.items);
    for (const e of evidence.filter((x) => x.family === 'tool')) expect(items, e.label).toContain(e.label);
  });
});

describe('tableOrder', () => {
  it('pinta E-01..E-20 en orden ascendente; el puesto actual es la celda ancha', () => {
    const order = tableOrder(evidence);
    expect(order.map((e) => e.id)).toEqual(evidence.map((e) => e.id).sort());
    expect(WIDE_EVIDENCE_ID).toBe('E-05');
    expect(byId(WIDE_EVIDENCE_ID).family).toBe('experience');
  });
  it('7 columnas: E-01..E-04 + E-05 (doble) + E-06 cierran la fila 1 (21 huecos = 3 filas)', () => {
    const idx = tableOrder(evidence).findIndex((e) => e.id === WIDE_EVIDENCE_ID);
    expect(idx).toBe(4);
    expect(evidence.length + 1).toBe(21);
  });
  it('ordena por id y no muta la lista', () => {
    const list = [{ ...ok, id: 'E-02' }, { ...ok, id: 'E-01', symbol: 'Cd' }];
    expect(tableOrder(list).map((e) => e.id)).toEqual(['E-01', 'E-02']);
    expect(list[0].id).toBe('E-02');
  });
});

describe('nombres de celda (short)', () => {
  const LANGS = ['es', 'en', 'ca'] as const;
  it('las celdas normales caben en 2 lineas (<= 25 caracteres) en es/en/ca; sin raya', () => {
    for (const e of evidence) {
      for (const l of LANGS) {
        const n = cellName(e, l);
        expect(n, `${e.id} ${l}`).not.toContain('—');
        if (e.id !== WIDE_EVIDENCE_ID) expect(n.length, `${e.id} ${l}: ${n}`).toBeLessThanOrEqual(25);
      }
    }
  });
  it('short no toca label ni name (los usan /evidencias, la ficha y aria)', () => {
    expect(byId('E-03').label).toBe('Trend Vision One Platform Advanced');
    expect(cellName(byId('E-03'), 'es')).toBe('Trend Vision One Advanced');
    expect(byId('E-08').label).toBe('Fortinet FortiGate 7.6 Operator');
    expect(byId('E-06').name).toEqual(experiences[1].role);
    expect(cellName(byId('E-06'), 'en')).toBe('Technician L1/L2 · Dagram');
  });
  it('sin short usa el nombre completo (puesto con empresa; si no, label)', () => {
    expect(cellName(byId('E-05'), 'ca')).toBe(`${experiences[0].role.ca} · Dagram`);
    expect(cellName(byId('E-19'), 'es')).toBe('Python');
    expect(fullName({ ...ok, name: { es: 'Uno', en: 'One', ca: 'U' } }, 'en')).toBe('One');
  });
  it('aria-label: "E-nn, nombre[, ano]" y contiene el nombre visible (WCAG 2.5.3)', () => {
    for (const e of evidence) {
      for (const l of LANGS) {
        const a = cellAriaLabel(e, l);
        expect(a.startsWith(`${e.id}, `), a).toBe(true);
        expect(a).toContain(cellName(e, l));
        expect(a).toContain(fullName(e, l));
        if (e.year) expect(a.endsWith(`, ${e.year}`), a).toBe(true);
      }
    }
    // short contenido en el completo: solo el completo.
    expect(cellAriaLabel(byId('E-08'), 'es')).toMatch(/^E-08, Fortinet FortiGate 7\.6 Operator(, \d{4})?$/);
    expect(cellAriaLabel(byId('E-03'), 'es')).toBe(
      'E-03, Trend Vision One Advanced (Trend Vision One Platform Advanced), 2026',
    );
    expect(cellAriaLabel({ ...ok, short: 'Equis' }, 'es')).toBe('E-01, Equis (x)');
  });
});

describe('symbolKey', () => {
  it('iguala I/l/1 y O/0', () => {
    expect(symbolKey('Fl')).toBe(symbolKey('FI'));
    expect(symbolKey('O1')).toBe(symbolKey('0l'));
  });
});

describe('validateEvidence (ramas de fallo)', () => {
  const yes = () => true;
  it('acepta una entrada valida', () => {
    expect(validateEvidence([ok], yes)).toEqual([]);
  });
  it('detecta id con formato invalido', () => {
    expect(validateEvidence([{ ...ok, id: 'X-1' }], yes)).toHaveLength(1);
  });
  it('detecta ids duplicados', () => {
    expect(validateEvidence([ok, { ...ok, symbol: 'Cd' }], yes)).toEqual(['E-01: id duplicado']);
  });
  it('detecta label vacio', () => {
    expect(validateEvidence([{ ...ok, label: '' }], yes)).toEqual(['E-01: falta label']);
  });
  it('detecta href vacio', () => {
    expect(validateEvidence([{ ...ok, href: '' }], yes)).toEqual(['E-01: falta href']);
  });
  it('detecta ruta local inexistente y decodifica %20', () => {
    const seen: string[] = [];
    const errs = validateEvidence([{ ...ok, href: '/a%20b.pdf' }], (p) => (seen.push(p), false));
    expect(seen).toEqual(['/a b.pdf']);
    expect(errs).toEqual(['E-01: no existe /a%20b.pdf']);
  });
  it('acepta una ruta local de pagina si existe', () => {
    expect(validateEvidence([{ ...ok, kind: 'anchor', href: '/apps/nowait/' }], localExists)).toEqual([]);
    expect(validateEvidence([{ ...ok, kind: 'anchor', href: '/apps/no-existe/' }], localExists)).toEqual([
      'E-01: no existe /apps/no-existe/',
    ]);
  });
  it('detecta href externo no https', () => {
    expect(validateEvidence([{ ...ok, href: 'http://x.com' }], yes)).toEqual(['E-01: href externo debe ser https']);
  });
  it('acepta #ancla de seccion conocida con kind anchor', () => {
    expect(validateEvidence([{ ...ok, kind: 'anchor', href: '#experiencia' }], yes)).toEqual([]);
  });
  it('detecta #ancla desconocida', () => {
    expect(validateEvidence([{ ...ok, kind: 'anchor', href: '#nada' }], yes)).toEqual(['E-01: ancla desconocida #nada']);
  });
  it('detecta #ancla con kind distinto de anchor', () => {
    expect(validateEvidence([{ ...ok, href: '#experiencia' }], yes)).toEqual(['E-01: un #ancla debe ser kind anchor']);
  });
  it('detecta kind anchor con enlace externo', () => {
    expect(validateEvidence([{ ...ok, kind: 'anchor', href: 'https://x.com' }], yes)).toEqual([
      'E-01: kind anchor no puede ser externo',
    ]);
  });
  it('detecta familia invalida', () => {
    expect(validateEvidence([{ ...ok, family: 'otra' as Evidence['family'] }], yes)).toEqual([
      'E-01: familia invalida otra',
    ]);
  });
  it('detecta simbolo con formato invalido (digitos, una letra, vacio)', () => {
    for (const symbol of ['V1', 'A', 'abc', 'AB', '']) {
      expect(validateEvidence([{ ...ok, symbol }], yes), symbol).toEqual([`E-01: simbolo invalido ${symbol}`]);
    }
  });
  it('detecta simbolo repetido (sin distinguir mayusculas)', () => {
    expect(validateEvidence([ok, { ...ok, id: 'E-02' }], yes)).toEqual([
      'E-02: simbolo Ab repetido o parecido al de E-01',
    ]);
  });
  it('detecta simbolos que se parecen (i/l en cuerpo grande se confunden)', () => {
    const a = { ...ok, symbol: 'Fl' };
    const b = { ...ok, id: 'E-02', symbol: 'Fi' };
    expect(validateEvidence([a, b], yes)).toEqual(['E-02: simbolo Fi repetido o parecido al de E-01']);
  });
});
