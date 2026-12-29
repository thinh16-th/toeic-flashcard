// node docs/test/prac_core.test.js index.html — luật Luyện đề giữa hai mốc <PRAC-CORE>
const fs = require("fs"), assert = require("assert");
const m = fs.readFileSync(process.argv[2] || "index.html", "utf8").match(/\/\/ <PRAC-CORE>([\s\S]*?)\/\/ <\/PRAC-CORE>/);
assert(m, "PRAC-CORE block not found");
const { pracNorm, pracRec, pracMerge, pracPick, pracStats, pracPickSets, dictDiff, roadMark, roadMid, roadStage } = new Function("//" + m[1] + "\nreturn { pracNorm, pracRec, pracMerge, pracPick, pracStats, pracPickSets, dictDiff, roadMark, roadMid, roadStage };")();
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };
const run = (seq) => seq.reduce((c, ok, i) => pracRec(c, ok, "2026-12-29T10:00:0" + i), null);
const items = [1, 2, 3, 4].map((i) => ({ id: "p5-00" + i, tag: i < 3 ? "form" : "verb" }));

t("đúng ngay thì không vào sổ lỗi", () => assert.deepStrictEqual(run([true]), { n: 1, k: 1, w: 0, s: 0, t: "2026-12-29T10:00:00" }));
t("sai thì vào sổ, đúng 1 lần vẫn còn", () => { assert.strictEqual(run([false]).w, 1); const c = run([false, true]); assert.deepStrictEqual([c.w, c.s], [1, 1]); });
t("đúng 2 lần liên tiếp thì ra sổ", () => { const c = run([false, true, true]); assert.deepStrictEqual([c.w, c.s, c.n, c.k], [0, 0, 3, 2]); });
t("đúng rồi sai lại thì đếm từ đầu", () => { const c = run([false, true, false, true]); assert.deepStrictEqual([c.w, c.s], [1, 1]); });
t("pracRec không sửa bản cũ", () => { const a = run([false]); pracRec(a, true, "z"); assert.strictEqual(a.n, 1); });
t("dữ liệu hỏng hoặc thiếu", () => {
  for (const v of [undefined, null, 5, [], "x", { q: 1, runs: {} }]) assert.deepStrictEqual(pracNorm(v), { q: {}, runs: [], road: {} });
  assert.deepStrictEqual(pracNorm({ q: { bad: { n: 1 }, "p5-001": { n: 2, k: 9, w: true } } }).q, { "p5-001": { n: 2, k: 2, w: 1, s: 0, t: "" } });
});
t("gộp: câu mới hơn thắng, câu riêng mỗi máy đều giữ, đổi chiều không đổi kết quả", () => {
  const a = { q: { "p5-001": { n: 1, k: 0, w: 1, s: 0, t: "1" }, "p5-002": { n: 1, k: 1, w: 0, s: 0, t: "1" } }, runs: [{ t: "1", part: 5, mode: "step", n: 10, k: 7, sec: 9 }] };
  const b = { q: { "p5-001": { n: 3, k: 2, w: 0, s: 0, t: "2" } }, runs: [{ t: "2", part: 2, mode: "timed", n: 10, k: 8, sec: 9 }, a.runs[0]] };
  const r = pracMerge(a, b); assert.strictEqual(r.q["p5-001"].w, 0); assert.ok(r.q["p5-002"]); assert.strictEqual(r.runs.length, 2);
  assert.deepStrictEqual(pracMerge(b, a).runs, r.runs); assert.deepStrictEqual(pracMerge(b, a).q["p5-001"], r.q["p5-001"]);
  assert.deepStrictEqual(pracMerge(undefined, a).q, pracNorm(a).q);
});
t("giữ 20 lượt mới nhất", () => { const runs = Array.from({ length: 30 }, (_, i) => ({ t: String(100 + i), part: 5 })); const r = pracNorm({ runs }).runs; assert.deepStrictEqual([r.length, r[19].t], [20, "129"]); });
t("chọn câu: chưa làm trước, rồi câu làm lâu nhất", () => {
  const q = { "p5-001": { n: 1, k: 1, w: 0, t: "3" }, "p5-002": { n: 1, k: 1, w: 0, t: "1" }, "p5-003": { n: 1, k: 1, w: 0, t: "2" } };
  assert.deepStrictEqual(pracPick(items, q, 2).map((i) => i.id).sort(), ["p5-002", "p5-004"]);
});
t("lọc theo dạng và sổ lỗi", () => {
  const q = { "p5-002": { n: 1, k: 0, w: 1, t: "1" } };
  assert.strictEqual(pracPick(items, q, 9, { tag: "verb" }).length, 2); assert.deepStrictEqual(pracPick(items, q, 9, { wrong: true }).map((i) => i.id), ["p5-002"]);
});
t("thống kê", () => assert.deepStrictEqual(pracStats(items, { "p5-001": { n: 4, k: 3, w: 1 } }), { total: 4, done: 1, n: 4, k: 3, w: 1 }));
t("120 câu: đáp án nằm trong danh sách, mã không trùng", () => {
  for (const [p, o] of [[5, 4], [2, 3]]) { const d = JSON.parse(fs.readFileSync(`assets/practice/part${p}.json`, "utf8")); assert.strictEqual(new Set(d.map((x) => x.id)).size, 60); for (const x of d) assert.ok(x.o.length === o && x.x.length === o && x.o[x.a], x.id); }
});
t("tiến độ v1.29 (chưa có road) vẫn đọc và gộp được", () => {
  const old = { q: { "p5-001": { n: 1, k: 1, w: 0, s: 0, t: "1" } }, runs: [] }, neu = { q: { "g01-02": { n: 1, k: 0, w: 1, s: 0, t: "1" } }, runs: [], road: { g01: { s: 83, t: "2" } } };
  for (const r of [pracMerge(old, neu), pracMerge(neu, old)]) { assert.strictEqual(r.road.g01.s, 83); assert.deepStrictEqual(Object.keys(r.q).sort(), ["g01-02", "p5-001"]); }
});
t("road: giữ điểm cao nhất, bỏ khoá lạ", () => {
  const r = roadMark(roadMark(roadMark({}, "s01t", 60, "1"), "s01t", 90, "2"), "s01t", 70, "3"); assert.deepStrictEqual(r.s01t, { s: 90, t: "2" });
  assert.deepStrictEqual(pracNorm({ road: { x: { s: 1 }, s1t: { s: 1 }, s02m: { s: 999 }, g03: null } }).road, { s02m: { s: 100, t: "" } });
});
t("26 chặng: đủ 12 bài ngữ pháp mỗi bài một lần, 14 lượt luyện chia cho 6 Part, khoá không trùng", () => {
  const m = Array.from({ length: 26 }, (_, i) => roadMid(i + 1));
  assert.deepStrictEqual(m.filter((x) => x.g).map((x) => x.g), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepStrictEqual([...[5, 2, 3, 6, 4, 7].map((p) => m.filter((x) => x.part === p).length), new Set(m.map((x) => x.key)).size], [3, 3, 2, 2, 2, 2, 26]);
});
t("chặng xong khi đủ 3 việc; ngữ pháp và kiểm tra cần 80%", () => {
  const all = () => true, st = (n, road, has = all) => roadStage(n, ["a", "b"], has, road);
  assert.strictEqual(st(1, { g01: { s: 83 }, s01t: { s: 80 } }).done, true);
  assert.strictEqual(st(1, { g01: { s: 67 }, s01t: { s: 80 } }).done, false);
  assert.strictEqual(st(2, { s02m: { s: 10 }, s02t: { s: 80 } }).done, true);
  const r = st(1, {}, (id) => id === "a"); assert.deepStrictEqual([r.learned, r.w, r.n], [1, false, 0]);
});
t("chọn bài đọc: đủ số câu, bài chưa làm trước, giữ thứ tự câu", () => {
  const mk = (s, tags) => ({ title: "b" + s, items: tags.map((tag, i) => ({ id: `p6-0${s}${i + 1}`, tag })) }), sets = [mk(1, ["form", "sent"]), mk(2, ["verb", "sent"]), mk(3, ["form", "verb"])];
  const q = { "p6-011": { n: 1, w: 1, t: "5" }, "p6-012": { n: 1, w: 0, t: "5" }, "p6-021": { n: 1, w: 0, t: "2" }, "p6-022": { n: 1, w: 0, t: "2" } };
  const r = pracPickSets(sets, q, 3); assert.deepStrictEqual(r.map((x) => x.set.title), ["b3", "b2"]); assert.deepStrictEqual(r[0].items.map((i) => i.id), ["p6-031", "p6-032"]);
  assert.deepStrictEqual(pracPickSets(sets, q, 9, { wrong: true }).map((x) => x.items.map((i) => i.id)), [["p6-011"]]);
  assert.strictEqual(pracPickSets(sets, q, 9, { tag: "sent" }).length, 2); assert.deepStrictEqual(pracPickSets(sets, {}, 9, { wrong: true }), []);
});
t("Part 3, 4, 6, 7: mã câu hợp lệ với sổ tiến độ, không trùng", () => {
  for (const [p, sets, n] of [[3, 26, 78], [4, 20, 60], [6, 8, 32], [7, 32, 108]]) {
    const d = JSON.parse(fs.readFileSync(`assets/practice/part${p}.json`, "utf8")), it = d.flatMap((s) => s.items); assert.deepStrictEqual([d.length, it.length], [sets, n]);
    const q = {}; for (const x of it) { q[x.id] = { n: 1, k: 1 }; assert.ok(x.o.length === 4 && x.x.length === 4 && x.o[x.a], x.id); } assert.strictEqual(Object.keys(pracNorm({ q }).q).length, n);
  }
});
t("lọc nhiều dạng cùng lúc", () => {
  assert.strictEqual(pracPick(items, {}, 9, { tag: ["form", "verb"] }).length, 4); assert.strictEqual(pracPick(items, {}, 9, { tag: ["verb"] }).length, 2); assert.strictEqual(pracPick(items, {}, 9, { tag: [] }).length, 4);
});
t("chính tả: bỏ qua hoa thường, dấu câu, dấu nháy; nhận số", () => {
  const f = (a, b) => { const r = dictDiff(a, b); return [r.k, r.n, r.extra.length]; };
  assert.deepStrictEqual(f("Ninety-six percent, that's great!", "96 percent thats GREAT"), [5, 5, 0]); assert.deepStrictEqual(f("Send an e-mail.", "send an email"), [3, 3, 0]);
  assert.deepStrictEqual(f("I'd replace it now.", ""), [0, 4, 0]);
  const r = dictDiff("Please close the door.", "please closed door now"); assert.deepStrictEqual(r.words.map((w) => w.ok), [true, false, false, true]); assert.deepStrictEqual(r.extra, ["closed", "now"]);
});
t("tiến độ nghe nói và số đề được giữ", () => {
  const r = pracNorm({ road: { "d3-01": { s: 90, t: "1" }, "h2-12": { s: 50, t: "1" }, "x3-01": { s: 1 } }, runs: [{ t: "1", part: 0, f: 2, n: 200, k: 9 }] });
  assert.deepStrictEqual([Object.keys(r.road).sort(), r.runs[0].f], [["d3-01", "h2-12"], 2]);
});
t("Đề 1, Đề 2: đủ 200 câu đúng tỷ lệ, không trùng, mã có thật", () => {
  const T = JSON.parse(fs.readFileSync("assets/practice/tests.json", "utf8")), all = new Set();
  for (const p of [1, 2, 3, 4, 5, 6, 7]) for (const x of JSON.parse(fs.readFileSync(`assets/practice/part${p}.json`, "utf8"))) for (const i of x.items || [x]) all.add(i.id);
  for (const f of T) { assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 7].map((p) => f[p].length), [6, 25, 39, 30, 30, 16, 54]); for (const i of Object.values(f).flat()) assert.ok(all.has(i), i); }
  assert.strictEqual(new Set(T.flatMap((f) => Object.values(f).flat())).size, 400);
});
t("mọi câu nghe đều có mp3 đúng giọng", () => {
  const key = (t) => { let h = 0x811c9dc5; for (const b of Buffer.from(t.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase())) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
  const have = new Set(JSON.parse(fs.readFileSync("assets/tts/manifest.json", "utf8")).clips), rd = (p) => JSON.parse(fs.readFileSync(`assets/practice/part${p}.json`, "utf8")), miss = [];
  for (const t of ["A", "B", "C", "D", ...[1, 2].flatMap((p) => rd(p).flatMap((x) => [x.q, ...x.o]))]) if (t && !have.has(key(t))) miss.push(t);
  for (const [, v, t] of [3, 4].flatMap((p) => rd(p).flatMap((s) => s.lines))) if (!have.has(key(v === "en-US-AvaNeural" ? t : v + "|" + t))) miss.push(v + "|" + t);
  assert.deepStrictEqual(miss, []);
});
t("index.html không có id trùng nhau", () => {
  const html = fs.readFileSync(process.argv[2] || "index.html", "utf8").replace(/<script[\s\S]*?<\/script>/g, ""), seen = new Set(), dup = [];
  for (const [, id] of html.matchAll(/\sid="([^"]+)"/g)) { if (seen.has(id)) dup.push(id); seen.add(id); }
  assert.deepStrictEqual(dup, []);
});
console.log(n + " tests passed");
