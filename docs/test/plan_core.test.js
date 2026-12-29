// node docs/test/plan_core.test.js index.html — Lịch 800 giữa hai mốc <PLAN-CORE>
const fs = require("fs"), assert = require("assert");
const html = fs.readFileSync(process.argv[2] || "index.html", "utf8");
const m = html.match(/\/\/ <PLAN-CORE>([\s\S]*?)\/\/ <\/PLAN-CORE>/), tm = html.match(/function tMerge\(a, b\) \{[\s\S]*?\n    \}/);
assert(m && tm, "PLAN-CORE / tMerge not found");
const { planDay, planNorm, tMerge, PLAN_FROM, PLAN_EXAM } = new Function("const clone = (o) => JSON.parse(JSON.stringify(o));\n//" + m[1] + "\n" + tm[0] + "\nreturn { planDay, planNorm, tMerge, PLAN_FROM, PLAN_EXAM };")();
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };
const days = []; for (let d = Date.parse(PLAN_FROM); d <= Date.parse(PLAN_EXAM); d += 864e5) days.push(new Date(d).toISOString().slice(0, 10));
const mins = (d) => planDay(d).tasks.reduce((s, x) => s + x.min, 0), keys = (d) => planDay(d).tasks.map((x) => x.k);

t("61 ngày, ngày nào cũng có việc, khoá trong ngày không trùng", () => {
  assert.strictEqual(days.length, 61);
  for (const d of days) { const k = keys(d); assert.ok(k.length, d); assert.strictEqual(new Set(k).size, k.length, d); for (const x of planDay(d).tasks) assert.ok(x.vi && x.en, d); }
});
t("ngoài lịch thì không có việc", () => { assert.strictEqual(planDay("2026-12-28"), null); assert.strictEqual(planDay("2027-02-28"), null); });
t("26 chặng, mỗi chặng một lần, đúng thứ tự", () => assert.deepStrictEqual(days.flatMap((d) => planDay(d).tasks.filter((x) => x.k === "stage").map((x) => Number(x.vi.match(/\d+/)[0]))), Array.from({ length: 26 }, (_, i) => i + 1)));
t("ngày học thường đúng 120 phút; tuần Tết không quá 50 phút", () => {
  for (const d of days) if (keys(d).includes("part")) assert.strictEqual(mins(d), 120, d);
  for (const d of days.filter((x) => x >= "2027-02-01" && x <= "2027-02-07")) { assert.ok(mins(d) <= 50, d); assert.ok(!keys(d).includes("mock"), d); }
});
t("thi thử đúng ngày, hôm sau chữa đề", () => {
  const mock = days.filter((d) => keys(d).includes("mock"));
  assert.deepStrictEqual(mock, ["2027-01-02", "2027-01-09", "2027-01-16", "2027-01-23", "2027-01-30", "2027-02-13", "2027-02-17", "2027-02-20", "2027-02-23"]);
  for (const d of mock) assert.ok(keys(days[days.indexOf(d) + 1]).includes("fix"), d);
});
t("ngày thi: còn 0 ngày; hôm trước không học nặng", () => { assert.deepStrictEqual(keys(PLAN_EXAM), ["exam"]); assert.strictEqual(planDay(PLAN_EXAM).left, 0); assert.ok(mins("2027-02-26") <= 15); });
t("link ngoài đều là https, còn lại là màn có thật", () => { for (const d of days) for (const x of planDay(d).tasks) assert.ok(/^https:\/\//.test(x.go) || ["", "study", "road", "talk"].includes(x.go), x.go); });
t("dữ liệu hỏng hoặc thiếu", () => {
  for (const v of [undefined, null, 5, [], "x"]) assert.deepStrictEqual(planNorm(v), {});
  assert.deepStrictEqual(planNorm({ on: { v: true, t: "1" }, "2026-12-30.rev": { v: 1 }, "<b>": { v: 1 }, "2026-12-31.rev": 1 }), { on: { v: 1, t: "1" }, "2026-12-30.rev": { v: 1, t: "" } });
});
t("gộp hai máy: việc riêng mỗi máy đều giữ, bỏ tích sau thì thắng", () => {
  const a = { on: { v: 1, t: "1" }, "2026-12-30.rev": { v: 1, t: "1" }, "2026-12-30.ear": { v: 1, t: "1" } }, b = { "2026-12-30.rev": { v: 0, t: "2" }, "2026-12-30.part": { v: 1, t: "1" } };
  for (const r of [tMerge(a, b), tMerge(b, a)]) assert.deepStrictEqual([r["2026-12-30.rev"].v, r["2026-12-30.ear"].v, r["2026-12-30.part"].v, r.on.v], [0, 1, 1, 1]);
});
console.log(n + " tests passed");
