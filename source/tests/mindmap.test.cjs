// Run: node tests/mindmap.test.cjs
const assert = require("assert");
const vm = require("vm"), fs = require("fs"), path = require("path");
const box = { module: { exports: {} }, Math, Number, String, Object, Array };
box.globalThis = box;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../src/lib/mindmap.js"), "utf8"), box);
const M = box.module.exports;
const pal = ["a", "b", "c", "d"];
const n = (id, parent = "", extra = {}) => ({ id, parent, text: id, ...extra });
const map = () => [n("m1"), n("m2"), n("m3"), n("m4"), n("c1", "m1"), n("c2", "m1"), n("g", "c1")];
let pass = 0;
function t(name, fn) { fn(); pass++; console.log("ok  " + name); }
const at = nodes => M.layout(nodes, pal);
const same = (a, b, ids) => ids.forEach(i => { assert.ok(Math.abs(a[i].x - b[i].x) <= 1, i + " x"); assert.ok(Math.abs(a[i].y - b[i].y) <= 1, i + " y"); });

t("main branches run clockwise", () => {
  const p = at([n("a"), n("b"), n("c"), n("d")]);
  assert.ok(p.a.dir === 1 && p.b.dir === 1 && p.c.dir === -1 && p.d.dir === -1);
  assert.ok(p.a.y < p.b.y && p.c.y > p.d.y);
});
t("children inherit the branch colour unless they have one", () => {
  const p = at([...map(), n("own", "m1", { color: "z" })]);
  assert.strictEqual(p.g.color, "a");
  assert.strictEqual(p.own.color, "z");
});
t("dragging a branch carries its children", () => {
  const a = at(map()), b = at(M.move(map(), "m1", 30, -40));
  ["m1", "c1", "c2", "g"].forEach(i => { assert.strictEqual(b[i].x - a[i].x, 30); assert.strictEqual(b[i].y - a[i].y, -40); });
  same(a, b, ["m2", "m3", "m4"]);
});
t("a locked branch cannot be dragged, nor can anything on it", () => {
  const l = M.lock(map(), "m1", pal);
  assert.strictEqual(M.move(l, "m1", 5, 5), null);
  assert.strictEqual(M.move(l, "g", 5, 5), null);
});
t("a locked branch stays put when others are added, removed or dragged", () => {
  const l = M.lock(map(), "m1", pal), a = at(l), ids = ["m1", "c1", "c2", "g"];
  same(a, at([...l, n("m5"), n("x", "m2"), n("y", "m2")]), ids);
  same(a, at(l.filter(q => q.id !== "m2")), ids);
  same(a, at(M.move(l, "m2", 80, 80)), ids);
});
t("unlocking leaves every branch where it was", () => {
  const more = [...M.lock(map(), "m1", pal), n("m5"), n("x", "m2")];
  const a = at(more), u = M.unlock(more, "m1", pal);
  assert.ok(u.every(q => !q.pin && !q.lock));
  same(a, at(u), ["m1", "c1", "c2", "g"]);
});
console.log(pass + " passed");
