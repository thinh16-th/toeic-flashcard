// node docs/test/ses_core.test.js index.html — chọn phiên học (khối SES-CORE)
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync(process.argv[2] || "index.html", "utf8"), m = /\/\/ <SES-CORE>[\s\S]*?\/\/ <\/SES-CORE>/.exec(src); assert(m, "không thấy SES-CORE");
const { sesNorm, sesMode, sesQueue } = new Function(m[0] + "\n; return { sesNorm, sesMode, sesQueue };")();
let n = 0; const t = (name, f) => { f(); n++; console.log("ok   " + name); };
t("settings cũ chuyển sang lựa chọn mới, giữ mã chấm", () => {
  assert.equal(sesMode(sesNorm({ mode: "card" })), "card"); assert.equal(sesMode(sesNorm({ mode: "reverse" })), "reverse"); assert.equal(sesMode(sesNorm({ mode: "quiz" })), "quiz");
  assert.equal(sesNorm({ mode: "reverse" }).front, "meaning"); assert.equal(sesNorm({ mode: "quiz", qType: "syn" }).quiz, "syn"); assert.equal(sesMode(sesNorm({})), "card");
});
t("lựa chọn mới → mã chế độ", () => {
  const M = (o) => sesMode(sesNorm({ ses: o }));
  assert.deepEqual([M({ kind: "card", front: "audio" }), M({ kind: "card", free: 1 }), M({ kind: "quiz", quiz: "p7" }), M({ kind: "type", type: "look" }), M({ kind: "type", type: "hear" }), M({ kind: "pig" })], ["card", "listen", "p7", "look", "dictation", "pig"]);
});
t("giá trị lạ về mặc định, số thẻ mặc định 20", () => { const s = sesNorm({ ses: { kind: "x", size: 99, front: 1 } }); assert.deepEqual([s.kind, s.size, s.front, s.deck], ["card", 20, "word", "hf"]); assert.equal(sesNorm({ ses: { size: 0 } }).size, 0); });
t("phiên cắt theo số đã chọn, đến hạn lâu nhất trước", () => {
  const due = Array.from({ length: 123 }, (_, i) => ({ id: "d" + i, due: "2026-12-" + String(1 + ((i * 7) % 30)).padStart(2, "0"), box: 1 })), q = sesQueue(due, [{ id: "n" }], [], 20);
  assert.equal(q.length, 20); const by = Object.fromEntries(due.map((c) => [c.id, c.due])), left = due.filter((c) => !q.includes(c.id)); assert(q.every((x) => left.every((c) => by[x] <= c.due)));
  assert.equal(sesQueue(due, [{ id: "n" }], [], 0).length, 124); assert.deepEqual(sesQueue([], [{ id: "n" }], [{ id: "r" }], 10), ["n", "r"]);
});
console.log(`${n}/${n} đạt`);
