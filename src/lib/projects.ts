/**
 * projects.ts - Trae los proyectos desde /api/projects.php EN BUILD TIME.
 * ---------------------------------------------------------------------------
 * POR QUE EXISTE: <Projects /> pintaba antes la cuadricula en el navegador
 * tras un fetch -- igual que el blog antes de la migracion de
 * src/lib/posts.ts. Un fetch crudo a "/" con curl (o
 * GPTBot/ClaudeBot/PerplexityBot, que no ejecutan JS) veia el hueco vacio de
 * #projects-grid: ni titulo, ni stack, ni enlace a un repo, justo lo que un
 * reclutador o un par tecnico necesita para juzgar el perfil en menos de un
 * minuto.
 *
 * Esta funcion trae lo necesario para pintar los proyectos en el HTML
 * servido; Projects.astro la usa para la cuadricula.
 *
 * Fallo en build = array vacio, nunca build roto: a diferencia del blog
 * (src/lib/posts.ts), esto es una mejora de la primera pintura, no la fuente
 * de verdad de una pagina que no existiria sin ella.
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
