import type { EditorDef, EditProps } from '../shell';
import { EmptyHint, num, Range, startDrag, Swatches, TextIn, Toggle, uid } from '../ui';
import { S } from '../sheet';

const M: any = () => (window as any).SDMind;
const PAL = [10, 2, 13, 5, 7, 4, 15, 1].map(i => 'var(--swatch-' + i + ')');

const add = (nodes: any[], parent: string) => {
  const id = uid('b', nodes.map(n => n.id));
  return { id, nodes: [...nodes, { id, parent, text: parent ? 'New topic' : 'New branch' }] };
};
const without = (nodes: any[], id: string) => { const gone = M().subtree(nodes, id); return nodes.filter(n => !gone.includes(n.id)); };
/* a branch that is locked, or carries a locked branch, is not deleted */
const holdsLock = (nodes: any[], id: string) => !!M().lockedBy(nodes, id) || M().subtree(nodes, id).some((i: string) => M().lockedBy(nodes, i));

function geo(data: any) { return M().layout(data.nodes || [], PAL); }
const centreR = (data: any): [number, number] => [Math.max(70, String(data.centre || '').length * 5 + 26), 40];

function MindSheet({ data }: { data: any }) {
  const nodes = data.nodes || [], at = geo(data), [rx, ry] = centreR(data);
  if (!nodes.length && !data.centre) return <EmptyHint text="Add a main branch in the sidebar." />;
  return (
    <g className="mm">
      {nodes.map((n: any) => {
        const p = at[n.id]; if (!p) return null;
        const textEnd = p.x, textStart = p.x - p.dir * p.w, mid = (p.sx + textStart) / 2;
        return <path key={n.id} className="mm-branch" style={{ stroke: p.color, strokeWidth: Math.max(2.5, 11 - p.depth * 4) }}
          d={'M' + p.sx + ' ' + p.sy + ' C' + mid + ' ' + p.sy + ' ' + mid + ' ' + p.y + ' ' + textStart + ' ' + p.y + ' L' + textEnd + ' ' + p.y} />;
      })}
      <ellipse className="mm-centre" cx={0} cy={0} rx={rx} ry={ry} />
      <text className="mm-centre-text" x={0} y={5} textAnchor="middle">{data.centre}</text>
      {nodes.map((n: any) => {
        const p = at[n.id]; if (!p) return null;
        const cx = p.x - p.dir * p.w / 2;
        return (
          <g key={n.id}>
            <text className={p.depth ? 'mm-text' : 'mm-text mm-main'} x={cx} y={p.y - 9} textAnchor="middle">{n.text}</text>
            {data.numbers !== false ? <g>
              <circle cx={p.x - p.dir * 11} cy={p.y - 14} r={8.5} style={{ fill: 'var(--paper)', stroke: p.color, strokeWidth: 2 }} />
              <text className="mm-num" x={p.x - p.dir * 11} y={p.y - 10.5} textAnchor="middle">{p.order}</text>
            </g> : null}
          </g>
        );
      })}
    </g>
  );
}

function Overlay({ data, set, sel, setSel, toSvg }: EditProps & { toSvg: any }) {
  const nodes = data.nodes || [], at = geo(data);
  return <>{nodes.map((n: any) => {
    const p = at[n.id]; if (!p) return null;
    const locked = !!M().lockedBy(nodes, n.id), on = !!sel && sel.kind === 'branch' && sel.id === n.id;
    const x = Math.min(p.x, p.x - p.dir * p.w);
    return (
      <g key={n.id}>
        <rect className={'mk-hit' + (on ? ' mk-on' : '')} x={x} y={p.y - 28} width={p.w} height={34} rx={4} tabIndex={0} role="button"
          aria-label={(n.text || 'Branch') + (locked ? ', locked' : '')} style={locked ? { cursor: 'default' } : undefined}
          onFocus={() => setSel({ kind: 'branch', id: n.id })}
          onPointerDown={ev => {
            setSel({ kind: 'branch', id: n.id });
            if (locked) { ev.stopPropagation(); return; }
            /* every move starts from the nodes as they were at the press */
            startDrag(ev, toSvg, (dx, dy) => { const next = M().move(nodes, n.id, dx, dy); if (next) set({ nodes: next }, 'mm-drag-' + n.id); });
          }} />
        {n.lock ? <g className="mm-lock" transform={'translate(' + (p.x - p.dir * (p.w - 9)) + ' ' + (p.y - 15) + ')'}>
          <path d="M-3 0v-3a3 3 0 0 1 6 0v3" /><rect x={-5} y={0} width={10} height={8} rx={1.5} />
        </g> : null}
      </g>
    );
  })}</>;
}

function Controls({ data, set, sel, setSel }: EditProps) {
  const nodes: any[] = data.nodes || [];
  const cur = sel && sel.kind === 'branch' ? nodes.find(n => n.id === sel.id) : null;
  const lockRoot: string = cur ? M().lockedBy(nodes, cur.id) : '';
  const upd = (patch: any, key?: string) => set({ nodes: nodes.map(n => (n.id === cur.id ? { ...n, ...patch } : n)) }, key);
  const grow = (parent: string) => { const r = add(nodes, parent); set({ nodes: r.nodes }); setSel({ kind: 'branch', id: r.id }); };
  const mains = M().kids(nodes, '');
  const allLocked = mains.length > 0 && mains.every((n: any) => n.lock);
  const outline = (parent: string, depth: number): any[] => M().kids(nodes, parent).flatMap((n: any) => [
    <button key={n.id} type="button" className="mm-row" data-on={cur && cur.id === n.id ? '1' : '0'} style={{ paddingLeft: 8 + depth * 16 }}
      onClick={() => setSel({ kind: 'branch', id: n.id })}>{n.text || '(no text)'}{n.lock ? ' (locked)' : ''}</button>,
    ...outline(n.id, depth + 1),
  ]);
  return (
    <>
      <S.Panel kicker="Map">
        <TextIn id="mm-centre" label="Central idea" value={data.centre} onChange={v => set({ centre: v }, 'mm-centre')} />
        <Toggle on={data.numbers !== false} label="Reading order numbers (clockwise)" onChange={v => set({ numbers: v })} />
        <Toggle on={allLocked} label="Lock the whole map" onChange={v => set({ nodes: mains.reduce((a: any[], m: any) => (v ? M().lock(a, m.id, PAL) : M().unlock(a, m.id, PAL)), nodes) })} />
        <S.ToolButton onClick={() => set({ nodes: nodes.map(n => (M().lockedBy(nodes, n.id) ? n : { ...n, dx: 0, dy: 0 })) })}>Tidy unlocked branches</S.ToolButton>
      </S.Panel>
      <S.Panel kicker="Branches" help="Click a branch here or on the sheet. Drag it on the sheet to move it with everything on it.">
        <div className="mm-outline">{outline('', 0)}</div>
        <S.ToolButton onClick={() => grow('')}>+ Main branch</S.ToolButton>
      </S.Panel>
      {cur ? <S.Panel kicker="Selected branch" help={lockRoot ? 'Locked: it cannot be dragged, moved or deleted.' : 'A colour also applies to sub-branches that have none of their own.'}>
        <TextIn id="mm-text" label="Text" value={cur.text} onChange={v => upd({ text: v }, 'mm-text-' + cur.id)} />
        <Swatches label="Branch colour" value={cur.color} onChange={v => upd({ color: v })} none={cur.parent ? 'Same as parent' : 'Automatic'} />
        {lockRoot && lockRoot !== cur.id
          ? <S.ToolButton onClick={() => set({ nodes: M().unlock(nodes, lockRoot, PAL) })}>Unlock the branch it is on</S.ToolButton>
          : <Toggle on={!!cur.lock} label="Lock this branch" onChange={v => set({ nodes: v ? M().lock(nodes, cur.id, PAL) : M().unlock(nodes, cur.id, PAL) })} />}
        <div className="sd-row-btns">
          <S.ToolButton compact onClick={() => grow(cur.id)}>+ Sub-branch</S.ToolButton>
          <S.ToolButton compact onClick={() => grow(cur.parent || '')}>+ Sibling</S.ToolButton>
        </div>
      </S.Panel> : null}
      <S.Panel kicker="Look">
        <Range id="mm-size" label="Text size" value={num(data.size, 14)} min={11} max={20} onChange={v => set({ size: v }, 'mm-size')} />
      </S.Panel>
    </>
  );
}

/* rows of [id, parent, text] */
const tree = (rows: [string, string, string][]) => rows.map(([id, parent, text]) => ({ id, parent, text }));

export const mindmap: EditorDef = {
  id: 'mind-map', num: '52', name: 'Mind map', field: 'Methods',
  blurb: 'A central idea with curved, coloured branches read clockwise. Drag a branch to move it, and lock it so later edits do not disturb it.',
  hint: 'Drag a branch to move it and everything on it. Lock a branch to hold it in place.',
  templates: [
    { name: 'Essay plan', desc: 'General use: sections in writing order', title: 'Essay plan',
      caption: 'Plan of an essay, read clockwise from the upper right.',
      data: { centre: 'Essay topic', nodes: tree([
        ['i', '', 'Introduction'], ['i1', 'i', 'Context'], ['i2', 'i', 'Thesis'],
        ['a', '', 'Argument 1'], ['a1', 'a', 'Evidence'], ['a2', 'a', 'Analysis'],
        ['b', '', 'Argument 2'], ['b1', 'b', 'Evidence'], ['b2', 'b', 'Analysis'],
        ['c', '', 'Conclusion'], ['c1', 'c', 'Summary'], ['c2', 'c', 'Implications']]) } },
    { name: 'Project brainstorm', desc: 'General use: five questions', title: 'Project brainstorm',
      caption: 'Questions to settle for a new project, read clockwise from the upper right.',
      data: { centre: 'Project', nodes: tree([
        ['g', '', 'Goal'], ['t', '', 'Tasks'], ['p', '', 'People'], ['d', '', 'Deadlines'], ['r', '', 'Risks']]) } },
    { name: 'Coral reef stressors', desc: 'Marine science, four main branches', title: 'Stressors on coral reefs',
      caption: 'Mind map of pressures on coral reefs, read clockwise from the upper right.',
      data: { centre: 'Coral reefs', nodes: tree([
        ['w', '', 'Warming'], ['w1', 'w', 'Bleaching'], ['w2', 'w', 'Disease'],
        ['a', '', 'Acidification'], ['a1', 'a', 'Less carbonate'], ['a2', 'a', 'Weaker skeletons'],
        ['f', '', 'Fishing'], ['f1', 'f', 'Fewer herbivores'], ['f2', 'f', 'Algal overgrowth'],
        ['r', '', 'Runoff'], ['r1', 'r', 'Nutrients'], ['r2', 'r', 'Sediment']]) } },
    { name: 'Macronutrients', desc: 'Nutrition science, three levels', title: 'Dietary macronutrients',
      caption: 'Mind map of the dietary macronutrients, read clockwise from the upper right.',
      data: { centre: 'Macronutrients', nodes: tree([
        ['c', '', 'Carbohydrate'], ['c1', 'c', 'Sugars'], ['c2', 'c', 'Starch'], ['c3', 'c', 'Fibre'], ['c31', 'c3', 'Soluble'], ['c32', 'c3', 'Insoluble'],
        ['p', '', 'Protein'], ['p1', 'p', 'Essential AA'], ['p2', 'p', 'Non-essential AA'],
        ['l', '', 'Fat'], ['l1', 'l', 'Saturated'], ['l2', 'l', 'Unsaturated'], ['l21', 'l2', 'Omega-3'], ['l22', 'l2', 'Omega-6']]) } },
  ],
  blank: { centre: 'Central idea', nodes: tree([['b1', '', 'Branch 1'], ['b2', '', 'Branch 2']]) },
  normalize: d => ({ ...d, nodes: Array.isArray(d.nodes) ? d.nodes : [] }),
  stats: d => [[(d.nodes || []).length, 'branches'], [(d.nodes || []).filter((n: any) => n.lock).length, 'locks']],
  Controls, Overlay,
  Render: ({ data }) => <g style={{ ['--mm-size' as any]: num(data.size, 14) + 'px' }}><MindSheet data={data} /></g>,
  findText: (d, text) => { const n = (d.nodes || []).find((q: any) => q.text === text.trim()); return n ? { kind: 'branch', id: n.id } : null; },
  nudge: (d, s, dx, dy) => { if (s.kind !== 'branch') return null; const next = M().move(d.nodes, s.id, dx, dy); return next ? { nodes: next } : null; },
  remove: (d, s) => (s.kind !== 'branch' || holdsLock(d.nodes, s.id) ? null : { nodes: without(d.nodes, s.id) }),
  duplicate: (d, s) => {
    const src = s.kind === 'branch' && d.nodes.find((n: any) => n.id === s.id); if (!src) return null;
    const ids: string[] = M().subtree(d.nodes, s.id), map: Record<string, string> = {}, all = [...d.nodes];
    ids.forEach(i => {
      const o = d.nodes.find((n: any) => n.id === i), id = uid('b', all.map(n => n.id));
      map[i] = id;
      const c = { ...o, id, parent: map[o.parent] || o.parent };
      delete c.pin; delete c.lock; if (i === s.id) { c.dx = 0; c.dy = 0; }
      all.push(c);
    });
    return { patch: { nodes: all }, sel: { kind: 'branch', id: map[s.id] } };
  },
};
