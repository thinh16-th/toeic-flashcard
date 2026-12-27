# SPEC v1.28 — Nghe hỏi – đáp, giọng Ava, nút tắt tiếng

[claude] 27/12/2026. User đã duyệt thiết kế trong chat ("Duyệt, làm Flashcard").

## Vì sao

Giọng đọc cũ ưu tiên giọng cài trong máy (Windows: David/Zira đời cũ) nên nghe kém. User muốn giọng như
project `nghe_truyen` (edge-tts), chế độ đọc câu hỏi – đáp án, và nút tắt tiếng ở góc.

## Phạm vi

1. **Nghe hỏi – đáp** (màn `scr-listen`): đọc từ → nghỉ (mặc định 3 giây) → đọc nghĩa tiếng Anh → đọc câu ví dụ → thẻ sau.
   Dừng/tiếp, lùi/tới, chỉnh thời gian nghỉ. Chỉ nghe: KHÔNG ghi điểm nhớ, lịch ôn, vàng, chuỗi ngày.
2. **Quiz** (Trắc nghiệm, Gần nghĩa nhất): nút đọc câu hỏi + 4 lựa chọn; bật tự đọc thì chọn xong đọc từ + đáp án đúng.
3. **Nút tắt tiếng** ở góc trên mọi màn có tiếng; tắt cả giọng đọc, hiệu ứng, chuông, tiếng meme. Nhớ theo thiết bị.
   Bấm nút loa hoặc vào bài phải nghe khi đang tắt tiếng → nhắc bật lại.
4. **Giọng**: mp3 tạo sẵn giọng `en-US-AvaNeural`, thiếu file thì giọng trình duyệt tốt nhất (Natural > Google > còn lại).

Không làm: app Phát âm; mp3 cho cả 3.330 từ (chờ user nghe thử); đọc tiếng Việt; phát khi khoá màn hình.

## Cách làm đã cân nhắc

- **mp3 tạo sẵn + giọng trình duyệt dự phòng (chọn):** giọng giống nhau trên mọi máy; đổi lại repo nặng thêm, từ mới phải chạy lại script.
- Chỉ đổi thứ tự ưu tiên giọng trình duyệt: không tốn dung lượng, nhưng Chrome/iPhone không có giọng Ava.
- Gọi dịch vụ đọc lúc chạy qua worker: không cần file, nhưng phụ thuộc mạng và dịch vụ không chính thức.

## Quy ước

- `build_tts.py` tạo `assets/tts/<mã>.mp3` + `manifest.json`. Mã = FNV-1a 32 bit của câu đã chuẩn hoá (`ttsKey` trong
  `index.html` và `tts_key` trong script phải khớp). Trang chỉ xin file có trong manifest.
- Bộ thử: `hf` (316 từ, bộ mặc định).
- Người dùng đã tự sửa câu ví dụ → mã không khớp → tự rơi về giọng trình duyệt.
- Một lượt đọc quiz chỉ dùng một loại giọng: thiếu bất kỳ mp3 nào thì cả lượt dùng giọng trình duyệt.
- Màn Ngữ điệu & nối âm vẫn dùng giọng trình duyệt, vì cần mốc từng từ và có ô chọn giọng riêng.
