// node docs/test/plan_core.test.js index.html — lộ trình tới ngày thi (khối PLAN-CORE)
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync(process.argv[2] || "index.html", "utf8"), m = /\/\/ <PLAN-CORE>[\s\S]*?\/\/ <\/PLAN-CORE>/.exec(src); assert(m, "không thấy PLAN-CORE");
const C = new Function(m[0] + "\n; return { planBuild, planItem, planNorm, planState, planTaskDone, planTally, planWeak, planGoal, planSats, TOO_SEC, planScores, planAdvice, planShare, planGap, planAdd, planWd, planEst, PLAN_TET, PA_URL, PLAN_PAIRS };")();
let n = 0; const t = (name, f) => { f(); n++; console.log("ok   " + name); };
const ev0 = { rev: 0, left: 50, runs: [], units: {}, wrong: 0, book: 3 }, D0 = "2026-12-30", B = C.planBuild({}, D0), ids = (d, b = B) => b.days[d].tasks.flatMap((x) => x.items.map((i) => i.id));
const week = (b) => Object.values(b.days).filter((d) => d.kind === "week" || d.kind === "mock");
t("đủ mọi ngày tới ngày thi, 1–4 việc mỗi ngày, việc nào cũng có bài", () => {
  assert.equal(Object.keys(B.days).length, 60); for (const d of Object.values(B.days)) { assert(d.tasks.length >= 1 && d.tasks.length <= 4, d.date + " " + d.tasks.length); for (const x of d.tasks) assert(x.items.length && x.items.every(Boolean), d.date + " " + x.id); }
});
t("bài một lần không bị xếp hai lần", () => { const a = Object.keys(B.days).flatMap((d) => ids(d)).filter((x) => !x.includes("@")); assert.equal(a.length, new Set(a).size); });
t("mỗi bài trả lời được: mở ở đâu, bao nhiêu câu hoặc cách xong", () => {
  for (const d of Object.values(B.days)) for (const x of d.tasks) for (const i of x.items) { assert(i.vi && i.en, i.id); if (i.app === "web" || i.app === "pa") assert(/^https:\/\//.test(i.go), i.id); assert(i.parts || i.q || i.auto || i.app === "hand", i.id); assert(!/[A-Z]:\\|OneDrive/.test(JSON.stringify(i))); assert(!/undefined|NaN/.test(JSON.stringify(i)), i.id); }
});
t("khung giờ thật: tối thứ 2 và thứ 6 không có việc tối, thứ 3 và 5 có cặp đôi 17:30", () => {
  for (const d of Object.values(B.days)) { const wd = C.planWd(d.date), at = d.tasks.map((x) => x.at); if (wd === 0 || wd === 4) assert(!at.some((x) => x > "12:00" && x.length === 5), d.date); if (d.kind === "week" && (wd === 1 || wd === 3)) assert(at.includes("17:30") && at.includes("18:15"), d.date); if (d.kind === "mock") assert.equal(wd, 5); }
});
t("thanh mốc luôn theo thứ tự ngày", () => { for (let i = 0; i < 60; i++) { const l = C.planBuild({}, C.planAdd(D0, i)).miles.map((x) => x.d); assert.deepEqual(l, l.slice().sort()); } });
t("Tết nhẹ, mốc: thứ 7 mock, quyết định, tổng duyệt thi", () => {
  for (let i = 0; i < 7; i++) assert.equal(B.days[C.planAdd(C.PLAN_TET[0], i)].tasks.length, 2);
  assert.deepEqual(B.miles.map((x) => x.k), ["mock", "go", "final", "exam"]); assert.equal(B.decide, "2027-01-31"); assert.equal(B.final, "2027-02-20");  assert(ids("2027-02-27").includes("exam@2027-02-27"));
  
});
t("không xếp một đề hai lần: đề thứ 7 không trùng đề học trong tuần, mỗi phần của một đề chỉ một lần", () => {
  for (const exam of ["2027-02-27", "2027-06-26", "2027-10-30"]) { const b = C.planBuild({ exam: { v: exam, t: "1" } }, D0), all = Object.keys(b.days).flatMap((d) => ids(d, b)).filter((x) => x[0] === "y"), t = (x) => /^y(\d+-\d+)/.exec(x)[1], full = all.filter((x) => x.endsWith("-all")).map(t), part = all.filter((x) => !x.endsWith("-all")); assert.equal(new Set(all).size, all.length); assert.equal(new Set(full).size, full.length); assert(!part.some((x) => full.includes(t(x))), exam); }
});
t("dời thi xa thì thứ Bảy nào cũng có bài đo", () => { for (const v of ["2027-04-24", "2027-06-26"]) { const b = C.planBuild({ exam: { v, t: "1" } }, D0); for (const d of Object.values(b.days)) if (d.kind === "mock") assert(d.tasks[0].id.endsWith("-all"), v + " " + d.date); } });
t("không dùng kệ 2023 (trùng sách ETS 2023); 2026 chỉ ở 3 mốc đo cuối", () => {
  const all = Object.keys(B.days).map((d) => [d, ids(d)]); assert(!all.some(([, l]) => l.some((x) => /2023/.test(x)))); assert.deepEqual(all.filter(([, l]) => l.some((x) => x.startsWith("y2026"))).map(([d]) => d), ["2027-01-30", "2027-02-13", "2027-02-20"]);
});
t("đủ 3 web mỗi tuần học; chính tả chỉ dùng đề đã làm Part đó", () => {
  const seen = new Set(); for (const d of Object.values(B.days)) for (const x of ids(d.date)) { const m = /^k(\d+-\d+)-(\d)$/.exec(x); if (m) assert(seen.has(`y${m[1]}-p${m[2]}`), x); seen.add(x); }
  for (let m = "2027-01-04"; m < "2027-02-20"; m = C.planAdd(m, 7)) { if (m === "2027-02-01") continue; const it = Array.from({ length: 7 }, (_, i) => B.days[C.planAdd(m, i)].tasks.flatMap((x) => x.items)).flat(); for (const a of ["fc", "pa", "web"]) assert(it.filter((i) => i.app === a).length >= 3, m + a); assert(it.filter((i) => i.app === "web").every((i) => i.go.startsWith("https://tooich.com/"))); }
});
t("bài đã làm trước hôm nay bị bỏ qua, làm hôm nay vẫn hiện ở hôm nay", () => {
  const P = { "r:y2025-1-p7a": { d: "2026-12-20", b: "h", t: "1" } }, b = C.planBuild(P, D0); assert(ids(D0).includes("y2025-1-p7a")); assert(!ids(D0, b).includes("y2025-1-p7a") && ids(D0, b).includes("y2025-2-p7a"));
  assert.deepEqual(ids(D0, C.planBuild({ "r:y2025-1-p7a": { d: D0, b: "s", k: 20, n: 29, t: "1" } }, D0)), ids(D0));
  const c = C.planBuild({ "r:y2025-1-all": { d: "2026-12-20", b: "h", t: "1" }, "r:y2024-1-all": { d: "2026-12-20", b: "h", t: "1" } }, D0), all = Object.keys(c.days).flatMap((d) => ids(d, c)); assert(!all.some((x) => /^y2025-1-|^y2024-1-/.test(x)) && all.includes("y2024-2-all"));
});
t("bài bỏ lỡ tự sang buổi sau cùng loại", () => { assert(ids("2027-01-06", C.planBuild({}, "2027-01-06")).includes("y2025-1-p7a")); });
t("đổi ngày thi thì lịch tự chia lại", () => { for (const v of ["2027-01-30", "2027-03-31", "2027-04-10", "2027-01-02", D0]) { const b = C.planBuild({ exam: { v, t: "1" } }, D0); assert.equal(b.exam, v); assert.equal(Object.keys(b.days).pop(), v); assert(ids(v, b)[0].startsWith("exam")); for (const d of Object.values(b.days)) for (const x of d.tasks) assert(x.items.every(Boolean)); } assert.deepEqual(C.planBuild({}, "2027-03-01").days, {}); });
t("tự tích: số thẻ, lượt Part, bài Phát âm; nhập điểm và tích tay ghi khác nhau", () => {
  const S = (id, e, P = {}) => C.planState(C.planItem(id), P, Object.assign({}, ev0, e));
  assert.equal(S("rev@" + D0, { rev: 12 }).done, false); assert.equal(S("rev@" + D0, { rev: 12 }).have, 12); assert.equal(S("rev@" + D0, { rev: 20 }).done, true); assert.equal(S("rev@" + D0, { rev: 3, left: 0 }).done, true);
  assert.equal(S("a5@" + D0, { runs: [{ part: 5, n: 10, k: 7 }] }).done, false); const a = S("a5@" + D0, { runs: [{ part: 5, n: 10, k: 7 }, { part: 5, n: 10, k: 8 }, { part: 2, n: 10, k: 1 }] }); assert(a.done && a.by === "a" && a.k === 15 && a.n === 20);
  assert.equal(S("u-U11L1", { units: { "lesson:U11L1": { n: 8, pct: 50 } } }).done, false); assert.equal(S("u-U11L1", { units: { "lesson:U11L1": { n: 8, pct: 80 } } }).done, true);
  assert.equal(S("y2025-1-p3", {}, { "r:y2025-1-p3": { d: D0, b: "s", k: 9, n: 39 } }).by, "s"); assert.equal(S("y2025-1-p3", {}, { "r:y2025-1-p3": { d: D0, b: "h" } }).by, "h"); assert.equal(S("y2025-1-p3", {}, { "r:y2025-1-p3": { x: 1 } }).done, false);
});
t("số câu đúng chỉ tính trên đề Tooich, Part yếu nhất", () => {
  const P = { "r:y2025-1-p3": { d: D0, b: "s", k: 15, n: 39, p: { 3: [15, 39] } }, "r:y2025-1-p5": { d: D0, b: "s", k: 26, n: 30, p: { 5: [26, 30] } }, "r:y2025-2-p3": { d: "2026-12-01", b: "s", k: 39, n: 39, p: { 3: [39, 39] } }, "r:g2019-1-7": { d: D0, b: "s", k: 1, n: 12, p: { 7: [1, 12] } }, "r:y2025-1-p7a": { d: D0, b: "s", k: 15, n: 29, p: { 7: [15, 29] } } };
  const y = C.planTally(P, "2026-12-28", "2027-01-03"); assert.deepEqual(y, { 3: { k: 15, n: 39 }, 5: { k: 26, n: 30 }, 7: { k: 15, n: 29 } }); assert.deepEqual(C.planWeak(y), { L: 3, R: 7, p: 3 }); assert.deepEqual(C.planWeak({}), {});
});
const full = (d, p) => ({ d, b: "s", p: Object.fromEntries([6, 25, 39, 30, 30, 16, 54].map((n, i) => [i + 1, [p[i], n]])), t: "1" });
t("mục tiêu đề thứ 7: đi đều từ lần trước tới chỉ tiêu, không tụt", () => {
  assert.equal(C.planGoal({}, 6)[3].goal, 31); const P = { "r:y2024-1-all": full("2027-01-02", [6, 15, 22, 18, 18, 11, 35]) }, g = C.planGoal(P, 3); assert.deepEqual([g[1].goal, g[3].last, g[3].goal, g[5].goal], [6, 22, 25, 21]); assert.equal(C.planGoal(P, 1)[3].goal, 31);
});
t("điểm ước lượng và lời khuyên ở mốc quyết định", () => {
  assert.equal(C.planEst("L", 60), 300); assert.equal(C.planEst("R", 68), 340); assert(C.planEst("L", 80) + C.planEst("R", 80) >= 785 && C.planEst("L", 80) + C.planEst("R", 80) <= 810);
  const s = C.planScores({ "mk:2026-12-26": { L: 340, R: 350, t: "1" }, "r:y2024-1-all": full("2027-01-02", [5, 18, 27, 22, 22, 12, 39]) }, []); assert.deepEqual(s.map((x) => x.t), [690, 720]);
  assert.equal(C.planAdvice(s), "mid"); assert.equal(C.planAdvice([]), ""); assert.equal(C.planAdvice([{ t: 780 }, { t: 770 }]), "up"); assert.equal(C.planAdvice([{ t: 640 }]), "low");
});
t("planNorm giữ dữ liệu 1.34 và dữ liệu mới, bỏ rác, chạy lại không đổi", () => {
  const P = { on: { v: 1, t: "1" }, "2026-12-30.rev": { v: 1, t: "2" }, exam: { v: "2027-02-27", t: "3" }, "r:rev@2026-12-30": { d: D0, b: "a", t: "4" }, "r:e1-1+x": { d: D0 }, "s:2026-12-30|e1-1+e2-1": { v: 3, t: "5" }, "mk:2026-12-26": { L: 340, R: 999, t: "6" }, bad: 1, "r:e3-1": { d: D0, b: "s", k: 20, n: 12, p: { 3: [20, 12], 9: [1, 1] }, t: "7" } }, o = C.planNorm(P);
  assert(o.on && o["2026-12-30.rev"].v === 1 && o.exam && o["s:2026-12-30|e1-1+e2-1"].v === 3 && !o.bad && !o["r:e1-1+x"]); assert.equal(o["mk:2026-12-26"].R, 495); assert.deepEqual(o["r:e3-1"].p, { 3: [12, 12] }); assert.deepEqual(C.planNorm(o), o); assert.deepEqual(C.planNorm(null), {});
});
t("shared:plan: hôm nay tới 7 ngày sau, giữ hôm qua, đúng tên trường", () => {
  const y = "2026-12-29", s = C.planShare(B, {}, D0, () => ev0, { days: { [y]: [{ id: "x" }], "2026-12-01": [] } }); assert.equal(Object.keys(s.days).length, 9); assert.equal(s.days[y][0].id, "x"); assert.equal(s.v, 1); assert.equal(s.exam, "2027-02-27");
  for (const l of Object.values(s.days).slice(1)) for (const x of l) { assert(["pa", "fc", "web"].includes(x.app)); assert(x.need.unit && x.need.n >= 1); assert(x.done === 0 || x.done === 1); if (x.app === "pa") assert(/^#(lesson=U\d+L\d|go=(study|confuse|mistakes|shadow))$/.test(x.go), x.go); }
});
console.log(`${n}/${n} đạt`);
