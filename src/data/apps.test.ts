import { describe, it, expect } from 'vitest';
import { apps } from './apps';
import { QUORUM } from '../../worker/crowd';

// Si cambia QUORUM hay que cambiar tambien los textos de la ficha (y estas palabras).
const WORDS: Record<number, { es: string; en: string }> = { 3: { es: 'tres', en: 'three' } };

describe('ficha de NoWait', () => {
  it('dice el mismo quórum que aplica el Worker, en funciones y en privacidad', () => {
    const nowait = apps.find((a) => a.id === 'nowait')!;
    const word = WORDS[QUORUM];
    expect(word, `falta la palabra para QUORUM = ${QUORUM}`).toBeDefined();
    const feature = nowait.features.find((f) => f.title.es.startsWith('Crowd bypass'))!.description;
    const privacy = nowait.privacy!.points.find((p) => p.es.startsWith('El "crowd bypass"'))!;
    for (const text of [feature, privacy]) {
      expect(text.es).toContain(`${word.es} conexiones distintas`);
      expect(text.en).toContain(`${word.en} different connections`);
    }
  });
});
