# SPEC v1.31 — Đợt 3: Part 6 + Part 7

[claude] 29/12/2026. User yêu cầu trong chat ("Làm tiếp đợt 3: Part 6 và Part 7").
Tiếp SPEC v1.29, v1.30. Đoạn văn, câu hỏi, lời giải đều tự soạn; không lấy từ đề ETS hay trang khác.

## Phạm vi

1. **Part 6**: 8 đoạn văn, mỗi đoạn 4 chỗ trống (32 câu), đoạn nào cũng có một câu "chọn câu điền".
2. **Part 7**: 9 bài đơn (3 câu) và 3 bài đôi (5 câu), tổng 42 câu.
3. **Màn đọc**: một màn = một bài đọc với mọi câu của nó. Từ 900 px: đoạn văn bên trái, câu hỏi bên phải, cuộn riêng.
   Hẹp hơn: xếp dọc. Part 6: trả lời xong thì từ được điền vào đoạn văn.
4. **Từng câu**: chọn xong thấy lời giải ngay; làm hết các câu của bài thì có bản dịch cả bài.
   **Bấm giờ**: 30 giây/câu (Part 6), 60 giây/câu (Part 7).
5. **Sổ lỗi sai / luyện theo dạng**: chỉ hỏi lại đúng câu cần luyện; chỗ trống khác của đoạn Part 6 được điền sẵn.
6. **Lộ trình**: 14 lượt luyện đề giờ xoay vòng Part 5 → 2 → 6 → 7. Chặng đã xong vẫn xong (khoá `sNNm` không đổi).

Không làm: bài ba đoạn, câu chèn câu vào vị trí của Part 7, Part 1/3/4, thi thử 200 câu.

## Dữ liệu

Nguồn `practice_src/part6.json`, `part7.json`; đáp án đúng đứng đầu. Mã câu = số bài × 10 + số câu:
bài 3 câu 2 của Part 6 là `p6-032`. Chỉ thêm bài vào cuối, không thêm bớt câu của bài cũ. Dạng `p.prac` không đổi.
Đoạn văn: `docs: [{ type, head: [[nhãn, giá trị]], body: [đoạn hoặc bảng] }]`; chỗ trống ghi `[[1]]`…`[[4]]`.
