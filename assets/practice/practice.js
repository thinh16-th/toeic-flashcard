// Luyện TOEIC (v1.31) — Lộ trình, Ngữ pháp, Luyện đề Part 2, 5, 6, 7. Tiến độ, giọng đọc, hũ đi qua window.FC (index.html).
// Luật chấm và sổ lỗi: khối PRAC-CORE trong index.html. Thiết kế: docs/SPEC-v1.29-luyen-de.md, SPEC-v1.30-ngu-phap-lo-trinh.md, SPEC-v1.31-part-6-7.md
(() => {
  "use strict";
  const FC = window.FC, L = FC.L, esc = FC.esc, $ = (id) => document.getElementById(id), body = $("pr-body");
  const PARTS = {
    5: { sec: 20, name: L("Hoàn thành câu", "Incomplete sentences") },
    2: { sec: 25, name: L("Hỏi – đáp", "Question – response") },
    6: { sec: 30, name: L("Hoàn thành đoạn văn", "Text completion") },
    7: { sec: 60, name: L("Đọc hiểu", "Reading comprehension") },
  };
  const TAGS = {
    form: L("Từ loại", "Word forms"), verb: L("Động từ", "Verbs"), prep: L("Giới từ", "Prepositions"), conj: L("Liên từ", "Conjunctions"), pron: L("Đại từ", "Pronouns"), vocab: L("Từ vựng", "Vocabulary"), sent: L("Chọn câu điền", "Sentence choice"),
    main: L("Ý chính, mục đích", "Main idea, purpose"), detail: L("Chi tiết", "Details"), infer: L("Suy luận", "Inference"), near: L("Từ gần nghĩa", "Word meaning"), cross: L("Nối hai bài", "Across two texts"),
    who: "Who · What · Which", when: "When · Where", why: "Why · How", yesno: L("Câu hỏi Yes/No", "Yes/No questions"), tag: L("Câu hỏi đuôi, phủ định", "Tag and negative questions"), state: L("Câu kể, lựa chọn, yêu cầu", "Statements, choices, requests"),
  };
  const COUNTS = [10, 20, 30], ABC = ["A", "B", "C", "D"];
  const bank = { 5: [], 2: [], 6: [], 7: [] }, sets = { 6: [], 7: [] }, opt = { mode: "step", n: 10 };
  let lessons = [], road = [], tab = "road", stage = 0, lesson = null;   // stage = chặng vừa mở (0 = chặng tiếp theo)
  let S = null;         // lượt đang làm: { kind, part, mode, key, title, list, i, pick[], t0, end, done }
  let tick = 0, talk = 0, leaveAt = 0;

  async function load() {
    const get = async (f) => { const r = await fetch(`assets/practice/${f}.json?v=${FC.ver}`); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); };
    [bank[5], bank[2], lessons, road, sets[6], sets[7]] = await Promise.all(["part5", "part2", "grammar", "road", "part6", "part7"].map(get));
    for (const p of [6, 7]) bank[p] = sets[p].flatMap((s) => s.items);
  }
  const pct = (k, n) => (n ? Math.round((100 * k) / n) : 0);
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  function head(title, sub) { $("pr-title").textContent = title; $("pr-sub").textContent = sub || ""; }
  function foot(label) { $("pr-foot").hidden = !label; $("pr-next").textContent = label || ""; }
  function top() { $("pr-scroll").scrollTop = 0; body.classList.toggle("is-wide", !!(S && S.sets && !S.done)); }
  function hush() { talk++; FC.stop(); body.querySelectorAll(".is-saying").forEach((b) => b.classList.remove("is-saying")); }

  // ---- Màn chọn bài
  function seg(name, items, cur, label) {
    return `<div class="seg" role="radiogroup" aria-label="${esc(label)}">${items.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === cur}" data-set="${name}" data-v="${v}">${esc(t)}</button>`).join("")}</div>`;
  }
  /** đuôi từ (-ance, -ing): gạch nối không ngắt dòng */
  const nb = (t) => esc(t).replace(/(^|[\s(])-(?=[a-z])/g, "$1\u2011");
  const TABS = [["road", L("Lộ trình", "Path")], ["grammar", L("Ngữ pháp", "Grammar")], ["parts", L("Luyện đề", "Practice")]];
  function home(t) {
    if (TABS.some((x) => x[0] === t)) tab = t;
    S = null; lesson = null; clearInterval(tick); hush(); $("pr-clock").hidden = true; $("pr-bar").hidden = true; foot("");
    head(L("Luyện TOEIC", "TOEIC practice"));
    body.innerHTML = `<div class="space-y-4"><div class="pr-tabs" role="tablist">${TABS.map(([v, x]) => `<button type="button" role="tab" aria-selected="${v === tab}" data-tab="${v}">${esc(x)}</button>`).join("")}</div>${{ road: roadHtml, grammar: grammarHtml, parts: partsHtml }[tab]()}</div>`;
    top();
    const cur = tab === "road" && body.querySelector("details[open]"); if (cur && cur.dataset.st !== "1") cur.scrollIntoView({ block: "center" });
  }
  const wrongBar = (w, attr) => (w ? `<div class="pr-wrong"><span>${L(`Sổ lỗi sai: ${w} câu`, `Mistake book: ${w}`)}</span><button type="button" class="btn" data-variant="outline" data-size="sm" ${attr}>${L("Ôn lỗi sai", "Review mistakes")}</button></div>` : "");

  // ---- Lộ trình
  function roadHtml() {
    const st = road.map((s, i) => FC.stage(i + 1, s.w)), done = st.filter((x) => x.done).length, first = st.findIndex((x) => !x.done) + 1, open = stage || first;
    const task = (ok, name, info, act, label, off) => `<li class="pr-task${ok ? " is-ok" : ""}"><div class="min-w-0 flex-1"><p class="font-medium">${esc(name)}</p><p class="text-muted-foreground text-sm">${info}</p></div>${label ? `<button type="button" class="btn" data-size="sm" ${ok || off ? 'data-variant="outline"' : ""} ${act}${off ? " disabled" : ""}>${label}</button>` : `<span class="gm-ok text-sm font-medium">${L("Xong", "Done")}</span>`}</li>`;
    return `<div><p class="text-sm"><b data-num>${done}/${road.length}</b> ${L("chặng", "stages")} · <b data-num>${st.reduce((n, x) => n + x.learned, 0)}/${st.reduce((n, x) => n + x.total, 0)}</b> ${L("từ đã học", "words learned")}</p><div class="pr-meter mt-2" aria-hidden="true"><i style="width:${pct(done, road.length)}%"></i></div></div>
      <div class="pr-road">${road.map((s, i) => {
        const n = i + 1, x = st[i], mid = FC.roadMid(n), g = mid.g && lessons[mid.g - 1], ms = FC.prac().road[mid.key], ts = FC.prac().road[FC.roadKey(n, "t")];
        const best = (v, p) => (v ? L(`Cao nhất ${v.s}%${v.s < p ? `, cần ${p}%` : ""}`, `Best ${v.s}%${v.s < p ? `, need ${p}%` : ""}`) : "");
        return `<details name="pr-road" data-st="${n}"${n === open ? " open" : ""}><summary><img src="assets/p04/shuttle_lv${[1, 3, 5, 6][x.n]}.svg" alt="" width="34" height="40"><span class="min-w-0 flex-1"><span class="font-medium">${n}. ${esc(L(s.vi, s.en))}</span>${n === first ? ` <span class="badge" data-variant="secondary">${L("Tiếp theo", "Up next")}</span>` : ""}</span><span class="pr-row-n" data-num>${x.done ? L("Xong", "Done") : x.n + "/3"}</span></summary>
          <ul class="pr-tasks">
          ${task(x.w, L("Từ mới", "New words"), `<span data-num>${x.learned}/${x.total}</span> · ${esc(s.w.map(FC.word).join(", "))}`, `data-learn="${n}"`, x.w ? "" : L("Học", "Learn"))}
          ${g ? task(x.m, L("Ngữ pháp", "Grammar"), esc(g.title) + (ms ? " · " + best(ms, FC.PASS) : ""), `data-lesson="${mid.g}"`, x.m ? L("Xem lại", "Review") : L("Vào bài", "Open"))
            : task(x.m, `${L("Luyện", "Practice")} Part ${mid.part}`, (sets[mid.part] ? L("2–3 bài đọc", "2–3 texts") : L("10 câu", "10 questions")) + (ms ? " · " + best(ms, 0) : ""), `data-mid="${n}"`, x.m ? L("Làm lại", "Again") : L("Làm bài", "Start"))}
          ${task(x.t, L("Kiểm tra", "Check"), ts ? best(ts, FC.PASS) : x.w ? L(`Đạt từ ${FC.PASS}%`, `Pass at ${FC.PASS}%`) : L("Mở khi học hết từ của chặng", "Opens once you've learned all the words"), `data-test="${n}"`, x.t ? L("Làm lại", "Again") : L("Kiểm tra", "Check"), !x.w)}
          </ul></details>`;
      }).join("")}</div>`;
  }

  // ---- Ngữ pháp
  function grammarHtml() {
    const all = lessons.flatMap((g) => g.items), done = FC.prac().road; let grp = "";
    return `${wrongBar(FC.stats(all, FC.prac().q).w, 'data-gwrong="1"')}<div>${lessons.map((g, i) => {
      const d = done[g.id], h = g.group !== grp ? `<h2 class="pr-grp">${esc((grp = g.group))}</h2>` : "";
      return `${h}<button type="button" class="pr-row is-lesson" data-lesson="${i + 1}"><span class="pr-row-t">${i + 1}. ${esc(g.title)}</span><span class="pr-row-n${d && d.s >= FC.PASS ? " gm-ok" : ""}" data-num>${d ? L(`Cao nhất ${d.s}%`, `Best ${d.s}%`) : L("Chưa làm", "Not started")}</span></button>`;
    }).join("")}</div>`;
  }
  function openLesson(n) {
    const g = lesson = lessons[n - 1]; S = null; hush(); $("pr-bar").hidden = true;
    head(L(`Ngữ pháp ${n}`, `Grammar ${n}`), g.group);
    body.innerHTML = `<article class="space-y-5"><h2 class="text-2xl font-semibold tracking-tight">${esc(g.title)}</h2><p class="pr-key">${nb(g.key)}</p>
      ${g.points.map(([t, x, en, vi]) => `<section><h3 class="font-semibold">${esc(t)}</h3><p class="mt-1">${nb(x)}</p><p class="pr-ex"><span lang="en">${esc(en)}</span><span class="text-muted-foreground">${esc(vi)}</span></p></section>`).join("")}
      <section><h3 class="font-semibold">${L("Dễ nhầm", "Watch out")}</h3><p class="mt-1">${nb(g.trap)}</p></section>
      <button type="button" class="btn" data-variant="outline" data-go="5" data-tag="${g.tag}">${L("Luyện Part 5", "Part 5 practice")}: ${esc(TAGS[g.tag])}</button></article>`;
    foot(L(`Làm ${g.items.length} câu`, `Try ${g.items.length} questions`)); top();
  }

  // ---- Luyện đề
  function partsHtml() {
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
        ${wrongBar(st.w, `data-go="${p}" data-wrong="1"`)}
        <div>${rows}</div></section></section>`;
    };
    const runs = FC.prac().runs.slice(-5).reverse();
    return `<div class="flex flex-wrap items-center gap-3">
      ${seg("mode", [["step", L("Từng câu", "Step by step")], ["timed", L("Bấm giờ", "Timed")]], opt.mode, L("Cách làm", "Mode"))}
      ${seg("n", COUNTS.map((n) => [n, L(`${n} câu`, `${n} questions`)]), opt.n, L("Số câu", "Number of questions"))}</div>
      ${[2, 5, 6, 7].map(part).join("")}
      ${runs.length ? `<section class="card" data-size="sm"><section><h2 class="mb-2 text-lg font-semibold">${L("Gần đây", "Recent")}</h2>${runs.map((r) => `<p class="pr-run"><span>Part ${r.part} · ${r.mode === "timed" ? L("Bấm giờ", "Timed") : L("Từng câu", "Step by step")}</span><span data-num>${r.k}/${r.n} · ${mmss(r.sec)}</span></p>`).join("")}</section></section>` : ""}`;
  }

  // ---- Làm bài. kind: "part" (Luyện đề) · "gram" (ngữ pháp) · "word" (kiểm tra chặng, không ghi vào sổ lỗi). key = việc của lộ trình cần ghi điểm
  function start(part, o) {
    const mode = o.wrong || o.key ? "step" : opt.mode;   // ôn lỗi sai và bài của chặng luôn xem lời giải ngay
    const s = { kind: "part", part, mode, key: o.key, title: `Part ${part} · ${o.wrong ? L("Ôn lỗi sai", "Mistakes") : o.tag ? TAGS[o.tag] : PARTS[part].name}` };
    if (sets[part]) {   // Part 6, 7: list = mọi câu nối tiếp, sets[k] = { set, from, to } trỏ vào list
      let at = 0; s.sets = FC.pickSets(sets[part], FC.prac().q, o.key ? 8 : opt.n, o).map((x) => ({ set: x.set, items: x.items, from: at, to: (at += x.items.length) }));
      s.list = s.sets.flatMap((x) => x.items);
    } else s.list = FC.pick(bank[part], FC.prac().q, o.key ? 10 : opt.n, o);
    begin(s);
  }
  function startGrammar() { const g = lesson; begin({ kind: "gram", mode: "step", key: g.id, title: g.title, list: g.items.slice() }); }
  async function startTest(n) {
    const list = await FC.wordQuiz(road[n - 1].w, 10);
    if (!list.length) { FC.ui.toast(L("Chưa tải được bài học", "Couldn't load lessons"), L("Kiểm tra mạng rồi thử lại.", "Check your connection and try again."), "warning"); return; }
    if (S || $("scr-prac").hidden) return;
    begin({ kind: "word", mode: "step", key: FC.roadKey(n, "t"), title: L(`Kiểm tra chặng ${n}`, `Stage ${n} check`), list });
  }
  function begin(s) {
    if (!s.list.length) { home(); return; }
    S = Object.assign({ i: 0, pick: [], t0: Date.now(), end: 0, done: false }, s); lesson = null;
    clearInterval(tick);
    if (S.mode === "timed") { S.end = Date.now() + S.list.length * PARTS[S.part].sec * 1000; clock(); tick = setInterval(clock, 500); }
    $("pr-clock").hidden = S.mode !== "timed"; $("pr-bar").hidden = false;
    question();
  }
  function clock() {
    if (!S || S.done || S.mode !== "timed") { clearInterval(tick); return; }
    const left = Math.max(0, Math.ceil((S.end - Date.now()) / 1000)); $("pr-clock").textContent = mmss(left);
    if (!left) finish();
  }
  function bar(v) { const b = $("pr-bar"); b.setAttribute("aria-valuenow", v); b.setAttribute("aria-label", L("Tiến độ bài làm", "Progress")); b.firstElementChild.style.width = v + "%"; }
  // ---- Part 6, 7: một màn = một bài đọc với mọi câu của nó; S.i = số thứ tự bài
  const docHtml = (set, gap) => set.docs.map((d) => `<article class="pr-doc"><p class="pr-doc-t">${esc(d.type)}</p>${d.head.length ? `<div class="pr-doc-h">${d.head.map(([a, b]) => `<p>${a ? `<span class="text-muted-foreground">${esc(a)}:</span> ` : ""}<b>${esc(b)}</b></p>`).join("")}</div>` : ""}${d.body.map((p) => (Array.isArray(p)
    ? `<div class="pr-tbl"><table>${p.map((r, i) => `<tr>${r.map((c) => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join("")}</tr>`).join("")}</table></div>`
    : `<p>${esc(p).replace(/\n/g, "<br>").replace(/\[\[(\d)\]\]/g, (_, n) => gap(Number(n)))}</p>`)).join("")}</article>`).join("");
  const viHtml = (set) => `<details class="pr-vi"><summary>${L("Bản dịch", "Vietnamese translation")}</summary>${set.vi.map((p) => `<p>${esc(p)}</p>`).join("")}</details>`;
  const qName = (it) => (it.q ? `${it.n}. ${esc(it.q)}` : L(`Chỗ trống ${it.n}`, `Blank ${it.n}`));
  const solved = (set) => docHtml(set, (n) => `<span class="pr-gap is-filled">${esc(set.items[n - 1].o[set.items[n - 1].a])}</span>`);
  function setScreen() {
    hush(); const c = S.sets[S.i], timed = S.mode === "timed", ask = new Set(c.items.map((i) => i.n));
    head(S.title, L(`Bài ${S.i + 1}/${S.sets.length} · Câu ${c.from + 1}–${c.to}/${S.list.length}`, `Text ${S.i + 1}/${S.sets.length} · Questions ${c.from + 1}–${c.to}/${S.list.length}`));
    bar(pct(c.from, S.list.length));
    const gap = (n) => { const it = c.set.items[n - 1]; return ask.has(n) ? `<span class="pr-gap" data-gap="${n}">(${n})</span>` : `<b>${esc(it.o[it.a])}</b>`; };
    body.innerHTML = `<div class="pr-set"><div class="pr-pass" lang="en" tabindex="0" aria-label="${L("Bài đọc", "Text")}">${docHtml(c.set, gap)}<div id="pr-setvi" lang="vi"></div></div>
      <div class="pr-qs">${c.items.map((it, k) => `<section data-qi="${c.from + k}"><h3 class="pr-qh">${qName(it)}</h3><div class="grid gap-2">${it.o.map((o, i) => `<button type="button" class="btn qz-opt w-full" data-variant="outline" data-opt="${i}"><kbd class="kbd me-2 shrink-0">${ABC[i]}</kbd><span>${esc(o)}</span></button>`).join("")}</div><div class="pr-qfb" aria-live="polite"></div></section>`).join("")}</div></div>`;
    foot(timed ? setNext() : ""); top();
  }
  const setNext = () => (S.i === S.sets.length - 1 ? (S.mode === "timed" ? L("Nộp bài", "Submit") : L("Xem kết quả", "See results")) : L("Bài tiếp", "Next text"));
  const setDone = () => { const c = S.sets[S.i]; for (let j = c.from; j < c.to; j++) if (S.pick[j] == null) return false; return true; };
  function setAnswer(j, i) {
    const c = S.sets[S.i], it = S.list[j], sec = body.querySelector(`[data-qi="${j}"]`); if (S.done || !sec || !it.o[i]) return;
    const btns = sec.querySelectorAll("[data-opt]"), gap = !it.q && body.querySelector(`[data-gap="${it.n}"]`);
    if (S.mode === "timed") { S.pick[j] = i; btns.forEach((b, k) => { b.classList.toggle("is-picked", k === i); b.setAttribute("aria-pressed", k === i); }); if (gap) gap.textContent = it.o[i]; return; }
    if (S.pick[j] != null) return;
    const ok = i === it.a, was = FC.prac().q[it.id], inBook = !!(was && was.w); S.pick[j] = i; FC.record([{ id: it.id, ok }]);
    btns.forEach((b, k) => { b.disabled = true; if (k === it.a) b.dataset.state = "correct"; else if (k === i) b.dataset.state = "wrong"; });
    if (gap) { gap.textContent = it.o[it.a]; gap.classList.add("is-filled"); }
    sec.querySelector(".pr-qfb").innerHTML = verdict(ok, inBook, FC.prac().q[it.id]) + explain(it, i);
    if (setDone()) {
      const words = FC.words(c.set.docs.flatMap((d) => d.body.filter((p) => typeof p === "string")).join(" ").replace(/\[\[\d\]\]/g, " ")).slice(0, 6);
      if (!matchMedia("(min-width: 900px)").matches) body.querySelector(".pr-qs").append($("pr-setvi"));   // màn hẹp: bản dịch nằm sau câu cuối
      $("pr-setvi").innerHTML = viHtml(c.set) + wordsHtml(words); foot(setNext()); $("pr-next").focus({ preventScroll: true });
    }
  }
  function question() {
    if (S.sets) { setScreen(); return; }
    hush(); const it = S.list[S.i], p2 = S.part === 2, timed = S.mode === "timed";
    head(S.title, L(`Câu ${S.i + 1}/${S.list.length}`, `Question ${S.i + 1}/${S.list.length}`));
    bar(pct(S.i, S.list.length));
    body.innerHTML = `<div class="space-y-4">
      ${p2 ? `<div class="pr-listen"><p class="text-lg font-medium" id="pr-q">${L("Nghe câu hỏi, chọn câu trả lời", "Listen and choose the best response")}</p>${timed ? "" : `<button type="button" class="btn" data-variant="outline" id="pr-again">${L("Nghe lại", "Play again")}</button>`}</div>`
        : S.kind === "word" ? `<div><p class="text-3xl font-semibold tracking-tight" id="pr-q" lang="en">${esc(it.q)}</p><p class="text-muted-foreground">${esc(it.sub)}</p></div>` : `<p class="pr-q" id="pr-q">${esc(it.q).replace("___", '<span class="pr-gap" aria-label="' + L("chỗ trống", "blank") + '"></span>')}</p>`}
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
    const word = S.kind === "word", was = FC.prac().q[it.id], inBook = !word && !!(was && was.w);
    if (!word) FC.record([{ id: it.id, ok }]);
    const now = FC.prac().q[it.id];
    body.querySelectorAll("[data-opt]").forEach((b, j) => { b.disabled = true; if (j === it.a) b.dataset.state = "correct"; else if (j === i) b.dataset.state = "wrong"; if (S.part === 2) b.lastElementChild.textContent = it.o[j]; });
    if (S.part === 2) $("pr-q").textContent = it.q;
    else if (!word) { const g = body.querySelector(".pr-gap"); g.textContent = it.o[it.a]; g.classList.add("is-filled"); g.removeAttribute("aria-label"); }
    $("pr-fb").innerHTML = verdict(ok, inBook, word ? null : now) + explain(it, i);
    foot(S.i === S.list.length - 1 ? L("Xem kết quả", "See results") : L("Câu tiếp", "Next")); $("pr-next").focus({ preventScroll: true });
  }
  /** dòng Đúng / Chưa đúng + tình trạng sổ lỗi (now = null: câu không vào sổ) */
  function verdict(ok, inBook, now) {
    const book = !now ? "" : !ok ? L("Đã vào sổ lỗi sai.", "Added to your mistake book.") : inBook ? (now.w ? L("Đúng thêm 1 lần nữa là ra khỏi sổ lỗi.", "One more correct answer clears it from your mistake book.") : L("Đã ra khỏi sổ lỗi sai.", "Cleared from your mistake book.")) : "";
    return `<p class="${ok ? "gm-ok" : "gm-bad"} font-medium">${ok ? L("Đúng.", "Correct.") : L("Chưa đúng.", "Not quite.")} <span class="text-muted-foreground font-normal">${book}</span></p>`;
  }
  const wordsHtml = (words) => (words.length ? `<div class="pr-words"><span class="q-sub">${L("Thêm vào hũ", "Add to jar")}</span>${words.map((w) => `<button type="button" class="btn" data-variant="outline" data-size="sm" data-add="${esc(w.id)}" aria-label="${esc(L(`Thêm ${w.word} vào hũ`, `Add ${w.word} to a jar`))}">+ ${esc(w.word)}</button>`).join("")}</div>` : "");
  function explain(it, pick) {
    if (!it.x) return `<p class="q-sub">${esc(it.q)}: ${esc(it.o[it.a])}</p>`;   // kiểm tra chặng
    const order = [it.a, ...it.o.map((_, i) => i).filter((i) => i !== it.a)];
    const words = it.n ? [] : FC.words(it.q.replace("___", it.o[it.a]) + " " + (it.ov ? it.o[it.a] : "")).slice(0, 5);
    return `${it.vi ? `<p class="q-sub">${esc(it.vi)}</p>` : ""}<ul class="pr-why">${order.map((i) => `<li class="${i === it.a ? "is-right" : i === pick ? "is-wrong" : ""}"><b>${ABC[i]}. ${esc(it.o[i])}</b>${it.ov ? ` <span class="text-muted-foreground">(${esc(it.ov[i])})</span>` : ""}<br>${nb(it.x[i])}</li>`).join("")}</ul>`
      + wordsHtml(words);
  }
  function next() {
    if (lesson) { startGrammar(); return; }
    if (!S) return;
    if (S.done) { home(); return; }
    if (S.mode === "step" && (S.sets ? !setDone() : S.pick[S.i] == null)) return;
    if (S.i === (S.sets || S.list).length - 1) { finish(); return; }
    S.i++; question();
  }

  // ---- Kết quả
  function finish() {
    if (!S || S.done) return;
    S.done = true; clearInterval(tick); hush(); $("pr-clock").hidden = true; bar(100);
    const sec = Math.round((Math.min(Date.now(), S.end || Infinity) - S.t0) / 1000), k = S.list.filter((it, i) => S.pick[i] === it.a).length, n = S.list.length;
    const ans = S.mode === "timed" ? S.list.map((it, i) => ({ id: it.id, ok: S.pick[i] === it.a, i })).filter((a) => S.pick[a.i] != null) : [];
    if (S.kind === "part") FC.record(ans, { part: S.part, mode: S.mode, n, k, sec });
    const pass = S.key && (S.kind === "part" || pct(k, n) >= FC.PASS); if (S.key) FC.mark(S.key, pct(k, n));
    head(S.title, L("Kết quả", "Results"));
    const blank = S.list.filter((_, i) => S.pick[i] == null).length;
    const face = pct(k, n) >= 80 ? "happy" : pct(k, n) >= 50 ? "idle" : "surprised";
    body.innerHTML = `<div class="space-y-4"><div class="pr-score"><img src="assets/choco_${face}.svg" alt="" width="88" height="88"><div><p class="text-3xl font-semibold" data-num>${k}/${n}</p><p class="text-muted-foreground text-sm"><span data-num>${mmss(sec)}</span>${blank ? ` · ${L(`${blank} câu bỏ trống`, `${blank} left blank`)}` : ""}</p>${S.key ? `<p class="mt-1 font-medium ${pass ? "gm-ok" : "gm-bad"}">${pass ? (S.kind === "part" ? L("Đã xong", "Done") : L("Đạt", "Passed")) : L(`Chưa đạt, cần ${FC.PASS}%`, `Not yet, ${FC.PASS}% needed`)}</p>` : ""}</div></div>
      ${(S.sets || [{ from: 0, to: n }]).map((c) => `${c.set ? `<details class="pr-vi"><summary>${esc(c.set.title)}</summary><div lang="en">${solved(c.set)}</div>${viHtml(c.set)}</details>` : ""}<div>${S.list.slice(c.from, c.to).map((it, j) => { const i = c.from + j; const ok = S.pick[i] === it.a, no = S.pick[i] == null; return `<details class="pr-item"><summary><span class="${ok ? "gm-ok" : no ? "text-muted-foreground" : "gm-bad"} pr-mark">${ok ? L("Đúng", "Right") : no ? L("Bỏ trống", "Blank") : L("Sai", "Wrong")}</span><span>${it.n ? qName(it) : esc(it.q.replace("___", "____"))}</span></summary><div class="pr-item-b">${explain(it, S.pick[i])}</div></details>`; }).join("")}</div>`).join("")}</div>`;
    foot(tab === "road" ? L("Về Lộ trình", "Back to path") : tab === "grammar" ? L("Về Ngữ pháp", "Back to grammar") : L("Về Luyện đề", "Back to practice")); top();
  }
  function back() {
    if (!S && !lesson) { hush(); clearInterval(tick); stage = 0; FC.exit(); return; }
    // bấm giờ chỉ lưu khi nộp: đang dở thì hỏi lại một lần
    if (S && S.mode === "timed" && !S.done && Date.now() - leaveAt > 4000) { leaveAt = Date.now(); FC.ui.toast(L("Bài chưa nộp", "Not submitted yet"), L("Bấm quay lại lần nữa để thoát, bài này sẽ không lưu.", "Press back again to leave. This attempt won't be saved."), "warning"); return; }
    leaveAt = 0; home();
  }

  body.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset, det = b.closest("details[data-st]");
    if (det) stage = Number(det.dataset.st);
    if (d.tab) { stage = 0; home(d.tab); body.querySelector('[aria-selected="true"]').focus(); }
    else if (d.learn) FC.learn(road[Number(d.learn) - 1].w);
    else if (d.lesson) openLesson(Number(d.lesson));
    else if (d.mid) { const m = FC.roadMid(Number(d.mid)); start(m.part, { key: m.key }); }
    else if (d.test) startTest(Number(d.test));
    else if (d.gwrong) begin({ kind: "gram", mode: "step", title: L("Ngữ pháp · Ôn lỗi sai", "Grammar · Mistakes"), list: FC.pick(lessons.flatMap((g) => g.items), FC.prac().q, 10, { wrong: true }) });
    else if (d.set) { opt[d.set] = d.set === "n" ? Number(d.v) : d.v; body.querySelectorAll(`[data-set="${d.set}"]`).forEach((x) => x.setAttribute("aria-checked", x === b)); }
    else if (d.go) start(Number(d.go), { tag: d.tag || "", wrong: !!d.wrong });
    else if (d.opt != null && S && S.sets) setAnswer(Number(b.closest("[data-qi]").dataset.qi), Number(d.opt));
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
    if (i >= 0 && S.sets) { const c = S.sets[S.i]; let j = c.from; while (j < c.to - 1 && S.pick[j] != null) j++; setAnswer(j, i); }   // phím số: câu chưa trả lời đầu tiên của bài
    else if (i >= 0) answer(i);
    else if ((e.key === "r" || e.key === "R") && S.part === 2 && S.mode === "step") play(S.list[S.i]);
    else if (e.key === "Enter" && !e.target.closest("button, summary")) next();
  });
  window.PRAC = { load, open: home };
})();
