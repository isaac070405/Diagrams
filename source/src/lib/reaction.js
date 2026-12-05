/*
 * SDReact: maths for the chemical and biological equation editor (51).
 *  - latex(): LaTeX-style markup to styled text segments (sub, sup, italic, bold, Greek, arrows, \ce{...})
 *  - toUnicode(): the same markup as plain Unicode text for pasting into Word or a slide
 *  - toHtml(): the same markup as HTML with sub and sup tags
 *  - condText(): a condition (temperature, pressure, pH, concentration, absorbance, ...) as markup
 *  - convert(): temperature and pressure unit conversion
 *  - layout(): positions for linear, cycle, branch and free reactions
 *  - boundary(): where a ray from a node centre leaves the node outline
 */
(function (root) {
  "use strict";
  var SD = root.SDReact = root.SDReact || {};

  /* ---------- LaTeX commands -> symbols ---------- */
  var SYM = {
    rightarrow: "→", to: "→", longrightarrow: "⟶", leftarrow: "←", leftrightarrow: "↔", Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔",
    rightleftharpoons: "⇌", leftrightharpoons: "⇋", rightleftarrows: "⇄", leftrightarrows: "⇆", uparrow: "↑", downarrow: "↓", gets: "←", mapsto: "↦",
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "µ", nu: "ν", xi: "ξ",
    pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
    degree: "°", circ: "°", cdot: "·", times: "×", pm: "±", mp: "∓", approx: "≈", sim: "∼", simeq: "≃", propto: "∝", leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", equiv: "≡",
    infty: "∞", ell: "ℓ", hbar: "ħ", AA: "Å", angstrom: "Å", ddagger: "‡", dagger: "†", bullet: "•", cdots: "⋯", ldots: "…", dots: "…", partial: "∂", nabla: "∇",
    minus: "−", plus: "+", prime: "′", textdegree: "°", checkmark: "✓", star: "★", ominus: "⊖", oplus: "⊕", Delta_: "Δ", sqrt: "√", sum: "∑", int: "∫", in: "∈",
    ",": " ", ";": " ", ":": " ", "!": "", " ": " ", quad: "  ", qquad: "    ", "%": "%", "&": "&", "#": "#", "$": "$", "{": "{", "}": "}", "_": "_", "^": "^"
  };
  var FONT = { mathrm: "n", text: "n", textrm: "n", mathit: "i", textit: "i", emph: "i", mathbf: "b", textbf: "b", boldsymbol: "b", bm: "b", mathsf: "n", mathbfit: "bi", mathcal: "n" };
  var ARROW = [["<=>", "⇌"], ["<->", "↔"], ["->", "→"], ["<-", "←"], ["=>", "⇒"]];

  /* mhchem-style \ce{...}: digits after a letter or bracket go down, a sign that ends a species goes up.
     Charges with a number are written with ^, as in Ca^2+ or SO4^2-. Arrows: -> <- <-> <=> => */
  function ce(s) {
    var out = "", i = 0, n = s.length, k;
    while (i < n) {
      var hit = null;
      for (k = 0; k < ARROW.length; k++) if (s.substr(i, ARROW[k][0].length) === ARROW[k][0]) { hit = ARROW[k]; break; }
      if (hit) { out += hit[1]; i += hit[0].length; continue; }
      var c = s[i], prev = i ? s[i - 1] : "";
      if (c === "^") {
        if (s[i + 1] === "{") { var e = s.indexOf("}", i); if (e < 0) e = n; out += s.slice(i, e + 1); i = e + 1; continue; }
        var j = i + 1, q = ""; while (j < n && /[0-9]/.test(s[j])) q += s[j++];
        if (j < n && /[+\-−]/.test(s[j])) q += s[j++] === "+" ? "+" : "−";
        out += "^{" + q + "}"; i = j; continue;
      }
      if (/[0-9]/.test(c) && /[A-Za-z)\]]/.test(prev)) { var d = i; while (d < n && /[0-9]/.test(s[d])) d++; out += "_{" + s.slice(i, d) + "}"; i = d; continue; }
      if ((c === "+" || c === "-") && /[A-Za-z0-9)\]]/.test(prev) && (i + 1 >= n || /[\s)\],;]/.test(s[i + 1]))) { out += "^{" + (c === "+" ? "+" : "−") + "}"; i++; continue; }
      out += c; i++;
    }
    return out;
  }

  /* markup -> [{ t, m: n|sub|sup, i, b }] */
  function latex(src) {
    var s = String(src == null ? "" : src), segs = [];
    function push(t, m, st) { if (!t) return; var l = segs[segs.length - 1]; if (l && l.m === m && !!l.i === !!st.i && !!l.b === !!st.b) l.t += t; else segs.push({ t: t, m: m, i: !!st.i, b: !!st.b }); }
    function group(str, i) { /* the {...} group starting at str[i] === "{" ; returns [inner, next] */
      var d = 0, j = i;
      for (; j < str.length; j++) { if (str[j] === "{") d++; else if (str[j] === "}") { d--; if (d === 0) break; } }
      return [str.slice(i + 1, j), Math.min(j + 1, str.length)];
    }
    function run(str, mode, st) {
      var i = 0;
      while (i < str.length) {
        var c = str[i];
        if (c === "\\") {
          if (str[i + 1] === "\\") { push("\n", mode, st); i += 2; continue; }
          var j = i + 1; while (j < str.length && /[A-Za-z]/.test(str[j])) j++;
          var name = j > i + 1 ? str.slice(i + 1, j) : str[i + 1] || "";
          if (j === i + 1) j = Math.min(str.length, i + 2);
          if (name === "ce" || name === "chem") {
            while (str[j] === " ") j++;
            if (str[j] === "{") { var g = group(str, j); run(ce(g[0]), mode, st); i = g[1]; continue; }
          }
          if (FONT[name]) {
            while (str[j] === " ") j++;
            var f = FONT[name], ns = { i: f === "i" || f === "bi" ? true : name.indexOf("text") === 0 || name === "mathrm" ? false : st.i, b: f === "b" || f === "bi" ? true : st.b };
            if (str[j] === "{") { var g2 = group(str, j); run(g2[0], mode, ns); i = g2[1]; } else { i = j; }
            continue;
          }
          if (SYM[name] != null) { push(SYM[name], mode, st); i = j; /* a space after a letter-like symbol is dropped (\Delta G is ΔG); after arrows and signs it stays */ if (/^[A-Za-zΑ-ωµℓħÅ]$/.test(SYM[name]) && str[i] === " ") i++; continue; }
          push(str.slice(i, j), mode, st); i = j; continue;
        }
        if ((c === "_" || c === "^") && i + 1 < str.length) {
          var m = c === "_" ? "sub" : "sup", k = i + 1, inner = "";
          if (str[k] === "{") { var g3 = group(str, k); inner = g3[0]; i = g3[1]; }
          else if (str[k] === "\\") { var e = k + 1; while (e < str.length && /[A-Za-z]/.test(str[e])) e++; e = Math.max(e, k + 2); if (FONT[str.slice(k + 1, e)] && str[e] === "{") e = group(str, e)[1]; inner = str.slice(k, e); i = e; }
          else if (m === "sup" && /[0-9+\-−]/.test(str[k])) { while (k < str.length && /[0-9]/.test(str[k])) { inner += str[k]; k++; } if (k < str.length && /[+\-−]/.test(str[k])) { inner += str[k]; k++; } if (!inner) { inner = str[k]; k++; } i = k; }
          else { inner = str[k]; i = k + 1; }
          var sub = []; var keep = segs; segs = sub; run(inner, m, st); segs = keep;
          sub.forEach(function (q) { push(q.t.replace(/-/g, "−"), m, { i: q.i, b: q.b }); });
          continue;
        }
        if (c === "{" || c === "}") { i++; continue; }
        if (c === "~") { push(" ", mode, st); i++; continue; }
        push(c, mode, st); i++;
      }
    }
    run(s, "n", { i: false, b: false });
    return segs;
  }

  /* ---------- plain Unicode ---------- */
  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "−": "⁻", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ", a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ", h: "ʰ", j: "ʲ", k: "ᵏ", l: "ˡ", m: "ᵐ", o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ", w: "ʷ", x: "ˣ", y: "ʸ", z: "ᶻ", "°": "°", "′": "′", "·": "·", "‡": "‡" };
  var SUB = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "−": "₋", "-": "₋", "=": "₌", "(": "₍", ")": "₎", a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ" };
  var MBI = { i: [0x1D44E, 0x1D434], b: [0x1D41A, 0x1D400] };
  function styled(ch, q) { /* Unicode maths italic or bold letters, only for A-Z and a-z */
    var code = ch.charCodeAt(0), kind = q.b ? "b" : q.i ? "i" : "";
    if (!kind) return ch;
    var lo = code >= 97 && code <= 122, up = code >= 65 && code <= 90;
    if (!lo && !up) return ch;
    if (kind === "i" && ch === "h") return "ℎ";
    return String.fromCodePoint((lo ? MBI[kind][0] + code - 97 : MBI[kind][1] + code - 65));
  }
  /* styled = false keeps letters plain, true turns italic and bold into maths letters */
  function toUnicode(src, styledLetters) {
    var segs = latex(src), out = "", lossless = true;
    segs.forEach(function (q) {
      if (q.m === "n") { out += styledLetters ? q.t.split("").map(function (c) { return styled(c, q); }).join("") : q.t; return; }
      var map = q.m === "sup" ? SUP : SUB, part = "", ok = true;
      q.t.split("").forEach(function (c) { if (map[c] != null) part += map[c]; else if (c === " ") part += " "; else ok = false; });
      if (ok) out += part; else { lossless = false; out += (q.m === "sup" ? "^(" : "_(") + q.t + ")"; }
    });
    return { text: out, lossless: lossless };
  }
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function toHtml(src) {
    return latex(src).map(function (q) {
      var t = esc(q.t).replace(/\n/g, "<br>");
      if (q.i) t = "<i>" + t + "</i>"; if (q.b) t = "<b>" + t + "</b>";
      return q.m === "sub" ? "<sub>" + t + "</sub>" : q.m === "sup" ? "<sup>" + t + "</sup>" : t;
    }).join("");
  }
  function plain(src) { return latex(src).map(function (q) { return q.t; }).join(""); }
  /* rough text width in px for layout */
  function measure(src, fs) {
    var w = 0;
    latex(src).forEach(function (q) {
      var k = q.m === "n" ? 1 : 0.7;
      q.t.split("\n")[0].split("").forEach(function (c) { w += fs * k * (/[ijl.,:;'|!()\[\] ]/.test(c) ? 0.3 : /[mwMW@]/.test(c) ? 0.85 : /[A-Z0-9Δ]/.test(c) ? 0.64 : 0.54) * (q.b ? 1.06 : 1); });
    });
    return w;
  }
  function lineCount(src) { return Math.max(1, String(src == null ? "" : src).split(/\s*(?:\/\/|\\\\|\n)\s*/).length); }
  function splitLines(src) { return String(src == null ? "" : src).split(/\s*(?:\/\/|\\\\|\n)\s*/); }

  /* ---------- status symbols ---------- */
  var STATE = { s: "(s)", l: "(ℓ)", L: "(l)", g: "(g)", aq: "(aq)" };
  function stateTag(code, ell) { if (!code) return ""; if (code === "l") return ell === false ? "(l)" : "(ℓ)"; return STATE[code] || ""; }

  /* ---------- unit conversion ---------- */
  var PA = { Pa: 1, kPa: 1000, mmHg: 133.322387415, Torr: 133.322368421, atm: 101325, bar: 100000, mbar: 100, psi: 6894.757 };
  function convert(kind, value, from, to) {
    var v = parseFloat(value); if (!isFinite(v)) return NaN;
    if (kind === "temp") {
      var K = from === "K" ? v : from === "°F" ? (v - 32) * 5 / 9 + 273.15 : v + 273.15;
      return to === "K" ? K : to === "°F" ? (K - 273.15) * 9 / 5 + 32 : K - 273.15;
    }
    if (kind === "pressure") { if (!PA[from] || !PA[to]) return NaN; return v * PA[from] / PA[to]; }
    return NaN;
  }
  function sig(v, n) { if (!isFinite(v)) return ""; var p = +v.toPrecision(n || 4); return String(p); }

  /* ---------- conditions ---------- */
  var COND_TYPES = [["temp", "Temperature"], ["pressure", "Pressure"], ["ph", "pH"], ["conc", "Concentration"], ["abs", "Absorbance (A)"], ["time", "Time"], ["light", "Light"], ["other", "Other"]];
  var COND_UNITS = {
    temp: ["°C", "K", "°F"], pressure: ["mmHg", "kPa", "Pa", "atm", "bar", "Torr"], ph: [""], conc: ["mM", "mol/L", "µM", "nM", "M", "mmol/L", "g/L", "mg/mL"],
    abs: ["AU", "", "OD"], time: ["s", "min", "h"], light: ["nm", ""], other: [""]
  };
  var COND_ALT = { temp: ["K", "°C"], pressure: ["kPa", "mmHg"] };
  function condText(c) {
    if (!c) return "";
    var v = String(c.value == null ? "" : c.value).trim(), u = c.unit == null ? (COND_UNITS[c.type] || [""])[0] : c.unit, n = String(c.name == null ? "" : c.name).trim();
    var unit = u ? (u === "°C" || u === "°F" ? " " + u : " " + u) : "";
    if (c.type === "temp") { var t = v ? v + unit : ""; return t ? (c.alt ? t + altText(c) : t) : ""; }
    if (c.type === "pressure") { var p = v ? (n ? n + " = " : "") + v + unit : ""; return p ? (c.alt ? p + altText(c) : p) : ""; }
    if (c.type === "ph") return v ? "pH " + v : "";
    if (c.type === "conc") return v ? (n ? "[" + n + "] = " : "") + v + unit : "";
    if (c.type === "abs") { var wl = String(c.extra == null ? "" : c.extra).trim(); return v ? "A" + (wl ? "_{" + wl + (/nm$/.test(wl) ? "" : " nm") + "}" : "") + " = " + v + unit : ""; }
    if (c.type === "time") return v ? (n ? n + " " : "") + v + unit : "";
    if (c.type === "light") return v ? (/^[0-9.]+$/.test(v) ? "λ = " + v + (u ? " " + u : "") : v) : "h\\nu";
    return v || n;
  }
  function altText(c) {
    var alt = c.altUnit || (COND_ALT[c.type] || [])[0], from = c.unit == null ? COND_UNITS[c.type][0] : c.unit;
    if (!alt || alt === from) return "";
    var x = convert(c.type, c.value, from, alt);
    return isFinite(x) ? " (" + sig(x, c.type === "temp" ? 5 : 4) + " " + alt + ")" : "";
  }

  /* ---------- node outline ---------- */
  /* distance from the centre along (dx, dy) to the outline of a node of width w and height h */
  function boundary(shape, w, h, dx, dy) {
    var L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ax = Math.abs(ux) + 1e-9, ay = Math.abs(uy) + 1e-9;
    if (shape === "diamond") return 1 / (ax / (w / 2) + ay / (h / 2));
    if (shape === "oval" || shape === "circle") return 1 / Math.sqrt((ux / (w / 2)) * (ux / (w / 2)) + (uy / (h / 2)) * (uy / (h / 2)));
    if (shape === "hexagon") { var q = Math.min(w * 0.25, h * 0.5); return Math.min(w / 2 / ax, h / 2 / ay, (w / 2) / (ax + 2 * q * ay / h)); }
    return Math.min(w / 2 / ax, h / 2 / ay);
  }

  /* ---------- layout ---------- */
  /* nodes: [{ id, w, h, fx, fy, ox, oy }], edges: [{ from, to, gap }]. Returns { id: { x, y } } plus mode data */
  function layout(nodes, edges, mode, o) {
    o = o || {};
    var pos = {}, n = nodes.length, gapX = o.gapX == null ? 90 : o.gapX, gapY = o.gapY == null ? 70 : o.gapY, i;
    if (!n) return { pos: pos, cx: 0, cy: 0 };
    var byId = {}; nodes.forEach(function (q) { byId[q.id] = q; });
    function pairGap(a, b) {
      var best = 0;
      (edges || []).forEach(function (e) { if ((e.from === a && e.to === b) || (e.from === b && e.to === a)) best = Math.max(best, e.gap || 0); });
      return Math.max(gapX, best + 40);
    }
    var cx = 0, cy = 0;
    if (mode === "cycle") {
      var md = 0; nodes.forEach(function (q) { md = Math.max(md, q.w, q.h); });
      var ann = 0; (edges || []).forEach(function (e) { ann = Math.max(ann, e.gap || 0); });
      var chord = Math.max(md * 0.9 + 60, ann + 50), rr = Math.max(n > 1 ? chord / (2 * Math.sin(Math.PI / n)) : 0, 80) * 1.12;
      var rx = rr * (o.squash == null ? 1.25 : o.squash), ry = rr * 0.92;
      /* more width for rows of wide boxes */
      var maxW = 0; nodes.forEach(function (q) { maxW = Math.max(maxW, q.w); });
      rx = Math.max(rx, maxW * 0.9 + 60);
      var start = (o.start == null ? -90 : o.start) * Math.PI / 180, dir = o.ccw ? -1 : 1;
      nodes.forEach(function (q, k) { var a = start + dir * k * 2 * Math.PI / n; pos[q.id] = { x: Math.cos(a) * rx, y: Math.sin(a) * ry }; });
      return { pos: pos, cx: 0, cy: 0, rx: rx, ry: ry };
    }
    if (mode === "branch") {
      var out = {}, inn = {};
      nodes.forEach(function (q) { out[q.id] = []; inn[q.id] = 0; });
      (edges || []).forEach(function (e) {
        if (!byId[e.from] || !byId[e.to] || e.from === e.to) return;
        /* a reverse-only arrow still means the chain runs from to */
        if (out[e.from].indexOf(e.to) < 0) out[e.from].push(e.to);
      });
      /* depth by DFS from roots, ignoring edges that return to a node already on the path */
      var depth = {}, seen = {}, kids = {}; nodes.forEach(function (q) { kids[q.id] = []; });
      var hasIn = {}; Object.keys(out).forEach(function (a) { out[a].forEach(function (b) { hasIn[b] = true; }); });
      var roots = nodes.filter(function (q) { return !hasIn[q.id]; }).map(function (q) { return q.id; });
      if (!roots.length) roots = [nodes[0].id];
      function visit(id, d, path) {
        if (depth[id] == null || d > depth[id]) depth[id] = d;
        if (seen[id]) return; seen[id] = true;
        out[id].forEach(function (b) { if (path.indexOf(b) >= 0) return; if (!seen[b]) kids[id].push(b); visit(b, d + 1, path.concat(b)); });
      }
      roots.forEach(function (r) { visit(r, 0, [r]); });
      nodes.forEach(function (q) { if (!seen[q.id]) { roots.push(q.id); visit(q.id, 0, [q.id]); } });
      /* a node reached twice keeps one parent: the first that listed it */
      var parent = {}; Object.keys(kids).forEach(function (a) { kids[a] = kids[a].filter(function (b) { if (parent[b] != null) return false; parent[b] = a; return true; }); });
      var row = 0, yy = {};
      function place(id) {
        var ks = kids[id];
        if (!ks.length) { yy[id] = row; row += 1; return; }
        ks.forEach(place);
        yy[id] = (yy[ks[0]] + yy[ks[ks.length - 1]]) / 2;
      }
      roots.forEach(function (r) { if (parent[r] == null) place(r); });
      var colW = {}, rowH = 0;
      nodes.forEach(function (q) { var d = depth[q.id] || 0; colW[d] = Math.max(colW[d] || 0, q.w); rowH = Math.max(rowH, q.h); });
      var maxD = 0; Object.keys(colW).forEach(function (k) { maxD = Math.max(maxD, +k); });
      var colX = {}, acc = 0;
      for (i = 0; i <= maxD; i++) {
        var gp = 0; (edges || []).forEach(function (e) { if ((depth[e.from] || 0) === i - 1) gp = Math.max(gp, e.gap || 0); });
        if (i > 0) acc += (colW[i - 1] || 0) / 2 + Math.max(gapX, gp + 40) + (colW[i] || 0) / 2;
        colX[i] = acc;
      }
      var stepY = rowH + gapY;
      nodes.forEach(function (q) { pos[q.id] = { x: colX[depth[q.id] || 0], y: (yy[q.id] || 0) * stepY }; });
      return { pos: pos, cx: 0, cy: 0 };
    }
    if (mode === "free") {
      var x0 = 0;
      nodes.forEach(function (q) {
        if (isFinite(q.fx) && isFinite(q.fy) && q.fx != null && q.fy != null) pos[q.id] = { x: q.fx, y: q.fy };
        else { pos[q.id] = { x: x0 + q.w / 2, y: 0 }; }
        x0 += q.w + gapX;
      });
      return { pos: pos, cx: 0, cy: 0 };
    }
    /* linear, with optional wrapping after "perRow" nodes */
    var per = Math.max(0, Math.floor(o.perRow || 0)) || n, rows = [];
    for (i = 0; i < n; i += per) rows.push(nodes.slice(i, i + per));
    var rowW = [], maxRow = 0;
    var yAcc = 0;
    rows.forEach(function (r, ri) {
      var x = 0, hMax = 0;
      r.forEach(function (q, k) {
        if (k > 0) x += pairGap(r[k - 1].id, q.id) - 0 + (r[k - 1].w + q.w) / 2 - 0;
        pos[q.id] = { x: x, y: yAcc };
        hMax = Math.max(hMax, q.h);
      });
      rowW.push(x); maxRow = Math.max(maxRow, x);
      yAcc += hMax + gapY + 30;
    });
    return { pos: pos, cx: 0, cy: 0 };
  }

  /* quadratic curve helpers: [p0, c, p2] */
  function qPoint(q, t) { var a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; return [a * q[0][0] + b * q[1][0] + c * q[2][0], a * q[0][1] + b * q[1][1] + c * q[2][1]]; }
  function qTan(q, t) { var dx = 2 * (1 - t) * (q[1][0] - q[0][0]) + 2 * t * (q[2][0] - q[1][0]), dy = 2 * (1 - t) * (q[1][1] - q[0][1]) + 2 * t * (q[2][1] - q[1][1]), L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; }

  SD.latex = latex; SD.toUnicode = toUnicode; SD.toHtml = toHtml; SD.plain = plain; SD.measure = measure; SD.lineCount = lineCount; SD.splitLines = splitLines;
  SD.stateTag = stateTag; SD.convert = convert; SD.condText = condText; SD.COND_TYPES = COND_TYPES; SD.COND_UNITS = COND_UNITS; SD.COND_ALT = COND_ALT;
  SD.boundary = boundary; SD.layout = layout; SD.qPoint = qPoint; SD.qTan = qTan; SD.ce = ce; SD.sig = sig;
  if (typeof module !== "undefined" && module.exports) module.exports = SD;
})(typeof window !== "undefined" ? window : globalThis);
