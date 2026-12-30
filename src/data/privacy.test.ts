import { describe, it, expect } from 'vitest';
import { privacyMeta, privacyPaths, privacySections, PRIVACY_UPDATED } from './privacy';

const LANGS = ['es', 'en', 'ca'] as const;

describe('privacy data', () => {
  it('cuenta que los enlaces /desde/ apuntan el canal de llegada', () => {
    const stats = privacySections.flatMap((s) => s.list ?? []).find((t) => t.es.startsWith('Estadísticas de visitas. '))!;
    for (const l of LANGS) expect(stats[l], l).toContain('eduolihez.com/desde/');
    expect(PRIVACY_UPDATED >= '2026-12-30').toBe(true);
    const kept = privacySections.find((s) => s.id === 'conservacion')!.list!;
    expect(kept.some((t) => t.es.includes('/desde/') && t.es.includes('400 días'))).toBe(true);
  });

  it('cuenta que cada apertura del CV se apunta sin identificar a nadie', () => {
    const items = privacySections.flatMap((s) => s.list ?? []);
    const stats = items.find((t) => t.es.startsWith('Estadísticas de visitas. '))!;
    expect(stats.es).toContain('Si abres mi CV en PDF');
    expect(stats.en).toContain('If you open my CV as a PDF');
    expect(stats.ca).toContain('Si obres el meu CV en PDF');
    const kept = privacySections.find((s) => s.id === 'conservacion')!.list!.find((t) => t.es.includes('/desde/'))!;
    expect(kept.es).toMatch(/aperturas del CV.*400 días/);
    expect(kept.en).toMatch(/CV opens.*400 days/);
    expect(kept.ca).toMatch(/obertures del CV.*400 dies/);
    const d1 = items.find((t) => t.es.includes('el recuento de los enlaces /desde/'))!;
    expect(d1.es).toContain('aperturas del CV');
    expect(d1.en).toContain('CV opens');
    expect(d1.ca).toContain('obertures del CV');
  });

  it('la fecha de revision es ISO YYYY-MM-DD y valida', () => {
    expect(PRIVACY_UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(new Date(PRIVACY_UPDATED).getTime())).toBe(false);
  });

  it('cada idioma tiene su ruta con barra final', () => {
    expect(privacyPaths).toEqual({ es: '/privacy/', en: '/en/privacy/', ca: '/ca/privacitat/' });
  });

  it('la meta esta completa en los tres idiomas', () => {
    for (const key of Object.keys(privacyMeta) as (keyof typeof privacyMeta)[]) {
      for (const l of LANGS) expect(privacyMeta[key][l].trim(), `${key}.${l}`).not.toBe('');
    }
  });

  it('la description cabe en un snippet (<= 200 caracteres)', () => {
    for (const l of LANGS) expect(privacyMeta.description[l].length).toBeLessThanOrEqual(200);
  });

  it('ids unicos y cada seccion traducida en es/en/ca', () => {
    const ids = privacySections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of privacySections) {
      expect(s.body?.length || s.list?.length, s.id).toBeGreaterThan(0);
      for (const l of LANGS) {
        expect(s.title[l].trim(), `${s.id}.title.${l}`).not.toBe('');
        for (const p of [...(s.body ?? []), ...(s.list ?? [])]) {
          expect(p[l].trim(), `${s.id}.${l}`).not.toBe('');
        }
      }
    }
  });

  it('existe la seccion #cookies a la que enlazan el banner y el pie', () => {
    expect(privacySections.some((s) => s.id === 'cookies')).toBe(true);
  });

  it('el formulario declara el buzon: campos guardados, D1, 90 dias, sin IP ni user-agent en la base de datos', () => {
    const datos = privacySections.find((x) => x.id === 'datos')!.list!.find((p) => p.es.startsWith('Formulario'))!;
    const conserv = privacySections.find((x) => x.id === 'conservacion')!.list!.find((p) => p.es.startsWith('Mensajes'))!;
    expect(datos.es).toContain('nombre, el email, el asunto, el mensaje, el idioma de la página y la fecha');
    expect(datos.en).toContain('name, email, subject, message, the page language and the date');
    expect(datos.ca).toContain("nom, l'email, l'assumpte, el missatge, l'idioma de la pàgina i la data");
    for (const l of LANGS) {
      expect(datos[l]).toContain('D1');
      expect(datos[l]).toContain('Cloudflare Access');
      expect(conserv[l]).toContain('90');
      expect(conserv[l]).toContain('hola@eduolihez.com');
      expect(datos[l]).not.toMatch(/no se guardan en ninguna|not kept in any database|no es guarden en cap/);
    }
    expect(datos.es).toContain('no se guardan en esa base de datos');
    expect(conserv.es).toContain('como máximo 90 días');
    expect(conserv.en).toContain('at most 90 days');
    expect(conserv.ca).toContain('com a màxim 90 dies');
    expect(PRIVACY_UPDATED).toBe('2026-12-31');
  });

  it('sin rayas largas en el texto publico', () => {
    expect(JSON.stringify(privacySections) + JSON.stringify(privacyMeta)).not.toContain('—');
    expect(JSON.stringify(privacySections) + JSON.stringify(privacyMeta)).not.toContain('—');
  });

  it('no declara analitica propia, cookies de seguimiento ni hosting antiguo', () => {
    const all = JSON.stringify(privacySections) + JSON.stringify(privacyMeta);
    for (const w of ['eo_vid', 'eo_consent', 'CDmon', 'visit.php']) expect(all).not.toContain(w);
  });
});
