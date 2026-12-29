# SPEC v1.34 — Lịch 800: việc mỗi ngày để tích

[claude] 29/12/2026. User duyệt trong chat ("Đưa vào flashcard").

- Thẻ trên trang chính, mặc định tắt; bật bằng nút "Lịch 800 điểm" ở thẻ Luyện TOEIC, tắt bằng "Ẩn lịch" (giữ các việc đã tích).
- Lịch cố định 29/12/2026 → 27/02/2027 (ngày thi tạm tính), 26 chặng chia vào các ngày học, tuần Tết 1–7/2 học nhẹ. Qua ngày thi thì thẻ tự ẩn.
- Mỗi việc: ô tích, số phút, nút Mở (màn trong app hoặc link web ngoài). Tooich chỉ có link, không lấy nội dung.
- Lùi / tới từng ngày để xem trước hoặc tích bù. Không phạt ngày bỏ lỡ.
- Dữ liệu: khối `<PLAN-CORE>` trong `index.html`. `p.plan = { on: {v, t}, "2026-12-30.rev": {v, t} }`, gộp hai máy theo từng việc, `t` mới hơn thắng.
- Đổi lịch: sửa `PLAN_WEEKS`, `PLAN_EXAM` rồi chạy `node docs/test/plan_core.test.js index.html`.
