# Genera grafo.html (vista sin dependencias) a partir de grafo.json.
# Uso: python docs/seo/grafo/grafo_html.py
import json, os

ROOT = os.path.dirname(os.path.abspath(__file__))
data = json.load(open(os.path.join(ROOT, 'grafo.json'), encoding='utf-8'))

HTML = """<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Grafo SEO/GEO · eduolihez.com</title>
<style>
:root{--ink:#111;--mute:#666;--line:#ddd;--blue:#0027ff;--bg:#fafafa}
*{box-sizing:border-box}body{margin:0;font:14px/1.45 system-ui,sans-serif;color:var(--ink);background:var(--bg)}
header{padding:20px 24px;border-bottom:1px solid var(--line);background:#fff;position:sticky;top:0;z-index:2}
h1{margin:0 0 6px;font-size:20px}.stats{color:var(--mute)}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.bar button{border:1px solid var(--line);background:#fff;padding:4px 10px;border-radius:99px;cursor:pointer}
.bar button[aria-pressed=true]{background:var(--ink);color:#fff;border-color:var(--ink)}
.bar input{flex:1;min-width:200px;padding:5px 10px;border:1px solid var(--line);border-radius:6px}
main{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:16px 24px}
@media (max-width:900px){main{grid-template-columns:1fr}}
section{background:#fff;border:1px solid var(--line);border-radius:8px;padding:12px}
section h2{margin:0 0 8px;font-size:15px}
ul{list-style:none;margin:0;padding:0}li{padding:6px 4px;border-top:1px solid #f0f0f0;cursor:pointer}
li:hover,li.on{background:#eef1ff}li.rel{background:#f6f7ff}
.t{font-weight:600}.m{color:var(--mute);font-size:12px}.hole{color:#b00020}
.tag{display:inline-block;font-size:11px;padding:0 6px;border-radius:4px;background:#eee;margin-right:4px}
.p-A{background:var(--blue);color:#fff}.gsc{background:#e6f4ea}
</style></head><body>
<header><h1>Grafo SEO/GEO de eduolihez.com</h1>
<div class="stats" id="stats"></div>
<div class="bar" id="bar"></div></header>
<main id="main"></main>
<script>
const DATA = __DATA__;
const state = {lang: 'todos', q: '', sel: null};
const byTerm = new Map(DATA.map(d => [d.term + '|' + d.lang, d]));
function esc(s){return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function related(d){
  if(!d) return new Set();
  const out = new Set();
  let p = d.parent; const seen = new Set();
  while(p && !seen.has(p)){ seen.add(p); out.add(p); const n = DATA.find(x => x.term === p); p = n ? n.parent : null; }
  const kids = t => DATA.filter(x => x.parent === t).forEach(x => { if(!out.has(x.term)){ out.add(x.term); kids(x.term); } });
  kids(d.term); return out;
}
function render(){
  const rel = related(state.sel);
  const holes = DATA.filter(d => d.target.startsWith('HUECO')).length;
  document.getElementById('stats').textContent = DATA.length + ' términos · ' + DATA.filter(d=>d.source==='GSC').length + ' con dato de GSC · ' + holes + ' sin página (hueco)';
  const bar = document.getElementById('bar');
  bar.innerHTML = ['todos','es','ca','en'].map(l => '<button aria-pressed="'+(state.lang===l)+'" data-l="'+l+'">'+l+'</button>').join('') + '<input id="q" placeholder="Buscar término o URL" value="'+esc(state.q)+'">';
  bar.querySelectorAll('button').forEach(b => b.onclick = () => { state.lang = b.dataset.l; render(); });
  const q = bar.querySelector('#q'); q.oninput = () => { state.q = q.value; renderCols(rel); };
  renderCols(rel);
}
function renderCols(rel){
  const main = document.getElementById('main');
  main.innerHTML = ['N1','N2','N3'].map(lv => {
    const rows = DATA.filter(d => d.level === lv && (state.lang === 'todos' || d.lang === state.lang) && (!state.q || (d.term + ' ' + d.target).toLowerCase().includes(state.q.toLowerCase())));
    const title = {N1:'N1 · marca y persona', N2:'N2 · rol, herramientas y zona', N3:'N3 · temas y zona amplia'}[lv];
    return '<section><h2>'+title+' ('+rows.length+')</h2><ul>' + rows.map(d => {
      const k = d.term + '|' + d.lang;
      const cls = state.sel && k === state.sel.term + '|' + state.sel.lang ? 'on' : (rel.has(d.term) ? 'rel' : '');
      const g = d.gsc ? '<span class="tag gsc">GSC '+d.gsc.impr+' impr · pos '+d.gsc.pos+'</span>' : '';
      const tgt = d.target.startsWith('HUECO') ? '<span class="hole">'+esc(d.target)+'</span>' : esc(d.target);
      return '<li class="'+cls+'" data-k="'+esc(k)+'"><div class="t">'+esc(d.term)+'</div><div class="m"><span class="tag">'+d.lang+'</span><span class="tag p-'+d.priority+'">'+d.priority+'</span><span class="tag">'+d.intent+'</span>'+g+'</div><div class="m">→ '+tgt+'</div>' + (d.parent ? '<div class="m">padre: '+esc(d.parent)+'</div>' : '') + '</li>';
    }).join('') + '</ul></section>';
  }).join('');
  main.querySelectorAll('li').forEach(li => li.onclick = () => { const d = byTerm.get(li.dataset.k); state.sel = state.sel === d ? null : d; render(); });
}
render();
</script></body></html>
"""
open(os.path.join(ROOT, 'grafo.html'), 'w', encoding='utf-8').write(HTML.replace('__DATA__', json.dumps(data, ensure_ascii=False)))
print('grafo.html', len(data), 'términos')
