# SPEC v1.33 — Đợt 5: luyện nhiều dạng, chính tả + shadowing Part 1–4, Đề 2

[claude] 29/12/2026. User duyệt trong chat ("Làm cả ba việc").
Nội dung tự soạn, tranh tự vẽ, giao diện theo phong cách sẵn có của app; không dựng lại bố cục, nhân vật hay đề của trang khác.

## Phạm vi

1. **Luyện nhiều dạng**: trong thẻ mỗi Part, bấm các dạng để chọn / bỏ chọn; mỗi dòng có số câu và % đúng.
   Nút của Part đổi thành "Luyện 2 dạng". Không chọn gì = cả Part.
2. **Nghe nói** (thẻ mới), câu lấy từ Part 1–4, chia bài nhỏ (Part 1: mỗi tranh; Part 2: 5 cặp hỏi – đáp; Part 3, 4: mỗi bài):
   - **Chính tả**: nghe (thường / chậm), gõ lại, chấm theo từ; từ sai hoặc thiếu được tô. Bỏ qua hoa thường, dấu câu;
     số viết bằng chữ số được chấp nhận. Điểm bài = % từ đúng ở lần chấm đầu của mỗi câu.
   - **Shadowing**: nghe mẫu, thu âm, nghe lại giọng mình cạnh giọng mẫu. Không chấm điểm. Bản thu chỉ nằm trong bộ nhớ
     của trang, không lưu, không gửi đi đâu. Không cho micro thì vẫn nghe và nhại được.
3. **Đề 1, Đề 2** cố định, mỗi đề 200 câu, không trùng câu nào. Đề ngắn vẫn bốc ngẫu nhiên.
   Thêm cho Đề 2: 4 tranh, 13 hội thoại, 10 bài nói, 16 bài đọc (13 đơn, 3 đôi).

Không làm: chấm phát âm tự động, trợ lý nói chuyện, đề theo năm.

## Dữ liệu

- Nguồn thêm theo đề: `practice_src/part{1,3,4,7}_de2.json`, nối SAU `part*.json`. Đề mới sau này → `_de3.json`.
- `assets/practice/tests.json`: `[{ part: [mã câu] }]` do `build_practice.py` sinh (Part 2, 5 chia đều theo dạng).
- `p.prac.road["d3-01"]` = % chính tả cao nhất, `["h3-01"]` = % câu đã thu âm của bài 1 Part 3. `runs[].f` = số đề (0: đề ngắn).
