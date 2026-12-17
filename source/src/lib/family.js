/*
 * SDFamily: the logic behind the family tree version of the Pedigree editor (04).
 *  - parse(): people, unions and twins from the text spec (no health or genetic information)
 *  - layout(): generations run top to bottom, elder to younger; inside a sibship people run
 *    left to right, earlier born to later born (from the first date found in each person's dates)
 *  - row helpers: read, write, rename and remove single lines of the spec for the sidebar forms
 *
 * Spec lines
 *   Person   II-3 f deceased adopted-in | Anna Lee | 12 Mar 1958 - 2019      (id sex flags | name | dates)
 *   Union    I-1 + I-2 > II-1, II-2     + married  / divorced  = consanguineous  =/ both  : partners
 *   Twins    II-2 ~ II-3                ~ fraternal  ~~ identical
 */
(function (root) {
  "use strict";
  var SD = {};
  var ROM = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  var UNION_RE = /^(\S+?)\s*(=\/|\/=|\+|=|\/|:)\s*(\S+?)\s*(?:>\s*(.*))?$/;
  var TWIN_RE = /^(\S+?)\s*(~~|~)\s*(\S+?)$/;
  var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  var YEAR = "(1[0-9]{3}|20[0-9]{2})";

  function roman(g) { return ROM[g] || String(g + 1); }
  function genOf(id) { var m = /^([IVX]+)-/.exec(id); var i = m ? ROM.indexOf(m[1]) : -1; return i < 0 ? 0 : i; }

  /* A sortable number from the first date in a text: 1958, Mar 1958, 12 Mar 1958, Mar 12, 1958, 1958-03-12, 12/03/1958 (day first). */
  function birthKey(text) {
    var t = String(text || "").toLowerCase(), m;
    function mon(s) { return MONTHS.indexOf(s.slice(0, 3)); }
    if ((m = new RegExp("\\b" + YEAR + "-(\\d{1,2})(?:-(\\d{1,2}))?\\b").exec(t))) return +m[1] + (+m[2] - 1) / 12 + (+(m[3] || 1) - 1) / 372;
    if ((m = new RegExp("\\b(\\d{1,2})[/.](\\d{1,2})[/.]" + YEAR + "\\b").exec(t))) return +m[3] + (+m[2] - 1) / 12 + (+m[1] - 1) / 372;
    if ((m = new RegExp("\\b(\\d{1,2})\\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?,?\\s+" + YEAR + "\\b").exec(t))) return +m[3] + mon(m[2]) / 12 + (+m[1] - 1) / 372;
    if ((m = new RegExp("\\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+(\\d{1,2}),?\\s+" + YEAR + "\\b").exec(t))) return +m[3] + mon(m[1]) / 12 + (+m[2] - 1) / 372;
    if ((m = new RegExp("\\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?,?\\s+" + YEAR + "\\b").exec(t))) return +m[2] + mon(m[1]) / 12;
    if ((m = new RegExp("\\b" + YEAR + "\\b").exec(t))) return +m[1];
    return null;
  }

  /* ---------- reading and writing single lines ---------- */
  function isSkip(line) { var t = String(line || "").trim(); return !t || t.indexOf("//") === 0; }
  function lineKind(line) {
    if (isSkip(line)) return null;
    var t = line.trim();
    if (t.indexOf("|") < 0) { if (TWIN_RE.test(t)) return "twin"; if (UNION_RE.test(t)) return "union"; }
    return "person";
  }
  function personRow(line) {
    if (lineKind(line) !== "person") return null;
    var parts = line.trim().split("|"), head = parts[0].trim().split(/\s+/), id = head[0];
    if (!id) return null;
    var row = { id: id, sex: "u", name: (parts[1] || "").trim(), dates: parts.slice(2).join("|").trim(), deceased: false, adopt: "", extra: "" };
    var rest = head.slice(1);
    if (rest.length && /^[mfu]$/i.test(rest[0])) { row.sex = rest[0].toLowerCase(); rest = rest.slice(1); }
    var extra = [];
    rest.forEach(function (w) {
      var k = w.toLowerCase();
      if (k === "deceased") row.deceased = true;
      else if (k === "adopted-in") row.adopt = "in";
      else if (k === "adopted-out") row.adopt = "out";
      else extra.push(w);
    });
    row.extra = extra.join(" ");
    return row;
  }
  function fmtPerson(r) {
    var head = [r.id, r.sex || "u", r.deceased ? "deceased" : "", r.adopt ? "adopted-" + r.adopt : "", r.extra || ""].filter(Boolean).join(" ");
    var name = String(r.name || "").trim(), dates = String(r.dates || "").trim();
    return head + (name || dates ? " | " + name : "") + (dates ? " | " + dates : "");
  }
  function normOp(op) { return op === "/=" ? "=/" : op; }
  function unionRow(line) {
    if (lineKind(line) !== "union") return null;
    var m = UNION_RE.exec(line.trim());
    return { a: m[1], op: normOp(m[2]), b: m[3], children: (m[4] || "").trim() };
  }
  function fmtUnion(r) { var kids = String(r.children || "").trim(); return r.a + " " + (r.op || "+") + " " + r.b + (kids ? " > " + kids : ""); }
  function twinRow(line) {
    if (lineKind(line) !== "twin") return null;
    var m = TWIN_RE.exec(line.trim());
    return { a: m[1], op: m[2], b: m[3] };
  }
  function fmtTwin(r) { return r.a + " " + (r.op || "~") + " " + r.b; }

  function rewritePerson(spec, id, patch) {
    return String(spec || "").split("\n").map(function (l) {
      var r = personRow(l);
      return r && r.id === id ? fmtPerson(Object.assign({}, r, patch)) : l;
    }).join("\n");
  }
  /* The person's line goes; unions that name them go; they leave children lists and twin lines. */
  function removePerson(spec, id) {
    return String(spec || "").split("\n").map(function (l) {
      var k = lineKind(l);
      if (k === "person") return personRow(l).id === id ? null : l;
      if (k === "twin") { var t = twinRow(l); return t.a === id || t.b === id ? null : l; }
      if (k === "union") {
        var u = unionRow(l);
        if (u.a === id || u.b === id) return null;
        u.children = u.children.split(",").map(function (s) { return s.trim(); }).filter(function (s) { return s && s !== id; }).join(", ");
        return fmtUnion(u);
      }
      return l;
    }).filter(function (l) { return l != null; }).join("\n");
  }
  /* The next free id in the youngest generation, e.g. III-4. */
  function nextId(spec) {
    var ids = [], top = 0;
    String(spec || "").split("\n").forEach(function (l) { var r = personRow(l); if (r) { ids.push(r.id); top = Math.max(top, genOf(r.id)); } });
    var n = 1; while (ids.indexOf(roman(top) + "-" + n) >= 0) n++;
    return roman(top) + "-" + n;
  }

  /* ---------- model ---------- */
  function parse(spec) {
    var people = [], unions = [], twins = [], by = {}, rawU = [], rawT = [], order = 0;
    String(spec || "").split("\n").forEach(function (l) {
      var k = lineKind(l);
      if (k === "person") {
        var r = personRow(l); if (!r || by[r.id]) return;
        var g = genOf(r.id), em = /\bgen=(\d+)\b/.exec(r.extra);
        if (em) g = Math.max(0, +em[1] - 1);
        var p = { id: r.id, sex: r.sex, name: r.name, dates: r.dates, deceased: r.deceased, adoptedIn: r.adopt === "in", adoptedOut: r.adopt === "out", gen: g, birth: birthKey(r.dates), order: order++, x: 0 };
        people.push(p); by[p.id] = p;
      } else if (k === "union") rawU.push(unionRow(l));
      else if (k === "twin") rawT.push(twinRow(l));
    });
    rawU.forEach(function (u) {
      if (!by[u.a] || !by[u.b] || u.a === u.b) return;
      var kids = u.children.split(",").map(function (s) { return s.trim(); }).filter(function (c) { return c && by[c] && c !== u.a && c !== u.b; });
      unions.push({ a: u.a, b: u.b, op: u.op, consang: u.op.indexOf("=") >= 0, divorced: u.op.indexOf("/") >= 0, partner: u.op === ":", children: kids });
    });
    rawT.forEach(function (t) { if (by[t.a] && by[t.b] && t.a !== t.b) twins.push({ a: t.a, b: t.b, identical: t.op === "~~" }); });
    var M = { people: people, unions: unions, twins: twins, by: by };
    M.gens = people.map(function (p) { return p.gen; }).filter(function (g, i, a) { return a.indexOf(g) === i; }).sort(function (a, b) { return a - b; });
    return M;
  }

  /* Ids in the same twin set, among the given ids. Each group lists its ids in the given order. */
  function twinGroups(ids, twins) {
    var parent = {};
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    ids.forEach(function (id) { parent[id] = id; });
    var linked = {};
    twins.forEach(function (t) { if (parent[t.a] !== undefined && parent[t.b] !== undefined) { parent[find(t.a)] = find(t.b); linked[t.a] = linked[t.b] = 1; } });
    var groups = {};
    ids.forEach(function (id) { if (linked[id]) (groups[find(id)] = groups[find(id)] || []).push(id); });
    return Object.keys(groups).map(function (k) { return groups[k]; });
  }
  /* A group is identical only when every link inside it is identical. */
  function twinsIdentical(group, twins) {
    var links = twins.filter(function (t) { return group.indexOf(t.a) >= 0 && group.indexOf(t.b) >= 0; });
    return links.length > 0 && links.every(function (t) { return t.identical; });
  }

  /* Dated people sort among themselves into the slots dated people hold; undated people stay where listed. */
  function sortByBirth(ids, by) {
    var known = ids.filter(function (id) { return by[id].birth != null; }).sort(function (a, b) { return by[a].birth - by[b].birth || by[a].order - by[b].order; });
    var k = 0;
    return ids.map(function (id) { return by[id].birth != null ? known[k++] : id; });
  }
  function orderKids(kids, M) {
    var o = sortByBirth(kids, M.by);
    twinGroups(o, M.twins).forEach(function (g) {
      var at = function (id) { return o.indexOf(id); };
      var sorted = g.slice().sort(function (a, b) { return at(a) - at(b); });
      var first = at(sorted[0]);
      var rest = o.filter(function (id) { return g.indexOf(id) < 0; });
      var pos = rest.filter(function (id) { return at(id) < first; }).length;
      rest.splice.apply(rest, [pos, 0].concat(sorted));
      o = rest;
    });
    return o;
  }

  /* Sets x on every person: left edge 0, one `gap` between neighbours (a little more between families). */
  function layout(M, gap) {
    var people = M.people, unions = M.unions, by = M.by, extra = Math.round(gap * 0.2);
    var childUnion = {}, partners = {}, anchor = {}, home = {}, placed = {};
    people.forEach(function (p) { partners[p.id] = []; p.x = 0; });
    unions.forEach(function (u, i) {
      u.children.forEach(function (c) { if (childUnion[c] == null) childUnion[c] = i; });
      partners[u.a].push({ other: u.b }); partners[u.b].push({ other: u.a });
    });
    /* An anchor stands in the sibship of their parents; a partner who married in sits beside their anchor. */
    people.forEach(function (p) { if (childUnion[p.id] != null) anchor[p.id] = true; });
    function same(p) { return partners[p.id].filter(function (x) { return by[x.other].gen === p.gen; }); }
    people.forEach(function (p) {
      if (anchor[p.id]) return;
      var a = same(p).filter(function (x) { return anchor[x.other]; })[0];
      if (a) home[p.id] = a.other;
    });
    people.forEach(function (p) {
      if (anchor[p.id] || home[p.id]) return;
      anchor[p.id] = true;
      same(p).forEach(function (x) { if (!anchor[x.other] && !home[x.other]) home[x.other] = p.id; });
    });
    /* One partner: the man on the left, the woman on the right. Several: the first on the left, the rest to the right in order. */
    function unitOf(a) {
      var seen = {}, ps = [];
      partners[a.id].forEach(function (x) { if (home[x.other] === a.id && !seen[x.other]) { seen[x.other] = 1; ps.push(by[x.other]); } });
      if (!ps.length) return [a];
      var L = [], R = [];
      if (ps.length === 1) (a.sex === "f" ? L : R).push(ps[0]);
      else { L = [ps[0]]; R = ps.slice(1); }
      return L.reverse().concat([a], R);
    }
    M.gens.forEach(function (g) {
      var fams = [], used = {};
      unions.forEach(function (u, ui) {
        var kids = u.children.filter(function (c) { return by[c].gen === g && anchor[c] && childUnion[c] === ui; });
        if (!kids.length) return;
        kids = orderKids(kids, M);
        kids.forEach(function (c) { used[c] = 1; });
        var both = placed[u.a] && placed[u.b];
        var groups = twinGroups(kids, M.twins);
        var tight = kids.map(function (c, i) { return i > 0 && groups.some(function (g) { return g.indexOf(c) >= 0 && g.indexOf(kids[i - 1]) >= 0; }); });
        fams.push({ units: kids.map(function (c) { return unitOf(by[c]); }), tight: tight, kids: kids, target: both ? (by[u.a].x + by[u.b].x) / 2 : null, ord: ui });
      });
      var roots = people.filter(function (p) { return p.gen === g && anchor[p.id] && !used[p.id]; }).map(function (p) { return p.id; });
      sortByBirth(roots, by).forEach(function (id, i) { fams.push({ units: [unitOf(by[id])], kids: null, target: null, ord: 1e6 + i }); });
      fams.sort(function (a, b) {
        if ((a.target == null) !== (b.target == null)) return a.target == null ? 1 : -1;
        return a.target != null && b.target != null && a.target !== b.target ? a.target - b.target : a.ord - b.ord;
      });
      var cursor = -Infinity, prev = null;
      fams.forEach(function (f) {
        var members = [], off = [], o = 0;
        f.units.forEach(function (u, ui) {
          u.forEach(function (m, i) {
            if (members.length) o += gap + (i === 0 && !(f.tight && f.tight[ui]) ? extra : 0);
            members.push(m); off.push(o);
          });
        });
        var w = off[off.length - 1], cc = w / 2;
        if (f.kids) {
          var xs = f.kids.map(function (c) { return off[members.indexOf(by[c])]; });
          cc = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
        }
        var xt = f.target != null ? f.target - cc : (cursor === -Infinity ? 0 : cursor), low = cursor;
        /* Partners who each belong to a sibship (cousins, for example) meet in the middle, `gap` apart. */
        var link = false;
        if (prev && prev.kids && f.kids) {
          var pl = prev.kids[prev.kids.length - 1], fk = f.kids[0];
          link = prev.members[prev.members.length - 1] === by[pl] && members[0] === by[fk] && unions.some(function (u) { return (u.a === pl && u.b === fk) || (u.a === fk && u.b === pl); });
          if (link) low = by[pl].x + gap;
        }
        var x0 = Math.max(xt, low);
        if (link && xt > low) { var sh = Math.floor((xt - low) / 2); prev.members.forEach(function (m) { m.x += sh; }); x0 = xt - sh; }
        members.forEach(function (m, i) { m.x = x0 + off[i]; placed[m.id] = true; });
        cursor = x0 + w + gap + extra;
        prev = { members: members, kids: f.kids };
      });
    });
    var min = Math.min.apply(null, people.map(function (p) { return p.x; }));
    if (isFinite(min)) people.forEach(function (p) { p.x = Math.round((p.x - min) * 10) / 10; });
    return M;
  }

  /* Which symbols the figure uses, for its key. */
  function used(M) {
    var u = { m: 0, f: 0, u: 0, married: 0, divorced: 0, consang: 0, partner: 0, twin: 0, twinI: 0, adoptedIn: 0, adoptedOut: 0, deceased: 0 };
    M.people.forEach(function (p) { u[p.sex] = 1; if (p.adoptedIn) u.adoptedIn = 1; if (p.adoptedOut) u.adoptedOut = 1; if (p.deceased) u.deceased = 1; });
    M.unions.forEach(function (x) { if (x.consang) u.consang = 1; if (x.divorced) u.divorced = 1; if (x.partner) u.partner = 1; if (!x.consang && !x.divorced && !x.partner) u.married = 1; });
    M.twins.forEach(function (t) { if (t.identical) u.twinI = 1; else u.twin = 1; });
    return u;
  }

  SD.roman = roman; SD.genOf = genOf; SD.birthKey = birthKey; SD.lineKind = lineKind;
  SD.personRow = personRow; SD.fmtPerson = fmtPerson; SD.unionRow = unionRow; SD.fmtUnion = fmtUnion; SD.twinRow = twinRow; SD.fmtTwin = fmtTwin;
  SD.rewritePerson = rewritePerson; SD.removePerson = removePerson; SD.nextId = nextId;
  SD.parse = parse; SD.layout = layout; SD.twinGroups = twinGroups; SD.twinsIdentical = twinsIdentical; SD.used = used;
  root.SDFamily = SD;
  if (typeof module !== "undefined" && module.exports) module.exports = SD;
})(typeof window !== "undefined" ? window : globalThis);
