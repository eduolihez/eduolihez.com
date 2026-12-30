/**
 * pages.ts - Pantallas del panel: lista de apps y errores (la ficha, en detail.ts).
 */
import { type D1Like, nowSec } from '../db';
import { esc, flashBlock, plural } from './components';
import type { Flash } from './flash';
import { appDot, appLabel, appLine, header, icon, page } from './layout';
import { parseListFilters } from './params';
import { type AppSummary, listApps } from './queries';
import type { AdminDeps } from './router';

/** Pagina de error con su codigo HTTP. `msg` es HTML ya escapado por quien llama. */
export function errorPage(status: number, title: string, msg = '', bare = false): Response {
  // Un 5xx no es cosa de la sesion: no se invita a entrar otra vez.
  const back = bare ? `<p class="hint"><a href="/admin">${status >= 500 ? 'Volver al panel' : 'Volver a entrar'}</a></p>` : '';
  const dlg = `<div class="dlg">${icon('error', 32)}<div><p class="dlg__code">${status}</p><h1>${esc(title)}</h1>${msg ? `<p class="dlg__msg">${msg}</p>` : ''}${back}</div></div>`;
  return page(title, bare ? dlg : `<div class="panel">${dlg}</div>`, { status, bare });
}

export const NEW_FORM = `<form method="post" action="/admin/apps" class="panel"><div class="fields">
<label><span>Slug</span><input name="slug" required placeholder="mi-app" autocomplete="off"></label>
<label><span>Nombre</span><input name="display_name" required maxlength="100" placeholder="Mi app"></label>
<label><span>Orígenes permitidos <span class="hint">(opcional)</span></span><input name="origins" placeholder="https://miapp.com"></label>
</div><div class="actions"><button>Crear y generar clave</button></div></form>`;

/** La fila entera es el enlace. Sin clave, eso es lo que hay que saber de la app. */
function appRow(a: AppSummary, t: number): string {
  const line = a.has_key ? appLine(a, t) : 'Sin clave: todavía no puede enviar eventos';
  return `<li><a class="row st" href="/admin/app/${esc(a.slug)}"><b>${appDot(a.state)}${esc(a.name)}</b><p>${esc(line)}</p><span class="${a.state === 'quiet' ? 'tag-warn' : 'muted'}">${appLabel(a.state)}</span></a></li>`;
}

/** A partir de cuantas apps compensa enseñar los filtros. */
const FILTERS_FROM = 9;

/** GET /admin/apps: las apps, con filtro por texto (?q=) y por clave (?clave=). */
export async function appsList(db: D1Like, deps: AdminDeps, sp: URLSearchParams, email: string, flash: Flash | null = null, inbox: number | null = null): Promise<Response> {
  const f = parseListFilters(sp);
  const t = nowSec(deps.now);
  const apps = await listApps(db, t, f);
  const filtered = f.q !== null || f.clave !== null;
  const opt = (v: string, label: string) => `<option value="${v}"${(f.clave ?? '') === v ? ' selected' : ''}>${label}</option>`;
  const form = `<form method="get" action="/admin/apps" class="filters" role="search" aria-label="Filtrar apps">
<label><span>Buscar por slug o nombre</span><input type="search" name="q" value="${esc(f.q ?? '')}" maxlength="60" autocomplete="off"></label>
<label><span>Clave</span><select name="clave">${opt('', 'Todas')}${opt('activa', 'Activa')}${opt('sin', 'Sin generar')}</select></label>
<div class="filter-actions"><button>Filtrar</button>${filtered ? '<a class="button-ghost" href="/admin/apps">Limpiar filtros</a>' : ''}</div></form>`;
  const list = apps.length
    ? `<ul class="rows" role="list">${apps.map((a) => appRow(a, t)).join('')}</ul>`
    : `<p class="muted">${filtered ? 'Ninguna app coincide con el filtro. <a href="/admin/apps">Limpiar filtros</a>' : 'Todavía no hay apps. Crea la primera abajo.'}</p>`;
  const count = filtered ? `${plural(apps.length, 'app', 'apps')} con el filtro actual` : '';
  return page(
    'Apps',
    `${header('Apps', count, '', '<a class="button-ghost" href="#nuevo">Añadir app</a>')}${flashBlock(flash)}\n${filtered || apps.length >= FILTERS_FROM ? form : ''}\n${list}`,
    { active: 'proyectos', email, inbox, windows: [{ id: 'nuevo', title: 'Nueva app', body: NEW_FORM }] },
  );
}
