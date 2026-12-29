# SPEC v1.30 — Đợt 2: Ngữ pháp + Lộ trình chặng

[claude] 29/12/2026. User yêu cầu trong chat ("Làm tiếp đợt 2: ngữ pháp và lộ trình chặng").
Tiếp `SPEC-v1.29-luyen-de.md`; cùng nguyên tắc: tự soạn, không lấy nội dung hay cách chia bài của trang khác.

## Phạm vi

Màn luyện có 3 thẻ: **Lộ trình · Ngữ pháp · Luyện đề**.

1. **Ngữ pháp**: 12 bài, 4 nhóm theo cách đọc chỗ trống trong Part 5 (nhìn chỗ trống → nhìn động từ → nhìn hai vế → nhìn cả câu).
   Mỗi bài: một câu mấu chốt, 3 ý có ví dụ song ngữ, một bẫy hay gặp, 6 câu luyện có lời giải.
   Đúng từ 5/6 câu là đạt. Câu sai vào sổ lỗi như Luyện đề.
2. **Lộ trình**: 26 chặng từ 316 từ đã có bài học, gom theo chủ đề (9–14 từ/chặng). Mỗi chặng 3 việc:
   - **Từ mới**: học bằng màn Học từ sẵn có; xong thì quay lại chặng.
   - **Ngữ pháp hoặc Luyện đề**: chặng 1, 3, …, 23 là 12 bài ngữ pháp; các chặng còn lại là 10 câu Part 5 / Part 2 xen kẽ.
   - **Kiểm tra**: 10 câu từ → nghĩa, đạt từ 80%. Mở khi đã học hết từ của chặng. Không đổi điểm nhớ của thẻ.
3. Không khoá chặng. Chặng đầu tiên chưa xong được mở sẵn. Từ đã học trước đây tính luôn.

Không làm: Part 1, 3, 4, 6, 7; thi thử 200 câu; hạn chót hay nhắc nhở theo chặng.

## Cách làm đã cân nhắc

- **Danh sách chặng cố định trong `practice_src/road.json` (chọn):** thêm từ mới không làm xáo trộn chặng cũ.
- Tính chặng lúc chạy theo chủ đề: không cần file, nhưng sửa dữ liệu từ là chặng đổi, tiến độ lệch.

## Dữ liệu

`p.prac.road = { "g01": { s, t }, "s05m": { s, t }, "s05t": { s, t } }` — s = % cao nhất, t = lúc đạt mức đó.
g = bài ngữ pháp, m = việc giữa của chặng (luyện đề), t = kiểm tra chặng. Gộp hai máy: lấy s cao hơn.
Việc "Từ mới" không lưu riêng, suy từ thẻ đã có. Câu luyện ngữ pháp dùng mã `g01-01` trong `p.prac.q`.
