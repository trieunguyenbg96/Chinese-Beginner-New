# Changelog — Chinese Beginner

Tất cả các thay đổi quan trọng của dự án **Chinese Beginner** được ghi nhận tại đây.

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
