// Run: node tests/family.test.cjs   (the library for the family tree version of the Pedigree editor, 04)
const assert = require("assert");
const vm = require("vm"), fs = require("fs"), path = require("path");
const box = { Math, Number, String, isFinite, Object, Array, parseFloat, RegExp, module: { exports: {} } };
box.globalThis = box; vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../src/lib/family.js"), "utf8"), box);
const F = box.SDFamily;
let pass = 0;
function t(name, fn) { fn(); pass++; console.log("ok  " + name); }
const model = (spec, gap = 150) => F.layout(F.parse(spec), gap);
const X = (M, id) => M.by[id].x;

t("birth keys read common date forms", () => {
  assert.strictEqual(F.birthKey("1958"), 1958);
  assert.ok(F.birthKey("12 Mar 1958") > F.birthKey("1958") && F.birthKey("12 Mar 1958") < 1959);
  assert.ok(F.birthKey("Mar 12, 1958") === F.birthKey("12 March 1958"));
  assert.ok(F.birthKey("1958-03-12") === F.birthKey("12/03/1958"));
  assert.ok(F.birthKey("b. 1931 - d. 2010") === 1931);
  assert.strictEqual(F.birthKey("unknown"), null);
});

t("lines are told apart", () => {
  assert.strictEqual(F.lineKind("I-1 m | Ann | 12/03/1958"), "person");
  assert.strictEqual(F.lineKind("I-1 + I-2 > II-1"), "union");
  assert.strictEqual(F.lineKind("I-1 =/ I-2"), "union");
  assert.strictEqual(F.lineKind("II-1 ~~ II-2"), "twin");
  assert.strictEqual(F.lineKind("II-1 f deceased"), "person");
  assert.strictEqual(F.lineKind("// note"), null);
});

t("person rows round trip", () => {
  const r = F.personRow("II-3 f deceased adopted-in | Anna Lee | 12 Mar 1958 - 2019");
  assert.deepStrictEqual([r.id, r.sex, r.deceased, r.adopt, r.name, r.dates], ["II-3", "f", true, "in", "Anna Lee", "12 Mar 1958 - 2019"]);
  assert.strictEqual(F.fmtPerson(r), "II-3 f deceased adopted-in | Anna Lee | 12 Mar 1958 - 2019");
  assert.strictEqual(F.fmtPerson({ id: "I-1", sex: "m", dates: "1950" }), "I-1 m |  | 1950");
});

t("siblings run left to right by birth date, whatever the listed order", () => {
  const M = model("I-1 m\nI-2 f\nII-1 m | C | 1962\nII-2 f | A | 1958\nII-3 f | B | 1960\nI-1 + I-2 > II-1, II-2, II-3");
  assert.ok(X(M, "II-2") < X(M, "II-3") && X(M, "II-3") < X(M, "II-1"));
});

t("undated siblings keep their listed place", () => {
  const M = model("I-1 m\nI-2 f\nII-1 m\nII-2 f | | 1950\nII-3 f | | 1940\nI-1 + I-2 > II-1, II-2, II-3");
  assert.ok(X(M, "II-1") < X(M, "II-3") && X(M, "II-3") < X(M, "II-2"));
});

t("children sit centred under their parents", () => {
  const M = model("I-1 m\nI-2 f\nII-1 m | | 1950\nII-2 f | | 1952\nI-1 + I-2 > II-1, II-2");
  assert.strictEqual((X(M, "II-1") + X(M, "II-2")) / 2, (X(M, "I-1") + X(M, "I-2")) / 2);
});

t("twins stay side by side even when another sibling was born between", () => {
  const M = model("I-1 m\nI-2 f\nII-1 m | | 1950\nII-2 f | | 1952\nII-3 f | | 1954\nI-1 + I-2 > II-1, II-2, II-3\nII-1 ~ II-3");
  assert.ok(Math.abs(X(M, "II-1") - X(M, "II-3")) === 150);
});

t("a married-in partner sits beside the person they married: man left, woman right", () => {
  const M = model("I-1 m\nI-2 f\nII-1 m | | 1950\nII-2 f | | 1952\nII-3 m\nII-4 f\nI-1 + I-2 > II-1, II-2\nII-1 + II-4\nII-3 + II-2");
  assert.ok(X(M, "II-1") < X(M, "II-4"));
  assert.ok(X(M, "II-3") < X(M, "II-2"));
  assert.ok(Math.abs(X(M, "II-1") - X(M, "II-4")) === 150);
});

t("with two partners the first is on the left, the second on the right", () => {
  const M = model("I-1 m\nI-2 f\nII-1 m | | 1950\nII-2 f\nII-3 f\nI-1 + I-2 > II-1\nII-1 / II-2\nII-1 + II-3");
  assert.ok(X(M, "II-2") < X(M, "II-1") && X(M, "II-1") < X(M, "II-3"));
});

t("first cousins who partner are next to each other", () => {
  const M = model("I-1 m\nI-2 f\nII-1 m | | 1950\nII-2 f | | 1952\nII-3 f\nII-4 m\nIII-1 f | | 1980\nIII-2 m | | 1982\nI-1 + I-2 > II-1, II-2\nII-3 + II-1 > III-1\nII-2 + II-4 > III-2\nIII-1 = III-2");
  assert.ok(Math.abs(X(M, "III-1") - X(M, "III-2")) <= 150 + 30);
  const between = M.people.filter(p => p.gen === 2 && p.x > Math.min(X(M, "III-1"), X(M, "III-2")) && p.x < Math.max(X(M, "III-1"), X(M, "III-2")));
  assert.strictEqual(between.length, 0);
});

t("generations come from the Roman numeral or gen=", () => {
  const M = model("A m gen=3\nIV-2 f\nI-1 m");
  assert.deepStrictEqual([M.by["A"].gen, M.by["IV-2"].gen, M.by["I-1"].gen], [2, 3, 0]);
});

t("removing a person cleans unions, children and twin lines", () => {
  const s = F.removePerson("I-1 m\nI-2 f\nII-1 m\nII-2 f\nI-1 + I-2 > II-1, II-2\nII-1 ~ II-2", "II-2");
  assert.ok(!/II-2/.test(s)); assert.ok(/I-1 \+ I-2 > II-1$/m.test(s));
  assert.ok(!/\bI-1\b/.test(F.removePerson(s, "I-1")));
});

t("next id and rewrites", () => {
  assert.strictEqual(F.nextId("I-1 m\nII-1 f\nII-2 m"), "II-3");
  assert.ok(F.rewritePerson("I-1 m | A", "I-1", { name: "B" }).startsWith("I-1 m | B"));
});

t("the key lists only what is drawn", () => {
  const u = F.used(F.parse("I-1 m deceased\nI-2 f adopted-out\nI-1 = I-2\nI-1 ~~ I-2"));
  assert.strictEqual(u.consang, 1); assert.strictEqual(u.twinI, 1); assert.strictEqual(u.adoptedOut, 1); assert.strictEqual(u.deceased, 1); assert.strictEqual(u.divorced, 0); assert.strictEqual(u.married, 0);
});

console.log(pass + " passed");
