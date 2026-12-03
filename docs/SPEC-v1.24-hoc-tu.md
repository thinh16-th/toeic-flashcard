# SPEC v1.24+: Luồng "Học từ" — học trước, chơi sau

[claude] 03/12/2026 · Trạng thái: DRAFT, user duyệt hướng trong chat ("học qua flashcard khá khô khan… phải học trước thì các game sau đó mới có ý nghĩa → viết spec và plan để base, từ đó process enrich").
Plan thực thi: `docs/PLAN-v1.24-hoc-tu.md`. Căn cứ phương pháp: mục 9.

## 1. Vấn đề và mục tiêu

**Hiện trạng (v1.22):** từ mới đi vào app qua thẻ Mới của flashcard (lật thẻ, chấm nhớ/quên) hoặc thẳng vào game (Phi thuyền, Heo, Cầu lông, Nối cặp, Tự ra đề…). Với từ chưa từng học, game chỉ còn là đoán mò. Thẻ lật cũng chỉ là *nhìn – nhận ra*: chưa có bước dạy nghĩa tiếng Việt, cụm từ, cách phát âm và cách dùng.

**Mục tiêu:**
1. Thêm luồng **Học từ** chạy song song với flashcard. Đây là **cửa vào duy nhất** cho từ mới: mỗi bài học 6 từ, khoảng 8–10 phút, gồm 3 pha **Gặp → Củng cố → Dùng**.
2. Mặc định, **game và ôn tập chỉ lấy từ đã học**. Học xong thì từ có thẻ ở Hũ 1/2, sáng hôm sau đến hạn, lúc đó game mới có ý nghĩa.
3. Tận dụng tối đa phần đã có: TTS, IPA Mỹ, khẩu hình IPA (`lab/ipa-mouth.js`), ngữ điệu và nối âm, nhận giọng (Đọc & chấm), tường gạch, cloze/quiz, Loop, câu ví dụ ETS kèm bản dịch.
4. Có một **lớp dữ liệu enrich** (`vocab_learn.json`) sinh theo đợt, để các slide học có nội dung: nghĩa tiếng Việt, gốc từ, họ từ, cụm từ, tình huống nói.

**Không làm:** bỏ flashcard hoặc đổi công thức điểm nhớ v1.6; dùng ảnh minh hoạ hoặc AI sinh ảnh (để sau, xem mục 10); làm chế độ học riêng trên server.

## 2. Vòng đời của một từ

```
Chưa học ──(Học từ: hoàn thành pha B)──▶ Đã học = có thẻ, Hũ 1/2, hạn = mai ──▶ ôn tập + game (như cũ) ──▶ … Hũ vàng
      ▲                                                              
      └── "Đã biết" ở slide Gặp ─▶ knownCard() (Hũ 5, như nút Đã biết hiện tại)
```

- **"Đã học" = có `cards[id]`.** Không thêm trạng thái mới vào lõi điểm. Tiến độ cũ giữ nguyên: mọi từ đã có thẻ được coi là đã học.
- Thẻ được tạo **khi xong pha B**, không phải lúc mở slide. Thoát giữa chừng thì những từ chưa qua pha B vẫn là Chưa học. Bản nháp của bài được giữ ở localStorage để học tiếp (mục 6.4).
- Từ được tạo thẻ qua `applyReview(null, known, "learn", today)` với `MODE_W.learn = 1`. Kết quả:
  - qua pha B mà **không sai lần nào** → nhớ (lần chấm đầu tính là đúng hạn, +5 → Hũ 2, ôn sau 1 ngày);
  - **có sai** → quên (Hũ 1, hạn = hôm nay theo luật cũ). Ngoại lệ "nhớ lại" của v1.18.1 dời hạn sang mai khi từ đó đúng ở vòng cuối, nên cuối buổi danh sách đến hạn không bị kẹt.
- Luật "mỗi từ chỉ tính điểm một lần mỗi ngày" giữ nguyên, nên chơi game ngay sau khi học chỉ tính là luyện, 0 điểm. Đây là chủ đích: điểm chỉ thật sự tăng khi từ được **truy xuất lại sau một giấc ngủ**.
- `daily.new` đếm số từ được tạo thẻ qua Học từ, và vẫn dùng chung hạn mức `newPerDay`.

## 3. Cổng "học trước, chơi sau"

| Nơi | Thay đổi |
|---|---|
| `pickGroups` (chọn hũ trước khi học) | Ô **Mới** chỉ hiện với chế độ `card`/`reverse`, và chỉ khi bật cài đặt *Cho thẻ/game lấy từ chưa học*. Với mọi game, ô này bị ẩn; thay vào đó là dòng "N từ chưa học → Học từ". |
| `startSession` (luồng mặc định) | `fresh` = rỗng khi cổng bật, nên hàng đợi chỉ còn từ đến hạn. |
| Tự ra đề (`ts*`) | Mức nhớ "Mới" bị khoá khi cổng bật, có ghi chú. |
| Loop từ vựng | Không khoá. Loop là nghe thụ động, nên được dùng như tiền học. |
| Cài đặt | `settings.learnGate` (mặc định `true`). Tắt thì app quay về hành vi v1.22. |

## 4. Trang chính

- **Thẻ "Bài học hôm nay"** nằm trên cùng, trên hàng hũ: "Học 6 từ mới · ~9 phút", nút **Bắt đầu**, và chuỗi 3 chấm *Học → Ôn → Chơi* tô theo những gì đã làm hôm nay.
  - Hết hạn mức thì nút đổi thành "Học thêm 6 từ".
  - Bộ từ không còn từ chưa học thì thẻ gợi ý bộ kế tiếp.
- **Chọn từ cho bài:** theo `byPriority` của bộ đang chọn (HF trước, `count` giảm dần), sau đó áp luật **chống nhiễu**:
  - không xếp 2 từ cùng bài nếu từ này nằm trong `syn` của từ kia (dùng `synSetOf`), hoặc 2 từ chỉ khác một âm (cặp ở `soundPairs`);
  - từ bị đẩy ra sẽ vào bài sau;
  - ưu tiên ghép các từ **cùng chủ đề** (theme) trong một bài.
- Cỡ bài `settings.lessonSize`: 4 / 6 / 8, mặc định 6.

## 5. Bài học: 3 pha

Toàn màn hình, dùng `scr-study` và header cũ. Thanh tiến độ chia 3 đoạn A/B/C. Nút Back/Esc có xác nhận (dùng lại `studyLeave`).

### Pha A — Gặp (một chuỗi slide cho mỗi từ, khoảng 40–60 giây/từ)

Mỗi slide một ý. Vuốt hoặc phím → để sang slide sau. Slide nào không có dữ liệu thì **tự bỏ qua**.

| # | Slide | Nội dung | Hiệu ứng (mang thông tin) | Dữ liệu |
|---|---|---|---|---|
| A1 | **Đoán trước** | Câu ETS, từ được tô; hỏi "Từ này nghĩa là gì?", 3 lựa chọn tiếng Việt + nút "Chưa biết". Có nút **Đã biết từ này** → `knownCard`, bỏ qua các slide còn lại. | Sau khi chọn, đáp án đúng mở ra từ ô bị che (không chấm điểm) | `example`, `vi` (mục 7) |
| A2 | **Nghĩa + âm** | Từ lớn, chip loại từ, **nghĩa tiếng Việt** theo từng nghĩa, IPA Mỹ, nghĩa Anh (`syn`) dòng nhỏ. TTS đọc 2 lần (thường, rồi chậm 0,7×). | Âm tiết nhấn **đập** đúng lúc TTS đọc; bấm IPA mở khẩu hình (`ipa-mouth.js`) | `vi`, `ipa_us`, `senses`, `ipa-us.json` |
| A3 | **Cấu tạo** | Từ tách thành gốc và phụ tố, mỗi phần kèm nghĩa; bên dưới là cây họ từ (n/v/adj/adv), từ đang học được tô. | Các mảnh chữ tách ra rồi ghép lại; nhánh họ từ mọc ra lần lượt | `morph`, `family` |
| A4 | **Cụm từ** | Từ ở giữa, 2–4 cụm đi kèm (*submit a proposal*, *in accordance with*), mỗi cụm có nghĩa tiếng Việt và nút nghe; dưới cùng là câu ETS và bản dịch. | Cụm từ bay vào **như nam châm** quanh từ chính; bấm vào cụm thì TTS đọc cả cụm (có nối âm, dùng lại `linkOf`) | `colloc`, `example`, `example_vi` |
| A5 | **Móc nhớ** (tuỳ chọn) | Ô tự gõ mẹo nhớ (âm Việt, liên tưởng). Có 1 ví dụ mẫu chung, **không** gợi ý sẵn cho từng từ. | — | `progress.hooks[id]` (đồng bộ) |
| A6 | **Nói** | Đọc to từ và 1 cụm; nhận giọng chấm khớp (dùng lại `toneMatch`). Không có mic thì hiện "Nói thầm 2 lần rồi bấm Tiếp". | Mỗi chữ khớp sáng lên theo giọng (như Đọc & chấm) | — |

### Pha B — Củng cố (6 từ xen kẽ, 4 vòng, khó dần)

Mỗi vòng xáo cả 6 từ; **không** đi hết từ này rồi mới sang từ kia (học xen kẽ). Từ sai được **chèn lại** cách 2–3 câu trong cùng vòng, đến khi đúng (mỗi vòng cần đúng 1 lần).

| Vòng | Dạng | Hướng | Dùng lại |
|---|---|---|---|
| B1 | Nghe từ → chọn nghĩa tiếng Việt (4 lựa chọn) | nhận ra, tai → nghĩa | `speak`, khung `renderQuiz` |
| B2 | Câu ETS bị che → chọn từ (4 lựa chọn, nhiễu lấy trong bài) | ngữ cảnh → hình thức | `maskExample`, `clozeOptions` |
| B3 | Nghĩa tiếng Việt + loại từ → **gõ từ** | nhớ lại, tự tạo ra | tường gạch (`buildWall`, `wallMark`, `gameHint`) |
| B4 | Nghe **cả câu** ETS ở 1.0× → gõ từ còn thiếu, đúng thì nghe lại ở 1.15× | trôi chảy, nghe trong chuỗi âm | `dictAnswers`, `findToken`, `speak` có rate |

- Từ nào sai ở vòng nào thì đánh dấu `miss`; mục 2 dùng dấu này để quyết định nhớ hay quên.
- Câu ví dụ trong B2/B4 **khác** câu ở A1/A4 nếu có. Phase 2 có thêm câu thứ hai trong `vocab_learn.json` (`ex2`).

### Pha C — Dùng (khoảng 2 phút cho cả bài)

| # | Bước | Nội dung | Dùng lại |
|---|---|---|---|
| C1 | **Đọc lại** | Các câu ETS của 6 từ ghép thành một "đoạn" (phase 2: đoạn văn gốc Part 6/7); từ của bài được tô; bấm vào câu để xem bản dịch hoặc nghe. | `highlight`, `example_vi`, `speak` |
| C2 | **Nói tình huống** | Chọn 2/6 từ (ưu tiên từ sai nhiều): hiện tình huống tiếng Việt, ví dụ "Nhắc đồng nghiệp **nộp** báo cáo trước thứ Sáu". Người học nói một câu, chấm **đạt** khi câu nói chứa từ/cụm đích (cho phép chia dạng). Sau đó hiện câu mẫu và nghe câu mẫu. | nhận giọng, `inflectLike`/`findToken` |

Pha C **không** đổi điểm, chỉ ghi lịch sử (`kind` mới là `"u"` = use). Lý do: chấm câu tự do bằng nhận giọng không đủ tin cậy để cộng điểm.

### Kết thúc bài

Bảng kết quả dùng lại `finishSession`/`renderLevels`:
- mỗi từ một dòng, hũ trước → sau;
- nút **Loop 6 từ này** (`loopFromResult`) để nghe thụ động trên đường đi;
- nút **Học tiếp 6 từ**;
- dòng "Mai ôn lúc sáng: N từ".

## 6. Trạng thái và dữ liệu tiến độ

### 6.1 Mở rộng `progress` (không đổi SCHEMA, mọi trường mới đều tuỳ chọn)
```js
progress.hooks   = { [id]: "in sure → làm cho chắc" }   // A5, ≤ 120 ký tự
progress.learn   = { lessons: 0, last: "YYYY-MM-DD" }    // thống kê
history[t].l     = số từ học mới trong ngày ; history[t].u = số lượt pha C
settings.learnGate = true ; settings.lessonSize = 6 ; settings.learnSlides = {morph:true, hook:true, speak:true}
```
`mergeProgress`: `hooks` hợp nhất theo id, bản ghi mới hơn thắng (giống `cards`).

### 6.2 Log điểm
`logLine(..., mode = "learn")`. Lịch sử từ hiển thị nhãn "Học".

### 6.3 Ngôn ngữ
Mọi chuỗi giao diện đi qua `L(vi, en)`, theo `docs/i18n`.

### 6.4 Học dở
Bài đang học lưu ở `localStorage["learn-draft:<user>"] = {date, ids, phase, idx, miss}` (chỉ trên máy). Mở lại trong ngày thì hỏi "Học tiếp bài dở?"; sang ngày khác thì xoá.

## 7. Dữ liệu enrich: `vocab_learn.json`

Sinh offline bằng `build_learn.py` → `vocab_learn.json` (nguồn, sửa tay được) → `build` ghi `assets/learn.json`; app `fetch` khi mở Học từ (không nhúng `index.html`, cùng cách `assets/gloss.json` của Tự ra đề v1.23).

```json
"ensure": {
  "vi": [{"pos":"v","m":"đảm bảo, chắc chắn rằng"}],
  "morph": [{"p":"en","m":"làm cho"},{"p":"sure","m":"chắc"}],
  "family": [{"w":"assurance","pos":"n"},{"w":"assured","pos":"adj"}],
  "colloc": [{"c":"ensure that","vi":"đảm bảo rằng"},{"c":"ensure compliance with","vi":"đảm bảo tuân thủ"}],
  "situ": {"vi":"Nhắc nhóm đảm bảo mọi đơn được nộp trước thứ Sáu.","en":"Please ensure that all forms are submitted by Friday."},
  "ex2": {"en":"…","vi":"…","src":"ets|gen"},
  "q": {"src":"llm","rev":"","wave":1}
}
```

| Trường | Bắt buộc | Quy tắc |
|---|---|---|
| `vi` | **có** (để vào A1/A2/B1/B3) | Mỗi nghĩa trong `senses` có ≤ 2 nghĩa Việt, mỗi nghĩa ≤ 5 từ, đúng loại từ. Nghĩa **theo ngữ cảnh TOEIC/văn phòng**. |
| `morph` | không | Chỉ cho từ có cấu tạo trong suốt (con người nhìn vào thấy hợp lý). Không ép tách từ đơn (*fee*, *mail*). |
| `family` | không | Chỉ dạng có thật và thông dụng; ưu tiên dạng nằm trong 3.330 từ. ≤ 5. |
| `colloc` | không | 2–4 cụm. Nguồn theo thứ tự ưu tiên: (1) 1.077 khoá nhiều chữ trong `vocab_example_vi.json`; (2) n-gram quanh từ trong câu ETS; (3) LLM, đánh dấu `src`. |
| `situ` | không | Tình huống công sở hoặc du lịch kiểu TOEIC; câu mẫu ≤ 15 từ, có chứa từ đích. |
| `ex2` | không | Phase 2. Ưu tiên câu ETS thứ hai trong docx nguồn; nếu không có thì câu sinh, có gắn nhãn. |
| `q` | có | Nguồn, người duyệt, đợt. App **không** hiện trường gen chưa duyệt khi `q.rev === ""` và `src === "llm"`… *ngoại trừ `vi`*, vì thiếu `vi` thì bài học không chạy được: `vi` chưa duyệt vẫn hiện, kèm chấm nhỏ "chưa duyệt". |

**Đợt enrich** (mỗi đợt có QC riêng, xem plan):
- Đợt 1: **HF 316** (306 từ có câu ETS), đủ mọi trường.
- Đợt 2: từ có `count ≥ 2`.
- Đợt 3: phần còn lại của 3.330 từ. Có thể chỉ `vi` + `colloc` trước.

Từ chưa có `vi` thì **không được chọn vào bài học**: Học từ chỉ lấy từ đã enrich. Như vậy enrich chính là "hàng đợi" của luồng học.

## 8. Nguyên tắc hiệu ứng

1. Hiệu ứng chỉ dùng khi **mang thông tin** (nhấn âm, tách gốc từ, cụm từ, nối âm). Không dùng nền động, confetti hay mascot nhảy trong pha A/B. Choco và tiếng chuông chỉ xuất hiện ở màn kết quả.
2. Mỗi hiệu ứng ≤ 600 ms, không chặn thao tác. Với `prefers-reduced-motion` thì hiện trạng thái cuối luôn (dùng `reducedMotion()`).
3. **Chờ nghĩ**: ở A1 và B3, nút "Hiện đáp án" chỉ bật sau 3 giây.
4. Mỗi khi trả lời đúng thì phát âm lại từ một lần.
5. Chỉ làm cho desktop và iPhone. Vuốt ngang để chuyển slide, phím ←/→/Space/Enter trên PC.

## 9. Căn cứ phương pháp

| Thiết kế | Căn cứ |
|---|---|
| Học trước rồi mới chơi; có bước dạy nghĩa rõ ràng | Học từ có chủ đích kết hợp với đầu vào sau đó hiệu quả hơn hẳn đoán từ ngữ cảnh đơn thuần (Laufer 2005; Nation 2013) |
| Nghĩa tiếng Việt ở lần gặp đầu | Dịch sang L1 là cách nhanh nhất để thiết lập liên kết hình thức – nghĩa ban đầu (Nation 2013; Laufer & Shmueli 1997) |
| A1 đoán trước | Pretesting effect: đoán sai trước khi học vẫn làm tăng ghi nhớ (Kornell, Hays & Bjork 2009; Richland, Kornell & Kao 2009) |
| A2 âm + IPA + nhấn | Vòng âm vị là cơ chế học hình thức từ (Baddeley, Gathercole & Papagno 1998) |
| A3 gốc từ + họ từ | Kiến thức hình thái giúp đoán và nhớ từ phái sinh (Bauer & Nation 1993; Nation 2013), trúng dạng word form của Part 5 |
| A4 cụm từ | Ngôn ngữ dạng cụm có sẵn giúp hiểu và nói trôi chảy (Wray 2002; Boers và cs. 2006; Lewis 1993) |
| A5 móc nhớ tự tạo | Keyword method (Atkinson & Raugh 1975); generation effect (Slamecka & Graf 1978) |
| A6, C2 nói ra | Production effect (MacLeod và cs. 2010); output hypothesis (Swain 1995) |
| Pha B: xen kẽ, nhớ lại, chèn lại từ sai | Testing effect (Roediger & Karpicke 2006); interleaving (Kornell & Bjork 2008); tiêu chí đúng ≥ 1 lần rồi giãn cách = successive relearning (Rawson & Dunlosky 2011) |
| B4 nghe cả câu, tăng tốc | Nhận diện từ trong chuỗi âm liên tục là nút thắt của nghe hiểu (Field 2008); mảng luyện trôi chảy (Nation 2007) |
| Chống nhiễu khi chọn từ | Học các từ gần nghĩa hoặc gần âm cùng lúc gây nhiễu (Tinkham 1993; Waring 1997; Nation 2000) |
| Điểm chỉ tăng sau một giấc ngủ | Giãn cách + ngủ củng cố trí nhớ (Cepeda và cs. 2006; Mazza và cs. 2016) |
| Hạn chế hiệu ứng trang trí | Seductive details / coherence principle (Mayer 2009) |
| Pha C đọc lại trong đoạn | Cần gặp lại khoảng 8–12 lần trong ngữ cảnh khác nhau (Webb 2007; Uchihara, Webb & Yanagisawa 2019) |

## 9b. Tài nguyên dùng lại từ `Project Cowork/Agent research` (soát 03/12/2026)

Chỉ **sao bản cần dùng** vào repo (`assets/learn/`, `lib/`). Không trỏ đường dẫn chéo sang workspace khác, vì GitHub Pages chỉ phục vụ những gì có trong repo.

| Nguồn | Dùng cho | Cách đưa vào | Mốc |
|---|---|---|---|
| `Studio/motion/lib/motion.js` (5,7 KB, ES module): `spring`/`PRESETS` (snappy, base, heavy, playful), `track`, `lagged`, `pulse`, `breathe`, `blink`, `follow` — hàm thuần theo t | Mọi hiệu ứng bài học chạy bằng **lò xo** thay cho CSS ease: cụm từ bay vào kiểu nam châm (`playful`, vượt nhẹ rồi hút vào), mảnh gốc từ tách/ghép (`snappy`), chữ lần lượt sáng (`lagged`), âm nhấn đập đúng nhịp TTS (`pulse`) | Sao vào `lib/motion.js`, một vòng `requestAnimationFrame` chung cho panel học. Tôn trọng `reducedMotion()`: nhảy thẳng tới t = ∞ | M1 |
| `Visualize/P01-choco`: `choco_rig.svg/json`, `expressions.json` (happy, giggle, starry, sad, cry, sulk, angry, furious) + `motion_profiles/chibi.json` (thở, chớp mắt) | **Choco gia sư** ở góc pha B/C: tự thở và chớp (`breathe`, `blink`). Đúng thì happy/starry, sai thì sad trong 0,6 s rồi về idle. Đây là phản hồi ngay, không phải trang trí: nhân vật **phản ứng với câu trả lời**, không nhảy liên tục | Sao rig SVG + bảng biểu cảm. Pha A **không** có Choco (mục 8.1) | M2 |
| `Studio/lib/emote.js`: sparkles, gloom, shock (hàm thuần theo t) | Bản rút gọn 3 hiệu ứng nhỏ **chỉ ở màn kết quả** (sparkles khi qua Hũ 2, gloom khi nhiều từ sai). Không dùng fire, tears_flood | Viết lại khoảng 80 dòng theo mẫu, không sao cả file (file dựa vào `EP`/`RIG` của engine) | M2 |
| `Studio/assets/audio/library/sfx-kit/` (Kenney + Freesound, **CC0**, có `CREDITS.md`): ui, tap, chime, pop, swish, whoosh | Âm phản hồi thống nhất: tap khi chọn, chime khi đúng, thump nhẹ khi sai, swish khi chuyển slide, pop khi cụm từ hút vào | Chọn khoảng 8 file → chuyển sang `.mp3` mono ≤ 15 KB/file → `assets/learn/sfx/`, ghi credit vào `assets/learn/CREDITS.md`. Âm lượng theo cài đặt; có công tắc tắt | M1 |
| TTS tại máy: Chatterbox (`.venv-tts`, `Studio/tools/tts_chatterbox.py`), mẫu giọng Kokoro / Piper en_US (`voice-samples/`) | **Thu sẵn audio tự nhiên** cho từ + cụm từ + câu ETS của từ đã enrich. Lý do: giọng TTS của trình duyệt khác nhau giữa iPhone và PC và đọc cụm từ không có nối âm tự nhiên. Pha A2/A4/B1/B4 phát file thu sẵn; không có file thì quay về `speak()`. Có bản 0,75× cho nghe chậm | Script `build_learn.py audio --wave 1` chạy trên máy user (giống quy trình `tts_*` ở Studio), xuất `assets/learn/audio/<id>/{w,c1..c4,ex}.mp3`, 48 kbps mono. Ước tính HF 316 ≈ 316 × (1 từ + 3 cụm + 1 câu) ≈ 1.600 file ≈ 15–20 MB. **Tải lười theo bài** (chỉ 6 từ) và cache bằng service worker | E1b (sau E1) |
| `docs/research/chuyen-dong-tay-chan-tu-nhien.md`, `opus55-motion-studio.md` | Nguyên tắc chuyển động cho UI: lấy đà, theo đà, nhịp lệch, giữ trước nhịp 0,25–0,55 s để cú lò xo rơi đúng lúc TTS đọc âm nhấn | Chỉ đọc làm chuẩn, ghi 5 dòng vào mục 8 | M1 |

**Không lấy:** engine Cast/Free (Playwright + ffmpeg render video, quá nặng cho web và mỗi từ một video là không khả thi), Flow / Google Flow (clip AI), Đông Hồ P03, nhạc nền (gây xao nhãng khi học).

**Để sau (mục 10):** dùng engine Cast render **truyện ngắn 12 giây** của Choco minh hoạ tình huống `situ` cho 20–30 từ HF khó nhất. Mỗi clip vài trăm KB, chèn ở pha C. Chỉ làm khi pha C đã chạy và đo thấy có ích.

## 10. Để sau (không thuộc v1.24–v1.26)

- Ảnh hoặc emoji minh hoạ cho từ cụ thể (dual coding, Paivio). Cần nguồn ảnh có giấy phép.
- Đoạn văn sinh riêng cho "từ học hôm nay" (narrow reading), khi `vi`/`colloc` đã phủ hết.
- Nói 4/3/2 (Nation) cho tình huống dài.
- Thống kê "từ đã học nhưng sau 7 ngày vẫn ở Hũ 1" để gợi ý học lại pha A.
