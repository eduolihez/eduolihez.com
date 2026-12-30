// Despliega el Worker con el hash corto del commit como mensaje (B12): sin esto,
// `wrangler deployments list` muestra los despliegues sin descripcion.
// Portable (Windows/Linux): sin shell, ni sustitucion de comandos.
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** @param {(cmd: string, args: string[], options: { encoding: 'utf8' }) => string} run */
export function deployMessage(run = execFileSync) {
  try {
    return `commit ${run('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()}`;
  } catch {
    return 'commit desconocido';
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
  const r = spawnSync(process.execPath, [wrangler, 'deploy', '--message', deployMessage(), ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
