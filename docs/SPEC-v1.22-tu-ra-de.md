# SPEC v1.22: Tự ra đề (clone "Build your own practice test" của ozdic.com/test)

[claude] 03/12/2026. Chỉ mô phỏng LUỒNG và cách tuỳ chỉnh; câu hỏi sinh từ bộ 3.330 từ TOEIC của app, không lấy nội dung của ozdic.

## 1. Khảo sát ozdic /test (chỉ đọc, 03/12/2026)

**Trang builder** (một trang, chip chọn 1 trong mỗi nhóm, có "Any"):
- Primary skill: Any · Grammar · Listening · Reading · Vocabulary
- Test framework: Any · General · PTE · IELTS · TOEFL · Cambridge (có dòng mô tả dưới nhóm)
- Question type: Any + 30 loại (fill in the blank, context meaning, synonym, definition, antonym, idiom meaning/completion,
  preposition, grammar choice/cloze, MC cloze, open cloze, word formation, key word transformation, gapped text,
  matching headings/information, summary completion, short answer, T/F/NG, re-order paragraphs, drag and drop,
  dropdown fill-in, multi-select, listening MCQ / fill-in / multiple answers, write from dictation,
  highlight incorrect words / correct summary)
- CEFR: Any · A1 · A2 · B1 · B2 · C1
- Items per session: 6 · 12 · 18 · 24
- Dòng đếm động "N questions available" theo bộ lọc (172.012 khi Any; B2+Vocabulary+synonym = 9.255).
- Bộ lọc nằm trên URL query (`cefr`, `test`, `primary_skill`, `question_type`, `limit`) → link chia sẻ / nhớ lựa chọn.
- Nút "Start practice".
- "Recent sessions": "Total practiced: N items", mỗi dòng: thời gian tương đối · CEFR · skill · type · `3/6 — 50%` · nút **Replay** (chạy lại cùng bộ lọc). Lưu trong IndexedDB `ozdic-study` (máy), cộng `daily-count` ở localStorage.

**Màn làm bài**: tiêu đề "Practice session", dòng `Q 1 / 6 · score 0 / 0`, nhãn `ITEM 1 OF 6 · MCQ` (loại câu),
đề + ngữ cảnh ngắn, 4 lựa chọn A–D (chọn → viền xanh dương), nút **Submit** (khoá tới khi chọn).
Submit → đáp án đúng xanh lá, lựa chọn sai đỏ, hiện **giải thích**, "Report a problem", nút **Continue →**.
Dạng gõ (open cloze): nhiều ô input text, cùng nút Submit. Không có hẹn giờ, không quay lại câu trước.

**Màn kết quả** (cùng trang): `3 of 6 correct` · `50% accuracy`, danh sách từng câu (icon ✓/✗, `Q1 Synonym — correct: …`),
2 nút: **Try again with new questions** (cùng bộ lọc, câu mới) · **Change filters** (về builder, Recent sessions đã có dòng mới).

## 2. Bản đồ ozdic → dữ liệu của app

| ozdic | App | Nguồn sẵn có |
|---|---|---|
| Test framework | **Bộ từ**: Gợi ý (HF 316, Thẻ khó) · Test 1–10 · 14 chủ đề · Tất cả | `DECKS`, `deckCards` |
| CEFR level | **Mức nhớ**: Mới · Hũ 1–5 · Hũ vàng · Đến hạn hôm nay (chọn nhiều) | `cardState().box/due` |
| Primary skill | **Kỹ năng**: Từ vựng · Đọc · Nghe (lọc nhanh nhóm dạng câu) | ánh xạ cố định |
| Question type | **Dạng câu** (chọn nhiều, bảng dưới) | các hàm sinh đề sẵn có |
| Items per session | 6 · 12 · 18 · 24 | |
| N questions available | số từ khớp bộ lọc mà sinh được ít nhất 1 dạng đã chọn | `modeFilter` |
| Recent sessions + Replay | Lịch sử 20 phiên, đồng bộ theo username | `progress.tests` mới |

**Dạng câu làm được ngay (dữ liệu có sẵn):**

| Dạng (ozdic) | Trong app | Hàm | Kỹ năng | Điểm nhớ (mode ghi log) |
|---|---|---|---|---|
| definition | Nghĩa: từ → chọn nghĩa | `buildQuiz` | Từ vựng | quiz ×0,7 |
| synonym | Đồng nghĩa: từ → chọn đồng nghĩa | `synQuiz(e,"w2s")` | Từ vựng | quiz ×0,7 |
| synonym (ngược) | Đồng nghĩa → chọn từ TOEIC | `synQuiz(e,"s2w")` | Từ vựng | quiz ×0,7 |
| context meaning | Gần nghĩa nhất trong câu ETS | `p7Quiz` | Đọc | p7 ×0,7 |
| MC cloze / fill in the blank | Điền câu ETS, 4 lựa chọn | `findToken` + `clozeOptions` | Đọc | quiz ×0,7 |
| open cloze | Điền câu ETS, gõ từ (có chữ cái đầu) | `findToken` | Đọc | cloze ×1 |
| write from dictation | Nghe và gõ từ | `dictAnswers` + `speak` | Nghe | dictation ×1 |
| listening MCQ | Nghe 1 từ, chọn từ đúng trong cặp âm dễ lẫn | `pairList` (107 cặp) | Nghe | quiz ×0,7 |

**Cần dữ liệu mới (không làm ở bản này):** antonym (chưa có trái nghĩa), word formation (chưa có họ từ),
preposition / collocation (chưa tách cụm giới từ), idiom, grammar choice/cloze, key word transformation,
các dạng đoạn văn (gapped text, headings, T/F/NG, reorder, summary) vì app chỉ có câu ví dụ đơn.

## 3. Luật ra đề tuỳ chỉnh (lưu `settings.test`, đồng bộ qua normalizeProgress/mergeProgress)

- `deck`, `jars[]`, `types[]`, `n` (6/12/18/24)
- `order`: xáo ngẫu nhiên · từ yếu trước (điểm nhớ thấp) · đến hạn trước
- `feedback`: ngay sau mỗi câu (như ozdic) · cuối bài (kiểu thi thật)
- `timer`: tắt · 20 s/câu · 45 s/câu (hết giờ = sai)
- `score`: có tính điểm nhớ (theo trần trong ngày như các chế độ khác) · chỉ luyện (không đổi điểm)
- Mỗi từ tối đa 1 câu trong một đề; dạng câu chia đều theo danh sách đã chọn, từ không sinh được dạng đó thì lấy dạng khác.

## 4. Màn hình

- **Builder** (hộp thoại toàn màn trên điện thoại): các nhóm chip giống ozdic, dòng đếm động, nút Bắt đầu, khối Phiên gần đây (Làm lại).
- **Làm bài** trong `scr-study` (panel mới): `Câu 3/12 · đúng 2/2`, nhãn dạng câu, đề, 4 lựa chọn (phím 1–4) hoặc ô gõ, nút Nộp → phản hồi + giải thích (nghĩa, câu dịch, điểm nhớ) → Tiếp (Space/Enter).
- **Kết quả**: x/y đúng, %, thời gian, danh sách từng câu ✓/✗ + đáp án đúng, nút: Làm đề mới cùng luật · Đổi bộ lọc · Loop các từ sai; kèm bảng lên/rơi hũ có sẵn.
- Lịch sử: `progress.tests` = 20 phiên gần nhất `{at, deck, types, jars, n, ok, total, sec}`; merge = hợp theo `at`, giữ 20 mới nhất.

## 5. Không đổi

Lõi `<MEM-CORE>` giữ nguyên (chỉ gọi `applyReview` với mode sẵn có).

## 6. v1.23: nghĩa theo ngữ cảnh, định nghĩa thật, giải thích cụ thể (phản hồi của user 03/12)

Vấn đề: hỏi "nghĩa của từ" bằng một chùm đồng nghĩa không có câu là nông và có thể sai, vì cùng một từ
đặt vào ngữ cảnh khác thì nghĩa và đồng nghĩa khác. Phần giải thích cũ cũng chung chung.

- Bỏ 2 dạng đồng nghĩa không có câu (`w2s`, `s2w`); cấu hình cũ tự đổi sang "Đồng nghĩa trong câu" (`p7`).
- Thêm **Nghĩa trong ngữ cảnh** (`ctx`): câu ví dụ TOEIC + "Which meaning of 'X' is used in the sentence?";
  đáp án là các nghĩa (định nghĩa WordNet) của CHÍNH từ đó, chỉ một nghĩa đúng trong câu.
- **Định nghĩa** (`def`) dùng định nghĩa thật của nghĩa dùng trong câu TOEIC; đáp án nhiễu là định nghĩa của từ khác
  cùng loại từ, ưu tiên cùng chủ đề; bỏ câu khi định nghĩa chứa chính từ đó.
- Dữ liệu: `build_gloss.py --export` (WordNet 3.0) tạo ứng viên; duyệt từng câu (8 lô, subagent) ra `gloss_review.json`
  (sửa tay được: `ok` = nghĩa đúng trong câu, `bad` = nghĩa chắc chắn sai, `vi`/`en` = giải thích); `python build_gloss.py`
  ghi `assets/gloss.json` (556 KB, app tải khi mở Tự ra đề). 1.452 từ có định nghĩa, 519 từ đủ để hỏi nghĩa trong ngữ cảnh.
  Thuật toán tự khớp không duyệt sai khoảng 1/5 nên không dùng.
- Giải thích sau khi trả lời: câu cụ thể chỉ chữ manh mối trong câu và vì sao nghĩa khác không hợp, sau đó mới tới
  định nghĩa, đồng nghĩa theo câu, câu dịch, điểm nhớ.
- Builder: dạng câu không còn từ nào theo bộ từ + mức nhớ thì gạch ngang, không bấm được (như ozdic); di chuột xem số từ.

## 7. v1.23.1: đồng nghĩa theo câu, soát đáp án nhiễu, đồng bộ chữ (03/12)

- **Đồng nghĩa theo câu** (`build_ctxsyn.py`, `ctxsyn_review.json` sửa tay được → `assets/ctxsyn.json`): duyệt 2.445 câu ví dụ (12 lô subagent):
  `ok` = đồng nghĩa thay được đúng chữ trong câu, đã chia dạng; `bad` = đáp án nhiễu cùng dạng, ưu tiên nghĩa khác của chính từ
  (deliver … speeches → give / present; nhiễu transport / hand over / rescue); `vi`/`en` = giải thích. 2.395 câu dùng được, 50 câu là
  tên riêng / thuật ngữ không có đồng nghĩa nên không ra đề. Dùng cho chế độ **Gần nghĩa nhất** và dạng **Đồng nghĩa trong câu** của
  Tự ra đề (không còn chia đáp án tự động); cột đồng nghĩa gốc của thẻ học giữ nguyên. Tải lười cùng `gloss.json` (song song, một lần);
  lỗi mạng thì quay về cột đồng nghĩa chung. Khi đề chỉ cần 3 trong 4 nhiễu, ưu tiên nhiễu mà lời giải thích nhắc tới.
- **Soát đáp án nhiễu của "Nghĩa trong ngữ cảnh"**: bỏ 155 nghĩa WordNet quá sát nghĩa đúng (rộng/hẹp hơn, nội động từ cùng nghĩa…);
  còn 452 từ đủ ≥ 2 nghĩa sai.
- **Giải thích theo dạng câu**: ctx / p7 giữ cả vế "không phải…" (nhiễu là nghĩa khác của từ đó); định nghĩa / điền câu / nghe chỉ giữ
  vế đầu (chữ manh mối) vì nhiễu là từ khác.
- **Đồng bộ chữ** (Trắc nghiệm, Gần nghĩa nhất, Tự ra đề): `.q-ctx` câu ví dụ 16px/1.65 màu chữ chính, rộng hết thẻ (ra ngoài hàng
  tiêu đề); `.q-stem` đề 14px/1.5 đậm 500; `.q-fb` phần phản hồi 14px/1.6 cùng cấu trúc (kết quả · giải thích nghiêng · đồng nghĩa ·
  điểm nhớ). Tự ra đề: câu nằm trên đề như Gần nghĩa nhất. Nút đáp án sau khi trả lời không còn bị basecoat làm mờ 50%: đúng/sai rõ
  viền màu, đáp án khác nhạt đi.

## 8. v1.23.2: giải thích từng lựa chọn, câu ví dụ bị cắt (03/12)

- **Giải thích bằng tiếng Anh, cho TỪNG lựa chọn** (góp ý user): sau khi trả lời hiện ✓ đáp án đúng + chữ manh mối trong câu, rồi
  ✗ mỗi đáp án sai một dòng nêu đúng lý do: nghĩa đó dùng ở ngữ cảnh nào (kèm ví dụ ngắn), sai ngữ pháp/collocation, hoặc câu thành
  thiếu tự nhiên. Áp dụng cho Tự ra đề và Gần nghĩa nhất (`optLinesHtml`).
  - Nghĩa trong ngữ cảnh: `gloss_review.json` thêm `use` {chỉ số nghĩa sai: "Used when …, e.g. '…'"} (1.564 ghi chú, 3 lô subagent);
    bỏ 11 nghĩa WordNet là tên người (Wood = Natalie Wood…).
  - Đồng nghĩa trong câu: `ctxsyn_review.json` thêm `use` {đáp án nhiễu: vì sao sai} (9.850 ghi chú, 12 lô); bỏ 3 nhiễu gần đúng
    (excellent/high-quality, personally/in person, embed/insert); sửa đáp án sai của *entrance ticket*.
  - Định nghĩa / Điền câu: đáp án sai là từ khác trong bộ → app tự ghi "This defines 'X', as in: <câu ETS của X>" / "X means '…', e.g. …".
  - Asset chỉ giữ giải thích tiếng Anh (bản vi vẫn trong file duyệt): ctxsyn.json 1,47 MB (≈ 484 KB gzip), gloss.json 572 KB (≈ 173 KB gzip).
- **Câu ví dụ bị cắt mất từ khoá** (71 từ, vd fantastic, hose, rake): sửa ở `build_vocab.py` + `vocab_example_fix.json`, chi tiết và
  phần gom cho đồ họa bài học ở `docs/BACKLOG-do-hoa-bai-hoc.md`. 68 từ trong số đó vào được Đồng nghĩa trong câu, 7 từ vào Nghĩa trong ngữ cảnh.

## 9. v1.23.3: đáp án nhiễu cố định cho Điền câu (03/12)

- Góp ý user: đáp án nhiễu chọn ngẫu nhiên trong bộ phần lớn lạc đề, loại được mà không cần đọc câu. Cần đặt cứng đáp án, đánh dấu
  đáp án đúng rồi xáo thứ tự, tận dụng nguồn từ vựng TOEIC sẵn có.
- File đề gốc (`Boost_Vocab_TOEIC_Reading_TEST*.docx`) chỉ có bài đọc + bảng từ khoá, KHÔNG có phương án (A)–(D) của ETS, nên bộ nhiễu
  được duyệt từng câu (12 lô subagent) theo kiểu bẫy Part 5/6. Ưu tiên lấy chính từ trong bộ (76% số nhiễu), cùng chủ đề hoặc cùng tình huống,
  đã chia đúng dạng của từ trong câu. Mỗi câu tối đa 1 bẫy họ từ / gần chữ (ensure / ensue, responsive / responsible).
- `build_cloze.py` + `cloze_review.json` (sửa tay được) → `assets/cloze.json`: `{id: [[3 nhiễu], {nhiễu: vì sao sai}, {nhiễu: loại bẫy}]}`.
  2.422/2.506 câu có bộ cố định; 84 câu quá ngắn hoặc thiếu ngữ cảnh nên để trống và quay về chọn ngẫu nhiên. 954 KB, tải cùng gloss/ctxsyn.
- App: `clozeOptions` dùng bộ cố định khi có (Điền câu và Tự ra đề), xáo mỗi lần hiện. Giải thích ✗ từng nhiễu bằng tiếng Anh, gắn nhãn
  Word-family / Look-alike / Collocation trap (bẫy nghĩa thì không gắn nhãn). Mở Điền câu sẽ tải trước `cloze.json`.

## 10. v1.23.4: icon minh hoạ từ vựng (03/12)

- Nguồn: bộ G03-word-icons (Project Cowork/Agent research/Visualize/G03-word-icons, emoji MIT/Apache-2.0, CREDITS.md chép kèm).
  `build_icons.py` khớp slug của từ, chép icon thu về 128 px vào `assets/words/<chủ đề>/` + `manifest.json` {id: đường dẫn}.
- Chỉ gắn khi icon đúng nghĩa của từ trong bộ: 154/175 từ khớp. Bỏ 21 mục đã xem từng hình (goal = khung thành nhưng nghĩa là mục tiêu,
  wing (of building), captain = thuyền trưởng, tin = lon đồ hộp, ship/store/book/seal (v.)…). Từ trừu tượng không có icon.
- Hiện ở mặt trước thẻ (88 px, trên chữ; không hiện ở chế độ Nghĩa → Từ) và mặt sau (48 px). Ở Tự ra đề và Gần nghĩa nhất, icon chỉ hiện
  SAU khi trả lời để không lộ đáp án. Từ không có icon thì không có khung trống.
