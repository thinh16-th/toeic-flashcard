# SPEC v1.32 — Đợt 4: Part 1, 3, 4 + Thi thử

[claude] 29/12/2026. User yêu cầu trong chat ("Làm tiếp đợt 4: Part 3 và Part 4 và tới khi xong").
Tiếp SPEC v1.29–1.31. Hội thoại, bài nói, tranh, câu hỏi đều tự soạn/tự vẽ; web là sản phẩm riêng, không sao chép trang khác.

## Phạm vi

1. **Part 3**: 13 hội thoại × 3 câu. **Part 4**: 10 bài nói × 3 câu. Vài bài có bảng ("Look at the graphic").
   Trước khi trả lời xong: chỉ nghe, chữ ẩn. Xong: hiện lời thoại song ngữ, bấm từng câu để nghe lại và nhại theo.
2. **Part 1**: 8 tranh SVG tự vẽ, 4 câu mô tả chỉ nghe.
3. **Giọng**: Mỹ, Anh, Úc; nam và nữ khác nhau trong một hội thoại (`build_tts.py`, mã file = `giọng|câu`).
4. **Thi thử** (thẻ thứ tư): **Đủ đề** 200 câu, nghe 45 phút + đọc 75 phút; **Đề ngắn** khoảng 50 câu, 12 + 18 phút.
   - Số câu đủ đề: Part 1–7 = 6, 25, 39, 30, 30, 16, 54.
   - Phần nghe: mỗi bài nghe một lần, không quay lại. Phần đọc: lùi tới tự do. Hết giờ nghe thì sang phần đọc.
   - Thoát giữa chừng: lưu trên thiết bị, đồng hồ dừng, vào lại làm tiếp.
   - Kết quả: số câu đúng phần nghe, phần đọc, từng Part và danh sách câu sai. KHÔNG quy đổi ra thang 990: bảng quy đổi
     thật thay đổi theo từng đề, con số tự tính sẽ gây hiểu nhầm.
5. **Part 7** thêm 4 bài đơn (đủ 54 câu).
6. **Lộ trình**: lượt luyện đề xoay vòng Part 5 → 2 → 3 → 6 → 4 → 7.

Không làm: cộng đồng, trợ lý AI, cửa hàng, blog, tài khoản Google.

## Dữ liệu

Part 3, 4: `{ title, voices, lines: [[người, câu, dịch]], graphic?, items }`, mã câu như Part 6–7 (`p3-012`).
Part 1: `practice_src/part1.json` + `assets/practice/p1/*.svg` (vẽ bằng `practice_src/draw_p1.py`).
Bài thi dở: localStorage `ets-fc-mock:<tên>` (không đồng bộ). Lượt đã nộp: `p.prac.runs` với `part: 0`.
