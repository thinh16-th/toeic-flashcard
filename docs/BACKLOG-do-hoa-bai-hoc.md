# Backlog cho phase đồ họa bài học (Học từ v1.24+): câu ví dụ lấy từ bài dạng bảng

[claude] 03/12/2026. Gom từ việc sửa câu ví dụ bị cắt (sau v1.23.1). Chưa phát hành riêng: dữ liệu đi cùng bản Học từ.

## Lỗi gốc và cách sửa

- 71 từ có câu ví dụ KHÔNG chứa chính từ đó (vd *fantastic*, *hose*, *rake*): bài đọc gốc là bảng, lịch trình, hoá đơn, biểu mẫu
  (không có dấu chấm câu) nên `split_sentences` coi cả bài là một câu, `pick_example` cắt 220 ký tự đầu và mất từ khoá.
- `build_vocab.py`:
  - `window_around` lấy đoạn quanh từ khoá (tách theo `|`, `•`, `—`, dấu câu), chỉ dùng khi cắt đầu câu làm mất từ khoá.
    Các câu đang đúng không đổi (đã đối chiếu: đúng 71 câu thay đổi).
  - Lớp sửa tay `vocab_example_fix.json`: `{id: {example, kind, graphic, doc?}}`. Câu phải là đoạn NGUYÊN VĂN của bài và chứa từ
    khoá, sai thì build bỏ qua và báo. 71 câu đã được duyệt từng câu, bản dịch ở `vocab_example_vi.json`.
  - Ghi `index.html` giữ LF.
- Đồng nghĩa theo câu (`ctxsyn_review.json`) và định nghĩa (`gloss_review.json`) của 71 từ này đã duyệt lại theo câu mới.

## Phần dành cho đồ họa bài học

29/71 từ chỉ có nghĩa trong một tài liệu trực quan (`graphic: true`), câu ví dụ là một ô bảng hoặc một dòng ngắn
(vd "Worn belts and hoses", "Fluid levels: Good"). Nên dựng **mô phỏng tài liệu nhỏ** (lịch, hoá đơn, biểu mẫu, bảng giá) thay cho
câu trơn, ví dụ ở pha A1/C1 của SPEC-v1.24 (C1 phase 2: "đoạn văn gốc Part 6/7"). Dữ liệu dựng sẵn ở trường `doc`
(`{title, rows[[ô...]]}`, ô chép nguyên văn từ bài, ≤ 6 dòng).

| Tài liệu gốc (kind) | Từ |
|---|---|
| Inspection and Repair Report (form) | faulty, fluid level, hose, main switch, worn |
| ICVA Conference — Day 1 Schedule (schedule) | awards ceremony, breakout room, keynote address, session |
| Arts and Crafts Festival, bảng gian hàng (table) | carve, ceramic, handmade, infused, salvaged, scent, whimsical |
| TBC streaming plans (ad) | exclude, favorite, replay |
| Onboarding Schedule (schedule) | assigned, profile setup |
| Một từ mỗi tài liệu | automotive parts (list), beverage (list), comfort-plus seat (list), diner (expense report), expect (feedback form), reorder (e-mail header), striped (sticker table), vat (invoice) |

Gợi ý khi làm:
- Gom theo tài liệu: một mô phỏng dùng cho nhiều từ (Inspection Report dạy 5 từ, Crafts Festival 7 từ).
- Các dạng câu đặt trong câu (Điền câu, Đồng nghĩa trong câu) nên bỏ qua 10 câu quá ngắn (< 40 ký tự); app hiện đã tự bỏ khi bản duyệt
  đồng nghĩa để `ok` rỗng.
- 9 câu dài 205–269 ký tự (charity, frozen foods, wilderness…) không rút gọn được mà vẫn giữ nguyên văn.
