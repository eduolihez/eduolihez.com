/**
 * cert-pins-page.ts - Certificaciones fijadas en la web (tabla cert_pins, migracion 0004).
 *   GET  /admin/certificaciones              fijadas (con orden) y resto
 *   POST /admin/certificaciones/fijar        clave=<clave>
 *   POST /admin/certificaciones/soltar       clave=<clave>
 *   POST /admin/certificaciones/subir|bajar  clave=<clave>
 * La lista de certificaciones sale de /data/certifications.json (assets), la misma
 * que pinta la web: solo se puede fijar una que exista. La web aplica los cambios
 * al cargar (GET /api/cert-pins, cache de 60 s), sin recompilar. Los nombres se
 * escapan siempre; la auditoria guarda solo la clave (un nombre publico).
 */
import { addPin, certKey, listPins, MAX_PINS, movePin, removePin } from '../cert-pins';
import { type D1Like, isMissingTable } from '../db';
import { recordAudit } from './audit';
import { esc, flashBlock, notice, section, table } from './components';
import { redirect, type Flash } from './flash';
import { header, page } from './layout';
import { errorPage } from './pages';
import type { AdminDeps, AdminEnv } from './router';

const BASE = '/admin/certificaciones';
export const MISSING_PINS_MSG = 'Falta aplicar la migración 0004: las certificaciones fijadas aún no están activadas.';

export interface CertInfo {
  key: string;
  name: string;
  issuer: string;
  year: string;
}

/** Certificaciones de la web (assets). null si no se pueden leer; las claves salen de certKey(nombre). */
export async function loadCerts(env: Pick<AdminEnv, 'ASSETS'>, url: URL): Promise<CertInfo[] | null> {
  if (!env.ASSETS) return null;
  try {
    const res = await env.ASSETS.fetch(new Request(new URL('/data/certifications.json', url)));
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!Array.isArray(data)) return null;
    const seen = new Set<string>();
    const out: CertInfo[] = [];
    for (const c of data as Record<string, unknown>[]) {
      const name = typeof c?.name === 'string' ? c.name.trim() : '';
      const key = certKey(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({ key, name, issuer: typeof c.issuer === 'string' ? c.issuer : '', year: c.issue_date == null ? '' : String(c.issue_date) });
    }
    return out;
  } catch {
    return null;
  }
}

const missingBody = `<p>${esc(MISSING_PINS_MSG)}</p><p class="muted">La web sigue mostrando las fijadas con las que se compiló.</p>`;

const btn = (action: string, key: string, label: string, ghost = true, disabled = false) =>
  `<form method="post" action="${BASE}/${action}"><input type="hidden" name="clave" value="${esc(key)}"><button${ghost ? ' class="button-ghost"' : ''}${disabled ? ' disabled' : ''}>${label}</button></form>`;

export async function certsPage(db: D1Like, env: Pick<AdminEnv, 'ASSETS'>, url: URL, email: string, flash: Flash | null = null, inbox?: number | null): Promise<Response> {
  let pins: string[];
  try {
    pins = await listPins(db);
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return page('Certificaciones', `${header('Certificaciones', 'Fijadas en la web')}${flashBlock(flash)}${notice('warn', missingBody)}`, { active: 'certificaciones', email, inbox });
  }
  const certs = await loadCerts(env, url);
  const byKey = new Map((certs ?? []).map((c) => [c.key, c]));
  const full = pins.length >= MAX_PINS;

  const pinnedRows = pins.map((k, i) => {
    const c = byKey.get(k);
    return [
      `<span class="num">${i + 1}</span>`,
      c ? esc(c.name) : `${esc(k)} <span class="tag tag-warn">no está en la web</span>`,
      c ? esc(c.issuer) : '<span class="muted">—</span>',
      `<div class="row-actions">${btn('subir', k, 'Subir', true, i === 0)}${btn('bajar', k, 'Bajar', true, i === pins.length - 1)}${btn('soltar', k, 'Soltar')}</div>`,
    ];
  });
  const pinned = table([{ label: 'Orden' }, { label: 'Certificación' }, { label: 'Emisor' }, { label: 'Acciones' }], pinnedRows, 'Ninguna fijada: la web muestra el orden de siempre.', 'Certificaciones fijadas', false);

  const pinSet = new Set(pins);
  const rest = (certs ?? []).filter((c) => !pinSet.has(c.key));
  const restTable = certs
    ? table(
        [{ label: 'Certificación' }, { label: 'Emisor' }, { label: 'Año' }, { label: 'Acción' }],
        rest.map((c) => [esc(c.name), esc(c.issuer), esc(c.year) || '<span class="muted">—</span>', btn('fijar', c.key, 'Fijar', false, full)]),
        'Todas están fijadas.',
        'Certificaciones sin fijar',
      )
    : notice('warn', '<p>No se pudo leer la lista de certificaciones (<code>/data/certifications.json</code>). Aun así puedes soltar o reordenar las fijadas.</p>');

  const body = `${header('Certificaciones', 'Fijadas en la web')}${flashBlock(flash)}
<p class="muted gap">Las fijadas salen primero en «Todas» y en su emisor, con la etiqueta «Fijada». Máximo ${MAX_PINS}. El cambio se ve en la web en menos de un minuto, sin recompilar.${full ? ' <b>Has llegado al máximo: suelta una para fijar otra.</b>' : ''}</p>
${section(`Fijadas (${pins.length} de ${MAX_PINS})`, pinned, 'fijadas')}
${section(`Resto (${certs ? rest.length : '?'})`, restTable, 'resto')}`;
  return page('Certificaciones', body, { active: 'certificaciones', email, inbox, statusBar: [esc(`${pins.length} de ${MAX_PINS} fijadas`)] });
}

const ACTION_MSG: Record<string, string> = { fijar: 'Certificación fijada.', soltar: 'Certificación soltada.', subir: 'Subida una posición.', bajar: 'Bajada una posición.' };

export async function certAction(db: D1Like, env: Pick<AdminEnv, 'ASSETS'>, url: URL, action: string, form: FormData, deps: AdminDeps, actor: string): Promise<Response> {
  try {
    return await run(db, env, url, action, form, deps, actor);
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return errorPage(503, 'Fijadas no disponibles', esc(MISSING_PINS_MSG));
  }
}

async function run(db: D1Like, env: Pick<AdminEnv, 'ASSETS'>, url: URL, action: string, form: FormData, deps: AdminDeps, actor: string): Promise<Response> {
  if (!(action in ACTION_MSG)) return errorPage(404, 'No encontrado', `<a href="${BASE}">Volver</a>`);
  const key = certKey(String(form.get('clave') ?? '').slice(0, 300));
  const back = (kind: 'ok' | 'error', msg: string) => redirect(url, BASE, { kind, msg });
  if (!key) return errorPage(422, 'Datos no válidos', `Falta la certificación. <a href="${BASE}">Volver</a>`);

  if (action === 'fijar') {
    const certs = await loadCerts(env, url);
    // Solo se fija lo que la web muestra de verdad (si no se puede leer la lista, no se fija a ciegas).
    if (!certs?.some((c) => c.key === key)) return errorPage(422, 'Datos no válidos', `Esa certificación no existe en la web. <a href="${BASE}">Volver</a>`);
    if ((await listPins(db)).length >= MAX_PINS) return back('error', `No se ha fijado: ya hay ${MAX_PINS} (el máximo). Suelta una primero.`);
    if ((await addPin(db, key, deps.now)) === 0) return back('error', 'Esa certificación ya estaba fijada.');
    await recordAudit(db, { actor, action: 'cert.pin', app_slug: null, detail: { cert: key } }, deps.now);
  } else if (action === 'soltar') {
    if ((await removePin(db, key)) === 0) return back('error', 'Esa certificación no estaba fijada.');
    await recordAudit(db, { actor, action: 'cert.unpin', app_slug: null, detail: { cert: key } }, deps.now);
  } else {
    const dir = action === 'subir' ? -1 : 1;
    if (!(await movePin(db, key, dir))) return back('error', 'No se puede mover: no está fijada o ya está en el extremo.');
    await recordAudit(db, { actor, action: 'cert.reorder', app_slug: null, detail: { cert: key, dir } }, deps.now);
  }
  return back('ok', ACTION_MSG[action]);
}
