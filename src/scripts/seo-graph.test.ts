import { describe, it, expect } from 'vitest';
import { profileDates, shouldEmitProfilePage, buildFaqPage, extractFaqFromHtml, buildBlogNode, personRef, buildLightPerson, jobTitleByLang, buildKnowsAbout, pickPersonNode } from './seo-graph';

describe('profileDates', () => {
  // ISO 8601 con hora y zona: lo que Google acepta (la fecha sola da aviso).
  const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

  it('dateCreated y dateModified llevan fecha, hora y zona', () => {
    const d = profileDates(new Date('2026-11-15T10:20:30Z'));
    expect(d.dateCreated).toMatch(iso);
    expect(d.dateModified).toMatch(iso);
  });

  it('dateModified refleja el instante recibido', () => {
    expect(profileDates(new Date('2026-11-15T10:20:30Z')).dateModified).toBe('2026-11-15T10:20:30.000Z');
  });

  it('sin argumento usa la hora actual y sigue siendo valida', () => {
    expect(profileDates().dateModified).toMatch(iso);
  });
});

describe('shouldEmitProfilePage', () => {
  it('por defecto solo en la portada', () => {
    expect(shouldEmitProfilePage(undefined, '/', '/')).toBe(true);
    expect(shouldEmitProfilePage(undefined, '/en/', '/en/')).toBe(true);
  });

  it('no en posts ni en otras paginas', () => {
    expect(shouldEmitProfilePage(undefined, '/blog/post/algo/', '/')).toBe(false);
    expect(shouldEmitProfilePage(undefined, '/projects/zeora/', '/')).toBe(false);
  });

  it('profile=true lo fuerza en una pagina de perfil', () => {
    expect(shouldEmitProfilePage(true, '/analista-soc-barcelona/', '/')).toBe(true);
  });

  it('profile=false lo impide incluso en la portada', () => {
    expect(shouldEmitProfilePage(false, '/', '/')).toBe(false);
  });
});

describe('buildFaqPage', () => {
  it('sin preguntas no emite nada', () => {
    expect(buildFaqPage('https://x.com/a/', 'https://x.com/#website', 'es', [])).toBeNull();
  });

  it('construye FAQPage con id, idioma y preguntas', () => {
    const n = buildFaqPage('https://x.com/a/', 'https://x.com/#website', 'es', [{ q: 'P1', a: 'R1' }])!;
    expect(n['@type']).toBe('FAQPage');
    expect(n['@id']).toBe('https://x.com/a/#faq');
    expect(n.inLanguage).toBe('es');
    expect(n.mainEntity).toEqual([
      { '@type': 'Question', name: 'P1', acceptedAnswer: { '@type': 'Answer', text: 'R1' } },
    ]);
  });
});

describe('extractFaqFromHtml', () => {
  const html = (h2: string) =>
    `<p>intro</p><h2>${h2}</h2><h3>¿Uno?</h3><p>Resp <strong>uno</strong> &amp; más.</p><p>Otra línea.</p><h3>¿Dos?</h3><p>Resp dos.</p><h2>Otro bloque</h2><h3>No</h3><p>fuera</p>`;

  it('extrae pares pregunta/respuesta y limpia etiquetas y entidades', () => {
    expect(extractFaqFromHtml(html('Preguntas frecuentes'))).toEqual([
      { q: '¿Uno?', a: 'Resp uno & más. Otra línea.' },
      { q: '¿Dos?', a: 'Resp dos.' },
    ]);
  });

  it('no decodifica dos veces: &amp;lt; queda como &lt;, no como <', () => {
    const h = '<h2>FAQ</h2><h3>¿Etiqueta &amp;lt;b&amp;gt;?</h3><p>Usa &amp;lt;script&amp;gt; &amp;amp; &lt;b&gt;.</p>';
    expect(extractFaqFromHtml(h)).toEqual([{ q: '¿Etiqueta &lt;b&gt;?', a: 'Usa &lt;script&gt; &amp; <b>.' }]);
  });

  it.each(['Preguntes freqüents', 'Frequently asked questions'])('reconoce el encabezado %s', (h) => {
    expect(extractFaqFromHtml(html(h))).toHaveLength(2);
  });

  it('sin bloque de FAQ devuelve []', () => {
    expect(extractFaqFromHtml('<h2>Otra cosa</h2><h3>x</h3><p>y</p>')).toEqual([]);
  });

  it('ignora preguntas sin respuesta o h3 sin cerrar', () => {
    expect(extractFaqFromHtml('<h2>FAQ</h2><h3>¿Sola?</h3><h3>¿Rota')).toEqual([]);
  });

  it('el último bloque llega hasta el final si no hay otro h2', () => {
    expect(extractFaqFromHtml('<h2>FAQ</h2><h3>¿A?</h3><p>B</p>')).toEqual([{ q: '¿A?', a: 'B' }]);
  });
});

describe('buildBlogNode', () => {
  const ref = personRef('https://eduolihez.com/#person', 'Eduardo Olivares', 'https://eduolihez.com');
  const posts = [
    { headline: 'Uno', url: 'https://eduolihez.com/blog/post/uno/', datePublished: '2026-11-01T00:00:00+00:00' },
    { headline: 'Dos', url: 'https://eduolihez.com/blog/post/dos/', datePublished: '2026-11-02T00:00:00+00:00' },
  ];
  const build = (p = posts) =>
    buildBlogNode('https://eduolihez.com/blog/', 'site', ref, 'es', 'Blog', 'Desc', p);

  it('sin posts devuelve null', () => {
    expect(build([])).toBeNull();
  });

  it('lista cada post como BlogPosting con su URL y fecha', () => {
    const node = build() as Record<string, any>;
    expect(node['@type']).toBe('Blog');
    expect(node['@id']).toBe('https://eduolihez.com/blog/#blog');
    expect(node.blogPost).toHaveLength(2);
    expect(node.blogPost[0]).toMatchObject({ '@type': 'BlogPosting', headline: 'Uno', url: posts[0].url });
    expect(node.author).toEqual(ref);
    expect(node.publisher).toEqual(ref);
    expect(node.blogPost[0].author).toEqual(ref);
  });
});

describe('personRef', () => {
  it('lleva @type, @id, name y url (un @id suelto no basta para Google)', () => {
    expect(personRef('https://x.com/#person', 'Nombre', 'https://x.com')).toEqual({
      '@type': 'Person',
      '@id': 'https://x.com/#person',
      name: 'Nombre',
      url: 'https://x.com',
    });
  });
});

describe('buildLightPerson', () => {
  const node = buildLightPerson({
    id: 'https://x.com/#person',
    name: 'Nombre',
    url: 'https://x.com',
    image: 'https://x.com/a.png',
    sameAs: ['https://github.com/x'],
    jobTitle: 'Analista SOC',
  });

  it('solo trae los campos minimos con el mismo @id que el Person completo', () => {
    expect(Object.keys(node).sort()).toEqual(['@id', '@type', 'image', 'jobTitle', 'name', 'sameAs', 'url']);
    expect(node['@id']).toBe('https://x.com/#person');
    expect(node.jobTitle).toBe('Analista SOC');
  });

  it('no arrastra los nodos pesados del perfil', () => {
    const json = JSON.stringify(node);
    for (const heavy of ['Place', 'EducationalOccupationalCredential', 'PostalAddress', 'OrganizationRole']) {
      expect(json).not.toContain(heavy);
    }
  });
});

describe('jobTitleByLang', () => {
  it('es corto y va en el idioma de la pagina', () => {
    expect(jobTitleByLang).toEqual({ es: 'Analista SOC', ca: 'Analista SOC', en: 'SOC Analyst' });
  });
});

describe('buildKnowsAbout', () => {
  it('une las listas sin repetidos y respetando el orden', () => {
    expect(buildKnowsAbout(['Cloud Security', 'SOC'], ['Cloud Security', 'IAM'], ['Microsoft 365'])).toEqual([
      'Cloud Security',
      'SOC',
      'IAM',
      'Microsoft 365',
    ]);
  });
});

describe('pickPersonNode', () => {
  const full = { kind: 'full' };
  const light = { kind: 'light' };
  it('devuelve el nodo completo en paginas de perfil', () => {
    expect(pickPersonNode(true, full, light)).toBe(full);
  });
  it('devuelve el ligero en el resto', () => {
    expect(pickPersonNode(false, full, light)).toBe(light);
  });
});
