import { S } from '../sheet';
import { EmptyHint, num, Range, RowsText, Seg, startDrag, TextIn, TextView, Toggle } from '../ui';
import type { EditProps, Template } from '../shell';

/* ================= 04 Pedigree: family tree version =================
   Squares, circles and diamonds with a space for a photo inside and a name and date below. No health or
   genetic information: relationships only (married, divorced, consanguineous, partners, twins, adopted in or out).
   Generations run top to bottom, elder to younger. Inside a sibship people run left to right, earlier to later born.
   The logic (parse, layout, line edits) is in lib/family.js. */
const F = () => (window as any).SDFamily;
export const isFamily = (d: any) => !!(d && d.family);

const ext = (p: any, r: number) => (p.sex === 'u' ? r * 1.25 : r);

export function geom(d: any) { return { r: num(d.size, 30), gap: num(d.gap, 150), gh: num(d.genGap, 200), FX: 90, FY: 60 }; }

/* people with x (layout, then hand-dragged positions) */
export function familyModel(d: any) {
  const M = F().parse(d.spec), g = geom(d);
  F().layout(M, g.gap);
  const px = d.px || {};
  M.people.forEach((p: any) => { if (px[p.id] != null) p.x = px[p.id]; });
  return { M, ...g };
}

function wrapName(text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of String(text || '').replace(/\s*\/\/\s*/g, '\n').split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/).filter(Boolean)) {
      if ((line + ' ' + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
    }
    if (line) out.push(line);
  }
  return out.slice(0, 3);
}

function shapeEl(sex: string, x: number, y: number, r: number, key?: string) {
  if (sex === 'm') return <rect key={key} x={x - r} y={y - r} width={2 * r} height={2 * r} />;
  if (sex === 'f') return <circle key={key} cx={x} cy={y} r={r} />;
  const k = r * 1.25;
  return <path key={key} d={'M' + x + ',' + (y - k) + 'L' + (x + k) + ',' + y + 'L' + x + ',' + (y + k) + 'L' + (x - k) + ',' + y + 'z'} />;
}

function Person(p: { q: any; cx: number; cy: number; r: number; gap: number; photo?: string; holder: boolean; wlines: boolean }) {
  const { q, cx, cy, r } = p, e = ext(q, r), cid = 'ftc-' + q.id.replace(/[^A-Za-z0-9_-]/g, '_');
  const adopted = q.adoptedIn || q.adoptedOut, b = e + r * 0.5, bw = r * 0.42, bot = adopted ? b : e;
  const names = wrapName(q.name, Math.max(10, Math.floor((p.gap - 24) / 6.4)));
  const nl = Math.max(1, names.length), top = cy + bot + 8, half = Math.min(58, p.gap / 2 - 12);
  const rule = (y: number, k: string) => <line key={k} className="sd-ft-rule" x1={cx - half} x2={cx + half} y1={y} y2={y} />;
  return (
    <g className="sd-pd-person">
      <defs><clipPath id={cid}>{shapeEl(q.sex, cx, cy, r)}</clipPath></defs>
      <g className="sd-pd-fill">{shapeEl(q.sex, cx, cy, r)}</g>
      {p.photo
        ? <image href={p.photo} x={cx - e} y={cy - e} width={2 * e} height={2 * e} preserveAspectRatio="xMidYMid slice" clipPath={'url(#' + cid + ')'} />
        : p.holder ? <g data-export="skip" clipPath={'url(#' + cid + ')'}>
          <circle className="sd-ft-ph" cx={cx} cy={cy - e * 0.2} r={e * 0.27} />
          <path className="sd-ft-ph" d={'M' + (cx - e * 0.62) + ',' + (cy + e) + 'C' + (cx - e * 0.62) + ',' + (cy + e * 0.18) + ' ' + (cx + e * 0.62) + ',' + (cy + e * 0.18) + ' ' + (cx + e * 0.62) + ',' + (cy + e) + 'z'} />
        </g> : null}
      <g className="sd-pd-outline">{shapeEl(q.sex, cx, cy, r)}</g>
      {adopted ? <path className={'sd-pd-bracket' + (q.adoptedOut ? ' sd-pd-dash' : '')}
        d={'M' + (cx - b + bw) + ',' + (cy - b) + 'H' + (cx - b) + 'V' + (cy + b) + 'H' + (cx - b + bw) + 'M' + (cx + b - bw) + ',' + (cy - b) + 'H' + (cx + b) + 'V' + (cy + b) + 'H' + (cx + b - bw)} /> : null}
      {q.deceased ? <path className="sd-pd-line" d={'M' + (cx - e * 1.35) + ',' + (cy + e * 1.35) + 'L' + (cx + e * 1.35) + ',' + (cy - e * 1.35)} /> : null}
      {names.map((l, i) => <text key={'n' + i} className="sd-ft-name" x={cx} y={top + i * 14}>{l}</text>)}
      {!names.length && p.wlines ? rule(top + 12, 'rn') : null}
      {q.dates ? <text className="sd-ft-date" x={cx} y={top + nl * 14 + 2}>{q.dates}</text> : p.wlines ? rule(top + nl * 14 + 14, 'rd') : null}
    </g>
  );
}

/* key glyphs: each draws in a box 46 wide centred on (x, y) */
function glyph(kind: string, x: number, y: number) {
  const sq = (dx: number, dashed?: boolean, br?: boolean, slash?: boolean) => <>
    <g className="sd-pd-fill"><rect x={x + dx} y={y - 8} width={16} height={16} /></g>
    <g className="sd-pd-outline"><rect x={x + dx} y={y - 8} width={16} height={16} /></g>
    {br ? <path className={'sd-pd-bracket' + (dashed ? ' sd-pd-dash' : '')} d={'M' + (x + dx - 1) + ',' + (y - 12) + 'H' + (x + dx - 5) + 'V' + (y + 12) + 'H' + (x + dx - 1) + 'M' + (x + dx + 17) + ',' + (y - 12) + 'H' + (x + dx + 21) + 'V' + (y + 12) + 'H' + (x + dx + 17)} /> : null}
    {slash ? <path className="sd-pd-line" d={'M' + (x + dx - 4) + ',' + (y + 12) + 'L' + (x + dx + 20) + ',' + (y - 12)} /> : null}
  </>;
  const ln = (cls: string, d: string) => <path className={cls} d={d} />;
  switch (kind) {
    case 'm': return sq(15);
    case 'f': return <><g className="sd-pd-fill"><circle cx={x + 23} cy={y} r={8} /></g><g className="sd-pd-outline"><circle cx={x + 23} cy={y} r={8} /></g></>;
    case 'u': return <><g className="sd-pd-fill"><path d={'M' + (x + 23) + ',' + (y - 10) + 'L' + (x + 33) + ',' + y + 'L' + (x + 23) + ',' + (y + 10) + 'L' + (x + 13) + ',' + y + 'z'} /></g><g className="sd-pd-outline"><path d={'M' + (x + 23) + ',' + (y - 10) + 'L' + (x + 33) + ',' + y + 'L' + (x + 23) + ',' + (y + 10) + 'L' + (x + 13) + ',' + y + 'z'} /></g></>;
    case 'married': return ln('sd-pd-line', 'M' + x + ',' + y + 'H' + (x + 46));
    case 'divorced': return <>{ln('sd-pd-line', 'M' + x + ',' + y + 'H' + (x + 46))}{ln('sd-pd-line', 'M' + (x + 15) + ',' + (y + 8) + 'L' + (x + 21) + ',' + (y - 8) + 'M' + (x + 25) + ',' + (y + 8) + 'L' + (x + 31) + ',' + (y - 8))}</>;
    case 'consang': return ln('sd-pd-line', 'M' + x + ',' + (y - 2.6) + 'H' + (x + 46) + 'M' + x + ',' + (y + 2.6) + 'H' + (x + 46));
    case 'partner': return ln('sd-pd-line sd-ft-partner', 'M' + x + ',' + y + 'H' + (x + 46));
    case 'twin': return ln('sd-pd-line', 'M' + (x + 23) + ',' + (y - 9) + 'L' + (x + 8) + ',' + (y + 9) + 'M' + (x + 23) + ',' + (y - 9) + 'L' + (x + 38) + ',' + (y + 9));
    case 'twinI': return ln('sd-pd-line', 'M' + (x + 23) + ',' + (y - 9) + 'L' + (x + 8) + ',' + (y + 9) + 'M' + (x + 23) + ',' + (y - 9) + 'L' + (x + 38) + ',' + (y + 9) + 'M' + (x + 15.5) + ',' + y + 'H' + (x + 30.5));
    case 'adoptedIn': return <>{sq(15, false, true)}{ln('sd-pd-line sd-pd-dash', 'M' + (x + 23) + ',' + (y - 20) + 'V' + (y - 10))}</>;
    case 'adoptedOut': return sq(15, true, true);
    case 'deceased': return sq(15, false, false, true);
  }
  return null;
}
const KEY: [string, string][] = [['m', 'Male'], ['f', 'Female'], ['u', 'Sex not stated'], ['married', 'Married'], ['divorced', 'Divorced'], ['consang', 'Consanguineous (related partners)'], ['partner', 'Partners (not married)'],
  ['twin', 'Fraternal twins'], ['twinI', 'Identical twins'], ['adoptedIn', 'Adopted in'], ['adoptedOut', 'Adopted out'], ['deceased', 'Deceased']];

export function FamilyRender({ data }: { data: any }) {
  const { M, r, gap, gh, FX, FY } = familyModel(data);
  if (!M.people.length) return <EmptyHint text="Add people in the sidebar, e.g. “I-1 m | Anna Lee | 1950”." />;
  const X = (p: any) => FX + p.x, Y = (p: any) => FY + p.gen * gh, T = 1.75 * r;
  const holder = data.holder !== false, wlines = data.lines !== false, photos = data.photos || {};
  const out: any[] = [];

  M.unions.forEach((u: any, i: number) => {
    const A = M.by[u.a], B = M.by[u.b], L = A.x <= B.x ? A : B, Rr = L === A ? B : A;
    const xL = X(L), xR = X(Rr), yL = Y(L), yR = Y(Rr);
    const kids = u.children.map((c: string) => M.by[c]);
    const ky = kids.length ? Math.min(...kids.map(Y)) : yL + gh, sy = ky - T - 16;
    const blocked = L.gen === Rr.gen && M.people.some((p: any) => p !== L && p !== Rr && p.gen === L.gen && p.x > L.x && p.x < Rr.x);
    const cls = 'sd-pd-line' + (u.partner ? ' sd-ft-partner' : '');
    const x1 = xL + ext(L, r), x2 = xR - ext(Rr, r), offs = u.consang ? [-2.6, 2.6] : [0];
    let mx = (xL + xR) / 2, my = (yL + yR) / 2;
    if (!blocked) {
      offs.forEach(o => out.push(<path key={'u' + i + 'a' + o} className={cls} d={'M' + x1 + ',' + (yL + o) + 'L' + x2 + ',' + (yR + o)} />));
    } else {
      /* someone stands between the partners: the line runs under the row, clear of the names */
      const yB = Math.min(yL + T + 52, sy - 12), c1 = xL + gap / 2, c2 = xR - gap / 2;
      offs.forEach(o => out.push(<path key={'u' + i + 'a' + o} className={cls} d={'M' + x1 + ',' + (yL + o) + 'H' + (c1 + o) + 'V' + (yB + o) + 'H' + (c2 - o) + 'V' + (yR + o) + 'H' + x2} />));
      my = yB;
    }
    if (u.divorced) out.push(<path key={'u' + i + 'd'} className="sd-pd-line" d={'M' + (mx - 8) + ',' + (my + 9) + 'L' + (mx - 2) + ',' + (my - 9) + 'M' + (mx + 2) + ',' + (my + 9) + 'L' + (mx + 8) + ',' + (my - 9)} />);
    if (!kids.length) return;
    const groups: string[][] = F().twinGroups(u.children, M.twins), inTwin: any = {};
    groups.forEach(g => g.forEach(id => { inTwin[id] = g; }));
    const drops: number[] = [mx], seen: any[] = [];
    u.children.forEach((id: string) => {
      const c = M.by[id], cx = X(c), top = Y(c) - ext(c, r), tg = inTwin[id], dash = c.adoptedIn ? ' sd-pd-dash' : '';
      if (!tg) { drops.push(cx); out.push(<path key={'u' + i + 'k' + id} className={'sd-pd-line' + dash} d={'M' + cx + ',' + sy + 'V' + top} />); return; }
      const xs = tg.map((t: string) => X(M.by[t])), xm = xs.reduce((a: number, b: number) => a + b, 0) / xs.length;
      if (seen.indexOf(tg) < 0) {
        seen.push(tg); drops.push(xm);
        if (F().twinsIdentical(tg, M.twins)) {
          const xa = xm + (Math.min(...xs) - xm) / 2, xb = xm + (Math.max(...xs) - xm) / 2, yb = sy + (top - sy) / 2;
          out.push(<path key={'u' + i + 'tb' + id} className="sd-pd-line" d={'M' + xa + ',' + yb + 'H' + xb} />);
        }
      }
      out.push(<path key={'u' + i + 'k' + id} className={'sd-pd-line' + dash} d={'M' + xm + ',' + sy + 'L' + cx + ',' + top} />);
    });
    const lo = Math.min(...drops), hi = Math.max(...drops);
    out.push(<path key={'u' + i + 's'} className="sd-pd-line" d={'M' + mx + ',' + my + 'V' + sy + (hi > lo ? 'M' + lo + ',' + sy + 'H' + hi : '')} />);
  });

  M.people.forEach((q: any) => out.push(<Person key={q.id} q={q} cx={X(q)} cy={Y(q)} r={r} gap={gap} photo={photos[q.id]} holder={holder} wlines={wlines} />));
  if (data.gens !== false) M.gens.forEach((g: number) => out.push(<text key={'g' + g} className="sd-pd-gen" x={FX - T - 18} y={FY + g * gh}>{F().roman(g)}</text>));

  /* key to the symbols that appear */
  if (data.key !== false) {
    const u = F().used(M), items = KEY.filter(([k]) => u[k]);
    const maxX = Math.max(...M.people.map((p: any) => p.x)), wMax = Math.max(560, maxX + 2 * r + 40);
    let kx = FX - r, ky = FY + M.gens[M.gens.length - 1] * gh + T + 100;
    items.forEach(([k, label]) => {
      const w = 46 + 10 + label.length * 6.4 + 28;
      if (kx > FX - r && kx + w > FX - r + wMax) { kx = FX - r; ky += 34; }
      out.push(<g key={'k' + k}>{glyph(k, kx, ky)}<text className="sd-ft-key" x={kx + 56} y={ky}>{label}</text></g>);
      kx += w;
    });
  }
  return <g className="sd-pedigree sd-family">{out}</g>;
}

export function FamilyOverlay({ data, set, sel, setSel, toSvg }: EditProps & { toSvg: any }) {
  const { M, r, gap, gh, FX, FY } = familyModel(data);
  return <>{M.people.map((q: any) => {
    const cx = FX + q.x, cy = FY + q.gen * gh, e = ext(q, r), on = sel && sel.kind === 'person' && sel.id === q.id, hw = gap / 2 - 8;
    return <rect key={q.id} className={'mk-hit' + (on ? ' mk-on' : '')} x={cx - hw} y={cy - e - 8} width={2 * hw} height={2 * e + 78}
      onPointerDown={ev => { setSel({ kind: 'person', id: q.id }); const x0 = q.x; startDrag(ev, toSvg, dx => set({ px: { ...(data.px || {}), [q.id]: Math.round(x0 + dx) } }, 'ft-drag-' + q.id)); }} />;
  })}</>;
}

export function familyRemove(d: any, sel: { id: string }) {
  const photos = { ...(d.photos || {}) }; delete photos[sel.id];
  const px = { ...(d.px || {}) }; delete px[sel.id];
  return { spec: F().removePerson(d.spec, sel.id), photos, px };
}

/* a photo, cropped by the symbol: kept small so saved sheets stay light */
function readPhoto(file: File, done: (url: string) => void, fail: () => void) {
  const fr = new FileReader();
  fr.onload = () => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 360 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      done(c.toDataURL('image/jpeg', 0.88));
    };
    im.onerror = fail; im.src = String(fr.result);
  };
  fr.onerror = fail; fr.readAsDataURL(file);
}

const SEX: [string, string][] = [['m', 'Male'], ['f', 'Female'], ['u', 'Not stated']];
const UNION_OPS: [string, string][] = [['+', 'Married'], ['/', 'Divorced'], ['=', 'Consanguineous'], ['=/', 'Consang., divorced'], [':', 'Partners']];

export function FamilyControls({ data, set, sel, setSel }: EditProps) {
  const spec = String(data.spec || ''), photos = data.photos || {};
  const row = sel && sel.kind === 'person' ? spec.split('\n').map(l => F().personRow(l)).find((r: any) => r && r.id === sel.id) : null;
  const up = (patch: any, key?: string) => row && set({ spec: F().rewritePerson(spec, row.id, patch) }, key);
  const upload = (f: File | undefined) => {
    if (!f || !row) return; const id = row.id;
    readPhoto(f, url => set({ photos: { ...photos, [id]: url } }), () => undefined);
  };
  return (
    <>
      {row ? (
        <S.Panel kicker={'Selected: ' + row.id} help="The photo fills the symbol. It stays with the ID, so rename a person here rather than in the ID box.">
          <TextIn id="ft-name" label="Name" value={row.name} placeholder="e.g. Anna Lee" onChange={v => up({ name: v }, 'ft-name-' + row.id)} />
          <TextIn id="ft-dates" label="Birth date (or birth – death)" value={row.dates} placeholder="e.g. 12 Mar 1958" onChange={v => up({ dates: v }, 'ft-dates-' + row.id)} />
          <Seg value={row.sex} options={SEX} onChange={v => up({ sex: v })} />
          <Toggle on={row.deceased} label="Deceased (slash)" onChange={v => up({ deceased: v })} />
          <Seg value={row.adopt} options={[['', 'Not adopted'], ['in', 'Adopted in'], ['out', 'Adopted out']]} onChange={v => up({ adopt: v })} />
          <label className="sd-field"><span>Photo inside the symbol</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { upload(e.target.files ? e.target.files[0] : undefined); e.target.value = ''; }} /></label>
          {photos[row.id] ? <S.ToolButton compact onClick={() => { const p = { ...photos }; delete p[row.id]; set({ photos: p }); }}>Remove photo</S.ToolButton> : null}
          <S.ToolButton compact onClick={() => setSel(null)}>Done</S.ToolButton>
        </S.Panel>
      ) : (
        <S.Panel kicker="Family tree" help="Click a person on the sheet to type a name and birth date, add a photo, or mark adoption. Siblings run left to right by birth date; add dates to set the order.">{null}</S.Panel>
      )}
      <RowsText id="ft-people" kicker="People" help="ID with a Roman numeral for the generation, e.g. II-3. Dates can be a year, 12 Mar 1958 or 1958-03-12."
        text={spec} match={l => F().lineKind(l) === 'person'} parse={l => F().personRow(l)} format={r => F().fmtPerson(r)}
        cols={[{ key: 'id', label: 'ID', w: '0.6fr' }, { key: 'sex', label: 'Sex', type: 'select', options: SEX.map(([v, l]) => [v, v === 'u' ? '–' : l] as [string, string]), w: '0.75fr' },
          { key: 'name', label: 'Name', w: '1.1fr' }, { key: 'dates', label: 'Birth date', w: '1.1fr' }, { key: 'deceased', label: 'Deceased', type: 'check', placeholder: 'Dec.' }]}
        blank={() => ({ id: F().nextId(spec), sex: 'u', name: '', dates: '', deceased: false, adopt: '', extra: '' })} addLabel="+ Add person" onText={(v, k) => set({ spec: v }, k)} />
      <RowsText id="ft-unions" kicker="Couples and children" help="Children are drawn left to right by birth date, whatever order you list them."
        text={spec} match={l => F().lineKind(l) === 'union'} parse={l => F().unionRow(l)} format={r => F().fmtUnion(r)}
        cols={[{ key: 'a', label: 'Partner', w: '0.8fr' }, { key: 'op', label: 'Relationship', type: 'select', options: UNION_OPS, w: '1.1fr' }, { key: 'b', label: 'Partner', w: '0.8fr' }, { key: 'children', label: 'Children', w: '1.3fr' }]}
        blank={() => ({ a: 'I-1', op: '+', b: 'I-2', children: '' })} addLabel="+ Add couple" onText={(v, k) => set({ spec: v }, k)} />
      <RowsText id="ft-twins" kicker="Twins" help="Twins are drawn from a shared point on the sibship line; identical twins add a bar."
        text={spec} match={l => F().lineKind(l) === 'twin'} parse={l => F().twinRow(l)} format={r => F().fmtTwin(r)}
        cols={[{ key: 'a', label: 'Twin', w: '0.8fr' }, { key: 'op', label: 'Type', type: 'select', options: [['~', 'Fraternal'], ['~~', 'Identical']], w: '1fr' }, { key: 'b', label: 'Twin', w: '0.8fr' }]}
        blank={() => ({ a: 'III-1', op: '~', b: 'III-2' })} addLabel="+ Add twins" onText={(v, k) => set({ spec: v }, k)} />
      <TextView id="ft-spec" title="Edit as text" text={spec} rows={14}
        help="Person: II-3 f deceased adopted-in | Anna Lee | 12 Mar 1958 (flags: deceased, adopted-in, adopted-out). Couple: I-1 + I-2 > II-1, II-2 with + married, / divorced, = consanguineous, =/ both, : partners. Twins: II-2 ~ II-3 (identical: ~~)."
        onChange={v => set({ spec: v }, 'spec')} />
      <S.Panel kicker="Layout">
        <Range id="ft-gap" label="Spacing" value={num(data.gap, 150)} min={110} max={240} step={5} onChange={v => set({ gap: v }, 'gap')} />
        <Range id="ft-gh" label="Generation spacing" value={num(data.genGap, 200)} min={170} max={280} step={5} onChange={v => set({ genGap: v }, 'genGap')} />
        <Range id="ft-size" label="Symbol size" value={num(data.size, 30)} min={22} max={40} step={1} onChange={v => set({ size: v }, 'size')} />
        <Toggle on={data.gens !== false} label="Generation numerals" onChange={v => set({ gens: v })} />
        <Toggle on={data.holder !== false} label="Photo placeholders (screen only)" onChange={v => set({ holder: v })} />
        <Toggle on={data.lines !== false} label="Write-in lines for empty names and dates" onChange={v => set({ lines: v })} />
        <Toggle on={data.key !== false} label="Key to the symbols used" onChange={v => set({ key: v })} />
        {data.px && Object.keys(data.px).length ? <S.ToolButton onClick={() => set({ px: {} })}>Tidy: automatic positions</S.ToolButton> : null}
      </S.Panel>
    </>
  );
}

export const FAMILY_HINT = 'Click a person to name them or add a photo. Drag sideways to move them. Arrow keys nudge the selected person.';

const FULL = [
  'I-1 m deceased | Harold Bennett | 12 Mar 1928 - 2009',
  'I-2 f | Margaret Bennett | 2 Aug 1931',
  'II-1 m | Peter Bennett | 4 May 1953',
  'II-2 f | Helen Moore | 19 Nov 1955',
  'II-3 f adopted-in | Ruth Evans | 7 Jan 1958',
  'II-4 f | Susan Clarke | 1955',
  'II-5 f | Karen Hall | 1960',
  'II-6 m | Ian Moore | 1953',
  'II-7 m | Mark Evans | 1956',
  'III-1 m | Daniel Bennett | 1980',
  'III-2 f | Emily Bennett | 1980',
  'III-3 f | Chloe Bennett | 1988',
  'III-4 m | Oliver Moore | 1983',
  'III-5 f adopted-out | Grace Moore | 1986',
  'III-6 m | Jack Evans | 1991',
  'IV-1 f | Mia Bennett | 2014',
  'IV-2 f | Zoe Bennett | 2014',
  'I-1 + I-2 > II-1, II-2, II-3',
  'II-1 / II-4 > III-1, III-2',
  'II-1 + II-5 > III-3',
  'II-6 + II-2 > III-4, III-5',
  'II-7 : II-3 > III-6',
  'III-3 = III-4 > IV-1, IV-2',
  'III-1 ~ III-2',
  'IV-1 ~~ IV-2'
].join('\n');

const BLANK = [
  'I-1 m', 'I-2 f', 'I-3 m', 'I-4 f',
  'II-3 f', 'II-1 m', 'II-2 f', 'II-4 m',
  'III-1 m', 'III-2 f', 'III-3 f',
  'I-1 + I-2 > II-3, II-1',
  'I-3 + I-4 > II-2, II-4',
  'II-1 + II-2 > III-1, III-2, III-3'
].join('\n');

const BASE = { family: true, gap: 150, genGap: 200, size: 30, gens: true, holder: true, lines: true, key: true, photos: {} };

export const FAMILY_TEMPLATES: Template[] = [
  {
    name: 'Family tree', desc: 'Four generations: divorce, adoption, twins, related partners', title: 'Bennett family tree',
    caption: 'Squares are male, circles female. Married: a line; divorced: a double slash; related partners: a double line; unmarried partners: dashed. Twins share a point on the sibship line (a bar when identical). Brackets mark adoption; dashed brackets mean adopted out.',
    data: { ...BASE, spec: FULL }
  },
  {
    name: 'Family tree: write-in', desc: 'Three generations with empty symbols, lines for names and dates', title: 'My family tree',
    caption: 'Elder generations at the top, younger below. Siblings run left to right from the earliest born.',
    data: { ...BASE, spec: BLANK }
  }
];
