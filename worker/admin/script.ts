/**
 * script.ts - Unico JS del panel, servido en /admin/_/admin.js tras Access
 * (CSP script-src 'self': nada inline, nada de eval). Mejora progresiva: sin
 * JS el panel funciona igual. Sin dependencias ni datos: el marcado de la
 * paleta y de la ayuda lo pinta el servidor (layout.ts) con destinos fijos.
 *   Ctrl/Cmd+K  abre o cierra la paleta de comandos (siempre activo)
 *   ?           lista de atajos (con el ajuste «Atajos activados»)
 *   g r|p|m|a   Resumen, Proyectos, Mensajes, Auditoria (segunda tecla en 1 s)
 *   Esc         cierra la paleta o la ayuda y devuelve el foco
 * Los atajos de una tecla se ignoran mientras se escribe y se pueden apagar
 * (WCAG 2.1.4); el ajuste vive en localStorage («admin-atajos»).
 */
import { shortHash } from './styles';

export const JS_PATH = '/admin/_/admin.js';

export const ADMIN_JS = `(function () {
'use strict';
var d = document;
var KEY = 'admin-atajos';
var GO = { r: '/admin', p: '/admin/apps', m: '/admin/mensajes', a: '/admin/auditoria' };
var SEQ_MS = 1000;
var open = null, opener = null, gAt = 0;
var q = d.getElementById('cmd-q');
var empty = d.getElementById('cmd-empty');
var toggle = d.getElementById('keys-on');
var items = Array.prototype.slice.call(d.querySelectorAll('#cmd-list li'));

function enabled() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }
function setEnabled(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* sin almacenamiento: se queda en memoria */ } }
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
  opener = d.activeElement;
  o.hidden = false;
  open = o;
  d.body.classList.add('modal-open');
  if (id === 'cmd' && q) { q.value = ''; filter(''); q.focus(); }
  else { var f = focusables(o)[0]; if (f) f.focus(); }
}
function hide(restore) {
  if (!open) return;
  var inside = open.contains(d.activeElement) ? d.activeElement : null;
  open.hidden = true;
  open = null;
  d.body.classList.remove('modal-open');
  // Si el opener no admite foco (body), el foco no se queda en un control oculto.
  if (restore !== false && opener && opener.focus) opener.focus();
  if (inside && d.activeElement === inside && inside.blur) inside.blur();
  opener = null;
}
function go(path) {
  var a = d.querySelector('.side nav a[href="' + path + '"]');
  if (a) a.click();
}

d.addEventListener('keydown', function (e) {
  var k = e.key;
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
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || !enabled()) { gAt = 0; return; }
  if (k === '?') { e.preventDefault(); gAt = 0; show('keys'); return; }
  if (gAt && Date.now() - gAt < SEQ_MS && Object.prototype.hasOwnProperty.call(GO, k)) { e.preventDefault(); gAt = 0; go(GO[k]); return; }
  gAt = k === 'g' ? Date.now() : 0;
});

if (q) q.addEventListener('input', function () { filter(q.value); });
Array.prototype.forEach.call(d.querySelectorAll('.overlay'), function (o) {
  o.addEventListener('click', function (e) { if (e.target === o) hide(); });
});
Array.prototype.forEach.call(d.querySelectorAll('[data-close]'), function (b) {
  b.addEventListener('click', function () { hide(); });
});
Array.prototype.forEach.call(d.querySelectorAll('[data-open]'), function (b) {
  b.hidden = false;
  b.addEventListener('click', function () { show(b.getAttribute('data-open')); });
});
if (toggle) {
  toggle.checked = enabled();
  toggle.addEventListener('change', function () { setEnabled(toggle.checked); });
}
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
