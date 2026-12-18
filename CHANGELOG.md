# Changelog — Chinese Beginner

Tất cả các thay đổi quan trọng của dự án **Chinese Beginner** được ghi nhận tại đây.

---

## [1.2.0-beta] — Universal Audio Engine 2.0

> **Tagline:** *Fast Audio · Cross-Platform · Device Independent*

### Kiến trúc Universal Audio Engine 2.0 & Smart Cache
- **Hệ thống phát âm 4 tầng ưu tiên thống nhất (`src/services/audioService.ts`):**
  - **Priority 01 — Cached Static Audio:** Bộ nhớ đệm hai lớp (`src/services/audioCacheService.ts`) gồm RAM LRU (`maxEntries: 80`, `15 MB`) + Cache Storage API (`cb-audio-cache-v2.0`, `maxEntries: 250`, `35 MB`), tự dọn phiên bản cache cũ, tuyệt đối không lưu dữ liệu nhị phân vào `localStorage`, không đăng ký Service Worker và không cache API/token nhạy cảm.
  - **Priority 02 — Hosted Pre-generated Static Audio:** Tra cứu qua Audio Manifest đã xác thực (`src/services/audioManifestService.ts` -> `/audio/manifest.json`) theo cả `id` ổn định lẫn văn bản chữ Hán chuẩn hóa, hỗ trợ `preservesPitch = true` ở tốc độ `0.75x` và `1.0x`. Không khởi tạo Native TTS trước khi thử audio tĩnh.
  - **Priority 03 — Native Web Speech API Fallback (Tối ưu Android China ROM):** Bỏ qua lệnh `speechSynthesis.cancel()` dư thừa khi engine đang rảnh để giảm độ trễ khởi tạo Android TTS IPC Binder trên thiết bị như Lenovo Xiaoxin Pad Pro GT (`TB710FU` · ZUX OS CN · Android 16), vẫn ngắt luồng chính xác khi đang phát hoặc bấm Dừng; giữ lọc nghiêm ngặt giọng Phổ thông Đại lục và chặn tuyệt đối tiếng Quảng Đông/Anh/Pinyin Latin.
  - **Priority 04 — Audio Diagnostics 2.0 & Recovery:** Không thất bại im lặng; luôn hiển thị thông báo tiếng Việt rõ ràng và cung cấp công cụ chẩn đoán toàn diện.
- **Bộ điều khiển phát âm thống nhất:** Hỗ trợ `Play / Pause / Resume / Stop / Replay`, chống chồng âm trên thao tác bấm nhanh liên tiếp, hủy request lỗi thời, đo độ trễ khởi phát thực tế (`performance.now()`), giữ nguyên 100% đối chiếu tô sáng hai chiều Hán tự – Pinyin (`InteractiveHanziPinyin`).

### Thư viện Audio tĩnh, Pipeline & Tải trước thông minh
- **Audio Catalog & Pipeline (`src/utils/audioCatalogBuilder.ts`, `scripts/audioPipeline.ts`):**
  - Quét toàn bộ giáo trình hiện tại (**1.363** tham chiếu -> **984** mục chuẩn hóa sau khử trùng lặp, tiết kiệm 379 tệp trùng), sinh `public/audio/manifest.json` đã xác thực (0 liên kết hỏng, không tạo tệp MP3 giả/rỗng) và sẵn sàng mở rộng HSK 2 / HSK 3.
- **Intelligent Preloader (`src/services/audioPreloader.ts`):** Tải trước có giới hạn đồng thời (`maxConcurrent = 2`) theo đúng ngữ cảnh đang học (trang Từ vựng đang xem, Flashcard/SRS hiện tại + 3 thẻ kế tiếp, hội thoại/bài học/tab Pinyin đang mở), tôn trọng chế độ tiết kiệm dữ liệu (`saveData`) và mạng chậm (`2g`/`slow-2g`).

### Cài đặt Âm thanh & Chẩn đoán Âm thanh 2.0
- **Cài đặt `Âm thanh & Phát âm` (`SettingsView`):** Bổ sung 3 chế độ phát âm (**Tự động — Khuyến nghị**, **Audio chất lượng cao**, **Giọng nói thiết bị**), thẻ trạng thái trực quan, nút **Kiểm tra âm thanh**, **Xóa bộ nhớ đệm âm thanh** (bảo toàn 100% tiến độ học tập) và **Khôi phục cài đặt âm thanh mặc định**.
- **Chẩn đoán Âm thanh 2.0:** Kiểm tra `HTMLAudioElement`, `Web Audio API`, `Web Speech API`, giọng Mandarin khả dụng, tính toàn vẹn Audio Manifest, thử tải mạng (HTTP status + MIME), bộ nhớ đệm, độ trễ khởi phát; không đánh dấu Đạt cho mục chưa chạy; nút **Sao chép báo cáo chẩn đoán** tự động ẩn toàn bộ token, cookie và email.
- **Kiểm thử tự động & Tài liệu:** Bổ sung `scripts/verifyAudioEngine2.ts` và `docs/UNIVERSAL_AUDIO_ENGINE_2.md`.

---

## [1.1.0-beta] — Essential Chinese Expansion: 100+ Everyday Words & Phrases

> **Tagline:** *Beyond HSK — Learn Chinese for Real Life*

### Mở rộng nội dung Tiếng Trung giao tiếp thiết yếu
- **Bổ sung 105 từ & cụm từ giao tiếp đời thực hoàn toàn mới (`voc-ess-001` → `voc-ess-105`), không trùng lặp:**
  - Tổ chức khoa học theo **7 chủ đề thực tế**:
    1. **Chào hỏi & Tạm biệt** (15 mục mới + 3 câu nền tảng liên kết từ HSK 1)
    2. **Giao tiếp hằng ngày** (20 mục mới + 3 câu nền tảng liên kết từ HSK 1)
    3. **Thời gian & Sinh hoạt** (15 mục mới + 1 từ liên kết từ HSK 1)
    4. **Ăn uống & Nhà hàng** (15 mục mới)
    5. **Mua sắm & Giá cả** (15 mục mới)
    6. **Di chuyển & Hỏi đường** (12 mục mới)
    7. **Cảm xúc & Quan tâm** (13 mục mới + 1 từ liên kết từ HSK 1)
  - Tái sử dụng **8 ID HSK 1 sẵn có** (`你好`, `谢谢`, `不客气`, `对不起`, `没关系`, `再见`, `高兴`, `睡觉`) thông qua ánh xạ liên kết mà không nhân bản dữ liệu.
  - 100% mục mới gồm chữ Hán giản thể, Pinyin chuẩn Unicode NFC, ghi chú biến điệu thực tế (`spokenPinyin`), nghĩa tiếng Việt tự nhiên, từ loại, ghi chú cấu tạo từ/ngữ cảnh và **2 câu ví dụ thực tế mỗi mục** (tổng 210 câu ví dụ mới).
- **Bảo toàn tuyệt đối giáo trình HSK 1 hiện hữu:**
  - Giữ nguyên **150 từ HSK 1 chính thức** + **3 từ bổ trợ**, giữ nguyên toàn bộ ID di sản `voc-hsk1-01` → `voc-hsk1-153`.
  - Tách biệt hoàn toàn tiến độ **HSK 1 chính thức (trên mẫu số 150)** khỏi **Giao tiếp thiết yếu (trên mẫu số 113)** bằng `countVocabProgressByCategory`.

### Nâng cấp giao diện, Tìm kiếm, Phát âm & Đồng bộ
- **Trang Từ vựng (`VocabularyView`):**
  - Bổ sung thanh bộ lọc phân loại rõ ràng: **Tất cả (258)**, **HSK 1 chính thức (150)**, **Giao tiếp thiết yếu (113)**, **Bổ trợ HSK 1 (3)** cùng **7 nút lọc chủ đề Giao tiếp thiết yếu**.
  - Nâng cấp tìm kiếm thông minh hỗ trợ **chữ Hán**, **Pinyin có dấu**, **Pinyin không dấu** (bỏ qua khoảng trắng & dấu tách âm), **tiếng Việt có dấu** và **tiếng Việt không dấu** (ví dụ: `wanan`, `chuc ngu ngon`, `nha ve sinh`, `re hon mot chut`).
  - Tích hợp **Hanzi–Pinyin Bidirectional Highlighting (`InteractiveHanziPinyin`)** cho cả tiêu đề từ/cụm từ và toàn bộ câu ví dụ, kèm phát âm chuẩn + chậm (`showSlowOption`), nút **Đánh dấu đã học** và **Thêm vào SRS**.
- **Trang chủ (`DashboardView`):**
  - Bổ sung thẻ tùy chọn gọn gàng **Tiếng Trung giao tiếp thiết yếu** hiển thị tiến độ học riêng biệt và nút **Khám phá ngay** mở trực tiếp bộ lọc Giao tiếp thiết yếu.
- **Ôn tập SRS (`ReviewView`) & Tương thích dữ liệu:**
  - Cho phép từ/cụm từ Giao tiếp thiết yếu tham gia đầy đủ hàng đợi SRS Flashcards, Yêu thích và đồng bộ Google Drive `appDataFolder` mà không cần thay đổi schema lưu trữ hay cấu hình OAuth.
  - Không tự động thêm 105 mục mới vào hàng đợi SRS của người dùng cũ; bấm nghe âm thanh không tự cộng XP.
- **Kiểm thử tự động:** Bổ sung `scripts/verifyEssentialChinese.ts` kiểm chứng 100% toàn vẹn dữ liệu, 0 trùng lặp, 100% căn chỉnh Hán tự – Pinyin, tìm kiếm không dấu, tách biệt tiến độ và vòng khép kín Cloud Sync.

---

## [1.0.0-beta] — Phase 02: HSK 1 Complete Curriculum & Public Beta Preparation

### Giáo trình & Nội dung học tập (Curriculum Expansion)
- **Hoàn thiện 150 từ vựng HSK 1 chính thức (chuẩn HSK 2.0 / Hanban 2012):**
  - Mở rộng từ 34 từ khởi đầu lên **153 từ** (`150` từ chính thức `isOfficialHsk1: true` + `3` từ bổ trợ giao tiếp `你好`, `电话`, `每天` gắn nhãn `isOfficialHsk1: false`).
  - Giữ nguyên toàn bộ 34 ID di sản (`voc-hsk1-01` → `voc-hsk1-34`), bổ sung 119 từ mới (`voc-hsk1-35` → `voc-hsk1-153`), 0 trùng lặp, 100% có Pinyin Unicode NFC, nghĩa tiếng Việt, từ loại, chủ đề, câu ví dụ và ghi chú biến điệu/cấu tạo từ.
- **15 bài học HSK 1 tiến bộ (`lesson-hsk1-1` → `lesson-hsk1-15`):**
  - Bao phủ 100% toàn bộ 150 từ HSK 1 chính thức (0 từ mồ côi) và 3 từ bổ trợ trong Bài 1–14, cùng Bài 15 tổng ôn HSK 1.
  - Mỗi bài học đều có mục tiêu, khung ngữ pháp tiếng Việt, lỗi thường gặp của người Việt (`commonMistakesVi`), tiêu chí hoàn thành (`completionCriteriaVi`), ít nhất 1 bài nghe hiểu, 1 bài trắc nghiệm ngữ pháp và nhiều bài ghép câu.
- **105 bài luyện ghép câu (`ex-sent-01` → `ex-sent-105`):**
  - Bổ sung 95 bài mới gắn liền với 15 bài học HSK 1, giữ nguyên 10 bài di sản, hỗ trợ nhiều trật tự từ hợp lệ, bổ sung bộ lọc theo bài học, trạng thái hoàn thành và phân trang 15 câu/trang.
- **20 hội thoại giao tiếp thực tế (`dlg-hsk1-01` → `dlg-hsk1-20`):**
  - Bổ sung 17 tình huống thực tế mới, tích hợp bộ tách từ dài nhất (`segmentHanziWithLexicon`) cho Pinyin tương tác 100% có phiên âm hợp lệ, nút nghe cả đoạn tốc độ Bình thường (1.0x) và Chậm (0.75x), câu hỏi đọc hiểu và gợi ý đóng vai.
- **3 bộ đề Kiểm tra thực hành HSK 1 (`assess-hsk1-01` → `assess-hsk1-03`):**
  - Mỗi đề gồm 18 câu bao phủ đều 6 kỹ năng (Nghe hiểu, Từ vựng, Pinyin & Thanh điệu, Đọc hiểu, Ngữ pháp, Sắp xếp câu), chấm điểm tức thì, thống kê từng kỹ năng, liệt kê từ vựng yếu kèm nút thêm nhanh vào hàng đợi SRS và gợi ý bài học cần xem lại.
  - Hiển thị rõ tuyên bố miễn trừ đây là đề tự luyện nguyên bản, không phải đề thi chứng chỉ HSK chính thức.
- **Khám phá Bộ thủ (Hanzi Explorer — Tùy chọn):**
  - Bổ sung 4 thành phần Hán tự cốt lõi (tổng 10 mục) cùng bảng chú giải 3 thẻ phân biệt rõ Bộ thủ tra từ điển, Thành phần biểu nghĩa và Thành phần biểu âm.

### Trải nghiệm học tập, SRS & Giao diện Public Beta
- **Ôn tập 6 chế độ (`ReviewView`):**
  - Thẻ SRS hai chiều (Hán tự → Việt & Việt → Hán tự), sửa lỗi thẻ đánh giá `Again` (đưa về cuối phiên thay vì lặp tại chỗ).
  - Bổ sung chế độ **4. Luyện thanh điệu** chuyên biệt.
  - Sửa lỗi trạng thái dùng chung trong bài Nghe hiểu (chuyển sang bản đồ đáp án theo từng câu + phân trang) và dùng nhóm thẻ từ xáo trộn tiêu hao khi chọn ở phần Xếp câu.
- **Từ vựng (`VocabularyView`) & Trang chủ (`DashboardView`):**
  - Phân trang 24 thẻ/trang, lọc theo Từ chính thức (150) / Từ bổ trợ (3), lọc theo 14 bài học và 4 trạng thái học (`Chưa học`, `Đang học`, `Đã lên lịch`, `Thành thạo`).
  - Tính tiến độ HSK 1 chính thức nghiêm ngặt trên mẫu số 150 tách biệt khỏi từ bổ trợ; bổ sung đề xuất hoạt động tiếp theo thông minh.
- **Cài đặt (`SettingsView`):**
  - Bổ sung mục **Thông tin Phiên bản Public Beta (`v1.0.0-beta`)**, nêu minh bạch phạm vi nội dung, giới hạn kỹ thuật và hỗ trợ biến môi trường tùy chọn `VITE_FEEDBACK_URL`.
  - Đồng bộ ô nhập `serverTtsEndpoint` khi nhập tiến độ từ tệp JSON.

### Sửa lỗi kỹ thuật & Tương thích
- **AudioService:** Sửa lỗi `playSequence()` tự hủy sau lượt phát đầu tiên; sửa lỗi `AudioTriggerButton` chia sẻ trạng thái đang phát giữa nhiều nút bằng `useId()` + `activeTargetId`.
- **CurriculumView:** Tự động đặt lại trạng thái câu trả lời khi chuyển bài học; dùng thẻ từ xáo trộn tiêu hao cho bài `sentence_order`.
- **Di trú dữ liệu (`localStorage` schema v2):** Giữ nguyên toàn bộ tiến độ, XP, Streak, yêu thích, lịch SRS từ bản cũ; tuyệt đối không tự động đánh dấu đã học hoặc tự nạp từ mới vào hàng đợi SRS.
- **Kiểm thử tự động:** Bổ sung `scripts/verifyPhase02.ts`; toàn bộ 4 bộ kiểm thử tự động, `npm run lint` và `npm run build` đều đạt 100%.

---

## [0.3.1] — Vercel Deployment Compatibility Hotfix v1.0
- Loại bỏ `devDependencies.esbuild` dư thừa gây xung đột peer dependency với `vite@8.4.2`.
- Tái tạo `package-lock.json` nhất quán bằng `npm install`, xác minh sạch với `npm ci`, `npm run lint` và `npm run build`.

## [0.3.0] — Checkpoint A & Android TTS Compatibility Hotfix v1.1
- Hoàn thiện 10 bài học nền tảng Hanyu Pinyin, 51 câu bài tập ngữ âm, hệ thống Pinyin tương tác toàn cục và 5 tầng tương thích TTS trên Android / iOS / Desktop.
