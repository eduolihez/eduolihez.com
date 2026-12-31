import { describe, it, expect } from 'vitest';
import { apps } from './apps';
import { QUORUM, RETENTION, VOTE_TTL } from '../../worker/crowd';
import { EVENT_RETENTION } from '../../worker/ingest';

// Si cambia QUORUM hay que cambiar tambien los textos de la ficha (y estas palabras).
const WORDS: Record<number, { es: string; en: string }> = { 3: { es: 'tres', en: 'three' } };

const nowait = apps.find((a) => a.id === 'nowait')!;
const point = (title: string) => {
  const found = nowait.privacy.points.find((p) => p.title?.es.startsWith(title));
  expect(found, `falta el punto de privacidad «${title}»`).toBeDefined();
  return found!;
};
const days = (seconds: number) => seconds / 86400;

describe('ficha de NoWait', () => {
  it('dice el mismo quórum que aplica el Worker, en funciones y en privacidad', () => {
    const word = WORDS[QUORUM];
    expect(word, `falta la palabra para QUORUM = ${QUORUM}`).toBeDefined();
    const feature = nowait.features.find((f) => f.title.es.startsWith('Crowd bypass'))!.description;
    for (const text of [feature, point('Crowd bypass')]) {
      expect(text.es).toContain(`${word.es} conexiones distintas`);
      expect(text.en).toContain(`${word.en} different connections`);
    }
  });

  it('promete los mismos plazos de borrado que aplica el Worker', () => {
    for (const [title, seconds] of [
      ['Estadísticas', EVENT_RETENTION],
      ['Crowd bypass', RETENTION],
      ['Reportar', RETENTION],
    ] as const) {
      expect(point(title).es).toContain(`a los ${days(seconds)} días`);
      expect(point(title).en).toContain(`after ${days(seconds)} days`);
    }
    expect(point('Crowd bypass').es).toContain(`cuentan durante ${days(VOTE_TTL)} días`);
    expect(point('Crowd bypass').en).toContain(`count for ${days(VOTE_TTL)} days`);
  });

  it('dice que estadísticas, crowd bypass y rastreadores vienen apagados', () => {
    for (const title of ['Estadísticas', 'Crowd bypass', 'Evadir rastreadores']) {
      expect(point(title).es).toMatch(/vienen? apagad/i);
      expect(point(title).en).toContain('off by default');
    }
  });
});
