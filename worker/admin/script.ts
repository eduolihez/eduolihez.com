/**
 * script.ts - Unico JS del panel, servido en /admin/_/admin.js tras Access
 * (CSP script-src 'self': nada inline, nada de eval, nada de red). Mejora
 * progresiva: sin JS el panel funciona igual. Sin dependencias ni datos: el
 * marcado de la paleta y de la ayuda lo pinta el servidor (layout.ts).
 *   Ctrl/Cmd+K  abre o cierra la paleta de comandos (siempre activo)
 *   ?           lista de atajos (con el ajuste «Atajos activados»)
 *   g r|p|m|c|a Resumen, Proyectos, Mensajes, Certificaciones, Auditoria (segunda tecla en 1 s)
 *   Esc         cierra la paleta, la ayuda o el menu movil y devuelve el foco
 * Los atajos de una tecla se ignoran mientras se escribe y se pueden apagar
 * (WCAG 2.1.4); el ajuste vive en localStorage («admin-atajos»). La clave
 * «admin-ventanas:*» de la version con escritorio se borra una vez.
 */
import { shortHash } from './styles';

export const JS_PATH = '/admin/_/admin.js';

export const ADMIN_JS = `(function () {
'use strict';
var d = document, body = d.body;
var KEY = 'admin-atajos';
var GO = { r: '/admin', p: '/admin/apps', m: '/admin/mensajes', c: '/admin/certificaciones', a: '/admin/auditoria' };
var SEQ_MS = 1000;
var open = null, opener = null, gAt = 0;
var q = d.getElementById('cmd-q');
var empty = d.getElementById('cmd-empty');
var toggle = d.getElementById('keys-on');
var items = Array.prototype.slice.call(d.querySelectorAll('#cmd-list li'));
var mtop = d.querySelector('details.mtop');

function each(sel, fn) { Array.prototype.forEach.call(d.querySelectorAll(sel), fn); }
function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento: se queda en memoria */ } }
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
  // Region role=status siempre en el DOM: el lector anuncia el texto cuando aparece.
  if (empty) empty.textContent = any ? '' : 'Ningún destino coincide.';
}
function show(id) {
  var o = d.getElementById(id);
  if (!o) return;
  var from = d.activeElement;
  if (open) hide(false);
  closeMenu(false);
  opener = from;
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
  // Si el dialogo se abrio desde el menu movil (ya cerrado), el foco vuelve al boton del menu.
  var back = opener && mtop && mtop.contains(opener) && !mtop.open ? mtop.querySelector('summary') : opener;
  if (restore !== false && back && back.focus) back.focus();
  if (inside && d.activeElement === inside && inside.blur) inside.blur();
  opener = null;
}
function go(path) {
  var a = d.querySelector('.side nav a[href="' + path + '"]');
  if (a) a.click();
}

/* ---------- Menu movil (<details>: sin JS tambien se abre) ---------- */
function closeMenu(focusBack) {
  if (!mtop || !mtop.open) return;
  mtop.open = false;
  var s = mtop.querySelector('summary');
  if (focusBack && s) s.focus();
}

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
  if (mtop && mtop.open && k === 'Escape') { e.preventDefault(); closeMenu(true); return; }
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

/* ---------- Limpieza de la version con ventanas ---------- */
try {
  var old = [], x;
  for (x = 0; x < localStorage.length; x++) { var nm = localStorage.key(x); if (nm && nm.indexOf('admin-ventanas:') === 0) old.push(nm); }
  old.forEach(function (nm) { localStorage.removeItem(nm); });
} catch (err) { /* sin almacenamiento: nada que limpiar */ }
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
