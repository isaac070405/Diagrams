// Data gate. Run: node scripts/check-data.mjs
// 1. Every cited source exists in data/citations.json and none is pending.
// 2. Node ids are unique, groups exist, link keys use a known prefix and diag: links name a diagram.
// 3. Edge points stay inside the viewBox, and every interface string used by the page exists in en and zh-Hant.
import { readFileSync, existsSync } from 'node:fs';
const read = p => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url)));
const { diagrams, groups, pages = [] } = read('diagrams.json'), { citations } = read('citations.json'), { strings } = read('i18n.json');
let fail = 0;
const bad = m => { fail++; console.log('FAIL', m); };

const pending = Object.entries(citations).filter(([, c]) => c.status !== 'verified');
pending.forEach(([id]) => bad(`citation ${id} is pending`));
console.log(`citations: ${Object.keys(citations).length}, pending: ${pending.length}`);
for (const [id, c] of Object.entries(citations)) for (const k of ['source', 'detail', 'species', 'method', 'year']) if (!c[k]) bad(`citation ${id}: no ${k}`);

const PREFIXES = ['pdb', 'cell', 'diag', 'page'];
const ids = new Set(diagrams.map(d => d.id));
const pageIds = new Set(pages.map(p => p.id));
if (ids.size !== diagrams.length) bad('duplicate diagram id');
const bi = (o, where) => { for (const l of ['en', 'zh-Hant']) if (typeof o?.[l] !== 'string') bad(`${where}: missing ${l}`); };
const used = new Set();
for (const d of diagrams) {
  if (!groups.some(g => g.id === d.group)) bad(`${d.id}: group ${d.group} missing`);
  bi(d.name, `${d.id} name`); bi(d.summary, `${d.id} summary`);
  const nid = d.nodes.map(n => n.id);
  if (new Set(nid).size !== nid.length) bad(`${d.id}: duplicate node id`);
  for (const c of [...(d.cite ?? []), ...d.nodes.flatMap(n => n.cite ?? [])]) { used.add(c); if (!citations[c]) bad(`${d.id}: cite ${c} missing`); }
  for (const n of d.nodes) {
    bi(n.name, `${d.id} ${n.id} name`); bi(n.text, `${d.id} ${n.id} text`);
    if (!n.cite?.length) bad(`${d.id} ${n.id}: no citation`);
    for (const l of n.links ?? (n.link ? [n.link] : [])) {
      const [p, rest] = [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)];
      if (!PREFIXES.includes(p)) bad(`${d.id} ${n.id}: link ${l}`);
      if (p === 'diag' && !ids.has(rest)) bad(`${d.id} ${n.id}: link ${l} names no diagram`);
      if (p === 'page' && !pageIds.has(rest.split('#')[0])) bad(`${d.id} ${n.id}: link ${l} names no page`);
    }
  }
  for (const e of d.edges) for (const [x, y] of e.pts) if (x < 0 || y < 0 || x > d.viewBox[0] || y > d.viewBox[1]) bad(`${d.id}: edge point ${x},${y} outside the viewBox`);
  for (const l of d.labels) bi(l.text, `${d.id} label`);
  for (const l of d.legend ?? []) bi(l.label, `${d.id} legend`);
}
for (const pg of pages) {
  if (!groups.some(g => g.id === pg.group)) bad(`page ${pg.id}: group ${pg.group} missing`);
  if (ids.has(pg.id)) bad(`page ${pg.id}: id also names a diagram`);
  bi(pg.name, `page ${pg.id} name`); bi(pg.summary, `page ${pg.id} summary`);
  if (!existsSync(new URL(`../${pg.href}index.html`, import.meta.url))) bad(`page ${pg.id}: ${pg.href}index.html not found`);
}
for (const id of Object.keys(citations)) if (!used.has(id)) bad(`citation ${id} is not used by any diagram`);
for (const [k, v] of Object.entries(strings)) bi(v, `string ${k}`);
console.log(`diagrams: ${diagrams.length}, pages: ${pages.length}, groups: ${groups.length}`);
console.log(fail ? `${fail} problem(s)` : 'all checks pass');
process.exit(fail ? 1 : 0);
