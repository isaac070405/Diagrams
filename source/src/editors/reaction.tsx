import { useState } from 'react';
import { S } from '../sheet';
import { Fold, num, Range, RowX, Rows, Select, Seg, Spec, TextIn, Toggle, uid, startDrag } from '../ui';
import type { EditorDef, EditProps } from '../shell';
import { layout as molLayout, Molecule, place } from '../lib/molecule';

/* ================= 51 Chemical and biological equations =================
   Species (text, shapes or a structure from SMILES) joined by arrows. Each arrow carries an enzyme or
   catalyst, cofactor pairs and conditions. Labels accept LaTeX-style markup (see lib/reaction.js). */
const R = () => (window as any).SDReact;
const SHAPES: [string, string][] = [['none', 'Text only'], ['rect', 'Rectangle'], ['pill', 'Rounded'], ['oval', 'Oval'], ['diamond', 'Diamond'], ['parallelogram', 'Parallelogram'], ['hexagon', 'Hexagon'], ['structure', 'Structure']];
const ROLES: [string, string][] = [['substrate', 'Substrate'], ['product', 'Product'], ['intermediate', 'Intermediate'], ['cofactor', 'Cofactor'], ['none', 'Plain']];
const STATES: [string, string][] = [['', 'None'], ['s', '(s)'], ['l', '(ℓ)'], ['g', '(g)'], ['aq', '(aq)']];
const DIRS: [string, string][] = [['fwd', '→'], ['rev', '←'], ['eqm', '⇌'], ['two', '⇄'], ['both', '↔'], ['none', '—']];
const DIRNAME: any = { fwd: 'toward the product', rev: 'toward the substrate', eqm: 'equilibrium (harpoons)', two: 'two arrows', both: 'both ways', none: 'plain line' };
const ARROWCH: any = { fwd: '→', rev: '←', eqm: '⇌', two: '⇄', both: '↔', none: '—' };

/* ---------- text drawing ---------- */
function Rich(p: { text: string; x: number; y: number; fs: number; anchor?: string; className?: string; style?: any }) {
  const segs = R().latex(p.text); let shift = 0; const kids: any[] = [];
  segs.forEach((q: any, i: number) => {
    if (q.t === '\n') return;
    const target = q.m === 'sub' ? 0.32 : q.m === 'sup' ? -0.42 : 0, dy = target - shift; shift = target;
    kids.push(<tspan key={i} dy={dy ? dy + 'em' : undefined} style={{ fontSize: q.m === 'n' ? undefined : '70%', fontStyle: q.i ? 'italic' : undefined, fontWeight: q.b ? 700 : undefined }}>{q.t}</tspan>);
  });
  if (shift) kids.push(<tspan key="r" dy={-shift + 'em'}>{'​'}</tspan>);
  return <text className={p.className} x={p.x} y={p.y + p.fs * 0.35} textAnchor={p.anchor as any || 'middle'} style={{ fontSize: p.fs, whiteSpace: 'pre', ...p.style }}>{kids}</text>;
}

/* ---------- geometry shared by the sheet and the overlay ---------- */
const bShape = (s: string) => s === 'diamond' || s === 'oval' || s === 'hexagon' ? s : s === 'circle' ? 'oval' : 'rect';

function nodeBox(n: any, fs: number, ell: boolean) {
  const L = R(), lh = fs * 1.3;
  const tag = L.stateTag(n.state, ell);
  const lines = L.splitLines(n.label || '');
  if (tag) lines[lines.length - 1] = (lines[lines.length - 1] || '') + tag;
  let shape = n.shape || 'none', w = 0, h = 0, mol: any = null, at: any = null, nameY = 0;
  if (shape === 'structure') {
    mol = molLayout(n.smiles || '');
    const sc = num(n.scale, 40);
    if (mol.error || !mol.atoms.length) { shape = 'none'; lines.push(mol.error || 'Type a SMILES string.'); mol = null; }
    else {
      const pl = place(mol, { x: 0, y: 0, scale: sc }), P = mol.atoms.map((_: any, i: number) => pl.pt(i)), xs = P.map((q: any) => q[0]), ys = P.map((q: any) => q[1]);
      const mw = Math.max(...xs) - Math.min(...xs), mh = Math.max(...ys) - Math.min(...ys), name = n.label ? lines.length * lh : 0;
      w = Math.max(mw + 34, L.measure(n.label || '', fs) + 12); h = mh + 30 + name;
      at = { x: 0, y: -name / 2, scale: sc }; nameY = h / 2 - name / 2 - 2;
    }
  }
  if (shape !== 'structure') {
    const tw = Math.max(...lines.map((s: string) => L.measure(s, fs)), 10), th = lines.length * lh;
    if (shape === 'diamond') { w = tw * 1.6 + 16; h = th * 2 + 10; }
    else if (shape === 'oval') { w = tw * 1.38 + 16; h = th * 1.55 + 14; }
    else if (shape === 'hexagon') { w = tw + th * 0.9 + 28; h = th + 18; }
    else if (shape === 'parallelogram') { w = tw + th * 0.9 + 28; h = th + 16; }
    else if (shape === 'pill') { w = tw + 34; h = th + 16; }
    else if (shape === 'rect') { w = tw + 26; h = th + 16; }
    else { w = tw + 8; h = th + 4; }
  }
  return { w, h, shape, lines, mol, at, nameY, lh };
}

function annotation(e: any, fs: number) {
  const L = R(), above: any[] = [], below: string[] = [];
  const cat = String(e.catalyst || '').trim();
  if (cat) L.splitLines(cat).forEach((s: string) => above.push({ k: 'cat', t: s, enzyme: e.ckind !== 'catalyst' && e.ckind !== 'plain', bold: e.ckind === 'catalyst' }));
  (e.cofs || []).forEach((c: any) => { if (c && (c.i || c.o)) above.push({ k: 'cof', i: c.i || '', o: c.o || '' }); });
  (e.conds || []).forEach((c: any) => { const t = L.condText(c); if (t) below.push(t); });
  let w = 0;
  above.forEach(a => { w = Math.max(w, a.k === 'cat' ? L.measure(a.t, fs) : L.measure(a.i, fs) + L.measure(a.o, fs) + 44); });
  below.forEach(t => { w = Math.max(w, L.measure(t, fs * 0.92)); });
  return { above, below, w };
}

function model(d: any) {
  const L = R(), fs = num(d.fs, 15), lh = fs * 1.3, ell = d.ell !== false, mode = d.layout || 'linear';
  const nodes = (d.nodes || []).filter((n: any) => n && n.id), box: any = {};
  nodes.forEach((n: any) => { box[n.id] = nodeBox(n, fs, ell); });
  const edges = (d.edges || []).filter((e: any) => e && box[e.from] && box[e.to]), ann: any = {};
  edges.forEach((e: any) => { ann[e.id] = annotation(e, fs); });
  const lay = L.layout(nodes.map((n: any) => ({ id: n.id, w: box[n.id].w, h: box[n.id].h })), edges.map((e: any) => ({ from: e.from, to: e.to, gap: ann[e.id].w })), mode, { perRow: num(d.perRow, 0), gapX: 70, gapY: (mode === 'branch' ? 110 + lh * 3 : 60 + lh * 2) });
  const C: any = {};
  nodes.forEach((n: any) => { const p = lay.pos[n.id] || { x: 0, y: 0 }; C[n.id] = [p.x + num(n.ox, 0), p.y + num(n.oy, 0)]; });
  /* parallel arrows between one pair of species are fanned out */
  const groups: any = {}; edges.forEach((e: any) => { if (e.from === e.to) return; const k = [e.from, e.to].sort().join('|'); (groups[k] = groups[k] || []).push(e); });
  const geom: any = {};
  edges.forEach((e: any) => {
    const a = box[e.from], b = box[e.to], A = C[e.from], B = C[e.to], an = ann[e.id];
    if (e.from === e.to) {
      const top = A[1] - a.h / 2, x0 = A[0] + Math.min(26, a.w / 4), x1 = A[0] - Math.min(26, a.w / 4);
      geom[e.id] = { loop: true, d: 'M' + x0 + ' ' + (top - 4) + ' C' + (x0 + 30) + ' ' + (top - 56) + ' ' + (x1 - 30) + ' ' + (top - 56) + ' ' + x1 + ' ' + (top - 6), q: [[x0, top - 4], [(x0 + x1) / 2, top - 86], [x1, top - 6]], uS: [0, -1], uE: [0, 1], M: [(x0 + x1) / 2, top - 46], t: [-1, 0] };
      return;
    }
    const grp = groups[[e.from, e.to].sort().join('|')], k = grp.indexOf(e), cnt = grp.length;
    const flip = e.from > e.to, v0 = flip ? [A[0] - B[0], A[1] - B[1]] : [B[0] - A[0], B[1] - A[1]], Lv = Math.hypot(v0[0], v0[1]) || 1, pv = [-v0[1] / Lv, v0[0] / Lv];
    const lines = Math.max(...grp.map((g: any) => ann[g.id].above.length + ann[g.id].below.length), 1), sep = cnt > 1 ? lh * lines + 26 : 0, off = (k - (cnt - 1) / 2) * sep;
    const A2 = [A[0] + pv[0] * off, A[1] + pv[1] * off], B2 = [B[0] + pv[0] * off, B[1] + pv[1] * off];
    const dx = B2[0] - A2[0], dy = B2[1] - A2[1], chord = Math.hypot(dx, dy) || 1, nn = [-dy / chord, dx / chord], M = [(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2];
    let bend = e.bend !== '' && e.bend != null && isFinite(parseFloat(e.bend)) ? parseFloat(e.bend) : 0;
    if (!bend && mode === 'cycle' && cnt === 1) { const out = (M[0] * nn[0] + M[1] * nn[1]) >= 0 ? 1 : -1; bend = out * chord * 0.2; }
    const Cc = [M[0] + nn[0] * 2 * bend, M[1] + nn[1] * 2 * bend];
    const ua = unit(Cc[0] - A2[0], Cc[1] - A2[1], bend ? 1 : 0, dx, dy), ub = unit(B2[0] - Cc[0], B2[1] - Cc[1], bend ? 1 : 0, dx, dy);
    const ra = L.boundary(bShape(a.shape), a.w, a.h, ua[0], ua[1]) + 7, rb = L.boundary(bShape(b.shape), b.w, b.h, -ub[0], -ub[1]) + 7;
    const P0 = [A2[0] + ua[0] * ra, A2[1] + ua[1] * ra], P2 = [B2[0] - ub[0] * rb, B2[1] - ub[1] * rb], q = [P0, Cc, P2];
    const mid = L.qPoint(q, 0.5), t = L.qTan(q, 0.5);
    geom[e.id] = { q, d: 'M' + P0 + ' Q' + Cc + ' ' + P2, uS: L.qTan(q, 0), uE: L.qTan(q, 1), M: mid, t };
  });
  return { fs, lh, nodes, edges, box, C, geom, ann, mode, lay };
}
function unit(x: number, y: number, bent: number, dx: number, dy: number): [number, number] { const l = Math.hypot(bent ? x : dx, bent ? y : dy) || 1; return bent ? [x / l, y / l] : [dx / l, dy / l]; }

/* ---------- arrows ---------- */
const sh = (q: number[][], n: number[], o: number) => q.map(p => [p[0] + n[0] * o, p[1] + n[1] * o]);
const qd = (q: number[][]) => 'M' + q[0] + ' Q' + q[1] + ' ' + q[2];
function head(tip: number[], u: number[], size = 10, half = 4.4) {
  const n = [-u[1], u[0]];
  return <polygon className="rx-head" points={[tip, [tip[0] - u[0] * size + n[0] * half, tip[1] - u[1] * size + n[1] * half], [tip[0] - u[0] * size - n[0] * half, tip[1] - u[1] * size - n[1] * half]].map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')} />;
}
function harpoon(tip: number[], u: number[], side: number) { /* a half arrowhead: u points the way the arrow travels, side picks the barb */
  const n = [-u[1], u[0]];
  return <path className="rx-shaft rx-barb" d={'M' + tip + ' L' + [tip[0] - u[0] * 11 + n[0] * 6 * side, tip[1] - u[1] * 11 + n[1] * 6 * side]} />;
}
function Arrow({ e, g }: { e: any; g: any }) {
  const dir = e.dir || 'fwd', cls = 'rx-shaft' + (e.line === 'dashed' ? ' rx-dashed' : e.line === 'dotted' ? ' rx-dotted' : '');
  const q: number[][] = g.q, uS = g.uS, uE = g.uE, n = [-g.t[1], g.t[0]], out: any[] = [];
  if (g.loop) return <g className="rx-arrow"><path className={cls} d={g.d} />{head(q[2], [0, 1])}</g>;
  const trim = (qq: number[][], s: number, en: number) => [[qq[0][0] + uS[0] * s, qq[0][1] + uS[1] * s], qq[1], [qq[2][0] - uE[0] * en, qq[2][1] - uE[1] * en]];
  if (dir === 'eqm') {
    const up = sh(q, n, 3.6), dn = sh(q, n, -3.6);
    out.push(<path key="a" className={cls} d={qd(up)} />, <path key="b" className={cls} d={qd(dn)} />, <g key="c">{harpoon(up[2], uE, 1)}</g>, <g key="d">{harpoon(dn[0], [-uS[0], -uS[1]], 1)}</g>);
  } else if (dir === 'two') {
    const up = sh(q, n, 4.4), dn = sh(q, n, -4.4);
    out.push(<path key="a" className={cls} d={qd(trim(up, 0, 8))} />, <path key="b" className={cls} d={qd(trim(dn, 8, 0))} />, <g key="c">{head(up[2], uE, 9, 4)}</g>, <g key="d">{head(dn[0], [-uS[0], -uS[1]], 9, 4)}</g>);
  } else {
    const fwd = dir === 'fwd' || dir === 'both', rev = dir === 'rev' || dir === 'both';
    out.push(<path key="a" className={cls} d={qd(trim(q, rev ? 8 : 0, fwd ? 8 : 0))} />);
    if (fwd) out.push(<g key="b">{head(q[2], uE)}</g>);
    if (rev) out.push(<g key="c">{head(q[0], [-uS[0], -uS[1]])}</g>);
  }
  return <g className="rx-arrow">{out}</g>;
}

function Annotations({ e, g, a, fs, lh, mode }: { e: any; g: any; a: any; fs: number; lh: number; mode: string }) {
  const out: any[] = []; let n = 0; const k = () => 'n' + n++;
  const t = g.t, nrm = [-t[1], t[0]], vertical = Math.abs(t[1]) > 0.2;
  let up = nrm;
  if (mode === 'cycle') { if (up[0] * g.M[0] + up[1] * g.M[1] < 0) up = [-up[0], -up[1]]; } else if (!vertical) { if (up[1] > 0) up = [-up[0], -up[1]]; } else if (up[0] < 0) up = [-up[0], -up[1]];
  const M = g.M, sx = up[0] >= 0 ? 1 : -1;
  const pos = (i: number, count: number, sideSign: number): [number, number, string] => {
    if (!vertical) { const s = 9 + lh * (i + 0.5); return [M[0] + up[0] * s * sideSign, M[1] + up[1] * s * sideSign, 'middle']; }
    /* beside a steep or slanted arrow: the text starts clear of the line at its own height */
    const dy = (i - (count - 1) / 2) * lh, xl = M[0] + dy * (t[0] / (t[1] || 1e-3)), side = sx * sideSign;
    return [xl + side * (13 + Math.abs(t[0] / (t[1] || 1e-3)) * lh * 0.5), M[1] + dy, side > 0 ? 'start' : 'end'];
  };
  a.above.forEach((it: any, i: number) => {
    const [x, y, anc] = pos(i, a.above.length, 1);
    if (it.k === 'cat') { out.push(<Rich key={k()} className={'rx-cat' + (it.enzyme ? ' rx-enz' : '') + (it.bold ? ' rx-bold' : '')} text={it.t} x={x} y={y} fs={fs} anchor={anc} />); return; }
    if (!it.i || !it.o) { out.push(<Rich key={k()} className="rx-cof" text={(it.i ? '' : '+ ') + (it.i || it.o)} x={x} y={y} fs={fs} anchor={anc} />); return; }
    const L = R(), wi = L.measure(it.i, fs), wo = L.measure(it.o, fs), W = wi + wo + 44, xs = anc === 'middle' ? x - W / 2 : anc === 'start' ? x : x - W;
    const cx = xs + wi + 22;
    out.push(<Rich key={k()} className="rx-cof" text={it.i} x={xs} y={y} fs={fs} anchor="start" />,
      <path key={k()} className="rx-hook" d={'M' + (cx - 13) + ' ' + (y + 5) + ' Q' + cx + ' ' + (y - 10) + ' ' + (cx + 12) + ' ' + (y + 3)} />,
      <polygon key={k()} className="rx-head" points={(cx + 14) + ',' + (y + 7) + ' ' + (cx + 6) + ',' + (y + 2) + ' ' + (cx + 15) + ',' + (y - 1)} />,
      <Rich key={k()} className="rx-cof" text={it.o} x={xs + wi + 44} y={y} fs={fs} anchor="start" />);
  });
  a.below.forEach((t2: string, i: number) => { const [x, y, anc] = pos(i, a.below.length, -1); out.push(<Rich key={k()} className="rx-cond" text={t2} x={x} y={y} fs={fs * 0.92} anchor={anc} />); });
  return <g className="rx-ann">{out}</g>;
}

function Node({ n, b, c, fs, badge }: { n: any; b: any; c: number[]; fs: number; badge: boolean }) {
  const [x, y] = c, w = b.w, h = b.h, cls = 'rx-shape rx-role-' + (n.role || 'none'), out: any[] = [];
  const s = b.shape;
  if (s === 'rect') out.push(<rect key="s" className={cls} x={x - w / 2} y={y - h / 2} width={w} height={h} rx={3} />);
  else if (s === 'pill') out.push(<rect key="s" className={cls} x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} />);
  else if (s === 'oval') out.push(<ellipse key="s" className={cls} cx={x} cy={y} rx={w / 2} ry={h / 2} />);
  else if (s === 'diamond') out.push(<polygon key="s" className={cls} points={[[x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y]].join(' ')} />);
  else if (s === 'parallelogram') { const k = Math.min(h * 0.4, w * 0.25); out.push(<polygon key="s" className={cls} points={[[x - w / 2 + k, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2 - k, y + h / 2], [x - w / 2, y + h / 2]].join(' ')} />); }
  else if (s === 'hexagon') { const q = Math.min(w * 0.25, h * 0.5); out.push(<polygon key="s" className={cls} points={[[x - w / 2 + q, y - h / 2], [x + w / 2 - q, y - h / 2], [x + w / 2, y], [x + w / 2 - q, y + h / 2], [x - w / 2 + q, y + h / 2], [x - w / 2, y]].join(' ')} />); }
  if (s === 'structure' && b.mol) {
    out.push(<Molecule key="m" mol={b.mol} at={{ x: x + b.at.x, y: y + b.at.y, scale: b.at.scale }} />);
    if (n.label) b.lines.forEach((ln: string, i: number) => out.push(<Rich key={'t' + i} className="rx-name" text={ln} x={x} y={y + b.h / 2 - (b.lines.length - i - 0.5) * b.lh - 2} fs={fs} />));
  } else b.lines.forEach((ln: string, i: number) => out.push(<Rich key={'t' + i} className={'rx-label rx-text-' + (n.role || 'none')} text={ln} x={x} y={y + (i - (b.lines.length - 1) / 2) * b.lh} fs={fs} />));
  if (badge && (n.role === 'substrate' || n.role === 'product')) {
    const bx = x - w / 2 + 2, by = y - h / 2 + 2;
    out.push(<g key="b" className="rx-badge"><circle cx={bx} cy={by} r={8} /><text x={bx} y={by + 0.5}>{n.role === 'substrate' ? 'S' : 'P'}</text></g>);
  }
  return <g className="rx-node">{out}</g>;
}

function Sheet({ data }: { data: any }) {
  const m = model(data), out: any[] = [];
  m.edges.forEach((e: any) => out.push(<Arrow key={'a' + e.id} e={e} g={m.geom[e.id]} />));
  m.nodes.forEach((n: any) => out.push(<Node key={'n' + n.id} n={n} b={m.box[n.id]} c={m.C[n.id]} fs={m.fs} badge={!!data.badges} />));
  m.edges.forEach((e: any) => out.push(<Annotations key={'t' + e.id} e={e} g={m.geom[e.id]} a={m.ann[e.id]} fs={m.fs} lh={m.lh} mode={m.mode} />));
  if (data.legend) {
    const used = ROLES.filter(([r]) => r !== 'none' && m.nodes.some((n: any) => (n.role || 'none') === r));
    if (used.length) {
      const ys = m.nodes.map((n: any) => m.C[n.id][1] + m.box[n.id].h / 2), xs = m.nodes.map((n: any) => m.C[n.id][0] - m.box[n.id].w / 2);
      let lx = Math.min(...xs), ly = Math.max(...ys) + 30 + Math.max(0, ...m.edges.map((e: any) => m.ann[e.id].below.length)) * m.lh;
      used.forEach(([r, name]) => { out.push(<rect key={'lk' + r} className={'rx-shape rx-role-' + r} x={lx} y={ly - 7} width={22} height={14} rx={2} />, <text key={'lt' + r} className="rx-key" x={lx + 28} y={ly + 4}>{name}</text>); lx += 40 + name.length * 7.4; });
    }
  }
  if (!m.nodes.length) return <text className="rx-key" x={0} y={0}>Add a species to start.</text>;
  return <g className="rx">{out}</g>;
}

/* ---------- overlay: drag species, click arrows ---------- */
function Overlay({ data, set, sel, setSel, toSvg }: EditProps & { toSvg: any }) {
  const m = model(data), out: any[] = [];
  m.edges.forEach((e: any) => out.push(<path key={'e' + e.id} className={'mk-hit-line' + (sel && sel.kind === 'edge' && sel.id === e.id ? ' mk-on' : '')} d={m.geom[e.id].d} onPointerDown={ev => { ev.stopPropagation(); setSel({ kind: 'edge', id: e.id }); }} />));
  m.nodes.forEach((n: any) => {
    const b = m.box[n.id], c = m.C[n.id], on = sel && sel.kind === 'node' && sel.id === n.id;
    out.push(<rect key={'n' + n.id} className={'mk-hit' + (on ? ' mk-on' : '')} x={c[0] - b.w / 2} y={c[1] - b.h / 2} width={b.w} height={b.h} rx={4}
      onPointerDown={ev => { setSel({ kind: 'node', id: n.id }); const ox = num(n.ox, 0), oy = num(n.oy, 0); startDrag(ev, toSvg, (dx, dy) => set({ nodes: data.nodes.map((q: any) => q.id === n.id ? { ...q, ox: Math.round(ox + dx), oy: Math.round(oy + dy) } : q) }, 'mv-' + n.id)); }} />);
  });
  return <>{out}</>;
}

/* ---------- editing ---------- */
const plainName = (n: any) => (R().plain(n.label || '') || n.smiles || n.id).split('\n')[0].slice(0, 30);
const condUnits = (type: string) => (R().COND_UNITS[type] || ['']).map((u: string) => [u, u || '(none)']);

function Converter() {
  const [src, setSrc] = useState('NAD^+ + H_2O \\rightleftharpoons NADH + H^+ \\; \\Delta G^{\\circ\\prime} = -30 kJ/mol');
  const [note, setNote] = useState('');
  const L = R(), uni = L.toUnicode(src), segs = L.latex(src);
  const say = (m: string) => { setNote(m); setTimeout(() => setNote(''), 2200); };
  const copy = async (text: string, html?: string) => {
    try {
      if (html && (window as any).ClipboardItem) await navigator.clipboard.write([new (window as any).ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
      else await navigator.clipboard.writeText(text);
      say('Copied');
    } catch (e) { say('Copy failed. Select the text and copy it by hand.'); }
  };
  const add = (s: string) => setSrc(v => v + s);
  const PAL: [string, string][] = [['→', '\\rightarrow '], ['⇌', '\\rightleftharpoons '], ['⇄', '\\rightleftarrows '], ['Δ', '\\Delta '], ['°', '^{\\circ}'], ['′', '^{\\prime}'], ['‡', '^{\\ddagger}'], ['x²', '^{2}'], ['x₂', '_{2}'], ['⁺', '^{+}'], ['²⁺', '^{2+}'], ['⁻', '^{-}'], ['µ', '\\mu '], ['α', '\\alpha '], ['β', '\\beta '], ['ℓ', '\\ell '], ['hν', 'h\\nu '], ['·', '\\cdot '], ['±', '\\pm '], ['Å', '\\AA ']];
  return (
    <S.Panel kicker="LaTeX to symbols" help="Type LaTeX-style markup. The same markup works in every label, catalyst and condition field of this editor.">
      <Spec id="rx-cv" label="" value={src} rows={3} onChange={setSrc} />
      <div className="rx-pal">{PAL.map(([g, s]) => <button key={g} type="button" className="rx-pal-b" title={s.trim()} onClick={() => add(s)}>{g}</button>)}</div>
      <p className="rx-prev" aria-label="Preview">{segs.map((q: any, i: number) => { let el: any = q.t; if (q.i) el = <i>{el}</i>; if (q.b) el = <b>{el}</b>; return q.m === 'sub' ? <sub key={i}>{el}</sub> : q.m === 'sup' ? <sup key={i}>{el}</sup> : <span key={i}>{el}</span>; })}</p>
      <p className="rx-uni" aria-label="Unicode text">{uni.text}</p>
      {uni.lossless ? null : <p className="sd-help">Some letters have no sub or superscript character. They show as _(…) or ^(…) in the plain text. Copy as rich text keeps them.</p>}
      <div className="rx-btns">
        <S.ToolButton compact onClick={() => copy(uni.text)}>Copy plain text</S.ToolButton>
        <S.ToolButton compact onClick={() => copy(L.plain(src), L.toHtml(src))}>Copy rich text</S.ToolButton>
        <S.ToolButton compact onClick={() => setSrc('')}>Clear</S.ToolButton>
        <span className="sd-help" role="status">{note}</span>
      </div>
      <Fold kicker="Markup reference" open={false}>
        <ul className="rx-ref">
          <li><code>H_2O</code>, <code>Ca^{'{2+}'}</code>, <code>10^{'{-7}'}</code>: subscript and superscript. <code>_x</code> and <code>^x</code> take one character.</li>
          <li><code>\ce{'{2H2 + O2 -> 2H2O}'}</code>: chemistry shorthand. Digits after letters go down, a trailing + or - goes up. Charges with a number use ^, as in <code>Ca^2+</code>.</li>
          <li><code>\rightarrow \rightleftharpoons \leftarrow \leftrightarrow</code> or <code>-&gt; &lt;=&gt;</code> inside \ce.</li>
          <li><code>\Delta \alpha \beta \mu \lambda \nu \sigma</code> and the other Greek letters; <code>\circ \prime \ddagger \cdot \pm \times \ell \AA</code>.</li>
          <li><code>\textit{'{E. coli}'}</code> italic, <code>\mathbf{'{ATP}'}</code> bold, <code>\mathrm{'{m}'}</code> upright. <code>//</code> starts a new line in a label.</li>
        </ul>
      </Fold>
    </S.Panel>
  );
}

function eqText(d: any) {
  const L = R(), byId: any = {}; (d.nodes || []).forEach((n: any) => { byId[n.id] = n; });
  const nm = (n: any) => (n ? (n.label || n.smiles || n.id) + L.stateTag(n.state, d.ell !== false) : '?');
  return (d.edges || []).filter((e: any) => byId[e.from] && byId[e.to]).map((e: any) => {
    const a = L.toUnicode(nm(byId[e.from])).text, b = L.toUnicode(nm(byId[e.to])).text, notes: string[] = [];
    if (e.catalyst) notes.push(L.toUnicode(e.catalyst).text);
    (e.cofs || []).forEach((c: any) => { if (c.i || c.o) notes.push(c.i && c.o ? L.toUnicode(c.i).text + ' → ' + L.toUnicode(c.o).text : L.toUnicode(c.i || c.o).text); });
    (e.conds || []).forEach((c: any) => { const t = L.condText(c); if (t) notes.push(L.toUnicode(t).text); });
    return a.replace(/\n/g, ' ') + ' ' + ARROWCH[e.dir || 'fwd'] + ' ' + b.replace(/\n/g, ' ') + (notes.length ? '   [' + notes.join('; ') + ']' : '');
  });
}

function Controls({ data, set, sel, setSel }: EditProps) {
  const d = data, nodes: any[] = d.nodes || [], edges: any[] = d.edges || [], L = R();
  const nopts: [any, string][] = nodes.map(n => [n.id, plainName(n)]);
  const curN = nodes.find(n => sel && sel.kind === 'node' && sel.id === n.id) || nodes[0];
  const curE = edges.find(e => sel && sel.kind === 'edge' && sel.id === e.id) || edges[0];
  const upN = (p: any, key?: string) => set({ nodes: nodes.map(n => n.id === curN.id ? { ...n, ...p } : n) }, key);
  const upE = (p: any, key?: string) => set({ edges: edges.map(e => e.id === curE.id ? { ...e, ...p } : e) }, key);
  const eopts: [any, string][] = edges.map((e, i) => [e.id, (i + 1) + '. ' + plainName(nodes.find(n => n.id === e.from) || { id: '?' }) + ' ' + ARROWCH[e.dir || 'fwd'] + ' ' + plainName(nodes.find(n => n.id === e.to) || { id: '?' })]);
  const exists = (a: string, b: string) => edges.some(e => (e.from === a && e.to === b) || (e.from === b && e.to === a));
  const link = () => { const add: any[] = []; for (let i = 0; i + 1 < nodes.length; i++) if (!exists(nodes[i].id, nodes[i + 1].id)) add.push({ id: uid('r', [...edges, ...add].map(e => e.id)), from: nodes[i].id, to: nodes[i + 1].id, dir: 'fwd', conds: [], cofs: [] }); if (add.length) set({ edges: [...edges, ...add] }); };
  const close = () => { if (nodes.length > 2 && !exists(nodes[nodes.length - 1].id, nodes[0].id)) set({ edges: [...edges, { id: uid('r', edges.map(e => e.id)), from: nodes[nodes.length - 1].id, to: nodes[0].id, dir: 'fwd', conds: [], cofs: [] }] }); };
  const eq = eqText(d);
  const [copied, setCopied] = useState('');
  return (
    <>
      <S.Panel kicker="Layout" help="Linear runs left to right, Cycle puts the species on a ring in order, Branch fans out from the first species. Drag any species on the sheet to move it.">
        <Seg value={d.layout || 'linear'} options={[['linear', 'Linear'], ['cycle', 'Cycle'], ['branch', 'Branch']]} onChange={v => set({ layout: v })} />
        {(d.layout || 'linear') === 'linear' ? <Range id="rx-pr" label={'Species per row: ' + (num(d.perRow, 0) || 'all')} value={num(d.perRow, 0)} min={0} max={10} onChange={v => set({ perRow: v }, 'rx-pr')} /> : null}
        <Range id="rx-fs" label={'Text size: ' + num(d.fs, 15) + ' px'} value={num(d.fs, 15)} min={11} max={22} onChange={v => set({ fs: v }, 'rx-fs')} />
        <Toggle on={d.ell !== false} label="Write liquid as (ℓ) instead of (l)" onChange={v => set({ ell: v })} />
        <Toggle on={!!d.badges} label="Mark substrate (S) and product (P)" onChange={v => set({ badges: v })} />
        <Toggle on={!!d.legend} label="Colour key" onChange={v => set({ legend: v })} />
        <div className="rx-btns">
          <S.ToolButton compact onClick={link}>Link species in order</S.ToolButton>
          <S.ToolButton compact onClick={close}>Close the cycle</S.ToolButton>
          <S.ToolButton compact onClick={() => set({ nodes: nodes.map(n => ({ ...n, ox: 0, oy: 0 })) })}>Reset moved species</S.ToolButton>
        </div>
      </S.Panel>
      <Rows id="rx-n" kicker="Species" help="Substrates, products, intermediates and cofactors. A label may hold several species (2 H_2O + CO_2) and uses LaTeX-style markup. Use // for a new line. The status symbol is added after the label."
        rows={nodes} cols={[{ key: 'label', label: 'Label', w: '1.5fr' }, { key: 'role', label: 'Role', type: 'select', options: ROLES, w: '1fr' }, { key: 'shape', label: 'Shape', type: 'select', options: SHAPES, w: '1fr' }, { key: 'state', label: 'State', type: 'select', options: STATES, w: '0.8fr' }]}
        blank={() => ({ id: uid('s', nodes.map(n => n.id)), label: 'X', role: 'intermediate', shape: 'rect', state: '', smiles: '', scale: 40, ox: 0, oy: 0 })} addLabel="+ Add species"
        onChange={(rows, kk) => { const keep = new Set(rows.map(r => r.id)); set({ nodes: rows.map(r => ({ ...r, id: r.id || uid('s', nodes.map(n => n.id)) })), edges: edges.filter(e => keep.has(e.from) && keep.has(e.to)) }, kk); }} />
      <Rows id="rx-e" kicker="Arrows" help="One row per arrow. Arrow ←: head at the substrate. ⇌: equilibrium. ⇄: two full arrows. Two rows between the same pair draw two parallel arrows, for example different enzymes for each direction."
        rows={edges} cols={[{ key: 'from', label: 'From', type: 'select', options: nopts }, { key: 'dir', label: 'Arrow', type: 'select', options: DIRS, w: '0.6fr' }, { key: 'to', label: 'To', type: 'select', options: nopts }, { key: 'catalyst', label: 'Enzyme or catalyst', w: '1.2fr' }]}
        blank={() => ({ id: uid('r', edges.map(e => e.id)), from: nodes[0] ? nodes[0].id : '', to: nodes[1] ? nodes[1].id : nodes[0] ? nodes[0].id : '', dir: 'fwd', catalyst: '', ckind: 'enzyme', conds: [], cofs: [] })} addLabel="+ Add arrow"
        onChange={(rows, kk) => set({ edges: rows.map(r => ({ conds: [], cofs: [], ckind: 'enzyme', ...r, id: r.id || uid('r', edges.map(e => e.id)) })) }, kk)} />
      {curE ? <S.Panel kicker="Arrow details" help={'Arrow points ' + DIRNAME[curE.dir || 'fwd'] + '. Click an arrow on the sheet to pick it.'}>
        <Select id="rx-esel" label="Arrow" value={curE.id} options={eopts} onChange={v => setSel({ kind: 'edge', id: v })} />
        <span className="sd-kicker">Catalyst type</span>
        <Seg value={curE.ckind || 'enzyme'} options={[['enzyme', 'Enzyme (italic)'], ['catalyst', 'Catalyst (bold)'], ['plain', 'Plain']]} onChange={v => upE({ ckind: v })} />
        <Range id="rx-bend" label={'Curve: ' + (num(curE.bend, 0) || 'auto')} value={num(curE.bend, 0)} min={-120} max={120} onChange={v => upE({ bend: v }, 'rx-bend')} />
        <Seg value={curE.line || 'solid'} options={[['solid', 'Solid'], ['dashed', 'Dashed (several steps)'], ['dotted', 'Dotted']]} onChange={v => upE({ line: v })} />
        <span className="sd-kicker">Cofactors (used, then released)</span>
        {(curE.cofs || []).map((c: any, i: number) => (
          <div className="rx-row" key={i}>
            <TextIn id={'rx-ci' + i} value={c.i} placeholder="NAD^+" onChange={v => upE({ cofs: curE.cofs.map((x: any, j: number) => j === i ? { ...x, i: v } : x) }, 'rx-ci' + i)} />
            <TextIn id={'rx-co' + i} value={c.o} placeholder="NADH + H^+" onChange={v => upE({ cofs: curE.cofs.map((x: any, j: number) => j === i ? { ...x, o: v } : x) }, 'rx-co' + i)} />
            <RowX label="cofactor" onRemove={() => upE({ cofs: curE.cofs.filter((_: any, j: number) => j !== i) })} />
          </div>))}
        <S.ToolButton compact onClick={() => upE({ cofs: [...(curE.cofs || []), { i: 'ATP', o: 'ADP' }] })}>+ Add cofactor pair</S.ToolButton>
        <span className="sd-kicker">Conditions (under the arrow)</span>
        {(curE.conds || []).map((c: any, i: number) => {
          const up = (p: any, key?: string) => upE({ conds: curE.conds.map((x: any, j: number) => j === i ? { ...x, ...p } : x) }, key);
          const t = c.type || 'temp', units = condUnits(t), unit = c.unit == null ? units[0][0] : c.unit;
          return (
            <div className="rx-cond-row" key={i}>
              <div className="rx-row3">
                <Select id={'rx-ct' + i} value={t} options={L.COND_TYPES} onChange={v => up({ type: v, unit: condUnits(v)[0][0], alt: false, altUnit: '' })} />
                {t === 'ph' ? <span /> : <Select id={'rx-cu' + i} value={unit} options={units} onChange={v => up({ unit: v })} />}
                <RowX label="condition" onRemove={() => upE({ conds: curE.conds.filter((_: any, j: number) => j !== i) })} />
              </div>
              <div className="rx-row3b">
                {t === 'conc' || t === 'pressure' || t === 'time' ? <TextIn id={'rx-cn' + i} value={c.name} placeholder={t === 'conc' ? 'Species, e.g. ATP' : t === 'pressure' ? 'e.g. P_{O_2}' : 'e.g. t'} onChange={v => up({ name: v }, 'rx-cn' + i)} /> : null}
                {t === 'abs' ? <TextIn id={'rx-cx' + i} value={c.extra} placeholder="Wavelength, nm" onChange={v => up({ extra: v }, 'rx-cx' + i)} /> : null}
                <TextIn id={'rx-cv' + i} value={c.value} placeholder={t === 'light' ? 'h\\nu or 254' : t === 'other' ? 'Any markup' : 'Value'} onChange={v => up({ value: v }, 'rx-cv' + i)} />
              </div>
              {L.COND_ALT[t] ? <Toggle on={!!c.alt} label={'Also show in ' + (c.altUnit || L.COND_ALT[t][0])} onChange={v => up({ alt: v, altUnit: c.altUnit || L.COND_ALT[t][0] })} /> : null}
              {L.COND_ALT[t] && c.alt ? <Select id={'rx-ca' + i} value={c.altUnit || L.COND_ALT[t][0]} options={(L.COND_UNITS[t] as string[]).filter(u => u !== unit).map(u => [u, u])} onChange={v => up({ altUnit: v })} /> : null}
              <span className="sd-help">Shows: {L.toUnicode(L.condText({ ...c, type: t, unit })).text || '(empty)'}</span>
            </div>);
        })}
        <S.ToolButton compact onClick={() => upE({ conds: [...(curE.conds || []), { type: 'temp', value: '25', unit: '°C' }] })}>+ Add condition</S.ToolButton>
      </S.Panel> : null}
      {curN ? <S.Panel kicker="Species details" help="Shape Structure draws a molecule from a SMILES string. The label then shows under it.">
        <Select id="rx-nsel" label="Species" value={curN.id} options={nopts} onChange={v => setSel({ kind: 'node', id: v })} />
        <TextIn id="rx-nl" label="Label" value={curN.label} placeholder="C_6H_{12}O_6" onChange={v => upN({ label: v }, 'rx-nl')} />
        {curN.shape === 'structure' ? <>
          <TextIn id="rx-nsm" label="SMILES" value={curN.smiles} placeholder="OCC1OC(O)C(O)C(O)C1O" onChange={v => upN({ smiles: v }, 'rx-nsm')} />
          <Range id="rx-nsc" label={'Structure size: ' + num(curN.scale, 40)} value={num(curN.scale, 40)} min={20} max={80} onChange={v => upN({ scale: v }, 'rx-nsc')} />
        </> : null}
      </S.Panel> : null}
      <Converter />
      {eq.length ? <S.Panel kicker="Equations as text" help="Plain Unicode lines for Word or slides.">
        <ul className="tr-results">{eq.map((l: string, i: number) => <li key={i}>{l}</li>)}</ul>
        <div className="rx-btns"><S.ToolButton compact onClick={async () => { try { await navigator.clipboard.writeText(eq.join('\n')); setCopied('Copied'); } catch (e) { setCopied('Copy failed'); } setTimeout(() => setCopied(''), 2000); }}>Copy all</S.ToolButton><span className="sd-help" role="status">{copied}</span></div>
      </S.Panel> : null}
    </>
  );
}

/* ---------- templates ---------- */
const N = (id: string, label: string, role: string, o: any = {}) => ({ id, label, role, shape: 'rect', state: '', smiles: '', scale: 40, ox: 0, oy: 0, ...o });
const E = (id: string, from: string, to: string, dir: string, catalyst: string, o: any = {}) => ({ id, from, to, dir, catalyst, ckind: 'enzyme', line: 'solid', bend: '', conds: [], cofs: [], ...o });
const base = { layout: 'linear', perRow: 0, fs: 15, ell: true, badges: false, legend: false };
const U = (type: string) => ({ temp: '°C', pressure: 'kPa', ph: '', conc: 'mM', abs: 'AU', time: 'min', light: 'nm', other: '' } as any)[type];
const Cd = (type: string, value: string, o: any = {}) => ({ type, value, unit: o.unit != null ? o.unit : U(type), ...o });

export const reaction: EditorDef = {
  id: 'reaction-equation', num: '51', name: 'Chemical and biological equations', field: 'Cells and measurement',
  blurb: 'Substrates, products, cofactors, enzymes and conditions on arrows. Linear, cyclic or branched, with LaTeX to symbol conversion.',
  hint: 'Edit the species and arrows in the panel. Drag a species to move it, click an arrow to edit its enzyme, cofactors and conditions.',
  templates: [
    { name: 'Methane combustion', desc: 'Chemical equation with status symbols', title: 'Combustion of methane',
      caption: 'Complete combustion of methane. State symbols: (g) gas, (ℓ) liquid. Standard enthalpy change from the NIST webbook.',
      data: { ...base, legend: true, nodes: [N('s1', 'CH_4(g) + 2 O_2(g)', 'substrate', { shape: 'pill' }), N('s2', 'CO_2(g) + 2 H_2O(\\ell)', 'product', { shape: 'pill' })],
        edges: [E('r1', 's1', 's2', 'fwd', '', { conds: [Cd('temp', '25', { alt: true }), Cd('pressure', '1', { unit: 'atm', alt: true, altUnit: 'kPa' }), Cd('other', '\\Delta H^{\\circ} = -890 kJ/mol')] })] } },
    { name: 'Haber process (equilibrium)', desc: 'Reversible reaction with a catalyst', title: 'Ammonia synthesis',
      caption: 'The Haber–Bosch reaction is exothermic and reversible. An iron catalyst is used at high temperature and pressure.',
      data: { ...base, nodes: [N('s1', 'N_2(g) + 3 H_2(g)', 'substrate', { shape: 'pill' }), N('s2', '2 NH_3(g)', 'product', { shape: 'pill' })],
        edges: [E('r1', 's1', 's2', 'eqm', 'Fe', { ckind: 'catalyst', conds: [Cd('temp', '700', { unit: 'K', alt: true }), Cd('pressure', '200', { unit: 'atm', alt: true, altUnit: 'kPa' })] })] } },
    { name: 'Hexokinase step (structures)', desc: 'Enzyme, cofactor pair and conditions with structures', title: 'Phosphorylation of glucose',
      caption: 'Hexokinase transfers a phosphate group from ATP to glucose. Magnesium ions are required. Conditions are typical in vitro values.',
      data: { ...base, badges: true, nodes: [N('s1', 'Glucose', 'substrate', { shape: 'structure', smiles: 'OCC1OC(O)C(O)C(O)C1O', scale: 36 }), N('s2', 'Glucose 6-phosphate', 'product', { shape: 'structure', smiles: 'O=P(O)(O)OCC1OC(O)C(O)C(O)C1O', scale: 36 })],
        edges: [E('r1', 's1', 's2', 'fwd', 'Hexokinase', { cofs: [{ i: 'ATP', o: 'ADP' }], conds: [Cd('ph', '7.4'), Cd('temp', '37', { alt: true }), Cd('conc', '5', { name: 'Mg^{2+}', unit: 'mM' })] })] } },
    { name: 'Citric acid cycle', desc: 'A cycle with enzymes and cofactors on each arrow', title: 'Citric acid cycle',
      caption: 'Eight steps regenerate oxaloacetate. Cofactor pairs are shown at each arrow; carbon dioxide is released at the two decarboxylations.',
      data: { ...base, layout: 'cycle', fs: 14, nodes: [N('s1', 'Oxaloacetate', 'substrate', { shape: 'pill' }), N('s2', 'Citrate', 'intermediate', { shape: 'pill' }), N('s3', 'Isocitrate', 'intermediate', { shape: 'pill' }), N('s4', '\\alpha-Ketoglutarate', 'intermediate', { shape: 'pill' }), N('s5', 'Succinyl-CoA', 'intermediate', { shape: 'pill' }), N('s6', 'Succinate', 'intermediate', { shape: 'pill' }), N('s7', 'Fumarate', 'intermediate', { shape: 'pill' }), N('s8', 'Malate', 'intermediate', { shape: 'pill' })],
        edges: [E('r1', 's1', 's2', 'fwd', 'Citrate synthase', { cofs: [{ i: 'Acetyl-CoA', o: 'CoA' }] }), E('r2', 's2', 's3', 'eqm', 'Aconitase'), E('r3', 's3', 's4', 'fwd', 'Isocitrate DH', { cofs: [{ i: 'NAD^+', o: 'NADH + CO_2' }] }), E('r4', 's4', 's5', 'fwd', '\\alpha-KG DH', { cofs: [{ i: 'NAD^+', o: 'NADH + CO_2' }] }), E('r5', 's5', 's6', 'eqm', 'Succinyl-CoA synthetase', { cofs: [{ i: 'GDP + P_i', o: 'GTP' }] }), E('r6', 's6', 's7', 'eqm', 'Succinate DH', { cofs: [{ i: 'FAD', o: 'FADH_2' }] }), E('r7', 's7', 's8', 'eqm', 'Fumarase', { cofs: [{ i: 'H_2O', o: '' }] }), E('r8', 's8', 's1', 'eqm', 'Malate DH', { cofs: [{ i: 'NAD^+', o: 'NADH' }] })] } },
    { name: 'Fates of pyruvate (branch)', desc: 'One substrate, three pathways', title: 'Fates of pyruvate',
      caption: 'Pyruvate is reduced to lactate in muscle, oxidised to acetyl-CoA with oxygen, or converted to ethanol in yeast.',
      data: { ...base, layout: 'branch', legend: true, nodes: [N('s1', 'Pyruvate', 'substrate', { shape: 'oval' }), N('s2', 'Lactate', 'product', { shape: 'oval' }), N('s3', 'Acetyl-CoA', 'product', { shape: 'oval' }), N('s4', 'Acetaldehyde', 'intermediate', { shape: 'oval' }), N('s5', 'Ethanol', 'product', { shape: 'oval' })],
        edges: [E('r1', 's1', 's2', 'eqm', 'Lactate DH', { cofs: [{ i: 'NADH', o: 'NAD^+' }] }), E('r2', 's1', 's3', 'fwd', 'Pyruvate DH complex', { cofs: [{ i: 'NAD^+ + CoA', o: 'NADH + CO_2' }], conds: [Cd('other', 'aerobic')] }), E('r3', 's1', 's4', 'fwd', 'Pyruvate decarboxylase', { cofs: [{ i: '', o: 'CO_2' }] }), E('r4', 's4', 's5', 'fwd', 'Alcohol DH', { cofs: [{ i: 'NADH', o: 'NAD^+' }], conds: [Cd('other', 'anaerobic')] })] } },
    { name: 'Opposing steps (two arrows)', desc: 'Forward and reverse enzymes, diamond and parallelogram shapes', title: 'Fructose 6-phosphate and fructose 1,6-bisphosphate',
      caption: 'Glycolysis and gluconeogenesis use different enzymes for this step, so each direction has its own arrow.',
      data: { ...base, nodes: [N('s1', 'Fructose 6-phosphate', 'substrate', { shape: 'parallelogram' }), N('s2', 'Fructose 1,6-bisphosphate', 'product', { shape: 'parallelogram' })],
        edges: [E('r1', 's1', 's2', 'fwd', 'PFK-1', { cofs: [{ i: 'ATP', o: 'ADP' }], conds: [Cd('other', 'glycolysis')] }), E('r2', 's1', 's2', 'rev', 'FBPase-1', { cofs: [{ i: 'H_2O', o: 'P_i' }], conds: [Cd('other', 'gluconeogenesis')] })] } },
    { name: 'Spectrophotometric assay', desc: 'Absorbance condition and hexagon shapes', title: 'Lactate dehydrogenase assay',
      caption: 'NADH absorbs at 340 nm, so its use is followed as a fall in absorbance at 340 nm. Values are illustrative.',
      data: { ...base, badges: true, nodes: [N('s1', 'Pyruvate + NADH + H^+', 'substrate', { shape: 'hexagon' }), N('s2', 'Lactate + NAD^+', 'product', { shape: 'hexagon' })],
        edges: [E('r1', 's1', 's2', 'fwd', 'Lactate dehydrogenase', { conds: [Cd('ph', '7.5'), Cd('temp', '30', { alt: true }), Cd('abs', '0.62', { extra: '340', unit: 'AU' }), Cd('conc', '0.2', { name: 'NADH', unit: 'mM' })] })] } },
  ],
  blank: { ...base, nodes: [N('s1', 'A', 'substrate'), N('s2', 'B', 'product')], edges: [E('r1', 's1', 's2', 'fwd', '')] },
  normalize: (d: any) => ({ ...base, ...d, nodes: d.nodes || [], edges: d.edges || [] }),
  stats: d => [[(d.nodes || []).length, 'species'], [(d.edges || []).length, 'arrows']],
  Controls, Overlay,
  Render: ({ data }) => <Sheet data={data} />,
  connect: { kind: 'node', label: 'Draw arrow', plural: 'species', make: (d: any, from: string, to: string) => ({ edges: [...(d.edges || []), E(uid('r', (d.edges || []).map((e: any) => e.id)), from, to, 'fwd', '')] }) },
  findText: (data, text) => { const t = text.toLowerCase(); const n = (data.nodes || []).find((x: any) => R().plain(x.label || '').toLowerCase().includes(t)); if (n) return { kind: 'node', id: n.id }; const e = (data.edges || []).find((x: any) => String(x.catalyst || '').toLowerCase().includes(t)); return e ? { kind: 'edge', id: e.id } : null; },
  remove: (data, sel) => sel.kind === 'node' ? { nodes: data.nodes.filter((n: any) => n.id !== sel.id), edges: data.edges.filter((e: any) => e.from !== sel.id && e.to !== sel.id) } : sel.kind === 'edge' ? { edges: data.edges.filter((e: any) => e.id !== sel.id) } : null,
  nudge: (data, sel, dx, dy) => sel.kind === 'node' ? { nodes: data.nodes.map((n: any) => n.id === sel.id ? { ...n, ox: num(n.ox, 0) + dx, oy: num(n.oy, 0) + dy } : n) } : null,
  duplicate: (data, sel) => { const n = sel.kind === 'node' && data.nodes.find((x: any) => x.id === sel.id); if (!n) return null; const id = uid('s', data.nodes.map((x: any) => x.id)); return { patch: { nodes: [...data.nodes, { ...n, id, ox: num(n.ox, 0) + 30, oy: num(n.oy, 0) + 30 }] }, sel: { kind: 'node', id } }; },
};
