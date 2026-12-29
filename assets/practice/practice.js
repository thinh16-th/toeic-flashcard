// Luyện đề (v1.29) — giao diện Part 5 + Part 2. Tiến độ, giọng đọc, hũ đi qua window.FC (index.html).
// Luật chấm và sổ lỗi: khối PRAC-CORE trong index.html. Thiết kế: docs/SPEC-v1.29-luyen-de.md
(() => {
  "use strict";
  const FC = window.FC, L = FC.L, esc = FC.esc, $ = (id) => document.getElementById(id), body = $("pr-body");
  const PARTS = {
    5: { sec: 20, name: L("Hoàn thành câu", "Incomplete sentences") },
    2: { sec: 25, name: L("Hỏi – đáp", "Question – response") },
  };
  const TAGS = {
    form: L("Từ loại", "Word forms"), verb: L("Động từ", "Verbs"), prep: L("Giới từ", "Prepositions"), conj: L("Liên từ", "Conjunctions"), pron: L("Đại từ", "Pronouns"), vocab: L("Từ vựng", "Vocabulary"),
    who: "Who · What · Which", when: "When · Where", why: "Why · How", yesno: L("Câu hỏi Yes/No", "Yes/No questions"), tag: L("Câu hỏi đuôi, phủ định", "Tag and negative questions"), state: L("Câu kể, lựa chọn, yêu cầu", "Statements, choices, requests"),
  };
  const COUNTS = [10, 20, 30], ABC = ["A", "B", "C", "D"];
  const bank = { 5: [], 2: [] }, opt = { mode: "step", n: 10 };
  let S = null;         // lượt đang làm: { part, mode, wrong, list, i, pick[], t0, end, done }
  let tick = 0, talk = 0, leaveAt = 0;

  async function load() {
    for (const p of [5, 2]) { const r = await fetch(`assets/practice/part${p}.json?v=${FC.ver}`); if (!r.ok) throw new Error("HTTP " + r.status); bank[p] = await r.json(); }
  }
  const pct = (k, n) => (n ? Math.round((100 * k) / n) : 0);
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  function head(title, sub) { $("pr-title").textContent = title; $("pr-sub").textContent = sub || ""; }
  function foot(label) { $("pr-foot").hidden = !label; $("pr-next").textContent = label || ""; }
  function top() { $("pr-scroll").scrollTop = 0; }
  function hush() { talk++; FC.stop(); body.querySelectorAll(".is-saying").forEach((b) => b.classList.remove("is-saying")); }

  // ---- Màn chọn bài
  function seg(name, items, cur, label) {
    return `<div class="seg" role="radiogroup" aria-label="${esc(label)}">${items.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === cur}" data-set="${name}" data-v="${v}">${esc(t)}</button>`).join("")}</div>`;
  }
  function home() {
    S = null; clearInterval(tick); hush(); $("pr-clock").hidden = true; $("pr-bar").hidden = true; foot("");
    head(L("Luyện đề", "TOEIC practice"));
    const q = FC.prac().q;
    const part = (p) => {
      const st = FC.stats(bank[p], q);
      const rows = Object.keys(TAGS).filter((t) => bank[p].some((i) => i.tag === t)).map((t) => {
        const s = FC.stats(bank[p].filter((i) => i.tag === t), q), v = pct(s.k, s.n);
        return `<button type="button" class="pr-row" data-go="${p}" data-tag="${t}"><span class="pr-row-t">${esc(TAGS[t])}</span><span class="pr-meter" aria-hidden="true"><i style="width:${v}%"></i></span><span class="pr-row-n" data-num>${s.n ? L(`${v}% đúng`, `${v}% right`) : L("Chưa làm", "Not started")}</span></button>`;
      }).join("");
      return `<section class="card" data-size="sm"><section class="space-y-3">
        <div class="flex flex-wrap items-center gap-3"><div class="min-w-0 flex-1"><h2 class="text-lg font-semibold">Part ${p}</h2><p class="text-muted-foreground text-sm">${esc(PARTS[p].name)} · <span data-num>${st.done}/${st.total}</span>${st.n ? ` · <span data-num>${pct(st.k, st.n)}%</span> ${L("đúng", "right")}` : ""}</p></div>
        <button type="button" class="btn" data-go="${p}">${L("Luyện", "Practice")} Part ${p}</button></div>
        ${st.w ? `<div class="pr-wrong"><span>${L(`Sổ lỗi sai: ${st.w} câu`, `Mistake book: ${st.w}`)}</span><button type="button" class="btn" data-variant="outline" data-size="sm" data-go="${p}" data-wrong="1">${L("Ôn lỗi sai", "Review mistakes")}</button></div>` : ""}
        <div>${rows}</div></section></section>`;
    };
    const runs = FC.prac().runs.slice(-5).reverse();
    body.innerHTML = `<div class="space-y-4"><div class="flex flex-wrap items-center gap-3">
      ${seg("mode", [["step", L("Từng câu", "Step by step")], ["timed", L("Bấm giờ", "Timed")]], opt.mode, L("Cách làm", "Mode"))}
      ${seg("n", COUNTS.map((n) => [n, L(`${n} câu`, `${n} questions`)]), opt.n, L("Số câu", "Number of questions"))}</div>
      ${part(5)}${part(2)}
      ${runs.length ? `<section class="card" data-size="sm"><section><h2 class="mb-2 text-lg font-semibold">${L("Gần đây", "Recent")}</h2>${runs.map((r) => `<p class="pr-run"><span>Part ${r.part} · ${r.mode === "timed" ? L("Bấm giờ", "Timed") : L("Từng câu", "Step by step")}</span><span data-num>${r.k}/${r.n} · ${mmss(r.sec)}</span></p>`).join("")}</section></section>` : ""}</div>`;
    top();
  }

  // ---- Làm bài
  function start(part, o) {
    const list = FC.pick(bank[part], FC.prac().q, opt.n, o);
    if (!list.length) { home(); return; }
    const mode = o.wrong ? "step" : opt.mode;   // ôn lỗi sai luôn xem lời giải ngay
    S = { part, mode, o, list, i: 0, pick: [], t0: Date.now(), end: 0, done: false };
    clearInterval(tick);
    if (mode === "timed") { S.end = Date.now() + list.length * PARTS[part].sec * 1000; clock(); tick = setInterval(clock, 500); }
    $("pr-clock").hidden = mode !== "timed"; $("pr-bar").hidden = false;
    question();
  }
  function clock() {
    if (!S || S.done || S.mode !== "timed") { clearInterval(tick); return; }
    const left = Math.max(0, Math.ceil((S.end - Date.now()) / 1000)); $("pr-clock").textContent = mmss(left);
    if (!left) finish();
  }
  function bar(v) { const b = $("pr-bar"); b.setAttribute("aria-valuenow", v); b.setAttribute("aria-label", L("Tiến độ bài làm", "Progress")); b.firstElementChild.style.width = v + "%"; }
  function question() {
    hush(); const it = S.list[S.i], p2 = S.part === 2, timed = S.mode === "timed";
    head(`Part ${S.part} · ${S.o.wrong ? L("Ôn lỗi sai", "Mistakes") : S.o.tag ? TAGS[S.o.tag] : PARTS[S.part].name}`, L(`Câu ${S.i + 1}/${S.list.length}`, `Question ${S.i + 1}/${S.list.length}`));
    bar(pct(S.i, S.list.length));
    body.innerHTML = `<div class="space-y-4">
      ${p2 ? `<div class="pr-listen"><p class="text-lg font-medium" id="pr-q">${L("Nghe câu hỏi, chọn câu trả lời", "Listen and choose the best response")}</p>${timed ? "" : `<button type="button" class="btn" data-variant="outline" id="pr-again">${L("Nghe lại", "Play again")}</button>`}</div>`
        : `<p class="pr-q" id="pr-q">${esc(it.q).replace("___", '<span class="pr-gap" aria-label="' + L("chỗ trống", "blank") + '"></span>')}</p>`}
      <div class="grid gap-2" id="pr-opts">${it.o.map((o, i) => `<button type="button" class="btn qz-opt w-full" data-variant="outline" data-opt="${i}"><kbd class="kbd me-2 shrink-0">${ABC[i]}</kbd><span>${p2 ? "" : esc(o)}</span></button>`).join("")}</div>
      <div id="pr-fb" aria-live="polite"></div></div>`;
    foot(timed ? (S.i === S.list.length - 1 ? L("Nộp bài", "Submit") : L("Câu tiếp", "Next")) : "");
    top(); if (p2) play(it);
  }
  /** Part 2: câu hỏi → nghỉ → "A" + lựa chọn… Thiếu mp3 của một câu thì cả lượt dùng giọng trình duyệt cho đồng nhất */
  async function play(it) {
    hush(); FC.muteHint(); const run = talk, live = () => run === talk && S;
    const engine = [it.q, ...it.o, ...ABC.slice(0, it.o.length)].every(FC.hasClip) ? "" : "voice";
    const say = (t) => new Promise((ok) => FC.say(t, engine, ok)), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    await wait(350); if (!live()) return;
    await say(it.q); if (!live()) return; await wait(700);
    for (let i = 0; i < it.o.length; i++) {
      if (!live()) return; const b = body.querySelector(`[data-opt="${i}"]`); if (b) b.classList.add("is-saying");
      await say(ABC[i]); if (!live()) return; await wait(120); if (!live()) return; await say(it.o[i]); if (!live()) return;
      if (b) b.classList.remove("is-saying"); await wait(450);
    }
  }
  function answer(i) {
    if (!S || S.done || !(i >= 0) || i >= S.list[S.i].o.length) return;
    if (S.mode === "timed") {
      S.pick[S.i] = i;
      body.querySelectorAll("[data-opt]").forEach((b, j) => { b.classList.toggle("is-picked", j === i); b.setAttribute("aria-pressed", j === i); });
      return;
    }
    if (S.pick[S.i] != null) return;
    const it = S.list[S.i], ok = i === it.a; S.pick[S.i] = i; hush();
    const was = FC.prac().q[it.id], inBook = !!(was && was.w);
    FC.record([{ id: it.id, ok }]);
    const now = FC.prac().q[it.id];
    body.querySelectorAll("[data-opt]").forEach((b, j) => { b.disabled = true; if (j === it.a) b.dataset.state = "correct"; else if (j === i) b.dataset.state = "wrong"; if (S.part === 2) b.lastElementChild.textContent = it.o[j]; });
    if (S.part === 2) $("pr-q").textContent = it.q;
    else { const g = body.querySelector(".pr-gap"); g.textContent = it.o[it.a]; g.classList.add("is-filled"); g.removeAttribute("aria-label"); }
    const book = !ok ? L("Đã vào sổ lỗi sai.", "Added to your mistake book.") : inBook ? (now.w ? L("Đúng thêm 1 lần nữa là ra khỏi sổ lỗi.", "One more correct answer clears it from your mistake book.") : L("Đã ra khỏi sổ lỗi sai.", "Cleared from your mistake book.")) : "";
    $("pr-fb").innerHTML = `<p class="${ok ? "gm-ok" : "gm-bad"} font-medium">${ok ? L("Đúng.", "Correct.") : L("Chưa đúng.", "Not quite.")} <span class="text-muted-foreground font-normal">${book}</span></p>` + explain(it, i);
    foot(S.i === S.list.length - 1 ? L("Xem kết quả", "See results") : L("Câu tiếp", "Next")); $("pr-next").focus({ preventScroll: true });
  }
  function explain(it, pick) {
    const order = [it.a, ...it.o.map((_, i) => i).filter((i) => i !== it.a)];
    const words = FC.words(it.q.replace("___", it.o[it.a]) + " " + (it.ov ? it.o[it.a] : "")).slice(0, 5);
    return `<p class="q-sub">${esc(it.vi)}</p><ul class="pr-why">${order.map((i) => `<li class="${i === it.a ? "is-right" : i === pick ? "is-wrong" : ""}"><b>${ABC[i]}. ${esc(it.o[i])}</b>${it.ov ? ` <span class="text-muted-foreground">(${esc(it.ov[i])})</span>` : ""}<br>${esc(it.x[i])}</li>`).join("")}</ul>`
      + (words.length ? `<div class="pr-words"><span class="q-sub">${L("Thêm vào hũ", "Add to jar")}</span>${words.map((w) => `<button type="button" class="btn" data-variant="outline" data-size="sm" data-add="${esc(w.id)}" aria-label="${esc(L(`Thêm ${w.word} vào hũ`, `Add ${w.word} to a jar`))}">+ ${esc(w.word)}</button>`).join("")}</div>` : "");
  }
  function next() {
    if (!S) return;
    if (S.done) { home(); return; }
    if (S.mode === "step" && S.pick[S.i] == null) return;
    if (S.i === S.list.length - 1) { finish(); return; }
    S.i++; question();
  }

  // ---- Kết quả
  function finish() {
    if (!S || S.done) return;
    S.done = true; clearInterval(tick); hush(); $("pr-clock").hidden = true; bar(100);
    const sec = Math.round((Math.min(Date.now(), S.end || Infinity) - S.t0) / 1000), k = S.list.filter((it, i) => S.pick[i] === it.a).length, n = S.list.length;
    const ans = S.mode === "timed" ? S.list.map((it, i) => ({ id: it.id, ok: S.pick[i] === it.a, i })).filter((a) => S.pick[a.i] != null) : [];
    FC.record(ans, { part: S.part, mode: S.mode, n, k, sec });
    head(`Part ${S.part} · ${L("Kết quả", "Results")}`);
    const blank = S.list.filter((_, i) => S.pick[i] == null).length;
    const face = pct(k, n) >= 80 ? "happy" : pct(k, n) >= 50 ? "idle" : "surprised";
    body.innerHTML = `<div class="space-y-4"><div class="pr-score"><img src="assets/choco_${face}.svg" alt="" width="88" height="88"><div><p class="text-3xl font-semibold" data-num>${k}/${n}</p><p class="text-muted-foreground text-sm"><span data-num>${mmss(sec)}</span>${blank ? ` · ${L(`${blank} câu bỏ trống`, `${blank} left blank`)}` : ""}</p></div></div>
      <div>${S.list.map((it, i) => { const ok = S.pick[i] === it.a, no = S.pick[i] == null; return `<details class="pr-item"><summary><span class="${ok ? "gm-ok" : no ? "text-muted-foreground" : "gm-bad"} pr-mark">${ok ? L("Đúng", "Right") : no ? L("Bỏ trống", "Blank") : L("Sai", "Wrong")}</span><span>${esc(it.q.replace("___", "____"))}</span></summary><div class="pr-item-b">${explain(it, S.pick[i])}</div></details>`; }).join("")}</div></div>`;
    foot(L("Về Luyện đề", "Back to practice")); top();
  }
  function back() {
    if (!S) { hush(); clearInterval(tick); FC.exit(); return; }
    // bấm giờ chỉ lưu khi nộp: đang dở thì hỏi lại một lần
    if (S.mode === "timed" && !S.done && Date.now() - leaveAt > 4000) { leaveAt = Date.now(); FC.ui.toast(L("Bài chưa nộp", "Not submitted yet"), L("Bấm quay lại lần nữa để thoát, bài này sẽ không lưu.", "Press back again to leave. This attempt won't be saved."), "warning"); return; }
    leaveAt = 0; home();
  }

  body.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.set) { opt[d.set] = d.set === "n" ? Number(d.v) : d.v; body.querySelectorAll(`[data-set="${d.set}"]`).forEach((x) => x.setAttribute("aria-checked", x === b)); }
    else if (d.go) start(Number(d.go), { tag: d.tag || "", wrong: !!d.wrong });
    else if (d.opt != null) answer(Number(d.opt));
    else if (d.add) { FC.addWord(d.add); b.disabled = true; b.textContent = L("Đã thêm ", "Added ") + b.textContent.replace(/^\+ /, ""); }
    else if (b.id === "pr-again") play(S.list[S.i]);
  });
  $("pr-next").addEventListener("click", next);
  $("pr-back").addEventListener("click", back); $("pr-back").setAttribute("aria-label", L("Quay lại", "Back"));
  document.addEventListener("keydown", (e) => {
    if ($("scr-prac").hidden || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") { back(); return; }
    if (!S || S.done) return;
    const i = /^[1-4]$/.test(e.key) ? Number(e.key) - 1 : /^[a-d]$/i.test(e.key) ? ABC.indexOf(e.key.toUpperCase()) : -1;
    if (i >= 0) answer(i);
    else if ((e.key === "r" || e.key === "R") && S.part === 2 && S.mode === "step") play(S.list[S.i]);
    else if (e.key === "Enter" && !e.target.closest("button, summary")) next();
  });
  window.PRAC = { load, open: home };
})();
