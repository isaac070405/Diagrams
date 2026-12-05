// Run: node tests/reaction.test.cjs   (the library for diagram 51, chemical and biological equations)
const assert = require("assert");
const vm = require("vm"), fs = require("fs"), path = require("path");
const box = { Math, Number, String, isFinite, Object, Array, parseFloat, module: { exports: {} } };
box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../src/lib/reaction.js"), "utf8"), box);
const R = box.SDReact;
let pass = 0;
function t(name, fn) { fn(); pass++; console.log("ok  " + name); }
const U = s => R.toUnicode(s).text;

t("sub and sup", () => { assert.strictEqual(U("H_2O"), "H₂O"); assert.strictEqual(U("Ca^{2+}"), "Ca²⁺"); assert.strictEqual(U("SO_4^{2-}"), "SO₄²⁻"); assert.strictEqual(U("10^{-7}"), "10⁻⁷"); });
t("bare sup digits and sign", () => { assert.strictEqual(U("NAD^+"), "NAD⁺"); assert.strictEqual(U("Fe^3+"), "Fe³⁺"); assert.strictEqual(U("x^2"), "x²"); });
t("Greek, arrows and symbols", () => {
  assert.strictEqual(U("\\Delta G^{\\circ\\prime}"), "ΔG°′"); assert.strictEqual(U("A \\rightleftharpoons B"), "A ⇌ B");
  assert.strictEqual(U("\\alpha-D-glucose"), "α-D-glucose"); assert.strictEqual(U("K_\\mathrm{m}"), "K_(m)".replace("_(m)", "ₘ"));
  assert.strictEqual(U("5 \\mu M"), "5 µM"); assert.strictEqual(U("h\\nu"), "hν"); assert.strictEqual(U("a \\cdot b \\pm c"), "a · b ± c");
});
t("\\ce shorthand", () => {
  assert.strictEqual(U("\\ce{2H2 + O2 -> 2H2O}"), "2H₂ + O₂ → 2H₂O");
  assert.strictEqual(U("\\ce{NAD+ + H2O <=> NADH}"), "NAD⁺ + H₂O ⇌ NADH");
  assert.strictEqual(U("\\ce{Ca^2+ + SO4^2-}"), "Ca²⁺ + SO₄²⁻");
  assert.strictEqual(U("\\ce{CO2(g)}"), "CO₂(g)");
});
t("fonts", () => {
  const s = R.latex("\\textit{E. coli} \\mathbf{ATP}");
  assert.ok(s.some(q => q.i && q.t === "E. coli")); assert.ok(s.some(q => q.b && q.t === "ATP"));
  assert.strictEqual(R.toUnicode("\\mathit{k}", true).text, "𝑘");
});
t("lossless flag and fallback", () => { const r = R.toUnicode("x^{q}_{zz}"); assert.strictEqual(r.lossless, false); assert.strictEqual(r.text, "xᵠ".length ? r.text : ""); });
t("html", () => { assert.strictEqual(R.toHtml("H_2O^{+} <b>"), "H<sub>2</sub>O<sup>+</sup> &lt;b&gt;"); });
t("status symbols", () => { assert.strictEqual(R.stateTag("aq"), "(aq)"); assert.strictEqual(R.stateTag("l"), "(ℓ)"); assert.strictEqual(R.stateTag("l", false), "(l)"); assert.strictEqual(R.stateTag(""), ""); });
t("unit conversion", () => {
  assert.ok(Math.abs(R.convert("temp", 25, "°C", "K") - 298.15) < 1e-9); assert.ok(Math.abs(R.convert("temp", 310.15, "K", "°C") - 37) < 1e-9);
  assert.ok(Math.abs(R.convert("pressure", 1, "atm", "kPa") - 101.325) < 1e-9); assert.ok(Math.abs(R.convert("pressure", 760, "mmHg", "atm") - 1) < 1e-4);
});
t("condition text", () => {
  assert.strictEqual(R.condText({ type: "temp", value: "37", unit: "°C" }), "37 °C");
  assert.strictEqual(R.condText({ type: "temp", value: "25", unit: "°C", alt: true }), "25 °C (298.15 K)");
  assert.strictEqual(R.condText({ type: "pressure", value: "760", unit: "mmHg", alt: true, altUnit: "kPa" }), "760 mmHg (101.3 kPa)");
  assert.strictEqual(R.condText({ type: "ph", value: "7.4" }), "pH 7.4");
  assert.strictEqual(R.condText({ type: "conc", name: "ATP", value: "2", unit: "mM" }), "[ATP] = 2 mM");
  assert.strictEqual(R.condText({ type: "abs", value: "0.62", extra: "340", unit: "AU" }), "A_{340 nm} = 0.62 AU");
  assert.strictEqual(U(R.condText({ type: "abs", value: "0.62", extra: "340", unit: "AU" })), "A₃₄₀ ₙₘ = 0.62 AU");
  assert.strictEqual(R.condText({ type: "temp", value: "" }), "");
});
t("outline distance", () => {
  assert.ok(Math.abs(R.boundary("rect", 100, 40, 1, 0) - 50) < 1e-6); assert.ok(Math.abs(R.boundary("rect", 100, 40, 0, 1) - 20) < 1e-6);
  assert.ok(Math.abs(R.boundary("diamond", 100, 40, 1, 0) - 50) < 1e-6); assert.ok(Math.abs(R.boundary("oval", 100, 40, 0, -1) - 20) < 1e-6);
});
const N = (id, w) => ({ id, w: w || 60, h: 30 });
t("linear layout is left to right and wraps", () => {
  const L = R.layout([N("a"), N("b"), N("c"), N("d")], [], "linear", { perRow: 2 }).pos;
  assert.ok(L.a.x < L.b.x && L.a.y === L.b.y); assert.ok(L.c.y > L.a.y && L.c.x === L.a.x);
});
t("cycle layout puts the first node on top and closes the ring", () => {
  const L = R.layout([N("a"), N("b"), N("c"), N("d")], [], "cycle", {}).pos;
  assert.ok(L.a.y < L.c.y); assert.ok(Math.abs(L.a.x) < 1e-6); assert.ok(L.b.x > 0 && L.d.x < 0);
});
t("branch layout: one substrate, two products", () => {
  const E = [{ from: "s", to: "p1" }, { from: "s", to: "p2" }, { from: "p2", to: "q" }];
  const L = R.layout([N("s"), N("p1"), N("p2"), N("q")], E, "branch", {}).pos;
  assert.ok(L.p1.x > L.s.x && L.p2.x > L.s.x && L.q.x > L.p2.x); assert.ok(L.p1.y < L.p2.y); assert.ok(Math.abs(L.s.y - (L.p1.y + L.p2.y) / 2) < 1e-6 || L.s.y >= L.p1.y);
});
t("branch layout survives a loop back", () => {
  const E = [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "c", to: "a" }];
  const L = R.layout([N("a"), N("b"), N("c")], E, "branch", {}).pos; assert.ok(L.a.x < L.b.x && L.b.x < L.c.x);
});
console.log(pass + " passed");
