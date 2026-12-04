/**
 * Comprueba que las URLs externas de los casos (src/config.ts: cases) responden:
 * credenciales y repositorios. Lista las que devuelven 4xx/5xx o fallan de red.
 * Sale con codigo 1 si hay alguna. NO forma parte de build ni de verify
 * (depende de la red).
 *
 * Lee `cases` real (no el texto de config.ts): muchos casos se generan desde
 * certifications.json y projects.es.json. config.ts se empaqueta con esbuild
 * (devDependency directa) y se importa en memoria. LinkedIn y las paginas de
 * demo quedan fuera: LinkedIn responde 999 a los clientes automaticos.
 */
import { join } from 'node:path';
import { build } from 'esbuild';

/** URLs https unicas de las fuentes credential/repo de una lista de casos, en orden. */
export function caseUrls(list) {
  const hrefs = (list ?? []).flatMap((c) =>
    (c?.sources ?? [])
      .filter((s) => s && (s.kind === 'credential' || s.kind === 'repo'))
      .map((s) => s.href),
  );
  return [...new Set(hrefs.filter((h) => typeof h === 'string' && h.startsWith('https://')))];
}

/** Carga `cases` de src/config.ts empaquetandolo con esbuild. */
export async function loadCases(root = process.cwd()) {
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
  return mod.cases;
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
  const urls = caseUrls(await loadCases());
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
