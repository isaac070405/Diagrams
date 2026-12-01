// Pathway Diagrams: one page that draws the diagrams in data/diagrams.json and shows a card and sources for the selected part.
import { loadStrings, setLang, getLang, applyStatic, html, text, esc } from './i18n.js';
import { drawDiagram } from './diagram.js';

// Structures and cells open in the Cell Atlas, which holds the 3D models and the Mol* viewer
const ATLAS = 'https://isaac070405.github.io/cell-atlas/';

const load = p => fetch(p).then(r => { if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`); return r.json(); });
const $ = id => document.getElementById(id);
function bootFailed(err) {
  console.error('Pathway Diagrams data failed to load', err);
  $('vp-diagram').setAttribute('role', 'alert');
  $('vp-diagram').innerHTML = 'Pathway Diagrams could not load its data. Check your connection and reload the page.<br>途徑圖解無法載入資料。請檢查網絡連線後重新載入頁面。';
}
let diagrams, citations;
try {
  const [d, c] = await Promise.all([load('data/diagrams.json'), load('data/citations.json')]);
  diagrams = d; citations = c.citations;
} catch (err) { bootFailed(err); throw err; }
try { setLang(await loadStrings()); } catch (err) { bootFailed(err); throw err; }

// Theme: follows the system until the person picks one
const THEME = 'hb.theme';
try { const t = localStorage.getItem(THEME); if (t) document.documentElement.dataset.theme = t; } catch {}
$('theme-btn').addEventListener('click', () => {
  const next = getComputedStyle(document.documentElement).colorScheme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(THEME, next); } catch {}
});

// State: ?diagram=<id>&sel=<part id>
const state = { id: diagrams.diagrams[0].id, sel: null };
function readUrl() {
  const q = new URLSearchParams(location.search);
  const pg = (diagrams.pages ?? []).find(p => p.id === q.get('diagram'));
  if (pg) { location.replace(pg.href + (q.get('sel') ? `#${q.get('sel')}` : '')); return; }   // a full page, not a diagram: ?diagram=nutrient-fate opens it
  if (diagrams.diagrams.some(d => d.id === q.get('diagram'))) state.id = q.get('diagram');
  state.sel = q.get('sel');
}
function setState(patch) {
  if ('id' in patch && patch.id !== state.id && !('sel' in patch)) patch.sel = null;
  Object.assign(state, patch);
  const q = new URLSearchParams({ diagram: state.id });
  if (state.sel) q.set('sel', state.sel);
  history.replaceState(null, '', `?${q}`);
  render();
}

// Links between diagrams stay in the page; structures and cells open in the Cell Atlas in a new tab
function linkChip(k) {
  const i = k.indexOf(':'), p = k.slice(0, i), id = k.slice(i + 1);
  if (p === 'diag' && diagrams.diagrams.some(d => d.id === id)) return `<a class="chip" href="?diagram=${encodeURIComponent(id)}" data-diagram="${esc(id)}">${esc(k)}</a>`;
  if (p === 'pdb') {   // pdb:5XTD#fes-n3 opens structure 5XTD at tour point fes-n3
    const [pid, tour = ''] = id.split('#');
    return `<a class="chip" href="${ATLAS}?pdb=${encodeURIComponent(pid)}${tour ? `&tour=${encodeURIComponent(tour)}` : ''}" target="_blank" rel="noopener">${esc(k)}</a>`;
  }
  if (p === 'page') {   // page:nutrient-fate#fat opens the full page nutrient-fate at its #fat view
    const [pid, view = ''] = id.split('#'), pg = (diagrams.pages ?? []).find(x => x.id === pid);
    if (pg) return `<a class="chip" href="${esc(pg.href)}${view ? `#${esc(view)}` : ''}">${esc(k)}</a>`;
  }
  if (p === 'cell') return `<a class="chip" href="${ATLAS}?cell=${encodeURIComponent(id)}" target="_blank" rel="noopener">${esc(k)}</a>`;
  return `<span class="chip" aria-disabled="true">${esc(k)}</span>`;
}

function source(c) {
  if (!c) return '';
  const title = c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.source)}</a>` : esc(c.source);   // a source with no DOI or link is plain text
  return `<li>${title}
    <span class="badge ${c.status}">${esc(text(`status.${c.status}`))}</span><br>
    <span>${html(c.detail)}</span><br>
    <span class="muted">${esc([c.species === 'n/a' ? '' : c.species, c.method].filter(Boolean).join(', '))}</span></li>`;
}

function render() {
  applyStatic();
  document.querySelectorAll('[data-lang-set]').forEach(b => b.setAttribute('aria-checked', b.dataset.langSet === getLang()));
  const dg = diagrams.diagrams.find(d => d.id === state.id);
  const group = diagrams.groups.find(g => g.id === dg.group);
  $('vp-title').innerHTML = html(dg.name);
  $('ro-view').innerHTML = html(dg.name);
  $('ro-group').innerHTML = html(group.name);
  document.title = `${text(dg.name)} · ${text('site.title')}`;

  $('dg-menu').innerHTML = diagrams.groups.map(g => `<div class="dg-group"><span>${html(g.name)}</span>${diagrams.diagrams.filter(d => d.group === g.id).map(d => `<button class="chip" data-diagram-open="${esc(d.id)}" aria-pressed="${d.id === state.id}">${html(d.name)}</button>`).join('')}${(diagrams.pages ?? []).filter(p => p.group === g.id).map(p => `<a class="chip chip-page" href="${esc(p.href)}">${html(p.name)} ↗</a>`).join('')}</div>`).join('');
  $('vp-diagram').innerHTML = `${drawDiagram(dg, state.sel)}<p class="muted cell3d-note">${html('diagram.pick')}</p>`;
  $('dg-note').innerHTML = html('diagram.note');

  $('chart-body').innerHTML = `<ul class="queue parts">${dg.nodes.map(n => `<li><button data-id="${esc(n.id)}" aria-pressed="${n.id === state.sel}"><span>${html(n.name)}</span></button></li>`).join('')}</ul>`;
  const n = dg.nodes.find(x => x.id === state.sel);
  const nl = n?.links ?? (n?.link ? [n.link] : []);
  const out = nl.length ? `<h4 class="card-sub">${html('card.links')}</h4><div class="chips">${nl.map(linkChip).join('')}</div>` : '';
  $('card-body').innerHTML = n ? `<p><strong>${html(n.name)}</strong>${n.sub?.en ? ` <span class="muted">${html(n.sub)}</span>` : ''}</p><p>${html(n.text)}</p>${out}`
    : `<p><strong>${html(dg.name)}</strong></p><p>${html(dg.summary)}</p><p class="muted" style="font-size:12.5px">${html('diagram.pick')}</p>`;
  const ids = n ? n.cite ?? [] : dg.cite ?? [];
  $('sources-body').innerHTML = ids.map(id => source(citations[id])).join('') || `<li class="muted" style="list-style:none;margin-left:-1.4em">${html('status.nodata')}</li>`;
}

// Events
$('dg-menu').addEventListener('click', e => { const b = e.target.closest('button[data-diagram-open]'); if (b) setState({ id: b.dataset.diagramOpen }); });
$('vp-diagram').addEventListener('click', e => { const g = e.target.closest('[data-node]'); if (g) setState({ sel: state.sel === g.dataset.node ? null : g.dataset.node }); });
$('vp-diagram').addEventListener('keydown', e => {
  const g = e.target.closest('[data-node]');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
$('chart-body').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) setState({ sel: state.sel === b.dataset.id ? null : b.dataset.id }); });
$('card-body').addEventListener('click', e => {
  const a = e.target.closest('a[data-diagram]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  setState({ id: a.dataset.diagram });
});
document.querySelectorAll('[data-lang-set]').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.langSet); render(); }));

readUrl();
render();
