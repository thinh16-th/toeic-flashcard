# PLAN: Luồng "Học từ" (v1.24 → v1.26) + quy trình enrich

[claude] 03/12/2026 · Spec: `docs/SPEC-v1.24-hoc-tu.md` · Trạng thái: chờ user duyệt để bắt đầu M0.

Nguyên tắc chia mốc: **mỗi mốc ship được riêng và có ích ngay**. Mốc enrich (E) chạy song song với mốc code (M) vì chúng đụng file khác nhau.

## Tổng quan

| Mốc | Bản | Nội dung | Phụ thuộc |
|---|---|---|---|
| E0 | — | Công cụ enrich: xuất lô, kiểm schema, gộp, báo cáo | — |
| E1 | — | Đợt 1: HF 316 (`vi`, `morph`, `family`, `colloc`, `situ`) | E0 |
| E1b | — | Thu audio Chatterbox cho HF 316 (từ, cụm, câu), chạy trên máy user; sao sfx CC0 + `motion.js` từ Agent research (spec 9b) | E1 |
| M1 | v1.24.0 | Cổng học trước, thẻ Bài học hôm nay, pha A (A1, A2, A4, A6), pha B đủ 4 vòng, kết quả | E1 (chỉ cần `vi` + `colloc`) |
| M2 | v1.25.0 | A3 cấu tạo + họ từ, A5 móc nhớ (đồng bộ), chống nhiễu đầy đủ, học dở | E1 |
| E2 | — | Đợt 2: từ `count ≥ 2` | E1 xong QC |
| M3 | v1.26.0 | Pha C (đọc lại, nói tình huống), `ex2`, đoạn văn gốc Part 6/7 | E2, docx nguồn |
| E3 | — | Đợt 3: phần còn lại (ưu tiên `vi` + `colloc`) | E2 |

## E0 — Công cụ enrich (`build_learn.py`, cạnh `build_vocab.py`)

Lệnh con:
- `export --wave 1 --size 40` → ghi `enrich/batches/w1_001.json`… Mỗi lô gồm `word`, `pos`, `senses`, `example`, `example_vi`, các cụm ứng viên (lấy từ khoá nhiều chữ của `vocab_example_vi.json` và n-gram ±2 quanh từ trong câu ETS), cùng **hướng dẫn sinh** (rule ở spec mục 7).
- `check enrich/out/w1_001.json` → kiểm:
  - schema đúng;
  - `vi` khớp số nghĩa và loại từ;
  - `colloc` chứa từ gốc hoặc dạng chia (dùng logic `inflect` viết lại bằng Python);
  - `situ.en` chứa từ đích;
  - `morph` ghép lại = từ (bỏ qua biến đổi chính tả, có danh sách ngoại lệ);
  - độ dài các trường.
  In tóm tắt ≤ 30 dòng; chi tiết lỗi ghi `enrich/reports/<lô>.md`.
- `merge` → gộp các lô đạt vào `vocab_learn.json` (khoá theo `id`; mục đã `rev` thì không bị ghi đè trừ khi dùng `--force`).
- `stats` → độ phủ theo đợt, trường, deck; số mục `rev` rỗng.
- `build` → `assets/learn.json` (app fetch khi mở Học từ; không nhúng index.html). **Trạng thái E0: XONG 03/12** (`build_learn.py`: export/check/merge/sample/review/stats/build).

**Ai sinh nội dung:** Claude trong phiên (hoặc giao agy/qoder qua `/delegate`), mỗi lần một lô 40 từ, rồi chạy `check`. Không gọi API từ script, vì repo không giữ key.

**Thư mục:** `enrich/batches/` (tạo lại được, không commit), `enrich/out/` (commit, đây là bằng chứng nguồn), `enrich/reports/` (không commit). Thêm `.gitignore` tương ứng. Asset đồ hoạ: bộ G03-hoc-tu đã chép vào `assets/learn/` (03/12).

## E1 — Đợt 1: HF 316

1. `export --wave 1` → 8 lô.
2. Sinh từng lô, chạy `check` đến khi sạch.
3. **QC người** (user): duyệt mẫu ngẫu nhiên 30 từ, chủ yếu `vi` (nghĩa theo ngữ cảnh văn phòng) và `colloc` (có tự nhiên không). Lỗi > 10% thì sửa lại rule và sinh lại lô có lỗi. Từ đã duyệt được đánh `q.rev = "thinh"` (ghi hàng loạt bằng lệnh `review --ids`).
4. `merge` → `build` → kiểm `assets/learn.json`.

**Trạng thái 03/12:** 316/316 có vi + colloc + situ (morph 104, family 244), check 0 lỗi, `assets/learn.json` 171 KB; Claude đã rà toàn bộ (sửa `party (in dining)`); chờ user duyệt mẫu `enrich/reports/sample_w1.md`.

**Xong khi:** có ≥ 300/316 từ HF có `vi` + ≥ 2 `colloc`; `check` không còn lỗi; mẫu QC đạt.

## M1 — v1.24.0: Cổng + bài học tối thiểu

> **Trạng thái 03/12/2026 [claude]: DONE_WITH_CONCERNS — đã ra v1.24.0.** Có: cổng (startSession/pickGroups/deckStats; Tự ra đề vẫn ra câu cho từ mới có bài học nhưng không tính điểm nhớ), cài đặt công tắc cổng + số từ mỗi bài (4/6/8), thẻ Bài học hôm nay + chuỗi Học → Ôn → Chơi, pha A (A1/A2/A4/A6), pha B 4 vòng (b1 nghĩa, b2 điền câu, b3 nghe chọn, b4 gõ), từ sai quay lại sau 3 câu, kết quả: không sai → Hũ 2, có sai → Hũ 1 hạn mai; lessonPick chống nhiễu bằng synRelated + tsPairMap; i18n VI/EN; kiểm tay 1280 và 390 (không tràn), không lỗi JS. **Hoãn:** hiệu ứng lò xo `lib/motion.js` + 8 sfx (mục 6), `docs/test/learn_core.test.js` (mục 7, mem_core vẫn xanh 19/19), kiểm iPhone Safari thật, A3/A5 và Choco (M2). Cổng chỉ áp cho từ có dữ liệu bài học (316 từ bộ High-frequency); từ khác vẫn vào thẻ mới như cũ.


Đụng `index.html`, `docs/test/`, `docs/i18n`, `version.json`.

1. **Dữ liệu và trạng thái**
   - `LEARN` = fetch `assets/learn.json` khi mở Học từ (cache SW); `learnable(e) = !!LEARN[e.id]?.vi`.
   - `MODE_W.learn = 1`; thêm `SETTINGS_DEFAULT` các trường `learnGate: true`, `lessonSize: 6`.
   - Thêm nhãn "Học" trong lịch sử từ và `history[t].l`.
2. **Cổng** (spec mục 3)
   - `pickGroups` / `pickTiles`: ẩn ô Mới khi `learnGate` và mode không thuộc card/reverse.
   - `startSession`: `fresh = []` khi cổng bật.
   - `ts*`: khoá mức "Mới".
   - Cài đặt: công tắc *Cho thẻ/game lấy từ chưa học*.
3. **Chọn bài:** `lessonPick(deckId, n)` = từ chưa học, `learnable`, theo `byPriority`, rồi lọc chống nhiễu bản tối thiểu (bỏ nếu nằm trong `synSetOf` của từ đã chọn).
4. **Trang chính:** thẻ Bài học hôm nay (spec mục 4), chuỗi chấm Học → Ôn → Chơi lấy từ `history[t]`.
5. **Màn học** `renderLearn()` (panel mới trong `scr-study`, gắn `<!-- custom: learn -->`), máy trạng thái `{phase, idx, round, queue, miss}`:
   - Pha A: A1, A2, A4, A6. Slide dùng `sensesHtml`, `posChipsHtml`, `speak`, `ipaShow`, `toneMatch`.
   - Pha B: 4 vòng như spec. Dùng lại `renderQuiz`/`clozeOptions`/`buildWall`/`dictAnswers` qua một lớp "câu hỏi" chung `learnQ(kind, id)`, **không** nhân bản code game.
   - Kết thúc: với từng id gọi `applyReview(null, !miss.has(id), "learn", t)` → `logHistory` → `markDirty`/`push` → `finishSession` (thêm nhánh learn).
6. **Hiệu ứng:** nhịp đập ở âm nhấn (A2), nam châm cụm từ (A4), lật che ở A1, chạy bằng lò xo của `lib/motion.js` (sao từ Agent research, spec 9b), một vòng rAF chung, có `reducedMotion()`. Thêm 8 sfx CC0 (`assets/learn/sfx/`). Audio thu sẵn (E1b) ưu tiên hơn `speak()`; không có file thì dùng `speak()`.
7. **Test** (`docs/test/`):
   - `learn_core.test.js`: lessonPick chống nhiễu; kết quả nhớ/quên → hũ và hạn đúng spec mục 2; cổng làm rỗng `fresh`; luật 1 điểm/ngày sau khi học.
   - `mem_core.test.js` vẫn xanh.
8. **Kiểm tay** trên PC và iPhone Safari (preview): 1 bài đủ 3 pha A/B + kết quả; thoát giữa chừng; không mic; reduced motion; dark mode.
9. `version.json` → 1.24.0; commit `v1.24.0: Hoc tu …`; push → Pages. Chỉ đẩy khi user OK.

**Xong khi:** một người dùng mới mở app thì chỉ học được từ mới qua Học từ; sau bài học, 6 từ có thẻ ở Hũ 1/2, hạn mai; game chỉ còn từ đã học; test xanh.

## M2 — v1.25.0: Cấu tạo, móc nhớ, học dở

- A3: tách mảnh chữ (span cho từng morph, keyframes tách/ghép) và cây họ từ (SVG, nhánh mọc lần lượt). Bỏ qua slide nếu không có `morph`/`family`.
- A5: ô móc nhớ → `progress.hooks`, thêm `mergeProgress` (mới hơn thắng), `gas/Code.gs` **không đổi** (vẫn lưu nguyên json). Thêm hiện móc nhớ ở mặt sau thẻ flashcard và trong `openCardDialog`.
- Chống nhiễu đầy đủ: thêm cặp gần âm (`soundPairs`), ưu tiên gom theo chủ đề.
- Học dở: `learn-draft:<user>` (spec 6.4).
- Choco gia sư (rig P01 + `breathe`/`blink`, đổi biểu cảm theo đúng/sai) ở pha B/C; sparkles/gloom rút gọn ở màn kết quả (spec 9b).
- `settings.learnSlides` (tắt/bật A3/A5/A6).
- Test: merge hooks, draft hết hạn qua ngày.

> **Trạng thái 06/12/2026 [claude]: A3 XONG (v1.25.0, chưa push, chờ user QC bảng morph).** Slide A3 giữa A2 và A4 (256/316 từ có slide; 60 từ không morph/family tự bỏ qua). Ghép mảnh: SVG co theo bề rộng dùng `assets/learn/parts/*` (chữ viết trên mảnh, nghĩa bên dưới, mảnh tách ra rồi ghép khít, hiện `= từ thật`); vai trò mảnh suy theo `LN_PRE`/`LN_SUF` trong index.html vì `morph` không ghi vai trò. Cây họ từ: `assets/learn/tree/*`, từ đang học là nút trên thân (viền màu từ loại), tối đa 4 lá 2 bên, bấm lá/nút để nghe. Hiệu ứng WAAPI ≤ 480 ms mỗi cái, bỏ hẳn khi `reducedMotion()`; `learn-fx.css` không nạp (keyframe chép ý vào JS). Dữ liệu: áp 34 sửa morph/family đã 2 agent soát (refund (v.) bỏ morph; certification/operation/competitor tách lại; gloss hậu tố thành nghĩa ngắn). Kiểm: 1024 và 390, sáng/tối, không lỗi console, mem_core 19/19. **Còn:** `settings.learnSlides`, A5, học dở, Choco; chuỗi hậu tố liền nhau (automatic+al+ly) dùng hình hậu tố nên chỗ nối không khít.
>
> **06/12 [claude] v1.25.1:** họ từ làm sâu theo góp ý user: mỗi dạng có `en` + `vi` (schema family `{w,pos,en,vi}`, rule trong `build_learn.py`), bảng nghĩa dưới cây (bấm để nghe, hiện đủ tới 5 dạng; cây vẫn tối đa 4 lá). 4 agent sinh lại 316 từ, 2 agent soát chéo; 258 từ có họ từ, 96 từ có 3–5 dạng.

## E2 / E3 — Đợt 2, 3

Như E1. QC mẫu giảm còn 20 từ/đợt nếu tỉ lệ lỗi E1 < 5%. Đợt 3 có thể chỉ có `vi` + `colloc` (Học từ chỉ cần 2 trường này; slide A3 và C2 tự bỏ qua).

## M3 — v1.26.0: Pha C

- C1 đọc lại: ghép các câu ETS của bài; phase 2 lấy đoạn văn gốc. `build_vocab.py` cần đường dẫn docx nguồn (`SRC = HERE.parent` hiện trỏ `Documents/GitHub/`, **không có docx**). Phải hỏi user vị trí `02_Tu_Vung_ETS` trước khi làm (mục Rủi ro).
- C2 nói tình huống: nhận giọng → chấm đạt khi khớp từ hoặc dạng chia; `kind "u"`, 0 điểm.
- `ex2` cho B2/B4.

## Đồ hoạ mô phỏng tài liệu (từ phiên Tự ra đề, 03/12)
29 từ chỉ có nghĩa trong một tài liệu (bảng kiểm tra máy, lịch hội nghị, gian hàng hội chợ, hoá đơn VAT…): danh sách + gợi ý gom ở `docs/BACKLOG-do-hoa-bai-hoc.md`, dữ liệu bảng dựng lại ở `vocab_example_fix.json` (trường `doc`). Dùng cho slide A1/A4 và pha C1 (M3): hiện mini-tài liệu thay câu đơn. Asset phải minh hoạ đúng tài liệu, theo bộ chủ đề G03.

## Rủi ro và cách giữ

| Rủi ro | Giữ |
|---|---|
| Dữ liệu học ~300 B/từ × 3.330 ≈ 1 MB | Đã chốt tách `assets/learn.json`, fetch khi mở Học từ — `index.html` (2,5 MB) không nặng thêm. |
| Nghĩa Việt do LLM sinh bị sai sắc thái | Rule ngữ cảnh văn phòng, `check` tự động, QC người theo mẫu, nhãn "chưa duyệt", sửa tay được trong `vocab_learn.json`. |
| Cổng làm người dùng cũ hụt từ mới cho game | Từ đã có thẻ = đã học; công tắc tắt cổng trong Cài đặt. |
| Nhận giọng không có trên một số trình duyệt | A6/C2 có đường "nói thầm" và bỏ qua, không chặn bài. |
| Đụng code với phiên khác | Hiện không phiên nào đang sửa `index.html` (phiên Tự ra đề đã push v1.22.0, đang nhàn). Trước M1: `git pull`. |
| docx nguồn không ở đúng chỗ | E0–M2 không cần docx; M3 hỏi vị trí. |

## Câu hỏi mở (đã chọn mặc định, đổi được)

1. Cỡ bài 6 từ, ≈ 9 phút. (Mặc định)
2. Cổng bật sẵn cho mọi người dùng. (Mặc định)
3. Đợt 1 = HF 316 sinh trong phiên Claude, user duyệt 30 mẫu. (Mặc định)
