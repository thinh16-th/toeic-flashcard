// Luyện TOEIC (v1.35) — danh sách bài vẽ trong tab TOEIC (#tc-body), bài làm vẽ toàn màn (#scr-prac): Theo Part, Nghe nói, Thi thử, Ngữ pháp, Từ vựng theo chặng. Tiến độ, giọng đọc, hũ đi qua window.FC (index.html).
// Luật chấm và sổ lỗi: khối PRAC-CORE trong index.html. Thiết kế: docs/SPEC-v1.29-luyen-de.md, SPEC-v1.30-ngu-phap-lo-trinh.md, SPEC-v1.31-part-6-7.md, SPEC-v1.32-nghe-thi-thu.md, SPEC-v1.33-dang-nghe-noi-de-2.md
(() => {
  "use strict";
  const FC = window.FC, L = FC.L, esc = FC.esc, $ = (id) => document.getElementById(id), body = $("pr-body"), hub = $("tc-body");
  const PARTS = {
    5: { sec: 20, name: L("Hoàn thành câu", "Incomplete sentences") },
    1: { sec: 25, name: L("Mô tả tranh", "Pictures") },
    2: { sec: 25, name: L("Hỏi – đáp", "Question – response") },
    3: { sec: 30, name: L("Hội thoại", "Conversations") },
    4: { sec: 30, name: L("Bài nói", "Talks") },
    6: { sec: 30, name: L("Hoàn thành đoạn văn", "Text completion") },
    7: { sec: 60, name: L("Đọc hiểu", "Reading comprehension") },
  };
  const PIC = {"1": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><circle cx=\"8.5\" cy=\"9.5\" r=\"1.5\"/><path d=\"m21 16-5-5L6 20\"/>", "2": "<path d=\"M4 14v-2a8 8 0 0 1 16 0v2\"/><rect x=\"2.500\" y=\"14\" width=\"4.500\" height=\"6\" rx=\"1.500\"/><rect x=\"17\" y=\"14\" width=\"4.500\" height=\"6\" rx=\"1.500\"/>", "3": "<path d=\"M14 4H5a2 2 0 0 0-2 2v9l3-3h8a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z\"/><path d=\"M19 9a2 2 0 0 1 2 2v9l-3-3h-6a2 2 0 0 1-2-2\"/>", "4": "<rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"/><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3\"/>", "5": "<path d=\"M3 8h6M15 8h6M3 16h18\"/><rect x=\"9.500\" y=\"4.500\" width=\"5\" height=\"7\" rx=\"1\"/>", "6": "<path d=\"M5 3h9l5 5v13H5z\"/><path d=\"M8.500 11h7M8.500 15h2.500M14 15h1.500\"/>", "7": "<path d=\"M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14\"/>"};
  const partIc = (n) => `<span class="pr-pic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PIC[n]}</svg></span>`;
  const TAGS = {
    form: L("Từ loại", "Word forms"), verb: L("Động từ", "Verbs"), prep: L("Giới từ", "Prepositions"), conj: L("Liên từ", "Conjunctions"), pron: L("Đại từ", "Pronouns"), vocab: L("Từ vựng", "Vocabulary"), sent: L("Chọn câu điền", "Sentence choice"),
    person: L("Người", "People"), thing: L("Đồ vật, cảnh", "Objects and scenes"), next: L("Việc cần làm, sắp làm", "Requests and next steps"), graph: L("Nhìn bảng", "Graphics"),
    main: L("Ý chính, mục đích", "Main idea, purpose"), detail: L("Chi tiết", "Details"), infer: L("Suy luận", "Inference"), near: L("Từ gần nghĩa", "Word meaning"), cross: L("Nối hai bài", "Across two texts"),
    who: "Who · What · Which", when: "When · Where", why: "Why · How", yesno: L("Câu hỏi Yes/No", "Yes/No questions"), tag: L("Câu hỏi đuôi, phủ định", "Tag and negative questions"), state: L("Câu kể, lựa chọn, yêu cầu", "Statements, choices, requests"),
  };
  const COUNTS = [10, 20, 30], ABC = ["A", "B", "C", "D"];
  const ALL = [1, 2, 3, 4, 5, 6, 7], bank = {}, sets = {}, sel = {}, opt = { mode: "step", n: 10 };
  let lessons = [], road = [], tab = "parts", origin = "", stage = 0, lesson = null, tests = [], T = null;   // T = bài nghe nói đang làm;   // stage = chặng vừa mở (0 = chặng tiếp theo)
  let S = null;         // lượt đang làm: { kind, part, mode, key, title, list, i, pick[], t0, end, done }
  let tick = 0, talk = 0, leaveAt = 0, missed = [];   // missed = mã từ trong các câu vừa sai

  async function load() {
    const get = async (f) => { const url = `assets/practice/${f}.json?v=${FC.ver}`, r = await fetch(url).catch(() => new Promise((ok) => setTimeout(ok, 800)).then(() => fetch(url)));   // mạng chập chờn: thử lại một lần
      if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); };
    [bank[1], bank[2], bank[5], lessons, road, sets[3], sets[4], sets[6], sets[7], tests] = await Promise.all(["part1", "part2", "part5", "grammar", "road", "part3", "part4", "part6", "part7", "tests"].map(get));
    for (const p of ALL) sel[p] = new Set();
    for (const p of [3, 4, 6, 7]) bank[p] = sets[p].flatMap((s) => s.items);
  }
  const pct = (k, n) => (n ? Math.round((100 * k) / n) : 0);
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  function head(title, sub) { $("pr-title").textContent = title; $("pr-sub").textContent = sub || ""; }
  function foot(label) { $("pr-foot").hidden = !label; $("pr-next").textContent = label || ""; $("pr-prev").hidden = !(S && !S.done && S.phase === "R" && S.i > S.split); }
  // S.sets (nếu có) = các màn { part, set | null, items, from, to }; set = null: màn một câu (Part 1, 2, 5 trong đề thi thử)
  const scr = () => (S.sets ? S.sets[S.i] : null), qi = () => (S.sets ? scr().from : S.i), partNow = () => (S.sets ? scr().part : S.part) || S.part, last = () => S.i === (S.sets || S.list).length - 1;
  function top() { $("pr-scroll").scrollTop = 0; body.classList.toggle("is-wide", !!(S && !S.done && S.sets && scr().set && !scr().set.lines)); }
  function hush() { talk++; FC.stop(); body.querySelectorAll(".is-saying").forEach((b) => b.classList.remove("is-saying")); }

  // ---- Màn chọn bài
  function seg(name, items, cur, label) {
    return `<div class="seg" role="radiogroup" aria-label="${esc(label)}">${items.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === cur}" data-set="${name}" data-v="${v}">${esc(t)}</button>`).join("")}</div>`;
  }
  /** đuôi từ (-ance, -ing): gạch nối không ngắt dòng */
  const nb = (t) => esc(t).replace(/(^|[\s(])-(?=[a-z])/g, "$1\u2011");
  const TABS = { road: () => roadHtml(), grammar: () => grammarHtml(), parts: () => partsHtml(), talk: () => talkHtml(), mock: () => mockHtml() };
  function reset() { S = null; lesson = null; T = null; recDrop(true); clearInterval(tick); hush(); $("pr-clock").hidden = true; $("pr-bar").hidden = true; foot(""); }
  /** đang ở màn làm bài thì về tab TOEIC (hoặc Lộ trình nếu mở từ đó); đang ở tab thì vẽ lại danh sách */
  function home(t) {
    if (TABS[t]) tab = t; reset();
    if (!$("scr-prac").hidden) { const to = origin || tab; origin = ""; body.innerHTML = ""; FC.exit(to); return; }
    hub.innerHTML = `<div class="space-y-4">${TABS[tab]()}</div>`;
  }
  function open(t) { if (TABS[t]) tab = t; origin = ""; reset(); hub.innerHTML = `<div class="space-y-4">${TABS[tab]()}</div>`; }
  /** mở thẳng một bài từ Lộ trình: part:5:20 · wrong */
  function run(spec) {
    const [k, a, n] = spec.split(":"); reset(); origin = "plan";
    if (k === "part") start(Number(a), { n: Number(n) || 10 });
    else if (k === "wrong") { const q = FC.prac().q, p = ALL.map((x) => [FC.stats(bank[x], q).w, x]).sort((x, y) => y[0] - x[0])[0]; if (p[0]) start(p[1], { wrong: true }); else { origin = ""; FC.ui.toast(L("Sổ lỗi đang trống", "Your mistake book is empty"), L("Việc này coi như xong.", "This one counts as done."), "success"); } }
  }
  const wrongBar = (w, attr) => (w ? `<div class="pr-wrong"><span>${L(`Sổ lỗi sai: ${w} câu`, `Mistake book: ${w}`)}</span><button type="button" class="btn" data-variant="outline" data-size="sm" ${attr}>${L("Ôn lỗi sai", "Review mistakes")}</button></div>` : "");

  // ---- Từ vựng theo chặng: một chặng mỗi lần xem + Kiểm tra từ vựng
  function roadHtml() {
    const st = road.map((s, i) => FC.stage(i + 1, s.w)), done = st.filter((x) => x.done).length, first = st.findIndex((x) => !x.done) + 1, n = stage || first || 1, i = n - 1, s = road[i], x = st[i];
    const mid = FC.roadMid(n), g = mid.g && lessons[mid.g - 1], ms = FC.prac().road[mid.key], ts = FC.prac().road[FC.roadKey(n, "t")];
    const task = (ok, name, info, act, label, off) => `<li class="pr-task${ok ? " is-ok" : ""}"><div class="min-w-0 flex-1"><p class="font-medium">${esc(name)}</p><p class="text-muted-foreground text-sm">${info}</p></div>${label ? `<button type="button" class="btn" ${ok || off ? 'data-variant="outline"' : ""} ${act}${off ? " disabled" : ""}>${label}</button>` : `<span class="gm-ok text-sm font-medium">${L("Xong", "Done")}</span>`}</li>`;
    const best = (v, p) => (v ? L(`Cao nhất ${v.s}%${v.s < p ? `, cần ${p}%` : ""}`, `Best ${v.s}%${v.s < p ? `, need ${p}%` : ""}`) : "");
    return `<div class="grid gap-4 md:grid-cols-2"><section class="card" data-size="sm"><section class="space-y-3">
        <div class="flex items-center justify-between gap-2"><button type="button" class="btn" data-variant="ghost" data-stage="${n - 1}" aria-label="${L("Chặng trước", "Previous set")}"${n < 2 ? " disabled" : ""}>←</button><div class="min-w-0 text-center"><h2 class="text-lg font-semibold">${esc(L(s.vi, s.en))}</h2><p class="text-muted-foreground text-sm" data-num>${L(`Chặng ${n}/${road.length} · xong ${done}`, `Set ${n} of ${road.length} · ${done} done`)}</p></div><button type="button" class="btn" data-variant="ghost" data-stage="${n + 1}" aria-label="${L("Chặng sau", "Next set")}"${n >= road.length ? " disabled" : ""}>→</button></div>
        <ul class="pr-tasks">
        ${task(x.w, L("Từ mới", "New words"), `<span data-num>${x.learned}/${x.total}</span>`, `data-learn="${n}"`, x.w ? "" : L("Học", "Learn"))}
        ${g ? task(x.m, L("Ngữ pháp", "Grammar"), esc(g.title) + (ms ? " · " + best(ms, FC.PASS) : ""), `data-lesson="${mid.g}"`, x.m ? L("Xem lại", "Review") : L("Vào bài", "Open"))
          : task(x.m, `${L("Luyện", "Practice")} Part ${mid.part}`, (sets[mid.part] ? L("2–3 bài", "2–3 sets") : L("10 câu", "10 questions")) + (ms ? " · " + best(ms, 0) : ""), `data-mid="${n}"`, x.m ? L("Làm lại", "Again") : L("Làm bài", "Start"))}
        ${task(x.t, L("Kiểm tra", "Check"), ts ? best(ts, FC.PASS) : x.w ? L(`Đạt từ ${FC.PASS}%`, `Pass at ${FC.PASS}%`) : L("Mở khi học hết từ của chặng", "Opens once you've learned all the words"), `data-test="${n}"`, x.t ? L("Làm lại", "Again") : L("Kiểm tra", "Check"), !x.w)}
        </ul></section></section>
      <section class="card" data-size="sm"><section class="space-y-3"><h2 class="text-lg font-semibold">${L("Kiểm tra từ vựng", "Vocabulary check")}</h2>${FC.checkInfo().trim() ? `<p class="text-muted-foreground text-sm">${esc(FC.checkInfo())}</p>` : ""}<div class="flex flex-wrap gap-2"><button type="button" class="btn" data-check="go">${L("Làm ngay", "Start")}</button><button type="button" class="btn" data-variant="outline" data-check="set">${L("Bộ lọc và lịch sử", "Filters and history")}</button></div></section></section></div>`;
  }

  // ---- Ngữ pháp
  function grammarHtml() {
    const all = lessons.flatMap((g) => g.items), done = FC.prac().road;
    return `${wrongBar(FC.stats(all, FC.prac().q).w, 'data-gwrong="1"')}<section class="card" data-size="sm"><section class="ls-grid">${lessons.map((g, i) => {
      const d = done[g.id];
      return `<button type="button" class="pr-row is-lesson" data-lesson="${i + 1}"><span class="pr-row-t">${i + 1}. ${esc(g.title)}</span><span class="pr-row-n${d && d.s >= FC.PASS ? " gm-ok" : ""}" data-num>${d ? L(`Cao nhất ${d.s}%`, `Best ${d.s}%`) : L("Chưa làm", "Not started")}</span></button>`;
    }).join("")}</section></section>`;
  }
  function openLesson(n) {
    const g = lesson = lessons[n - 1]; S = null; hush(); FC.enter(); $("pr-bar").hidden = true;
    head(L(`Ngữ pháp ${n}`, `Grammar ${n}`), g.group);
    body.innerHTML = `<article class="space-y-5"><h2 class="text-2xl font-semibold tracking-tight">${esc(g.title)}</h2><p class="pr-key">${nb(g.key)}</p>
      ${g.points.map(([t, x, en, vi]) => `<section><h3 class="font-semibold">${esc(t)}</h3><p class="mt-1">${nb(x)}</p><p class="pr-ex"><span lang="en">${esc(en)}</span><span class="text-muted-foreground">${esc(vi)}</span></p></section>`).join("")}
      <section><h3 class="font-semibold">${L("Dễ nhầm", "Watch out")}</h3><p class="mt-1">${nb(g.trap)}</p></section>
      <button type="button" class="btn" data-variant="outline" data-go="5" data-tag="${g.tag}">${L("Luyện Part 5", "Part 5 practice")}: ${esc(TAGS[g.tag])}</button></article>`;
    foot(L(`Làm ${g.items.length} câu`, `Try ${g.items.length} questions`)); top();
  }

  // ---- Luyện đề
  const goLabel = (p) => (sel[p].size ? L(`Luyện ${sel[p].size} dạng`, `Practice ${sel[p].size} type${sel[p].size > 1 ? "s" : ""}`) : L("Luyện", "Practice")), GAMES = { 5: L("Cầu lông", "Badminton"), 2: L("Heo ăn cầu", "Piggy") };   // chơi với câu của Part
  function partsHtml() {
    const q = FC.prac().q;
    const part = (p) => {
      const st = FC.stats(bank[p], q);
      const rows = Object.keys(TAGS).filter((t) => bank[p].some((i) => i.tag === t)).map((t) => {
        const s = FC.stats(bank[p].filter((i) => i.tag === t), q), v = pct(s.k, s.n);
        return `<button type="button" class="pr-row is-pick" data-tog="${p}" data-tag="${t}" aria-pressed="${sel[p].has(t)}"><span class="pr-row-t"><i class="pr-tick" aria-hidden="true"></i><span>${esc(TAGS[t])} <span class="text-muted-foreground" data-num>${s.total}</span></span></span><span class="pr-meter" aria-hidden="true"><i style="width:${v}%"></i></span><span class="pr-row-n" data-num>${s.n ? L(`${v}% đúng`, `${v}% right`) : L("Chưa làm", "Not started")}</span></button>`;
      }).join("");
      return `<section class="card" data-size="sm"><section class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">${partIc(p)}<div class="min-w-0 flex-1"><h2 class="font-semibold">Part ${p} <span class="text-muted-foreground text-sm font-normal">${esc(PARTS[p].name)}</span></h2><p class="text-muted-foreground text-sm"><span data-num>${st.done}/${st.total}</span>${st.n ? ` · <span data-num>${pct(st.k, st.n)}%</span> ${L("đúng", "right")}` : ""}${st.w ? ` · <button type="button" class="underline underline-offset-4" data-go="${p}" data-wrong="1">${L(`${st.w} câu sai`, `${st.w} to redo`)}</button>` : ""}</p></div>
        ${GAMES[p] ? `<button type="button" class="btn" data-variant="outline" data-game="${p}">${GAMES[p]}</button>` : ""}<button type="button" class="btn" data-go="${p}">${goLabel(p)}</button></div>
        <details class="pr-types"${sel[p].size ? " open" : ""}><summary>${L("Chọn dạng câu", "Question types")}</summary><div>${rows}</div></details></section></section>`;
    };
    const runs = FC.prac().runs.slice(-3).reverse();
    return `<div class="flex flex-wrap items-center gap-3">
      ${seg("mode", [["step", L("Từng câu", "Step by step")], ["timed", L("Bấm giờ", "Timed")]], opt.mode, L("Cách làm", "Mode"))}
      ${seg("n", COUNTS.map((n) => [n, String(n)]), opt.n, L("Số câu", "Number of questions"))}</div>
      <div class="pt-grid">${ALL.map(part).join("")}
      ${runs.length ? `<section class="card" data-size="sm"><section><h2 class="mb-1 font-semibold">${L("Gần đây", "Recent")}</h2>${runs.map((r) => `<p class="pr-run"><span>${r.part ? `Part ${r.part}` : L("Thi thử", "Mock test")} · ${r.mode === "timed" ? L("Bấm giờ", "Timed") : L("Từng câu", "Step by step")}</span><span data-num>${r.k}/${r.n} · ${mmss(r.sec)}</span></p>`).join("")}</section></section>` : ""}</div>`;
  }

  // ---- Làm bài. kind: "part" (Luyện đề) · "gram" (ngữ pháp) · "word" (kiểm tra chặng, không ghi vào sổ lỗi). key = việc của lộ trình cần ghi điểm
  function start(part, o) {
    const mode = o.wrong || o.key || o.n ? "step" : opt.mode;   // ôn lỗi sai và bài của chặng luôn xem lời giải ngay
    const s = { kind: "part", part, mode, key: o.key, title: `Part ${part} · ${o.wrong ? L("Ôn lỗi sai", "Mistakes") : o.tag && o.tag.length ? (Array.isArray(o.tag) ? (o.tag.length > 1 ? L(`${o.tag.length} dạng`, `${o.tag.length} types`) : TAGS[o.tag[0]]) : TAGS[o.tag]) : PARTS[part].name}` };
    if (sets[part]) {   // Part 6, 7: list = mọi câu nối tiếp, sets[k] = { set, from, to } trỏ vào list
      let at = 0; s.sets = FC.pickSets(sets[part], FC.prac().q, o.key ? 8 : o.n || opt.n, o).map((x) => ({ part, set: x.set, items: x.items, from: at, to: (at += x.items.length) }));
      s.list = s.sets.flatMap((x) => x.items);
    } else s.list = FC.pick(bank[part], FC.prac().q, o.key ? 10 : o.n || opt.n, o);
    begin(s);
  }
  function startGrammar() { const g = lesson; begin({ kind: "gram", mode: "step", key: g.id, title: g.title, list: g.items.slice() }); }
  async function startTest(n) {
    const list = await FC.wordQuiz(road[n - 1].w, 10);
    if (!list.length) { FC.ui.toast(L("Chưa tải được bài học", "Couldn't load lessons"), L("Kiểm tra mạng rồi thử lại.", "Check your connection and try again."), "warning"); return; }
    if (S || $("scr-toeic").hidden) return;
    begin({ kind: "word", mode: "step", key: FC.roadKey(n, "t"), title: L(`Kiểm tra chặng ${n}`, `Stage ${n} check`), list });
  }
  function begin(s) {
    if (!s.list.length) { home(); return; }
    FC.enter();
    S = Object.assign({ i: 0, pick: [], t0: Date.now(), end: 0, done: false, split: -1 }, s); lesson = null;
    clearInterval(tick);
    if (S.mode === "timed") { if (!S.end) S.end = Date.now() + S.list.length * PARTS[S.part].sec * 1000; clock(); tick = setInterval(clock, 500); }
    $("pr-clock").hidden = S.mode !== "timed"; $("pr-bar").hidden = false;
    question();
  }
  // ---- Thi thử. Bài dở lưu trên thiết bị: { v, size, ids: [[part, [mã câu]]], i, pick, phase, left, used }
  const MOCK = {
    full: { n: { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 }, L: 2700, R: 4500, name: L("Đủ đề", "Full test"), info: L("200 câu · 120 phút", "200 questions · 120 min") },
    short: { n: { 1: 2, 2: 6, 3: 6, 4: 6, 5: 8, 6: 4, 7: 14 }, L: 720, R: 1080, name: L("Đề ngắn", "Short test"), info: L("Khoảng 50 câu · 30 phút", "About 50 questions · 30 min") },
  };
  const mockKey = () => "ets-fc-mock:" + FC.user();
  function mockLoad() { try { const m = JSON.parse(localStorage.getItem(mockKey())); return m && m.v === 1 && MOCK[m.size] && Array.isArray(m.ids) ? m : null; } catch (e) { return null; } }
  function mockDrop() { try { localStorage.removeItem(mockKey()); } catch (e) {} }
  function mockSave() {
    if (!S || S.kind !== "mock" || S.done) return;
    const m = { v: 1, size: S.size, form: S.form, ids: S.sets.map((c) => [c.part, c.items.map((i) => i.id)]), i: S.i, pick: S.pick, phase: S.phase, left: Math.max(1, Math.round((S.end - Date.now()) / 1000)), used: S.used };
    try { localStorage.setItem(mockKey(), JSON.stringify(m)); } catch (e) {}
  }
  function mockHtml() {
    const m = mockLoad(), runs = FC.prac().runs.filter((r) => !r.part).reverse().slice(0, 6);
    const row = (name, info, attr) => `<div class="pr-task"><div class="min-w-0 flex-1"><h2 class="text-lg font-semibold">${esc(name)}</h2><p class="text-muted-foreground text-sm">${info}</p></div><button type="button" class="btn" ${m ? 'data-variant="outline"' : ""} ${attr}>${L("Bắt đầu", "Start")}</button></div>`;
    const best = (f) => { const k = Math.max(-1, ...runs.filter((r) => r.f === f).map((r) => r.k)); return k < 0 ? "" : ` · ${L("cao nhất", "best")} <span data-num>${k}/200</span>`; };
    return `<section class="card" data-size="sm"><section class="space-y-3">${m ? `<div class="pr-wrong"><span>${esc(mockName(m.size, m.form))}: ${m.phase === "L" ? L("đang phần nghe", "in listening") : L("đang phần đọc", "in reading")}, ${L("còn", "")} <b data-num>${mmss(m.left)}</b>${L("", " left")}</span><button type="button" class="btn" data-size="sm" data-mock="resume">${L("Làm tiếp", "Resume")}</button></div>` : ""}
      <div>${tests.map((_, i) => row(mockName("full", i + 1), esc(MOCK.full.info) + best(i + 1), `data-mock="full" data-form="${i + 1}"`)).join("")}${row(MOCK.short.name, esc(MOCK.short.info), 'data-mock="short"')}</div>
      <p class="q-sub">${L("Phần nghe không tua lại. Thoát thì đồng hồ dừng.", "No going back in listening. Leaving pauses the clock.")}</p>
      ${runs.length ? `<section><h2 class="mb-2 text-lg font-semibold">${L("Đã làm", "Finished")}</h2>${runs.map((r) => `<p class="pr-run"><span data-num>${esc(new Date(r.t).toLocaleDateString())}${r.f ? ` · ${mockName("full", r.f)}` : ""}</span><span data-num>${r.k}/${r.n} · ${mmss(r.sec)}</span></p>`).join("")}</section>` : ""}</section></section>`;
  }
  const mockName = (size, form) => (size === "full" && form ? L(`Đề ${form}`, `Test ${form}`) : MOCK[size].name);
  function mockNew(size, form) {
    const q = FC.prac().q, out = [];
    if (form) {   // đề cố định
      const by = (p, id) => bank[p].find((x) => x.id === id);
      for (const p of ALL) { const ids = tests[form - 1][p]; if (sets[p]) out.push(...sets[p].filter((s) => ids.includes(s.items[0].id)).map((s) => ({ part: p, set: s, items: s.items })).sort((a, b) => a.set.docs.length - b.set.docs.length)); else out.push(...ids.map((id) => ({ part: p, set: null, items: [by(p, id)] }))); }
      mockRun(size, out, { i: 0, pick: [], phase: "L", left: MOCK[size].L, used: 0, form }); return;
    }
    for (const p of ALL) {
      const n = MOCK[size].n[p];
      if (sets[p]) out.push(...FC.pickSets(sets[p], q, n, {}).map((x) => ({ part: p, set: x.set, items: x.items })).sort((a, b) => a.set.docs.length - b.set.docs.length));   // bài đôi của Part 7 đứng sau
      else out.push(...FC.pick(bank[p], q, n, {}).map((it) => ({ part: p, set: null, items: [it] })));
    }
    mockRun(size, out, { i: 0, pick: [], phase: "L", left: MOCK[size].L, used: 0 });
  }
  function mockResume() {
    const m = mockLoad(); if (!m) { home(); return; }
    const out = m.ids.map(([p, ids]) => { const items = ids.map((id) => bank[p] && bank[p].find((x) => x.id === id)); return { part: p, items, set: sets[p] ? sets[p].find((s) => s.items.includes(items[0])) : null }; });
    if (out.some((c) => c.items.some((x) => !x) || (sets[c.part] && !c.set)) || !out[m.i]) { mockDrop(); home(); return; }   // đề đã đổi, bài dở không khớp nữa
    mockRun(m.size, out, m);
  }
  function mockRun(size, screens, m) {
    let at = 0; for (const c of screens) { c.from = at; at += c.items.length; c.to = at; }
    begin({ kind: "mock", part: 0, mode: "timed", size, form: m.form || 0, title: `${L("Thi thử", "Mock test")} · ${mockName(size, m.form)}`, sets: screens, list: screens.flatMap((c) => c.items), split: screens.findIndex((c) => c.part > 4),
      i: m.i, pick: m.pick.map((x) => (x == null ? undefined : x)), phase: m.phase, used: m.used, end: Date.now() + m.left * 1000 });
  }
  function toReading() {
    S.used += MOCK[S.size].L - Math.max(0, Math.round((S.end - Date.now()) / 1000)); S.phase = "R"; S.i = S.split; S.end = Date.now() + MOCK[S.size].R * 1000;
    mockSave(); clock(); question();
  }
  /** kết quả đề thi: nghe, đọc, từng Part */
  function mockSum() {
    const row = (name, a) => { const k = a.filter((i) => S.pick[i] === S.list[i].a).length; return `<div class="pr-row"><span class="pr-row-t">${name}</span><span class="pr-meter" aria-hidden="true"><i style="width:${pct(k, a.length)}%"></i></span><span class="pr-row-n" data-num>${k}/${a.length}</span></div>`; };
    const ix = (f) => S.sets.filter(f).flatMap((c) => c.items.map((_, j) => c.from + j));
    return `<div>${row(`<b>${L("Phần nghe", "Listening")}</b>`, ix((c) => c.part <= 4))}${row(`<b>${L("Phần đọc", "Reading")}</b>`, ix((c) => c.part > 4))}${ALL.map((p) => row(`Part ${p} · ${esc(PARTS[p].name)}`, ix((c) => c.part === p))).join("")}</div>`;
  }

  function clock() {
    if (!S || S.done || S.mode !== "timed") { clearInterval(tick); return; }
    const left = Math.max(0, Math.ceil((S.end - Date.now()) / 1000)); $("pr-clock").textContent = mmss(left);
    if (!left) { if (S.phase === "L") toReading(); else finish(); return; }
    if (S.kind === "mock" && left % 5 === 0) mockSave();
  }
  function bar(v) { const b = $("pr-bar"); b.setAttribute("aria-valuenow", v); b.setAttribute("aria-label", L("Tiến độ bài làm", "Progress")); b.firstElementChild.style.width = v + "%"; }
  // ---- Part 6, 7: một màn = một bài đọc với mọi câu của nó; S.i = số thứ tự bài
  const docHtml = (set, gap) => set.docs.map((d) => `<article class="pr-doc"><p class="pr-doc-t">${esc(d.type)}</p>${d.head.length ? `<div class="pr-doc-h">${d.head.map(([a, b]) => `<p>${a ? `<span class="text-muted-foreground">${esc(a)}:</span> ` : ""}<b>${esc(b)}</b></p>`).join("")}</div>` : ""}${d.body.map((p) => (Array.isArray(p)
    ? `<div class="pr-tbl"><table>${p.map((r, i) => `<tr>${r.map((c) => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join("")}</tr>`).join("")}</table></div>`
    : `<p>${esc(p).replace(/\n/g, "<br>").replace(/\[\[(\d)\]\]/g, (_, n) => gap(Number(n)))}</p>`)).join("")}</article>`).join("");
  const lineHtml = (set) => `<div class="pr-script">${set.lines.map(([who, , en, vi], i) => `<button type="button" class="pr-line" data-line="${i}" aria-label="${esc(L("Nghe câu: ", "Play: ") + en)}"><span class="pr-who">${new Set(set.lines.map((x) => x[0])).size > 1 ? (who === "W" ? L("Nữ", "W") : L("Nam", "M")) : i + 1}</span><span><span lang="en">${esc(en)}</span><span class="text-muted-foreground">${esc(vi)}</span></span></button>`).join("")}</div>`;
  const viHtml = (set) => set.lines ? `<h3 class="pr-qh">${L("Lời thoại, bấm một câu để nghe lại", "Transcript, tap a line to hear it")}</h3>${lineHtml(set)}` : `<details class="pr-vi"><summary>${L("Bản dịch", "Vietnamese translation")}</summary>${set.vi.map((p) => `<p>${esc(p)}</p>`).join("")}</details>`;
  const qName = (it) => (it.img ? L(`Tranh ${Number(it.id.slice(3))}`, `Picture ${Number(it.id.slice(3))}`) : it.q ? `${it.n}. ${esc(it.q)}` : L(`Chỗ trống ${it.n}`, `Blank ${it.n}`));
  const solved = (set) => docHtml(set, (n) => `<span class="pr-gap is-filled">${esc(set.items[n - 1].o[set.items[n - 1].a])}</span>`);
  function setScreen() {
    hush(); const c = S.sets[S.i], timed = S.mode === "timed", au = c.set.lines, ask = new Set(c.items.map((i) => i.n));
    head(S.title, S.kind === "mock" ? `Part ${c.part} · ` + L(`Câu ${c.from + 1}–${c.to}/${S.list.length}`, `Questions ${c.from + 1}–${c.to}/${S.list.length}`) : L(`Bài ${S.i + 1}/${S.sets.length} · Câu ${c.from + 1}–${c.to}/${S.list.length}`, `Text ${S.i + 1}/${S.sets.length} · Questions ${c.from + 1}–${c.to}/${S.list.length}`));
    bar(pct(c.from, S.list.length));
    const gap = (n) => { const it = c.set.items[n - 1]; return ask.has(n) ? `<span class="pr-gap" data-gap="${n}">(${n})</span>` : `<b>${esc(it.o[it.a])}</b>`; };
    body.innerHTML = `<div class="pr-set"><div class="pr-pass" lang="en" ${au ? "" : `tabindex="0" aria-label="${L("Bài đọc", "Text")}"`}>${au ? `<div class="pr-listen" lang="vi"><p class="text-lg font-medium">${partNow() === 3 ? L("Nghe hội thoại, trả lời các câu bên dưới", "Listen to the conversation and answer below") : L("Nghe bài nói, trả lời các câu bên dưới", "Listen to the talk and answer below")}</p>${timed ? "" : `<button type="button" class="btn" data-variant="outline" id="pr-again">${L("Nghe lại", "Play again")}</button>`}</div>` : ""}${docHtml(c.set, gap)}<div id="pr-setvi" lang="vi"></div></div>
      <div class="pr-qs">${c.items.map((it, k) => `<section data-qi="${c.from + k}"><h3 class="pr-qh">${qName(it)}</h3><div class="grid gap-2">${it.o.map((o, i) => `<button type="button" class="btn qz-opt w-full" data-variant="outline" data-opt="${i}"><kbd class="kbd me-2 shrink-0">${ABC[i]}</kbd><span>${esc(o)}</span></button>`).join("")}</div><div class="pr-qfb" aria-live="polite"></div></section>`).join("")}</div></div>`;
    foot(timed ? setNext() : ""); top(); if (timed) repaint(); if (au) playSet(c.set);
  }
  /** bấm giờ: tô lại lựa chọn đã có (lùi câu, làm tiếp bài dở) */
  function repaint() { const c = scr(); if (c && c.set) { for (let j = c.from; j < c.to; j++) if (S.pick[j] != null) setAnswer(j, S.pick[j]); } else if (S.pick[qi()] != null) answer(S.pick[qi()]); }
  const sayLine = ([, voice, en], engine) => new Promise((ok) => FC.say(en, engine, ok, voice));
  async function playSet(set) {
    hush(); FC.muteHint(); const run = talk, live = () => run === talk && S, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const engine = set.lines.every((l) => FC.hasClip(l[2], l[1])) ? "" : "voice";
    await wait(500);
    for (const l of set.lines) { if (!live()) return; await sayLine(l, engine); if (!live()) return; await wait(350); }
  }
  const setNext = () => (last() ? (S.mode === "timed" ? L("Nộp bài", "Submit") : L("Xem kết quả", "See results")) : S.i + 1 === S.split ? L("Sang phần đọc", "Go to reading") : L("Tiếp", "Next"));
  const setDone = () => { const c = S.sets[S.i]; for (let j = c.from; j < c.to; j++) if (S.pick[j] == null) return false; return true; };
  function setAnswer(j, i) {
    const c = S.sets[S.i], it = S.list[j], sec = body.querySelector(`[data-qi="${j}"]`); if (S.done || !sec || !it.o[i]) return;
    const btns = sec.querySelectorAll("[data-opt]"), gap = !it.q && body.querySelector(`[data-gap="${it.n}"]`);
    if (S.mode === "timed") { S.pick[j] = i; mockSave(); btns.forEach((b, k) => { b.classList.toggle("is-picked", k === i); b.setAttribute("aria-pressed", k === i); }); if (gap) gap.textContent = it.o[i]; return; }
    if (S.pick[j] != null) return;
    const ok = i === it.a, was = FC.prac().q[it.id], inBook = !!(was && was.w); S.pick[j] = i; FC.record([{ id: it.id, ok }]);
    btns.forEach((b, k) => { b.disabled = true; if (k === it.a) b.dataset.state = "correct"; else if (k === i) b.dataset.state = "wrong"; });
    if (gap) { gap.textContent = it.o[it.a]; gap.classList.add("is-filled"); }
    sec.querySelector(".pr-qfb").innerHTML = verdict(ok, inBook, FC.prac().q[it.id]) + explain(it, i);
    if (setDone()) {
      const words = FC.words((c.set.lines ? c.set.lines.map((l) => l[2]) : c.set.docs.flatMap((d) => d.body.filter((p) => typeof p === "string"))).join(" ").replace(/\[\[\d\]\]/g, " ")).slice(0, 6);
      if (c.set.lines || !matchMedia("(min-width: 900px)").matches) body.querySelector(".pr-qs").append($("pr-setvi"));   // màn hẹp: bản dịch nằm sau câu cuối
      $("pr-setvi").innerHTML = viHtml(c.set) + wordsHtml(words); foot(setNext()); $("pr-next").focus({ preventScroll: true });
    }
  }
  function question() {
    if (S.sets && scr().set) { setScreen(); return; }
    hush(); const at = qi(), it = S.list[at], p2 = partNow() <= 2 && !!it.ov, timed = S.mode === "timed";
    head(S.title, (S.kind === "mock" ? `Part ${partNow()} · ` : "") + L(`Câu ${at + 1}/${S.list.length}`, `Question ${at + 1}/${S.list.length}`));
    bar(pct(at, S.list.length));
    body.innerHTML = `<div class="space-y-4">
      ${p2 ? `<div class="pr-listen"><p class="text-lg font-medium" id="pr-q">${it.img ? L("Nghe bốn câu, chọn câu đúng với tranh", "Listen and choose the sentence that fits") : L("Nghe câu hỏi, chọn câu trả lời", "Listen and choose the best response")}</p>${timed ? "" : `<button type="button" class="btn" data-variant="outline" id="pr-again">${L("Nghe lại", "Play again")}</button>`}</div>${imgHtml(it)}`
        : S.kind === "word" ? `<div><p class="text-3xl font-semibold tracking-tight" id="pr-q" lang="en">${esc(it.q)}</p><p class="text-muted-foreground">${esc(it.sub)}</p></div>` : `<p class="pr-q" id="pr-q">${esc(it.q).replace("___", '<span class="pr-gap" aria-label="' + L("chỗ trống", "blank") + '"></span>')}</p>`}
      <div class="grid gap-2" id="pr-opts">${it.o.map((o, i) => `<button type="button" class="btn qz-opt w-full" data-variant="outline" data-opt="${i}"><kbd class="kbd me-2 shrink-0">${ABC[i]}</kbd><span>${p2 ? "" : esc(o)}</span></button>`).join("")}</div>
      <div id="pr-fb" aria-live="polite"></div></div>`;
    foot(timed ? (last() ? L("Nộp bài", "Submit") : S.i + 1 === S.split ? L("Sang phần đọc", "Go to reading") : L("Câu tiếp", "Next")) : "");
    top(); if (timed) repaint(); if (p2) play(it);
  }
  const imgHtml = (it) => (it.img ? `<img class="pr-img" src="assets/practice/p1/${it.img}?v=${FC.ver}" alt="${L("Tranh của câu hỏi", "Question picture")}" width="800" height="520">` : "");
  /** Part 2: câu hỏi → nghỉ → "A" + lựa chọn… Thiếu mp3 của một câu thì cả lượt dùng giọng trình duyệt cho đồng nhất */
  async function play(it) {
    hush(); FC.muteHint(); const run = talk, live = () => run === talk && S;
    const engine = [...(it.q ? [it.q] : []), ...it.o, ...ABC.slice(0, it.o.length)].every((t) => FC.hasClip(t)) ? "" : "voice";
    const say = (t) => new Promise((ok) => FC.say(t, engine, ok)), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    await wait(350); if (!live()) return;
    if (it.q) { await say(it.q); if (!live()) return; await wait(700); }
    for (let i = 0; i < it.o.length; i++) {
      if (!live()) return; const b = body.querySelector(`[data-opt="${i}"]`); if (b) b.classList.add("is-saying");
      await say(ABC[i]); if (!live()) return; await wait(120); if (!live()) return; await say(it.o[i]); if (!live()) return;
      if (b) b.classList.remove("is-saying"); await wait(450);
    }
  }
  function answer(i) {
    if (!S || S.done || !(i >= 0) || i >= S.list[qi()].o.length) return;
    if (S.mode === "timed") {
      S.pick[qi()] = i; mockSave();
      body.querySelectorAll("[data-opt]").forEach((b, j) => { b.classList.toggle("is-picked", j === i); b.setAttribute("aria-pressed", j === i); });
      return;
    }
    if (S.pick[S.i] != null) return;
    const it = S.list[S.i], ok = i === it.a; S.pick[S.i] = i; hush();
    const word = S.kind === "word", was = FC.prac().q[it.id], inBook = !word && !!(was && was.w);
    if (!word) FC.record([{ id: it.id, ok }]);
    const now = FC.prac().q[it.id];
    body.querySelectorAll("[data-opt]").forEach((b, j) => { b.disabled = true; if (j === it.a) b.dataset.state = "correct"; else if (j === i) b.dataset.state = "wrong"; if (it.ov) b.lastElementChild.textContent = it.o[j]; });
    if (it.ov) { if (it.q) $("pr-q").textContent = it.q; }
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
    if (T) { talkNext(); return; }
    if (lesson) { startGrammar(); return; }
    if (!S) return;
    if (S.done) { home(); return; }
    if (S.mode === "step" && (S.sets ? !setDone() : S.pick[S.i] == null)) return;
    if (S.i + 1 === S.split && S.phase === "L") { toReading(); return; }
    if (last()) {
      const blank = S.kind === "mock" ? S.list.filter((_, j) => S.pick[j] == null).length : 0;
      if (blank && Date.now() - leaveAt > 5000) { leaveAt = Date.now(); foot(L(`Còn ${blank} câu trống, bấm lần nữa để nộp`, `${blank} left blank, press again to submit`)); return; }
      leaveAt = 0; finish(); return;
    }
    S.i++; mockSave(); question();
  }

  // ---- Kết quả
  function finish() {
    if (!S || S.done) return;
    S.done = true; clearInterval(tick); hush(); $("pr-clock").hidden = true; bar(100);
    const mock = S.kind === "mock"; if (mock) mockDrop();
    const sec = mock ? S.used + MOCK[S.size].R - Math.max(0, Math.round((S.end - Date.now()) / 1000)) : Math.round((Math.min(Date.now(), S.end || Infinity) - S.t0) / 1000), k = S.list.filter((it, i) => S.pick[i] === it.a).length, n = S.list.length;
    const ans = S.mode === "timed" ? S.list.map((it, i) => ({ id: it.id, ok: S.pick[i] === it.a, i })).filter((a) => S.pick[a.i] != null) : [];
    if (S.kind === "part" || mock) FC.record(ans, Object.assign({ part: S.part, mode: S.mode, n, k, sec }, S.form ? { f: S.form, pk: ALL.map((p) => S.sets.filter((c) => c.part === p).reduce((a, c) => a + c.items.filter((it, j) => S.pick[c.from + j] === it.a).length, 0)) } : {}));
    const pass = S.key && (S.kind === "part" || pct(k, n) >= FC.PASS); if (S.key) FC.mark(S.key, pct(k, n));
    head(S.title, L("Kết quả", "Results"));
    const blank = S.list.filter((_, i) => S.pick[i] == null).length; missed = S.kind === "word" ? S.list.filter((it, i) => S.pick[i] !== it.a).map((it) => it.id) : FC.missWords(S.list.filter((it, i) => S.pick[i] != null && S.pick[i] !== it.a)); const miss = missed;
    const face = pct(k, n) >= 80 ? "happy" : pct(k, n) >= 50 ? "idle" : "surprised";
    body.innerHTML = `<div class="space-y-4"><div class="pr-score"><span class="p04 h-24 w-24" id="pr-face" aria-hidden="true"></span><div><p class="text-3xl font-semibold" data-num>${k}/${n}</p><p class="text-muted-foreground text-sm"><span data-num>${mmss(sec)}</span>${blank ? ` · ${L(`${blank} câu bỏ trống`, `${blank} left blank`)}` : ""}</p>${S.key ? `<p class="mt-1 font-medium ${pass ? "gm-ok" : "gm-bad"}">${pass ? (S.kind === "part" ? L("Đã xong", "Done") : L("Đạt", "Passed")) : L(`Chưa đạt, cần ${FC.PASS}%`, `Not yet, ${FC.PASS}% needed`)}</p>` : ""}</div></div>
      ${miss.length ? `<div class="pr-wrong"><span>${L(`Chơi với ${miss.length} từ trong câu vừa sai`, `Play with ${miss.length} word${miss.length > 1 ? "s" : ""} from what you missed`)}</span><div class="flex flex-wrap gap-2">${FC.playBtns(miss)}</div></div>` : ""}
      ${mock ? mockSum() + `<h2 class="text-lg font-semibold">${L("Câu cần xem lại", "Questions to review")}</h2>` : ""}
      ${(S.sets || [{ from: 0, to: n }]).filter((c) => !mock || c.items.some((it, j) => S.pick[c.from + j] !== it.a)).map((c) => `${c.set ? `<details class="pr-vi" data-scr="${S.sets.indexOf(c)}"><summary>${mock ? `Part ${c.part} · ` : ""}${esc(c.set.title)}</summary><div lang="en">${solved(c.set)}</div>${viHtml(c.set)}</details>` : ""}<div>${S.list.slice(c.from, c.to).map((it, j) => { const i = c.from + j; const ok = S.pick[i] === it.a, no = S.pick[i] == null; if (mock && ok) return ""; return `<details class="pr-item"><summary><span class="${ok ? "gm-ok" : no ? "text-muted-foreground" : "gm-bad"} pr-mark">${ok ? L("Đúng", "Right") : no ? L("Bỏ trống", "Blank") : L("Sai", "Wrong")}</span><span>${it.n || it.img ? qName(it) : esc(it.q.replace("___", "____"))}</span></summary><div class="pr-item-b">${imgHtml(it)}${explain(it, S.pick[i])}</div></details>`; }).join("")}</div>`).join("")}</div>`;
    FC.face($("pr-face"), face);
    foot(origin === "plan" ? L("Về Lộ trình", "Back to plan") : tab === "road" ? L("Về Từ vựng", "Back to vocabulary") : tab === "grammar" ? L("Về Ngữ pháp", "Back to grammar") : tab === "mock" ? L("Về Thi thử", "Back to mock test") : L("Về Theo Part", "Back to Parts")); top();
  }
  // ---- Nghe nói: chính tả + shadowing, câu lấy từ Part 1–4. T = { act, part, no, title, list: [{ en, vi, voice }], i, k, n, said, tried, done }
  const talkOpt = { act: "dict", part: 1 }, AVA = "en-US-AvaNeural", rec = { on: null, stream: null, url: "", au: null };
  const talkKey = (act, part, no) => `${act === "dict" ? "d" : "h"}${part}-${String(no).padStart(2, "0")}`;
  /** các bài của một Part: tranh / 5 cặp hỏi – đáp / hội thoại / bài nói */
  function units(p) {
    const one = (en, vi, voice) => ({ en, vi, voice: voice || AVA });
    if (p === 1) return bank[1].map((x, i) => ({ title: L(`Tranh ${i + 1}`, `Picture ${i + 1}`), img: x, list: x.o.map((o, j) => one(o, x.ov[j])) }));
    if (p === 2) return Array.from({ length: Math.ceil(bank[2].length / 5) }, (_, i) => ({ title: L(`Câu ${i * 5 + 1}–${i * 5 + 5}`, `Questions ${i * 5 + 1}–${i * 5 + 5}`), list: bank[2].slice(i * 5, i * 5 + 5).flatMap((x) => [one(x.q, x.vi), one(x.o[x.a], x.ov[x.a])]) }));
    return sets[p].map((s) => ({ title: s.title, list: s.lines.map(([, v, en, vi]) => one(en, vi, v)) }));
  }
  function talkHtml() {
    const { act, part } = talkOpt, r = FC.prac().road;
    const sg = (attr, items, cur, label) => `<div class="seg" role="radiogroup" aria-label="${esc(label)}">${items.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === cur}" data-${attr}="${v}">${esc(t)}</button>`).join("")}</div>`;
    return `<div class="flex flex-wrap items-center gap-3">${sg("act", [["dict", L("Chính tả", "Dictation")], ["shadow", "Shadowing"]], act, L("Cách luyện", "Activity"))}${sg("tpart", [1, 2, 3, 4].map((p) => [p, `Part ${p}`]), part, "Part")}</div>
      <section class="card" data-size="sm"><section class="ls-grid is-3">${units(part).map((u, i) => { const d = r[talkKey(act, part, i + 1)]; return `<button type="button" class="pr-row is-lesson" data-unit="${i + 1}"><span class="pr-row-t">${i + 1}. ${esc(u.title)}</span><span class="pr-row-n" data-num>${d ? (act === "dict" ? L(`${d.s}% đúng`, `${d.s}% right`) : L(`Đã nói ${d.s}%`, `${d.s}% spoken`)) : L(`${u.list.length} câu`, `${u.list.length} lines`)}</span></button>`; }).join("")}</section></section>`;
  }
  function startTalk(no) {
    const { act, part } = talkOpt, u = units(part)[no - 1]; if (!u) return;
    T = { act, part, no, title: `${act === "dict" ? L("Chính tả", "Dictation") : "Shadowing"} · ${u.title}`, img: u.img, list: u.list, i: 0, k: 0, n: 0, said: new Set(), tried: false, done: false };
    FC.enter(); $("pr-bar").hidden = false; talkScreen();
  }
  function talkSay(rate) { hush(); FC.muteHint(); const x = T.list[T.i]; FC.say(x.en, FC.hasClip(x.en, x.voice) ? "" : "voice", () => {}, x.voice, rate); }
  const tBtn = (t, label, v) => `<button type="button" class="btn" ${v ? `data-variant="${v}"` : ""} data-t="${t}">${label}</button>`;
  function talkScreen() {
    recDrop(); T.tried = false; const x = T.list[T.i], dict = T.act === "dict";
    head(T.title, L(`Câu ${T.i + 1}/${T.list.length}`, `Line ${T.i + 1}/${T.list.length}`)); bar(pct(T.i, T.list.length));
    body.innerHTML = `<div class="space-y-4">${T.img ? imgHtml(T.img) : ""}
      ${dict ? "" : `<div><p class="pr-q" lang="en">${esc(x.en)}</p><p class="q-sub">${esc(x.vi)}</p></div>`}
      <div class="flex flex-wrap gap-2">${tBtn("play", dict ? L("Nghe", "Play") : L("Nghe mẫu", "Hear it"), dict ? "" : "outline")}${tBtn("slow", L("Nghe chậm", "Slower"), "outline")}${dict ? "" : tBtn("rec", L("Thu âm", "Record"))}</div>
      ${dict ? `<div><label class="mb-1 block text-sm font-medium" for="pr-type">${L("Gõ câu bạn nghe được", "Type what you hear")}</label><textarea class="textarea pr-type" id="pr-type" rows="2" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></div>` : ""}
      <div id="pr-talk" aria-live="polite"></div></div>`;
    foot(dict ? L("Kiểm tra", "Check") : talkLabel()); top();
    if (dict) { $("pr-type").focus({ preventScroll: true }); $("pr-type").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); talkNext(); } }); }
    setTimeout(() => { if (T && T.list[T.i] === x && !T.tried && !rec.on) talkSay(); }, 300);
  }
  const talkLabel = () => (T.i === T.list.length - 1 ? L("Xem kết quả", "See results") : L("Câu tiếp", "Next"));
  function talkCheck() {
    const x = T.list[T.i], typed = $("pr-type").value; if (!typed.trim()) { talkSay(); $("pr-type").focus(); return; }
    const d = FC.diff(x.en, typed), all = d.k === d.n && !d.extra.length; hush();
    if (!T.tried) { T.tried = true; T.k += Math.max(0, d.k - Math.max(0, d.extra.length - (d.n - d.k))); T.n += d.n; FC.tick(); }   // từ gõ thừa cũng trừ
    $("pr-talk").innerHTML = `<div class="space-y-2"><p class="font-medium ${all ? "gm-ok" : "gm-bad"}">${all ? L("Đúng hết.", "All correct.") : L(`Đúng ${d.k}/${d.n} từ.`, `${d.k}/${d.n} words right.`)}</p>
      <p class="pr-dict" lang="en">${d.words.map((w) => (w.ok ? esc(w.t) : `<mark>${esc(w.t)}</mark>`)).join(" ")}</p>${d.extra.length ? `<p class="q-sub">${L("Bạn gõ:", "You typed:")} <s lang="en">${esc(d.extra.join(" "))}</s></p>` : ""}<p class="q-sub">${esc(x.vi)}</p>${all ? "" : tBtn("again", L("Gõ lại câu này", "Try again"), "outline")}</div>`;
    foot(talkLabel()); $("pr-next").focus({ preventScroll: true });
  }
  function talkNext() {
    if (T.done) { home("talk"); return; }
    if (T.act === "dict" && (!T.tried || (T.retry && document.activeElement === $("pr-type")))) { T.retry = false; talkCheck(); return; }
    T.retry = false; if (T.i < T.list.length - 1) { hush(); T.i++; talkScreen(); return; }
    hush(); recDrop(true); T.done = true; bar(100);
    const dict = T.act === "dict", s = dict ? pct(T.k, T.n) : pct(T.said.size, T.list.length); if (dict || s) FC.mark(talkKey(T.act, T.part, T.no), s);
    head(T.title, L("Kết quả", "Results"));
    body.innerHTML = `<div class="space-y-4"><div class="pr-score"><span class="p04 h-24 w-24" id="pr-face" aria-hidden="true"></span><div><p class="text-3xl font-semibold" data-num>${dict ? s + "%" : `${T.said.size}/${T.list.length}`}</p><p class="text-muted-foreground text-sm">${dict ? L("từ nghe đúng ở lần gõ đầu", "words right on the first try") : L("câu đã thu âm", "lines recorded")}</p></div></div>
      <div>${T.list.map((x) => `<p class="pr-doneline"><span lang="en">${esc(x.en)}</span><span class="text-muted-foreground">${esc(x.vi)}</span></p>`).join("")}</div></div>`;
    FC.face($("pr-face"), s >= 80 ? "happy" : "idle"); foot(origin === "plan" ? L("Về Lộ trình", "Back to plan") : L("Về Nghe nói", "Back to Listen & speak")); top();
  }
  /** bỏ bản thu; all = tắt luôn micro. Bản thu chỉ ở bộ nhớ trang */
  function recDrop(all) {
    if (rec.on) { rec.on.onstop = null; try { rec.on.stop(); } catch (e) {} rec.on = null; }
    if (rec.au) { rec.au.pause(); rec.au = null; } if (rec.url) { URL.revokeObjectURL(rec.url); rec.url = ""; }
    if (all && rec.stream) { rec.stream.getTracks().forEach((t) => t.stop()); rec.stream = null; }
  }
  function myVoice() { return new Promise((ok) => { if (!rec.url) { ok(); return; } if (rec.au) rec.au.pause(); rec.au = new Audio(rec.url); rec.au.onended = rec.au.onerror = ok; rec.au.play().catch(ok); }); }
  async function talkRec() {
    const b = body.querySelector('[data-t="rec"]'); if (rec.on) { rec.on.stop(); return; }
    hush(); const at = T, i = T.i;
    try { if (!rec.stream) rec.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); if (T !== at || T.i !== i) { if (!T) recDrop(true); return; } recDrop(); rec.on = new MediaRecorder(rec.stream); }
    catch (e) { $("pr-talk").innerHTML = `<p class="q-sub">${L("Chưa dùng được micro. Cho phép micro ở trình duyệt để thu âm, hoặc cứ nghe mẫu rồi nhại theo.", "The microphone isn't available. Allow it in your browser to record, or just repeat after the model.")}</p>`; return; }
    const parts = []; rec.on.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.on.onstop = () => {
      const type = rec.on.mimeType; rec.on = null; if (T !== at || T.i !== i) return; b.textContent = L("Thu lại", "Record again"); b.removeAttribute("aria-pressed"); if (!parts.length) return;
      rec.url = URL.createObjectURL(new Blob(parts, { type })); if (!T.said.has(i)) { T.said.add(i); FC.tick(); }
      $("pr-talk").innerHTML = `<div class="flex flex-wrap gap-2">${tBtn("mine", L("Nghe giọng mình", "Hear yourself"), "outline")}${tBtn("both", L("Nghe mẫu rồi giọng mình", "Model, then you"), "outline")}</div>`; myVoice();
    };
    rec.on.start(); b.textContent = L("Dừng thu", "Stop"); b.setAttribute("aria-pressed", "true"); $("pr-talk").innerHTML = `<p class="gm-bad font-medium">${L("Đang thu…", "Recording…")}</p>`;
  }
  function talkDo(t) {
    if (!T || T.done) return;
    if (t === "rec") { talkRec(); return; } if (rec.on) return;
    if (rec.au) rec.au.pause();
    if (t === "play") talkSay(); else if (t === "slow") talkSay(0.7);
    else if (t === "mine") { hush(); myVoice(); }
    else if (t === "both") { hush(); const x = T.list[T.i], run = talk; FC.say(x.en, FC.hasClip(x.en, x.voice) ? "" : "voice", () => { if (run === talk && T) myVoice(); }, x.voice); }
    else if (t === "again") { $("pr-talk").innerHTML = ""; const e = $("pr-type"); e.value = ""; T.retry = true; foot(L("Kiểm tra", "Check")); e.focus(); talkSay(); }
  }

  function back() {
    if (!S && !lesson && !T) { home(); return; }
    // bấm giờ chỉ lưu khi nộp: đang dở thì hỏi lại một lần
    if (S && S.kind === "mock" && !S.done) { mockSave(); FC.ui.toast(L("Đã lưu bài thi dở", "Test saved"), L("Vào Thi thử để làm tiếp trên thiết bị này.", "Resume it from Mock test on this device."), "info"); home("mock"); return; }
    if (S && S.mode === "timed" && !S.done && Date.now() - leaveAt > 4000) { leaveAt = Date.now(); FC.ui.toast(L("Bài chưa nộp", "Not submitted yet"), L("Bấm quay lại lần nữa để thoát, bài này sẽ không lưu.", "Press back again to leave. This attempt won't be saved."), "warning"); return; }
    leaveAt = 0; home();
  }

  const onClick = (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.stage) { stage = Number(d.stage); home(); }
    else if (d.check) FC.check(d.check);
    else if (d.game) { const p = Number(d.game); FC.game(p, FC.pick(bank[p], FC.prac().q, opt.n, { tag: [...sel[p]] })); }
    else if (d.playw) FC.playWords(d.playw, missed);
    else if (d.learn) FC.learn(road[Number(d.learn) - 1].w);
    else if (d.lesson) openLesson(Number(d.lesson));
    else if (d.mid) { const m = FC.roadMid(Number(d.mid)); start(m.part, { key: m.key }); }
    else if (d.test) startTest(Number(d.test));
    else if (d.gwrong) begin({ kind: "gram", mode: "step", title: L("Ngữ pháp · Ôn lỗi sai", "Grammar · Mistakes"), list: FC.pick(lessons.flatMap((g) => g.items), FC.prac().q, 10, { wrong: true }) });
    else if (d.set) { opt[d.set] = d.set === "n" ? Number(d.v) : d.v; hub.querySelectorAll(`[data-set="${d.set}"]`).forEach((x) => x.setAttribute("aria-checked", x === b)); }
    else if (d.tog) { const p = Number(d.tog), on = !sel[p].has(d.tag); if (on) sel[p].add(d.tag); else sel[p].delete(d.tag); b.setAttribute("aria-pressed", on); hub.querySelector(`.btn[data-go="${p}"]:not([data-wrong])`).textContent = goLabel(p); }
    else if (d.go) start(Number(d.go), { tag: d.wrong ? "" : d.tag || [...sel[d.go]], wrong: !!d.wrong });
    else if (d.act) { talkOpt.act = d.act; home(); }
    else if (d.tpart) { talkOpt.part = Number(d.tpart); home(); }
    else if (d.unit) startTalk(Number(d.unit));
    else if (d.t) talkDo(d.t);
    else if (d.mock) { if (d.mock === "resume") mockResume(); else if (mockLoad() && Date.now() - leaveAt > 5000) { leaveAt = Date.now(); b.textContent = L("Bỏ bài dở, làm đề mới", "Drop it, start new"); } else { leaveAt = 0; mockNew(d.mock, Number(d.form) || 0); } }
    else if (d.line != null) { hush(); const set = S.sets[Number(b.closest("[data-scr]")?.dataset.scr ?? S.i)].set, l = set.lines[Number(d.line)]; b.classList.add("is-saying"); sayLine(l, FC.hasClip(l[2], l[1]) ? "" : "voice").then(() => b.classList.remove("is-saying")); }
    else if (d.opt != null && S && b.closest("[data-qi]")) setAnswer(Number(b.closest("[data-qi]").dataset.qi), Number(d.opt));
    else if (d.opt != null) answer(Number(d.opt));
    else if (d.add) { FC.addWord(d.add); b.disabled = true; b.textContent = L("Đã thêm ", "Added ") + b.textContent.replace(/^\+ /, ""); }
    else if (b.id === "pr-again") { if (S.sets && scr().set) playSet(scr().set); else play(S.list[qi()]); }
  };
  body.addEventListener("click", onClick); hub.addEventListener("click", onClick);
  $("pr-next").addEventListener("click", next);
  $("pr-prev").textContent = L("Trước", "Back"); $("pr-prev").addEventListener("click", () => { if (S && S.phase === "R" && S.i > S.split) { S.i--; mockSave(); question(); } });
  window.addEventListener("pagehide", () => { mockSave(); recDrop(true); });
  $("pr-back").addEventListener("click", back); $("pr-back").setAttribute("aria-label", L("Quay lại", "Back"));
  document.addEventListener("keydown", (e) => {
    if ($("scr-prac").hidden || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") { back(); return; }
    if (!S || S.done) return;
    const i = /^[1-4]$/.test(e.key) ? Number(e.key) - 1 : /^[a-d]$/i.test(e.key) ? ABC.indexOf(e.key.toUpperCase()) : -1;
    if (i >= 0 && S.sets && scr().set) { const c = S.sets[S.i]; let j = c.from; while (j < c.to - 1 && S.pick[j] != null) j++; setAnswer(j, i); }   // phím số: câu chưa trả lời đầu tiên của bài
    else if (i >= 0) answer(i);
    else if ((e.key === "r" || e.key === "R") && S.mode === "step" && $("pr-again")) $("pr-again").click();
    else if (e.key === "Enter" && !e.target.closest("button, summary")) next();
  });
  window.PRAC = { load, open, run, pickFor: (p) => FC.pick(bank[p], FC.prac().q, opt.n, { tag: [...sel[p]] }) };
})();
