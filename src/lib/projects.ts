/**
 * projects.ts - Lee los proyectos en build de public/data/projects.<lang>.json.
 * ---------------------------------------------------------------------------
 * Van en el HTML servido para que los vea quien no ejecuta JavaScript (curl,
 * GPTBot, ClaudeBot, PerplexityBot). Fallo = array vacio, nunca build roto.
 */
import type { Lang } from '../i18n/ui';

export interface ProjectSummary {
  title?: string;
  description?: string;
  summary?: string;
  demo_url?: string;
  repo_url?: string;
  stack?: string[];
}

const files = import.meta.glob<ProjectSummary[]>('../../public/data/projects.*.json', {
  eager: true,
  import: 'default',
});

/** Primer pintado: lee el mismo JSON estatico que el cliente pide luego (/data/projects.<lang>.json). */
export async function fetchProjectSummaries(lang: Lang): Promise<ProjectSummary[]> {
  return files[`../../public/data/projects.${lang}.json`] ?? [];
}
