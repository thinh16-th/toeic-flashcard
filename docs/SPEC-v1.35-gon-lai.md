# SPEC v1.35 — Gọn lại: một việc mỗi màn, một lộ trình thật

[claude] 30/12/2026. Theo góp ý trực tiếp của người dùng về bản 1.34.0.

| Góp ý | Cách xử lý |
|---|---|
| Bố cục tệ, phải lướt nhiều | 5 mục: Trang chính · Từ vựng · TOEIC · Bộ sưu tập · Cài đặt. Trang chính chỉ còn vòng mục tiêu + nút học tiếp + việc hôm nay. Hũ, huy hiệu, cửa hàng, lịch sử, tỉ lệ rương sang Bộ sưu tập |
| "Study now 100 card?" | Từ vựng: bộ từ → 10 / 20 / 30 / tất cả → kiểu học → Bắt đầu. `startSession` cắt theo số đã chọn, đến hạn lâu nhất trước, nhớ lựa chọn (`settings.ses`) |
| Icon chuỗi, cấp bị cắt | Sửa viewBox 4 SVG; huy hiệu trên cùng không ẩn phần tràn; thêm icon lửa |
| Choco lạc bộ | Bỏ hẳn; dùng An, Mai, Bé Cầu (P04) |
| Thẻ ngược, Nghe hỏi – đáp tách rời | Một ô Flashcard: mặt trước Từ / Nghĩa / Âm thanh + công tắc Rảnh tay. Trắc nghiệm gồm Nghĩa / Đồng nghĩa / Trong câu. Mã chấm (`MEM-CORE`) giữ nguyên: Nghĩa = `reverse`, Trong câu = `p7` |
| Bỏ Chép chính tả câu | Bỏ ô và mã; vàng giữ nguyên |
| Tự ra đề | Lấy câu từ bộ từ vựng, không phải kho Part → thành "Kiểm tra từ vựng" trong TOEIC → Từ vựng. Giữ `p.tests` |
| Ngữ điệu, IPA | Bỏ ô, có link sang web Phát âm (`#tone`, `#ipa`). Mã màn cũ còn nguyên. Chạm phiên âm trên thẻ vẫn mở khẩu hình |
| Thích Nghe và gõ | Hai kiểu Nhìn và gõ / Nghe và gõ; nổ từng chữ, nổ cả tường, combo, âm thanh riêng (`settings.typeSfx`) |
| Trò chơi cho TOEIC | Part 5 → Cầu lông 4 làn, Part 2 → Heo ăn cầu, kết quả vào sổ lỗi. Sau mỗi lượt Part: "Chơi với từ vừa sai" |
| Lộ trình sáo rỗng | `PLAN-CORE` viết lại từ kế hoạch v3 của người dùng, kéo tới ngày thi. Xem dưới |

## Lộ trình

- Ba web, mỗi web một vai: **app này** giữ từ vựng, câu sai, lịch và kết quả · **Phát âm** giữ bài âm theo cặp đôi tối T3/T5, shadowing, âm dễ nhầm · **Tooich** giữ đề, luyện dạng, chính tả. Tooich chỉ có link tới mục, ghi rõ kệ năm và đề thứ mấy, không chép nội dung.
- Chuỗi đề cố định, không dùng chung: trong tuần theo Part kệ 2025 rồi 2022 · thứ Bảy trọn đề kệ 2024 rồi 2020 · ba thứ Bảy cuối kệ 2026 · luyện dạng kệ 2019. Không dùng kệ 2023 (trùng sách ETS 2023). Chính tả chỉ lấy đề đã làm Part đó để không lộ đề.
- `planBuild(P, today)` là hàm thuần: xếp bài CHƯA làm vào khung giờ thật từ hôm nay tới ngày thi. Bài bỏ lỡ tự sang buổi sau cùng loại.
- Một việc = 1–2 bài (`items`) + bước con. Bài nào cũng có: mở ở đâu, làm gì, "Xong khi…".
- Cách xong: `a` tự tích (số thẻ đã ôn, câu trong sổ lỗi, `shared:done` của Phát âm) · `s` nhập số câu đúng · `h` tích tay.
- Dữ liệu phẳng trong `p.plan`, mỗi khoá có `t`, gộp hai máy bằng `tMerge`: `exam` {v} · `set` {v} · `r:<bài>` {d, b, k, n, p} · `s:<ngày>|<việc>` {v} · `mk:<ngày>` {L, R}. Khoá cũ của 1.34 giữ nguyên. Máy còn chạy 1.34 không hiểu khoá mới: cập nhật mọi máy trước khi nhập lộ trình.
- Mục tiêu tuần = số câu đúng từng Part của đề thứ Bảy tới, đi đều từ đề trước tới chỉ tiêu 800 (P1 5/6, P2 20/25, P3 31/39, P4 24/30, P5 26/30, P6 13/16, P7 41/54). Điểm quy đổi là ước lượng.
- Mốc: quyết định giữ hay dời ngày thi (khoảng 4 tuần trước) · tổng duyệt · thi. Tuần Tết 01–07/02 nhẹ.

## Hợp đồng với web Phát âm (cùng trình duyệt)

- Ghi `shared:plan = { v: 1, exam, days: { ngày: [{ id, app, go, vi, en, need: { unit, n, pct }, done }] } }`, từ hôm qua tới 7 ngày sau.
- Đọc `shared:done = { ngày: { "<unit>": { n, pct, at } } }`. Route của Flashcard: `#plan`, `#w=<từ>`.
- **Thứ tự phát hành: Phát âm trước, Flashcard sau** (link `#tone`, `#ipa`, `#lesson=` cần bản Phát âm mới).

## Test

`node docs/test/{mem_core,prac_core,plan_core,ses_core}.test.js index.html`
