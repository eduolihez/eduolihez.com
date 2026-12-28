/**
 * settings-page.ts - /admin/ajustes: tema, alta de apps, ultimas acciones de la
 * auditoria, atajos y sesion de Access. Funciona sin JS; sin D1 salen el tema,
 * los atajos y la sesion.
 */
import { type D1Like, isMissingTable, nowSec } from '../db';
import { listAudit } from './audit';
import { ACTION_LABELS, auditDetail, MISSING_TABLE_MSG } from './audit-page';
import { esc, flashBlock, fmtDate, notice } from './components';
import type { Flash } from './flash';
import { appDot, appState, header, page } from './layout';
import { NEW_FORM } from './pages';
import { navApps } from './queries';
import { themeControl } from './theme';

const section = (id: string, title: string, body: string) => `<section aria-labelledby="${id}"><h2 id="${id}">${title}</h2>${body}</section>`;

async function appsList(db: D1Like, deps: { now?: () => Date }): Promise<string> {
  let apps: Awaited<ReturnType<typeof navApps>>;
  try {
    apps = await navApps(db, nowSec(deps.now));
  } catch {
    // El alta y el resto de la pagina no dependen de esta lista.
    return notice('error', 'No se han podido leer las apps. Recarga la página para volver a intentarlo.');
  }
  if (!apps.length) return '<p class="muted">Todavía no hay apps.</p>';
  return `<ul class="rows" role="list">${apps.map((a) => `<li class="row"><a href="/admin/app/${esc(a.slug)}">${appDot(a.state)}${esc(a.name)}</a><span class="muted">${appState(a.state)}</span></li>`).join('')}</ul>`;
}

const appsBlock = async (db: D1Like, deps: { now?: () => Date }) =>
  `${await appsList(db, deps)}<details class="add"><summary>Añadir app</summary><div id="nuevo">${NEW_FORM}</div></details>`;

async function auditBlock(db: D1Like): Promise<string> {
  let list: string;
  try {
    const rows = await listAudit(db, { accion: null, proyecto: null }, 3, 0);
    list = rows.length
      ? `<ul class="rows rows--audit" role="list">${rows
          .map((r) => {
            const label = (ACTION_LABELS as Record<string, string>)[r.action] ?? r.action;
            const app = r.app_slug ? ` · ${esc(r.app_slug)}` : '';
            return `<li class="row"><span><strong>${esc(label)}</strong>${app}${r.detail ? ` ${auditDetail(r.action, r.detail)}` : ''}</span><span class="date">${fmtDate(r.at)}</span></li>`;
          })
          .join('')}</ul>`
      : '<p class="muted">Todavía no hay acciones registradas.</p>';
  } catch (e) {
    if (!isMissingTable(e)) throw e;
    return notice('warn', MISSING_TABLE_MSG);
  }
  return `${list}<p class="links"><a href="/admin/auditoria">Ver toda la auditoría</a></p>`;
}

const SHORTCUTS = `<div class="keys"><dl class="meta-list"><dt><kbd>Ctrl</kbd> <kbd>K</kbd></dt><dd>Paleta de comandos</dd>${[['h', 'Hoy'], ['w', 'Web'], ['p', 'Proyectos'], ['m', 'Mensajes'], ['c', 'Certificaciones'], ['a', 'Auditoría']].map(([k, t]) => `<dt><kbd>g</kbd> <kbd>${k}</kbd></dt><dd>${t}</dd>`).join('')}</dl>
<p class="actions"><button type="button" class="button-ghost" data-open="cmd" hidden>Comandos</button><button type="button" class="button-ghost" data-open="keys" hidden>Atajos</button></p></div>`;

export async function settings(db: D1Like | null, deps: { now?: () => Date }, email: string, flash: Flash | null = null, inbox: number | null = null): Promise<Response> {
  const data = db
    ? section('ap-t', 'Apps', await appsBlock(db, deps)) + section('au-t', 'Auditoría', await auditBlock(db))
    : notice('error', 'Falta el binding D1 (DB): las apps y la auditoría no están disponibles.');
  const body = [
    header('Ajustes'),
    flashBlock(flash),
    section('te-t', 'Tema', themeControl(null)),
    data,
    section('at-t', 'Atajos', SHORTCUTS),
    section('se-t', 'Sesión', `<p>Cloudflare Access: <strong>${esc(email)}</strong></p>`),
  ].join('');
  return page('Ajustes', body, { active: 'ajustes', inbox, status: db ? 200 : 503 });
}
