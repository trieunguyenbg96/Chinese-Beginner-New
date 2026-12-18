# Chinese Beginner (`v1.0.0-beta`) — From Zero to Chinese Confidence

Ứng dụng web học tiếng Trung giản thể (Simplified Mandarin Chinese) và phiên âm Hanyu Pinyin có dấu thanh điệu dành cho người Việt mới bắt đầu từ số 0, xây dựng theo khung chuẩn **HSK 2.0 (6 cấp)**.

---

## 1. Phạm vi Giáo trình hiện tại (Phase 02 — Public Beta)

| Cấp độ | Trạng thái | Nội dung triển khai |
| :--- | :--- | :--- |
| **Level 0: Hanyu Pinyin** | **Hoàn chỉnh** | 10 bài học nền tảng, 50 mục ngữ âm (21 thanh mẫu, thanh mẫu rỗng & `y/w`, vận mẫu đơn/kép/mũi/`er`, 4 thanh điệu + thanh nhẹ, biến điệu `3+3`/`不`/`一`, quy tắc chính tả), 51 câu bài tập ngữ âm, bảng ghép âm tiết hợp lệ (27 tổ hợp). |
| **HSK 1 (HSK 2.0)** | **Hoàn chỉnh** | **15 bài học tiến bộ** (`lesson-hsk1-1` → `lesson-hsk1-15`), **150 từ vựng HSK 1 chính thức** (đối chiếu 1-1 với danh sách chuẩn Hanban 2012) + **3 từ bổ trợ giao tiếp** (`你好`, `电话`, `每天`), **105 bài luyện ghép câu**, **20 hội thoại giao tiếp thực tế**, **30 bài tập nghe hiểu & ngữ pháp** theo bài học, **6 chế độ ôn tập SRS**, và **3 bộ đề kiểm tra thực hành 6 kỹ năng**. |
| **Tiếng Trung giao tiếp thiết yếu** *(Beyond HSK — Tùy chọn)* | **Hoàn chỉnh** | **105 từ & cụm từ giao tiếp đời thực mới** không trùng lặp (`voc-ess-001` → `voc-ess-105`) + **8 câu nền tảng liên kết từ HSK 1** (tổng **113 mục** qua **7 chủ đề thực tế**: Chào hỏi & Tạm biệt, Giao tiếp hằng ngày, Thời gian & Sinh hoạt, Ăn uống & Nhà hàng, Mua sắm & Giá cả, Di chuyển & Hỏi đường, Cảm xúc & Quan tâm), kèm 210 câu ví dụ, đối chiếu tô sáng hai chiều Hán tự – Pinyin, phát âm tốc độ thường/chậm và theo dõi tiến độ tách biệt khỏi mốc 150 từ HSK 1. |
| **HSK 2 (300 từ tích lũy)** | Đang phát triển | Dự kiến mở ở Giai đoạn tiếp theo. |
| **HSK 3 (600 từ tích lũy)** | Đang phát triển | Dự kiến mở ở Giai đoạn tiếp theo. |

> **Công cụ bổ trợ tùy chọn:** *Khám phá Bộ thủ & Cấu trúc Chữ Hán (Hanzi Explorer)* gồm 10 thành phần cốt lõi phân biệt rõ Bộ thủ tra từ điển, Thành phần biểu nghĩa và Thành phần biểu âm — không bắt buộc học thuộc trước khi học Từ vựng hoặc Hội thoại.

---

## 2. Cài đặt, Phát triển & Kiểm thử

Yêu cầu môi trường: **Node.js >= 20** (khuyến nghị Node 22 LTS).

```bash
# Cài đặt sạch theo package-lock.json (tương thích Vercel CI)
npm ci

# Chạy máy chủ phát triển cục bộ (port 3000)
npm run dev

# Kiểm tra kiểu TypeScript (Type-check / Lint)
npm run lint

# Build bản phân phối production (xuất ra thư mục dist/)
npm run build
```

### Bộ kiểm thử tự động (Automated Verification Suites)

```bash
# 1. Toàn vẹn giáo trình Pinyin, SRS & di trú dữ liệu v1 -> v2
npx tsx scripts/verifyCheckpointA.ts

# 2. Hệ thống phát âm Pinyin tương tác toàn cục (2.370 mục tiêu tương tác)
npx tsx scripts/verifyInteractiveAudio.ts

# 3. Chuẩn hóa BCP-47 & tương thích TTS trên Android / Desktop
npx tsx scripts/verifyAudioHotfixV1_1.ts

# 4. Đối chiếu trọn bộ 150 từ HSK 1, 15 bài học, 105 ghép câu, 20 hội thoại, 3 đề kiểm tra & playSequence
npx tsx scripts/verifyPhase02.ts

# 5. Đối chiếu tô sáng hai chiều Hán tự – Pinyin (20 hội thoại)
npx tsx scripts/verifyHanziPinyinAlignment.ts

# 6. Chuẩn bị & triển khai Google Auth + Google Drive Sync (Phase 02–03)
npx tsx scripts/verifyGoogleAuthPrep.ts
npx tsx scripts/verifyPhase03AuthSync.ts

# 7. Gói mở rộng Tiếng Trung giao tiếp thiết yếu (105 từ mới, 7 chủ đề, tìm kiếm, SRS & Cloud Sync)
npx tsx scripts/verifyEssentialChinese.ts

# 8. Universal Audio Engine 2.0 (Manifest, Smart Cache, Preloader, Static-First, Android TTS & Diagnostics 2.0)
npx tsx scripts/audioPipeline.ts --validate --report
npx tsx scripts/verifyAudioEngine2.ts
```

> Xem tài liệu kiến trúc chi tiết, bảng ước tính dung lượng/chi phí nguồn giọng tiếng Trung hợp pháp và checklist kiểm thử thiết bị Android tại `docs/UNIVERSAL_AUDIO_ENGINE_2.md`.

---

## 3. Biến môi trường & Triển khai trên Vercel

Ứng dụng là React + Vite SPA tĩnh, không yêu cầu backend trả phí hay khóa API bí mật để học tập:

- **Framework Preset:** Vite
- **Install Command:** `npm ci` (hoặc `npm install`)
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Biến môi trường tùy chọn (Client):**
  - `VITE_FEEDBACK_URL`: Đường dẫn biểu mẫu đóng góp ý kiến Public Beta hiển thị trong mục **Cài đặt → Thông tin Phiên bản Public Beta**. Để trống nếu chưa cấu hình.

---

## 4. Kiến trúc mã nguồn chính

- `src/types/curriculum.ts`: Toàn bộ kiểu dữ liệu TypeScript ổn định (`Level`, `Lesson`, `VocabularyItem`, `EssentialChineseCategory`, `Dialogue`, `Exercise`, `PracticeAssessment`, `AssessmentRecord`, `UserProgress`).
- `src/data/vocabData.ts`, `src/data/hsk1VocabExpansion.ts`, `src/data/essentialChineseData.ts` & `src/data/essentialChinesePart2.ts`: 150 từ HSK 1 chính thức (`isOfficialHsk1: true`) + 3 từ bổ trợ (`isOfficialHsk1: false`) + 105 từ/cụm từ Tiếng Trung giao tiếp thiết yếu mới (`voc-ess-001` → `voc-ess-105`, gắn nhãn `vocabularyCategory: 'essential_chinese'`), giữ nguyên toàn bộ 153 ID HSK 1 di sản.
- `src/data/hsk1LessonsData.ts`: 15 bài học HSK 1 hoàn chỉnh + 29 bài tập nghe hiểu & ngữ pháp theo bài học (kết hợp bài nghe `ex-drill-04` di sản ở Bài 1).
- `src/data/sentenceExercisesExpansion.ts` & `src/data/exercisesAndDialoguesData.ts`: 105 bài luyện ghép câu (hỗ trợ nhiều đáp án đúng), 20 hội thoại thực tế, 10 bộ thủ/thành phần Hán tự.
- `src/data/assessmentsData.ts`: 3 bộ đề thực hành nguyên bản (18 câu/đề, đủ 6 kỹ năng, kèm tuyên bố miễn trừ không phải đề thi chứng chỉ chính thức).
- `src/utils/pinyinTargetMapper.ts`: Ánh xạ toàn cục 2.370 mục tiêu phát âm tương tác + bộ tách từ dài nhất xác định (`segmentHanziWithLexicon`) bảo đảm chỉ gửi chữ Hán chuẩn tới TTS.
- `src/services/audioService.ts`: Dịch vụ âm thanh 5 tầng tương thích đa nền tảng Android/iOS/Desktop (`recorded` → `system_mandarin_voice` → `browser_managed` xác nhận bởi người dùng → `server_tts` tùy chọn → `unavailable` minh bạch).
- `src/services/storageService.ts` & `src/utils/srsScheduler.ts`: Lưu trữ cục bộ `localStorage` (`chinese_beginner_progress_v1`, schema v2), tương thích ngược v1/v2, không tự động bơm từ mới vào hàng đợi SRS, tính tiến độ HSK 1 chính thức tách biệt trên mẫu số 150.

---

## 5. Tài liệu đi kèm

- `CHANGELOG.md`: Lịch sử phiên bản chi tiết.
- `docs/HSK1_CURRICULUM.md`: Đề cương đầy đủ 15 bài học HSK 1 và đối chiếu 150 từ chuẩn HSK 2.0.
- `docs/PUBLIC_BETA_TEST_CHECKLIST.md`: Danh mục kiểm thử thủ công trên thiết bị thật trước khi công bố rộng rãi.
- `docs/PHASE_02_COMPLETION_REPORT.md`: Báo cáo tổng kết kỹ thuật và giáo trình Giai đoạn 02.
