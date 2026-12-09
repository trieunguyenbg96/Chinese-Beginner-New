# Chinese Beginner — From Zero to Chinese Confidence

Ứng dụng web học tiếng Trung giản thể (Simplified Mandarin Chinese) và phiên âm Hanyu Pinyin có dấu thanh điệu dành cho người Việt mới bắt đầu, lấy cảm hứng từ khung chương trình **HSK 2.0 (6 cấp)** với mục tiêu từ vựng tích lũy:
- **Level 0 (Pinyin):** Ngữ âm nền tảng, Thanh mẫu, Vận mẫu, 4 thanh điệu + thanh nhẹ, quy tắc chính tả và biến điệu (Tone Sandhi).
- **HSK 1:** Khung mục tiêu 150 từ tích lũy (Giai đoạn 1 hiện cung cấp **gói nội dung khởi đầu / Starter Content** gồm 34 từ vựng cốt lõi, 5 bài học mở, 10 bài ghép câu và 3 hội thoại thực tế).
- **HSK 2:** Khung mục tiêu 300 từ tích lũy (*Đang phát triển — Giai đoạn 3*).
- **HSK 3:** Khung mục tiêu 600 từ tích lũy (*Đang phát triển — Giai đoạn 3*).

---

## 1. Cài đặt & Khởi chạy (Setup)

Yêu cầu môi trường: **Node.js >= 18**.

```bash
# Cài đặt dependencies
npm install

# Chạy máy chủ phát triển (port 3000)
npm run dev

# Kiểm tra kiểu TypeScript (Type-check / Lint)
npm run lint

# Build bản phân phối production
npm run build
```

---

## 2. Kiến trúc & Cấu trúc Thư mục (Data & Architecture)

Ứng dụng tuân thủ nguyên tắc tách biệt rõ ràng giữa dữ liệu giáo trình tĩnh (static curriculum), logic học tập/SRS, dịch vụ lưu trữ (versioned `localStorage`) và dịch vụ âm thanh (`SpeechSynthesis` zh-CN):

- `src/types/curriculum.ts`: Định nghĩa toàn bộ kiểu dữ liệu TypeScript có ID ổn định (`Level`, `Lesson`, `VocabularyItem`, `PinyinItem`, `Dialogue`, `Exercise`, `HanziComponentItem`, `ReviewState`, `UserProgress`).
- `src/data/pinyinData.ts`: Dữ liệu phòng thí nghiệm Pinyin Lab (Thanh mẫu, Vận mẫu, 4 thanh điệu + thanh nhẹ, biến điệu hai thanh 3, biến điệu của `一` và `不`, quy tắc chính tả `j/q/x/y + ü`, và bảng âm tiết hợp lệ).
- `src/data/vocabData.ts`: 34 từ vựng HSK 1 được biên soạn kỹ lưỡng kèm từ loại, câu ví dụ và phân tích cấu tạo từ ghép (`学 + 生 → 学生`, `电 + 话 → 电话`, `电 + 脑 → 电脑`, `老 + 师 → 老师`).
- `src/data/exercisesAndDialoguesData.ts`: 10 bài tập sắp xếp câu (hỗ trợ nhiều đáp án đúng, ví dụ `我每天学习汉语。` và `每天我学习汉语。`), 5 bài tập trắc nghiệm ngữ âm/nghe hiểu, 3 hội thoại thực tế và 6 bộ thủ/thành phần Hán tự.
- `src/data/curriculumData.ts`: Cấu trúc 4 cấp độ, danh sách bài học và hàm `validateCurriculumIntegrity()` kiểm tra trùng lặp ID hoặc tham chiếu hỏng khi khởi động.
- `src/utils/pinyinUtils.ts`: Chuẩn hóa Unicode (`NFC`), chuẩn hóa dấu câu tiếng Trung/Latinh khi chấm điểm câu và tìm kiếm đa năng (chữ Hán, Pinyin có dấu, Pinyin không dấu, tiếng Việt).
- `src/utils/srsScheduler.ts`: Thuật toán lặp lại ngắt quãng (Spaced Repetition) xác định với 4 mức `Again / Hard / Good / Easy` theo ngày lịch địa phương (`YYYY-MM-DD`) và tính toán chuỗi ngày học (Streak) thực tế.
- `src/services/storageService.ts`: Quản lý `localStorage` có đánh phiên bản (`chinese_beginner_progress_v1`), cộng điểm XP bất biến (idempotent — không cộng dồn khi bấm lặp lại), xuất/nhập JSON có xác thực cấu trúc và đặt lại dữ liệu có xác nhận.
- `src/services/audioService.ts`: Dịch vụ phát âm Web SpeechSynthesis kiểm tra nghiêm ngặt giọng `zh-CN` (không bao giờ tự ý thay bằng giọng tiếng Anh hay tiếng Việt), hỗ trợ tốc độ bình thường/chậm, phát tuần tự hội thoại và hiển thị trạng thái fallback minh bạch nếu thiết bị thiếu giọng `zh-CN`.

---

## 3. Hướng dẫn Mở rộng Giáo trình (Expansion Instructions)

1. **Thêm từ vựng mới (`src/data/vocabData.ts`):**
   - Thêm phần tử `VocabularyItem` mới với `id` duy nhất (ví dụ: `voc-hsk1-35`), đảm bảo `pinyin` dùng chuẩn Unicode NFC có dấu thanh điệu và thêm `wordFormation` nếu là từ ghép đa âm tiết.
2. **Thêm bài tập ghép câu hoặc bài nghe (`src/data/exercisesAndDialoguesData.ts`):**
   - Với bài tập `sentence_order`, liệt kê đầy đủ các biến thể trật tự từ hợp lệ trong mảng `acceptedAnswers` (hàm `isSentenceAnswerValid` sẽ tự động chuẩn hóa dấu câu).
3. **Thêm bài học mới (`src/data/curriculumData.ts`):**
   - Khai báo `Lesson` với `status: 'available'`, liên kết `vocabIds` và `exerciseIds`. Hàm `validateCurriculumIntegrity()` sẽ tự động kiểm tra tính toàn vẹn của mọi ID tham chiếu.
