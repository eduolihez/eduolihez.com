/**
 * Comprueba que las URLs externas de la tabla de pruebas (src/config.ts:
 * evidence) responden. Lista las que devuelven 4xx/5xx o fallan de red. Sale
 * con codigo 1 si hay alguna. NO forma parte de build ni de verify (depende de
 * la red).
 *
 * Lee `evidence` real (no el texto de config.ts): muchas celdas se generan
 * desde certifications.json y projects.es.json. config.ts se empaqueta con
 * esbuild (devDependency directa) y se importa en memoria.
 */
import { join } from 'node:path';
import { build } from 'esbuild';

/** URLs https unicas de una lista de evidencias, en orden. */
export function evidenceUrls(list) {
  return [...new Set(list.map((e) => e.href).filter((h) => typeof h === 'string' && h.startsWith('https://')))];
}

/** Carga `evidence` de src/config.ts empaquetandolo con esbuild. */
export async function loadEvidence(root = process.cwd()) {
  const out = await build({
    entryPoints: [join(root, 'src', 'config.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: false,
    logLevel: 'silent',
  });
  const code = out.outputFiles[0].text;
  const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
  return mod.evidence;
}

/** Devuelve 'ok' o el motivo del fallo (HEAD y, si no lo soporta, GET). */
export async function check(url, fetchFn = fetch) {
  try {
    let res = await fetchFn(url, { method: 'HEAD', redirect: 'follow' });
    if (res.status === 405 || res.status === 403) res = await fetchFn(url, { redirect: 'follow' });
    return res.status >= 400 ? `HTTP ${res.status}` : 'ok';
  } catch (e) {
    return `error de red: ${e.message}`;
  }
}

if (process.argv[1] && process.argv[1].endsWith('check-credential-links.mjs')) {
  const urls = evidenceUrls(await loadEvidence());
  let bad = 0;
  for (const url of urls) {
    const r = await check(url);
    if (r !== 'ok') {
      bad++;
      console.log(`FALLA  ${r}  ${url}`);
    }
  }
  console.log(`${urls.length} URLs revisadas, ${bad} con problemas.`);
  process.exit(bad ? 1 : 0);
}
