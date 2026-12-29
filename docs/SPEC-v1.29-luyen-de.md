# SPEC v1.29 — Luyện đề đợt 1: Part 5 + Part 2

[claude] 29/12/2026. User đã duyệt trong chat ("Duyệt đợt 1").

## Vì sao

User muốn web flashcard thành web luyện TOEIC đầy đủ. Đợt 1 làm hai Part không cần ảnh hay bài đọc dài.
Trang tooich.com chỉ là tham khảo về CHỨC NĂNG. Không lấy đề, lời giải, hình, linh vật, chữ hay bố cục của họ
(robots.txt của họ yêu cầu không cào). Không chép câu từ đề ETS.

## Phạm vi

1. **Thẻ "Luyện đề"** ở Trang chính → màn `scr-prac`, chung tài khoản và đồng bộ.
2. **Part 5** 60 câu, **Part 2** 60 câu, tự soạn.
3. **Từng câu**: chọn xong thấy ngay lời giải tiếng Việt, bản dịch, lý do từng đáp án sai.
   **Bấm giờ**: 20 giây/câu (Part 5), 25 giây/câu (Part 2); chấm ở cuối, hết giờ tự nộp, câu bỏ trống không tính là sai.
4. **Part 2** chỉ nghe như thi thật: câu hỏi và lựa chọn ẩn chữ tới khi trả lời. Bấm giờ: mỗi câu nghe một lần.
5. **Sổ lỗi sai**: sai thì vào sổ; đúng 2 lần liên tiếp thì ra; sai lại thì đếm lại từ đầu.
6. **Tiến độ** theo Part và dạng câu; bấm một dạng để luyện riêng dạng đó.
7. **Thêm vào hũ**: từ trong câu có trong bộ 3.330 từ mà chưa học thì thêm được vào Hũ 1.

Không làm đợt này: Part 1, 3, 4, 6, 7; thi thử 200 câu; ngữ pháp; lộ trình chặng; quy đổi điểm TOEIC.
Không cộng vàng. Mỗi câu trả lời tính 1 đơn vị mục tiêu ngày, như một thẻ.

## Cách làm đã cân nhắc

- **File riêng `assets/practice/` + cầu nối `window.FC` (chọn):** `index.html` đã 2,7 MB; câu hỏi chỉ tải khi mở màn.
- Nhét hết vào `index.html`: ít file hơn, nhưng thêm nặng cho người chỉ học từ.
- Web mới tách riêng: gọn, nhưng mất chung tài khoản, hũ, giọng đọc.

## Cấu trúc

| File | Việc |
|---|---|
| `practice_src/part5.json`, `part2.json` | Nguồn soạn tay; đáp án đúng luôn viết ĐẦU TIÊN |
| `build_practice.py` | Kiểm lỗi, xếp vị trí đáp án cân bằng và cố định, ghi `assets/practice/part*.json` |
| `assets/practice/practice.js`, `.css` | Giao diện |
| `index.html` khối `PRAC-CORE` | Luật chấm, sổ lỗi, gộp hai máy (thuần, có test) |
| `docs/test/prac_core.test.js` | Test |

Mã câu theo thứ tự (`p5-001`): chỉ THÊM vào cuối file nguồn, không chèn hay xoá giữa chừng, nếu không tiến độ lệch câu.

## Dữ liệu tiến độ

`p.prac = { q: { "p5-001": { n, k, w, s, t } }, runs: [{ t, part, mode, n, k, sec }] }`
n = số lần làm, k = số lần đúng, w = 1 đang ở sổ lỗi, s = số lần đúng liên tiếp từ khi vào sổ, t = lần cuối.
Gộp hai máy: từng câu lấy bản `t` mới hơn; `runs` hợp theo `t`, giữ 20 lượt mới nhất.
