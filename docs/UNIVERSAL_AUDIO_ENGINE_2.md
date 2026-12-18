# Chinese Beginner — Universal Audio Engine 2.0

*Fast Audio · Cross-Platform · Device Independent*

## 1. Kiến trúc 4 tầng ưu tiên (4-Tier Audio Priority)

1. **Priority 01 — Cached Static Audio (`cached_static`)**:
   - Đọc tức thì từ bộ nhớ đệm RAM LRU (`maxEntries: 80`, `maxBytes: 15 MB`) hoặc Cache Storage API (`cb-audio-cache-v2.0`, `maxEntries: 250`, `maxBytes: 35 MB`).
   - Không chạm vào `window.speechSynthesis`, độ trễ khởi phát gần như tức thời.
2. **Priority 02 — Hosted Pre-generated Static Audio (`hosted_static`)**:
   - Tra cứu tệp MP3 đã được xác thực từ `/audio/manifest.json` theo cả `id` ổn định lẫn văn bản chữ Hán đã chuẩn hóa (deduplicated).
   - Tải với `AbortController` + timeout (`6.5s`), xác thực HTTP 200 & MIME `audio/*`, lưu vào Smart Cache rồi phát qua `HTMLAudioElement` kèm `preservesPitch = true` (1.0x và 0.75x).
   - **Không khởi tạo Native TTS trước khi thử audio tĩnh**.
3. **Priority 03 — Native Web Speech API Fallback (`system_mandarin_voice` / `browser_managed`, kèm `server_tts` tùy chọn)**:
   - Dùng khi người dùng chọn chế độ `Giọng nói thiết bị (Native TTS)`, khi mục đó chưa có MP3 tĩnh, hoặc khi tải tệp tĩnh gặp lỗi mạng ở chế độ `Tự động`.
   - **Tối ưu độ trễ cho Android China ROM (Lenovo Xiaoxin Pad Pro GT / ZUX OS CN / Android 16)**: bỏ qua lệnh `speechSynthesis.cancel()` dư thừa khi engine đang rảnh (`!isSpeaking && !speaking && !pending`) để tránh ngắt kết nối IPC tới Android TTS Binder trước mỗi lần phát.
   - Giữ lọc nghiêm ngặt giọng tiếng Phổ thông (`zh-CN`, `zh_CN`, `zh-Hans-CN`, `cmn-CN`; loại bỏ tuyệt đối tiếng Quảng Đông `yue`/`zh-HK`, tiếng Anh, tiếng Việt; không bao giờ đưa Pinyin Latin vào TTS).
4. **Priority 04 — Audio Diagnostics & Recovery (`unavailable` / `error`)**:
   - Không bao giờ im lặng không báo lỗi; hiển thị thông báo tiếng Việt rõ ràng và dẫn trực tiếp tới **Cài đặt → Âm thanh & Phát âm → Chẩn đoán Âm thanh 2.0**.

## 2. Cấu trúc thư viện Audio tĩnh & Pipeline tái sử dụng

- Danh mục quét tự động toàn bộ giáo trình hiện tại (Level 0 Pinyin, HSK 1, Essential Chinese, Dialogues, Sentences) và đã sẵn sàng mở rộng cho HSK 2 & HSK 3:
  - Tổng tham chiếu thô: **1.363** mục
  - Sau khử trùng lặp (deduplication theo chữ Hán chuẩn hóa): **984** tệp MP3 chuẩn hóa (tiết kiệm **379** tệp trùng lặp)
  - Ước tính tổng dung lượng khi nạp đầy đủ ở chuẩn khuyến nghị **MP3 Mono 48 kbps · 24 kHz**: **~15.06 MB** (~19.95 MB ở 64 kbps).
- Chạy pipeline xác thực & sinh `public/audio/manifest.json`:

```bash
npx tsx scripts/audioPipeline.ts --manifest --validate --report
```

## 3. Đề xuất nguồn tạo giọng đọc tiếng Trung hợp pháp (cho giai đoạn nạp tệp MP3)

Hiện tại kho mã nguồn **chưa chứa tệp MP3 bản xứ** (0/984 tệp — tuân thủ tuyệt đối nguyên tắc không tạo MP3 giả/rỗng và không tự đăng ký API trả phí). Để nạp trọn bộ 984 tệp (~42,8 phút âm thanh), khuyến nghị các phương án hợp pháp sau:

| Phương án | Giọng gợi ý | Chi phí ước tính (cho 984 mục) | Bản quyền / Lưu ý |
| --- | --- | --- | --- |
| **1. Microsoft Azure AI Speech (Neural TTS)** | `zh-CN-XiaoxiaoNeural`, `zh-CN-YunxiNeural` | **0 USD** (gói Free F0: 500.000 ký tự/tháng; toàn bộ 984 mục chỉ ~8.000–12.000 ký tự) | Cho phép lưu trữ & phân phối tệp audio tạo sẵn theo điều khoản Azure Cognitive Services. |
| **2. Google Cloud Text-to-Speech (Neural2 / WaveNet)** | `cmn-CN-Wavenet-A` / `cmn-CN-Standard-A` | **0 USD** (Free tier 1 triệu ký tự Neural2/WaveNet/tháng) | Không lộ API key ở frontend; chạy offline qua `scripts/audioPipeline.ts`. |
| **3. Thu âm người bản xứ / Bộ dữ liệu CC-BY** | Giọng Phổ thông Đại lục chuẩn (Putonghua) | Theo hợp đồng thu âm hoặc ghi công nguồn CC-BY | Chất lượng ngữ điệu tự nhiên nhất cho người mới học thanh điệu. |

## 4. Quy trình kiểm thử thủ công trên thiết bị thật (Đặc biệt Lenovo Xiaoxin Pad Pro GT — TB710FU)

1. Mở `https://chinese-beginner.vercel.app/` trên **Chrome for Android** (Lenovo TB710FU · ZUX OS CN · Android 16).
2. Vào **Cài đặt → Âm thanh & Phát âm**, kiểm tra:
   - Chế độ mặc định là **Tự động (Khuyến nghị)**.
   - Bấm **Chạy chẩn đoán toàn diện** trong **Chẩn đoán Âm thanh 2.0**, xác nhận `HTMLAudioElement = Đạt`, `Audio Manifest = Thông tin/Đạt (HTTP 200)`.
3. Bấm **Kiểm tra âm thanh** và bấm liên tiếp 5 từ vựng trong **Từ vựng** / **Hội thoại** / **Pinyin Lab**:
   - Xác nhận không chồng âm, độ trễ khởi phát hiển thị rõ trong thẻ thống kê.
   - Bấm **Nghe chậm (0.75x)**, xác nhận giọng rõ ràng không méo thanh điệu.
   - Chuyển **Xóa bộ nhớ đệm âm thanh** và tải lại trang (`F5`): xác nhận **XP, Streak, bài đã học, SRS và trạng thái Google Drive Sync không thay đổi**.
4. Bấm **Sao chép báo cáo chẩn đoán** và kiểm tra nội dung dán ra không chứa token, cookie hay email tài khoản Google.
