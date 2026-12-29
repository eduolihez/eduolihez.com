/**
 * cert-pins-page.ts - Certificaciones fijadas en la web (tabla cert_pins, migracion 0004).
 *   GET  /admin/certificaciones              fijadas (con orden) y resto
 *   POST /admin/certificaciones/fijar        clave=<clave>
 *   POST /admin/certificaciones/soltar       clave=<clave>
 *   POST /admin/certificaciones/orden        clave=<clave>&pos=<n> por fila, en el orden con que se abrio
 * La lista de certificaciones sale de /data/certifications.json (assets), la misma
 * que pinta la web: solo se puede fijar una que exista. La web aplica los cambios
 * al cargar (GET /api/cert-pins, cache de 60 s), sin recompilar. Los nombres se
 * escapan siempre; la auditoria guarda solo la clave (un nombre publico).
 */
import { webTabs } from './web-page';
import { addPin, certKey, listPins, MAX_PINS, removePin, reorder, saveOrder } from '../cert-pins';
import { type D1Like, isMissingTable } from '../db';
import { recordAudit } from './audit';
import { esc, flashBlock, notice, section } from './components';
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

const pinForm = (c: CertInfo, disabled: boolean) =>
  `<form method="post" action="${BASE}/fijar"><input type="hidden" name="clave" value="${esc(c.key)}"><button class="button-ghost" aria-label="Fijar ${esc(c.name)}"${disabled ? ' disabled' : ''}>Fijar</button></form>`;

/**
 * Las fijadas y su orden en un solo formulario. Los botones «Quitar» son de otro (#quitar):
 * asi Enter en un numero guarda el orden y nunca quita una fila. Sin autocompletar, para que
 * al recargar no queden numeros viejos sobre un orden nuevo.
 */
function pinnedBlock(pins: string[], byKey: Map<string, CertInfo>): string {
  if (!pins.length) return '<p class="muted">Ninguna fijada: la web muestra el orden de siempre.</p>';
  const rows = pins.map((k, i) => {
    const c = byKey.get(k);
    const name = esc(c ? c.name : k);
    const label = c ? name : `${name} <span class="tag tag-warn">no está en la web</span>`;
    return `<li class="row pin"><input type="hidden" name="clave" value="${esc(k)}"><input class="pos" name="pos" value="${i + 1}" type="text" inputmode="numeric" pattern="[0-9]{1,2}" maxlength="2" required aria-label="Posición de ${name}"><span>${label}</span><button class="button-ghost" form="quitar" name="clave" value="${esc(k)}" aria-label="Quitar ${name}">Quitar</button></li>`;
  });
  return `<form method="post" action="${BASE}/orden" autocomplete="off"><ul class="rows">${rows.join('')}</ul><p class="gap"><button>Guardar orden</button></p></form>
<form id="quitar" method="post" action="${BASE}/soltar"></form>`;
}

/** Las que quedan, en un desplegable por emisor: de mas a menos y, a igualdad, por nombre. */
function restBlock(rest: CertInfo[], full: boolean): string {
  if (!rest.length) return '<p class="muted">Todas están fijadas.</p>';
  const groups = new Map<string, CertInfo[]>();
  for (const c of rest) {
    const issuer = c.issuer.trim() || 'Sin emisor';
    groups.set(issuer, [...(groups.get(issuer) ?? []), c]);
  }
  return [...groups]
    .sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b, 'es'))
    .map(([issuer, list]) => {
      const rows = list.map((c) => `<li class="row"><span>${esc(c.name)}${c.year ? ` <span class="muted">${esc(c.year)}</span>` : ''}</span>${pinForm(c, full)}</li>`);
      return `<details class="group"><summary>${esc(issuer)} <span class="muted num">${list.length}</span></summary><ul class="rows">${rows.join('')}</ul></details>`;
    })
    .join('\n');
}

export async function certsPage(db: D1Like, env: Pick<AdminEnv, 'ASSETS'>, url: URL, email: string, flash: Flash | null = null, inbox?: number | null): Promise<Response> {
  let pins: string[];
  try {
    pins = await listPins(db);
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return page('Certificaciones', `${header('Web')}${flashBlock(flash)}${webTabs('certificaciones')}${notice('warn', missingBody)}`, { active: 'certificaciones', email, inbox });
  }
  const certs = await loadCerts(env, url);
  const byKey = new Map((certs ?? []).map((c) => [c.key, c]));
  const full = pins.length >= MAX_PINS;

  const pinSet = new Set(pins);
  const rest = certs
    ? restBlock(certs.filter((c) => !pinSet.has(c.key)), full)
    : notice('warn', '<p>No se pudo leer la lista de certificaciones (<code>/data/certifications.json</code>). Aun así puedes ordenar o quitar las fijadas.</p>');

  const body = `${header('Web')}${flashBlock(flash)}${webTabs('certificaciones')}
<p class="muted gap">Las fijadas salen primero en «Todas» y en su emisor. Máximo ${MAX_PINS}. El cambio se ve en la web en menos de un minuto, sin recompilar.${full ? ' <b>Has llegado al máximo: quita una para fijar otra.</b>' : ''}</p>
${section(`Fijadas, ${pins.length} de ${MAX_PINS}`, pinnedBlock(pins, byKey), 'fijadas')}
${section('Añadir otra', rest, 'resto')}`;
  return page('Certificaciones', body, { active: 'certificaciones', email, inbox });
}

const ACTION_MSG: Record<string, string> = { fijar: 'Certificación fijada.', soltar: 'Certificación quitada.', orden: 'Orden guardado.' };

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
  const back = (kind: 'ok' | 'error', msg: string) => redirect(url, BASE, { kind, msg });
  if (action === 'orden') return order(db, form, deps, actor, back);
  const key = certKey(String(form.get('clave') ?? '').slice(0, 300));
  if (!key) return errorPage(422, 'Datos no válidos', `Falta la certificación. <a href="${BASE}">Volver</a>`);

  if (action === 'fijar') {
    const certs = await loadCerts(env, url);
    // Solo se fija lo que la web muestra de verdad (si no se puede leer la lista, no se fija a ciegas).
    if (!certs?.some((c) => c.key === key)) return errorPage(422, 'Datos no válidos', `Esa certificación no existe en la web. <a href="${BASE}">Volver</a>`);
    if ((await listPins(db)).length >= MAX_PINS) return back('error', `No se ha fijado: ya hay ${MAX_PINS} (el máximo). Quita una primero.`);
    if ((await addPin(db, key, deps.now)) === 0) return back('error', 'Esa certificación ya estaba fijada.');
    await recordAudit(db, { actor, action: 'cert.pin', app_slug: null, detail: { cert: key } }, deps.now);
  } else {
    if ((await removePin(db, key)) === 0) return back('error', 'Esa certificación no estaba fijada.');
    await recordAudit(db, { actor, action: 'cert.unpin', app_slug: null, detail: { cert: key } }, deps.now);
  }
  return back('ok', ACTION_MSG[action]);
}

/** Tope de filas que se procesan. Holgado: dos "Fijar" a la vez pueden pasarse de MAX_PINS y hay que poder ordenarlas. */
const MAX_FILAS = 50;

/** Guarda el orden de todas las fijadas de una vez. Las claves llegan en el orden con que se abrio la pagina. */
async function order(db: D1Like, form: FormData, deps: AdminDeps, actor: string, back: (kind: 'ok' | 'error', msg: string) => Response): Promise<Response> {
  const bad = (msg: string) => errorPage(422, 'Datos no válidos', `${msg} <a href="${BASE}">Volver</a>`);
  if (form.getAll('clave').length > MAX_FILAS) return bad('El formulario trae demasiadas filas.');
  const claves = form.getAll('clave').map((v) => certKey(String(v).slice(0, 300)));
  const pos = form.getAll('pos').map((v) => String(v).trim());
  if (!claves.length || claves.length !== pos.length || claves.some((k) => !k) || new Set(claves).size !== claves.length) return bad('El formulario ha llegado incompleto.');
  if (!pos.every((p) => /^[0-9]{1,2}$/.test(p))) return bad('Escribe un número en cada posición (1, 2, 3…).');
  const next = reorder(claves, pos.map(Number));
  if (!(await saveOrder(db, claves, next))) {
    // Doble clic o reenvio: el primer envio ya dejo este mismo orden (y ya se audito).
    if (JSON.stringify(await listPins(db)) === JSON.stringify(next)) return back('ok', ACTION_MSG.orden);
    return back('error', 'Las fijadas han cambiado desde que abriste la página. No se ha guardado nada: revisa el orden y vuelve a guardar.');
  }
  if (next.every((k, i) => k === claves[i])) return back('ok', 'El orden no ha cambiado.');
  await recordAudit(db, { actor, action: 'cert.reorder', app_slug: null, detail: { orden: next.join(' · ') } }, deps.now);
  return back('ok', ACTION_MSG.orden);
}
