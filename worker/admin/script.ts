/**
 * script.ts - Unico JS del panel, servido en /admin/_/admin.js tras Access
 * (CSP script-src 'self': nada inline, nada de eval, nada de red). Mejora
 * progresiva: sin JS el panel funciona igual. Sin dependencias ni datos: el
 * marcado de la paleta y de la ayuda lo pinta el servidor (layout.ts); lo que
 * crea el script (pestañas, lista «Ventanas») lleva solo textContent.
 *   Ctrl/Cmd+K  abre o cierra la paleta de comandos (siempre activo)
 *   ?           lista de atajos (con el ajuste «Atajos activados»)
 *   g r|p|m|a   Resumen, Proyectos, Mensajes, Auditoria (segunda tecla en 1 s)
 *   Esc         cierra la paleta, la ayuda o el menu Inicio y devuelve el foco
 *   Alt+I       menu Inicio
 * Gestor de ventanas (solo con ancho >= 761 px; por debajo, ventanas apiladas):
 * arrastre por la barra de titulo, clic = al frente, minimizar a la barra de
 * tareas, maximizar, cerrar y reabrir desde Inicio. Teclado, con el foco dentro
 * de una ventana: Tab la trae al frente, Alt+flechas la mueve (Mayus: 50 px),
 * Esc la cierra (solo las secundarias), Ctrl+M la minimiza, F6 pasa a la
 * siguiente (si hay dos o mas); en un campo de texto esas teclas son del campo. Solo toca el CSSOM
 * (style.left/top/width/height/zIndex), que style-src 'self' permite.
 * Estado por tipo de pagina en localStorage («admin-ventanas:<ruta>»),
 * versionado y validado: si no cuadra, se borra y se empieza de cero.
 * Los atajos de una tecla se ignoran mientras se escribe y se pueden apagar
 * (WCAG 2.1.4); el ajuste vive en localStorage («admin-atajos»).
 */
import { shortHash } from './styles';

export const JS_PATH = '/admin/_/admin.js';

export const ADMIN_JS = `(function () {
'use strict';
var d = document, root = d.documentElement, body = d.body;
var KEY = 'admin-atajos';
var GO = { r: '/admin', p: '/admin/apps', m: '/admin/mensajes', c: '/admin/certificaciones', a: '/admin/auditoria' };
var SEQ_MS = 1000;
var open = null, opener = null, gAt = 0;
var q = d.getElementById('cmd-q');
var empty = d.getElementById('cmd-empty');
var toggle = d.getElementById('keys-on');
var items = Array.prototype.slice.call(d.querySelectorAll('#cmd-list li'));

function each(sel, fn) { Array.prototype.forEach.call(d.querySelectorAll(sel), fn); }
function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento: se queda en memoria */ } }
function drop(k) { try { localStorage.removeItem(k); } catch (e) { /* nada que borrar */ } }
function enabled() { return read(KEY) !== '0'; }
function setEnabled(v) { store(KEY, v ? '1' : '0'); }
function typing(t) { return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }
function visible(el) { return !el.closest('[hidden]') && !el.disabled; }
function focusables(root) {
  return Array.prototype.filter.call(root.querySelectorAll('a[href],button,input,select,textarea'), visible);
}
function links() { return Array.prototype.filter.call(d.querySelectorAll('#cmd-list a'), visible); }

function filter(v) {
  v = v.trim().toLowerCase();
  var any = false;
  items.forEach(function (li) { var m = !v || li.textContent.toLowerCase().indexOf(v) >= 0; li.hidden = !m; if (m) any = true; });
  if (empty) empty.hidden = any;
}
function show(id) {
  var o = d.getElementById(id);
  if (!o) return;
  if (open) hide(false);
  closeStart(false);
  opener = d.activeElement;
  o.hidden = false;
  open = o;
  body.classList.add('modal-open');
  if (id === 'cmd' && q) { q.value = ''; filter(''); q.focus(); }
  else { var f = focusables(o)[0]; if (f) f.focus(); }
}
function hide(restore) {
  if (!open) return;
  var inside = open.contains(d.activeElement) ? d.activeElement : null;
  open.hidden = true;
  open = null;
  body.classList.remove('modal-open');
  // Si el opener no admite foco (body), el foco no se queda en un control oculto.
  if (restore !== false && opener && opener.focus) opener.focus();
  if (inside && d.activeElement === inside && inside.blur) inside.blur();
  opener = null;
}
function go(path) {
  var a = d.querySelector('.side nav a[href="' + path + '"]');
  if (a) a.click();
}

/* ---------- Menu Inicio (<details>: sin JS tambien se abre) ---------- */
var start = d.querySelector('details.start');
var startBtn = start ? start.querySelector('summary') : null;
function closeStart(focusBack) { if (start && start.open) { start.open = false; if (focusBack && startBtn) startBtn.focus(); } }
function toggleStart() {
  if (!start) return;
  start.open = !start.open;
  if (start.open) { var f = start.querySelector('.start__list a'); if (f) f.focus(); } else if (startBtn) startBtn.focus();
}

/* ---------- Gestor de ventanas ---------- */
var TASKBAR = 48, STEP = 10, BIG = 50, V = 1, LIM = 20000, ZMAX = 1000;
var mq = window.matchMedia ? window.matchMedia('(min-width: 761px)') : null;
var wins = Array.prototype.slice.call(d.querySelectorAll('#main .win'));
var mainWin = d.querySelector('#main > .win');
if (mainWin && !mainWin.id) mainWin.id = 'w-principal';
var byId = {};
wins = wins.filter(function (w) { return !!w.id; });
wins.forEach(function (w) { byId[w.id] = w; });
var tasks = d.querySelector('.tb-tasks');
var slot = tasks ? tasks.querySelector('[aria-current="page"]') : null;
slot = slot ? slot.closest('li') : null;
var live = d.createElement('p');
var path = location.pathname.replace(/\\/+$/, '').split('/');
var WKEY = 'admin-ventanas:' + path.slice(0, 3).join('/') + (path.length > 3 ? '/*' : '');
var z = 0, drag = null, pType = 'mouse', bypass = false, startWins = null, on = false;
var state = load();

function okNum(n, lo, hi) { return typeof n === 'number' && isFinite(n) && n >= lo && n <= hi; }
/* Estado guardado: { v: 1, w: { <id>: { x, y, z, min, max, closed } } }. Un valor fuera de tipo o de limites invalida todo. */
function clean(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== V || !raw.w || typeof raw.w !== 'object' || Array.isArray(raw.w)) return null;
  var out = {}, k, e, o, i, b, flags = ['min', 'max', 'closed'];
  for (k in raw.w) {
    if (!Object.prototype.hasOwnProperty.call(raw.w, k)) continue;
    e = raw.w[k];
    if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
    o = {};
    if ('x' in e || 'y' in e) {
      if (!okNum(e.x, -LIM, LIM) || !okNum(e.y, -LIM, LIM)) return null;
      o.x = Math.round(e.x); o.y = Math.round(e.y);
    }
    if ('z' in e) { if (!okNum(e.z, 0, ZMAX * 10)) return null; o.z = e.z; }
    for (i = 0; i < flags.length; i++) {
      b = flags[i];
      if (b in e) { if (typeof e[b] !== 'boolean') return null; o[b] = e[b]; }
    }
    if (Object.prototype.hasOwnProperty.call(byId, k)) out[k] = o;
  }
  return out;
}
function load() {
  var raw = read(WKEY), s = null;
  if (raw === null) return {};
  if (raw.length <= 8000) { try { s = clean(JSON.parse(raw)); } catch (e) { s = null; } }
  if (!s) { drop(WKEY); return {}; }
  return s;
}
function save() { store(WKEY, JSON.stringify({ v: V, w: state })); }
function st(w) { return state[w.id] || (state[w.id] = {}); }
function wm() { return !!(mq && mq.matches) && wins.length > 0; }
function title(w) { var t = w.querySelector('.win__title'); return ((t ? t.textContent : '') || w.id).trim(); }
function say(t) { live.textContent = t; }

function area() { return { w: window.innerWidth, h: window.innerHeight - TASKBAR }; }
function pos(w) {
  var x = parseFloat(w.style.left), y = parseFloat(w.style.top);
  return [isFinite(x) ? x : w.offsetLeft, isFinite(y) ? y : w.offsetTop];
}
function clamp(w, x, y) {
  var a = area(), ww = w.offsetWidth || 300;
  x = Math.min(Math.max(x, 80 - ww), a.w - 80);
  y = Math.min(Math.max(y, 0), a.h - 34);
  return [Math.round(x), Math.round(y)];
}
/* Si la ventana se sale por abajo, se acorta (su cuerpo hace scroll). */
function fit(w) {
  w.style.height = '';
  var room = area().h - pos(w)[1] - 8;
  if (w.offsetHeight > room) w.style.height = Math.max(160, room) + 'px';
}
function place(w) {
  var s = st(w);
  if (typeof s.x === 'number' && typeof s.y === 'number') {
    var c = clamp(w, s.x, s.y);
    w.style.left = c[0] + 'px'; w.style.top = c[1] + 'px';
  } else { w.style.left = w.style.top = ''; }
  fit(w);
}
function unplace(w) { w.style.left = w.style.top = w.style.width = w.style.height = w.style.zIndex = ''; }
function applyMax(w) {
  var m = !!st(w).max && on;
  w.classList.toggle('is-max', m);
  var b = w.querySelector('[data-act="max"]');
  if (b) b.setAttribute('aria-label', (m ? 'Restaurar ' : 'Maximizar ') + title(w));
}
function setShown(w, v) {
  w.hidden = !v;
  w.classList.toggle('is-min', !v && !!st(w).min);
  if (v) w.removeAttribute('aria-hidden'); else w.setAttribute('aria-hidden', 'true');
}
function zOf(w) { var n = parseInt(w.style.zIndex, 10); return isFinite(n) ? n : 0; }
/* z-order acotado: al llegar a ZMAX se renumera 1..n conservando el orden. */
function renumber() {
  z = 0;
  wins.slice().sort(function (a, b) { return zOf(a) - zOf(b); }).forEach(function (o) { z += 1; o.style.zIndex = String(z); st(o).z = z; });
}
function front(w) {
  if (!w || w.hidden || !on) return;
  if (!w.classList.contains('is-active') || zOf(w) < z) {
    if (z >= ZMAX) renumber();
    z += 1; w.style.zIndex = String(z); st(w).z = z;
  }
  wins.forEach(function (o) { o.classList.toggle('is-active', o === w); });
  syncTabs();
}
function topWin() {
  var best = null;
  wins.forEach(function (w) { if (!w.hidden && (!best || zOf(w) > zOf(best))) best = w; });
  return best;
}
function focusWin(w) { try { w.focus({ preventScroll: true }); } catch (e) { w.focus(); } }
function anim(w) {
  w.classList.add('is-opening');
  window.setTimeout(function () { w.classList.remove('is-opening'); }, 200);
}
function openWin(w) {
  if (!on) { focusWin(w); return; }
  var s = st(w), was = w.hidden;
  s.closed = false; s.min = false;
  setShown(w, true); place(w); applyMax(w); renderTabs(); front(w); save(); focusWin(w);
  if (was) { anim(w); say(title(w) + ' abierta'); }
}
function minimize(w) {
  st(w).min = true; setShown(w, false); save();
  var t = topWin(); if (t) front(t);
  syncTabs();
  var tab = tabFor(w); if (tab) tab.focus();
  say(title(w) + ' minimizada');
}
function closeWin(w) {
  var s = st(w); s.closed = true; s.min = false; s.max = false;
  w.classList.remove('is-max'); setShown(w, false); save(); renderTabs();
  var t = topWin();
  if (t) { front(t); focusWin(t); } else if (startBtn) startBtn.focus();
  say(title(w) + ' cerrada. Ábrela desde Inicio.');
}
function toggleMax(w) {
  st(w).max = !st(w).max; applyMax(w); if (!st(w).max) place(w); save(); front(w);
  say(title(w) + (st(w).max ? ' maximizada' : ' restaurada'));
}
function move(w, k, big) {
  var n = big ? BIG : STEP, p = pos(w), x = p[0], y = p[1];
  if (k === 'ArrowLeft') x -= n; else if (k === 'ArrowRight') x += n; else if (k === 'ArrowUp') y -= n; else y += n;
  var c = clamp(w, x, y);
  w.style.left = c[0] + 'px'; w.style.top = c[1] + 'px';
  st(w).x = c[0]; st(w).y = c[1]; fit(w); save();
  say(title(w) + ' en ' + c[0] + ', ' + c[1]);
}
function cycle(dir, from) {
  var vis = wins.filter(function (w) { return !w.hidden; });
  if (!vis.length) return;
  var i = vis.indexOf(from || topWin());
  var n = vis[(i + dir + vis.length) % vis.length];
  front(n); focusWin(n);
}

/* ---------- Barra de tareas: una pestaña por ventana no cerrada ---------- */
function tabFor(w) { return tasks ? tasks.querySelector('.tb-win[aria-controls="' + w.id + '"]') : null; }
function renderTabs() {
  each('.tb-winli', function (li) { li.parentNode.removeChild(li); });
  if (slot) slot.hidden = on;
  if (!on || !tasks) return;
  var ref = slot;
  wins.forEach(function (w) {
    if (st(w).closed) return;
    var li = d.createElement('li'), b = d.createElement('button');
    li.className = 'tb-winli';
    b.type = 'button'; b.className = 'tb-win'; b.setAttribute('aria-controls', w.id); b.textContent = title(w);
    li.appendChild(b);
    if (ref) ref.parentNode.insertBefore(li, ref.nextSibling); else tasks.appendChild(li);
    ref = li;
  });
  syncTabs();
}
function syncTabs() {
  each('.tb-win', function (b) {
    var w = d.getElementById(b.getAttribute('aria-controls'));
    if (!w) return;
    b.setAttribute('aria-expanded', String(!w.hidden));
    b.classList.toggle('is-cur', !w.hidden && w.classList.contains('is-active'));
    b.setAttribute('aria-label', title(w) + (w.hidden ? ', minimizada' : ''));
  });
}
if (tasks) tasks.addEventListener('click', function (e) {
  var b = e.target.closest('.tb-win'); if (!b) return;
  var w = d.getElementById(b.getAttribute('aria-controls')); if (!w) return;
  if (w.hidden) openWin(w);
  else if (w.classList.contains('is-active') && pType === 'mouse' && e.detail > 0) minimize(w);
  else { front(w); focusWin(w); }
});

/* ---------- Inicio: lista «Ventanas» para reabrir las cerradas ---------- */
function buildStartWins() {
  var list = start ? start.querySelector('.start__list') : null;
  if (!list || !wins.length) return;
  var ref = list.querySelectorAll('.start__h')[1] || null;
  var h = d.createElement('p'), ul = d.createElement('ul');
  h.className = 'start__h'; h.textContent = 'Ventanas';
  wins.forEach(function (w) {
    var li = d.createElement('li'), b = d.createElement('button');
    b.type = 'button'; b.className = 'start-btn'; b.setAttribute('data-win', w.id); b.textContent = title(w);
    li.appendChild(b); ul.appendChild(li);
  });
  startWins = [h, ul];
  list.insertBefore(h, ref); list.insertBefore(ul, ref);
}
d.addEventListener('click', function (e) {
  var t = e.target;
  if (start && start.open && !start.contains(t)) closeStart(false);
  var b = t && t.closest ? t.closest('[data-win]') : null;
  if (!b || !start || !start.contains(b)) return;
  var w = d.getElementById(b.getAttribute('data-win')); if (!w) return;
  closeStart(false); openWin(w);
});

/* ---------- Iconos del escritorio: clic selecciona; doble clic o Intro abre (tactil: un toque) ---------- */
d.addEventListener('pointerdown', function (e) { pType = e.pointerType || 'mouse'; }, true);
function winOf(a) {
  if (!a.hash || a.pathname.replace(/\\/+$/, '') !== location.pathname.replace(/\\/+$/, '')) return null;
  var w = d.getElementById(a.hash.slice(1));
  return w && wins.indexOf(w) >= 0 ? w : null;
}
function activate(a) {
  var w = winOf(a);
  if (w && on) { openWin(w); return; }
  bypass = true;
  try { a.click(); } finally { bypass = false; }
}
each('.icons .icon', function (a) {
  a.addEventListener('click', function (e) {
    if (bypass || !on) return;
    if (e.detail >= 1 && pType === 'mouse') {
      e.preventDefault();
      each('.icon.is-sel', function (o) { o.classList.remove('is-sel'); });
      a.classList.add('is-sel');
      return;
    }
    var w = winOf(a);
    if (w) { e.preventDefault(); openWin(w); }
  });
  a.addEventListener('dblclick', function (e) { if (!on) return; e.preventDefault(); activate(a); });
});

/* ---------- Ventanas: botones, arrastre, z-order ---------- */
wins.forEach(function (w) {
  var bar = w.querySelector('.win__bar');
  w.addEventListener('pointerdown', function () { front(w); });
  w.addEventListener('focusin', function () { if (!w.classList.contains('is-active')) front(w); });
  w.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || !on || b.closest('.win') !== w) return;
    var act = b.getAttribute('data-act');
    if (act === 'min') minimize(w); else if (act === 'max') toggleMax(w); else if (act === 'close') closeWin(w);
  });
  if (!bar) return;
  bar.addEventListener('pointerdown', function (e) {
    if (!on || st(w).max || e.button !== 0 || e.target.closest('button,a')) return;
    e.preventDefault();
    var p = pos(w);
    drag = { w: w, id: e.pointerId, dx: e.clientX - p[0], dy: e.clientY - p[1] };
    try { bar.setPointerCapture(e.pointerId); } catch (err) { /* sin captura: sigue funcionando dentro de la barra */ }
    w.classList.add('drag');
  });
  bar.addEventListener('pointermove', function (e) {
    if (!drag || drag.w !== w || e.pointerId !== drag.id) return;
    var c = clamp(w, e.clientX - drag.dx, e.clientY - drag.dy);
    w.style.left = c[0] + 'px'; w.style.top = c[1] + 'px';
  });
  function end() {
    if (!drag || drag.w !== w) return;
    drag = null; w.classList.remove('drag');
    var p = pos(w); st(w).x = Math.round(p[0]); st(w).y = Math.round(p[1]); fit(w); save();
  }
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
  bar.addEventListener('dblclick', function (e) { if (on && !e.target.closest('button,a')) toggleMax(w); });
});

/* ---------- Teclado ---------- */
d.addEventListener('keydown', function (e) {
  var k = e.key, t = e.target;
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'k' || k === 'K')) {
    e.preventDefault();
    if (open && open.id === 'cmd') hide(); else show('cmd');
    return;
  }
  if (open) {
    if (k === 'Escape') { e.preventDefault(); hide(); return; }
    if (k === 'Tab') {
      var f = focusables(open);
      if (!f.length) { e.preventDefault(); return; }
      var i = f.indexOf(d.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (open.id === 'cmd' && (k === 'ArrowDown' || k === 'ArrowUp')) {
      var l = links();
      if (!l.length) return;
      e.preventDefault();
      var j = l.indexOf(d.activeElement);
      var n = k === 'ArrowDown' ? (j + 1) % l.length : (j <= 0 ? l.length - 1 : j - 1);
      l[n].focus();
      return;
    }
    if (open.id === 'cmd' && k === 'Enter' && e.target === q) {
      var first = links()[0];
      if (first) { e.preventDefault(); first.click(); }
    }
    return;
  }
  if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyI') { e.preventDefault(); toggleStart(); return; }
  if (start && start.open && k === 'Escape') { e.preventDefault(); closeStart(true); return; }
  var w = on && t && t.closest ? t.closest('#main .win') : null;
  /* Con el foco en un campo, las teclas son del campo (Alt+flechas, Ctrl+M y Esc no se capturan). */
  if (w && !typing(t)) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && /^Arrow(Left|Right|Up|Down)$/.test(k)) {
      e.preventDefault(); /* evita Alt+flecha = atras / adelante del navegador */
      if (!st(w).max) move(w, k, e.shiftKey);
      return;
    }
    /* Esc solo cierra ventanas secundarias: la principal es la pagina (se puede minimizar, no cerrar con una tecla). */
    if (k === 'Escape' && w !== mainWin && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); closeWin(w); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (k === 'm' || k === 'M')) { e.preventDefault(); minimize(w); return; }
  }
  if (on && k === 'F6' && wins.filter(function (o) { return !o.hidden; }).length > 1) { e.preventDefault(); cycle(e.shiftKey ? -1 : 1, w); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || typing(t) || !enabled()) { gAt = 0; return; }
  if (k === '?') { e.preventDefault(); gAt = 0; show('keys'); return; }
  if (gAt && Date.now() - gAt < SEQ_MS && Object.prototype.hasOwnProperty.call(GO, k)) { e.preventDefault(); gAt = 0; go(GO[k]); return; }
  gAt = k === 'g' ? Date.now() : 0;
});

if (q) q.addEventListener('input', function () { filter(q.value); });
each('.overlay', function (o) {
  o.addEventListener('click', function (e) { if (e.target === o) hide(); });
});
each('[data-close]', function (b) {
  b.addEventListener('click', function () { hide(); });
});
each('[data-open]', function (b) {
  b.hidden = false;
  b.addEventListener('click', function () { show(b.getAttribute('data-open')); });
});
if (toggle) {
  toggle.checked = enabled();
  toggle.addEventListener('change', function () { setEnabled(toggle.checked); });
}

/* ---------- Arranque y cambios de ancho ---------- */
live.className = 'sr-only'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
body.appendChild(live);
buildStartWins();
var laid = false;
function layout() {
  var was = on;
  on = wm();
  /* Mismo modo (p. ej. resize): solo recolocar; ni se recrean pestañas ni se mueve el foco. */
  if (laid && was === on) {
    if (on) wins.forEach(function (w) { if (!w.hidden) place(w); });
    return;
  }
  laid = true;
  root.classList.toggle('wm', on);
  if (startWins) startWins.forEach(function (el) { el.hidden = !on; });
  each('#main .win__btns', function (g) { g.hidden = !on; });
  wins.forEach(function (w) {
    if (on) { w.setAttribute('tabindex', '-1'); setShown(w, !(st(w).closed || st(w).min)); if (!w.hidden) place(w); applyMax(w); }
    else { setShown(w, true); w.classList.remove('is-max', 'is-active', 'is-min', 'drag'); unplace(w); w.removeAttribute('tabindex'); }
  });
  if (on && !was) {
    z = 0;
    var main = mainWin && !mainWin.hidden && typeof st(mainWin).z !== 'number' ? mainWin : null;
    wins.slice().sort(function (a, b) { return (st(a).z || 0) - (st(b).z || 0); }).forEach(function (w) { if (!w.hidden && w !== main) front(w); });
    if (main) front(main);
  }
  renderTabs();
}
function fromHash() {
  var h = location.hash ? d.getElementById(location.hash.slice(1)) : null;
  if (on && h && wins.indexOf(h) >= 0) openWin(h);
}
layout();
fromHash();
if (mq) { if (mq.addEventListener) mq.addEventListener('change', layout); else if (mq.addListener) mq.addListener(layout); }
var rt = 0;
window.addEventListener('resize', function () { window.clearTimeout(rt); rt = window.setTimeout(layout, 120); });
window.addEventListener('hashchange', fromHash);
})();
`;

let href: string | undefined;
/** URL del script con ?v=<hash del contenido>. */
export function jsHref(): string {
  href ??= `${JS_PATH}?v=${shortHash(ADMIN_JS)}`;
  return href;
}

export function jsResponse(): Response {
  return new Response(ADMIN_JS, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
