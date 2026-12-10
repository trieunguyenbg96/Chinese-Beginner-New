# Báo cáo Tổng kết Giai đoạn 02 (Phase 02 — HSK 1 Complete Curriculum & Public Beta v1.0.0-beta)

## 1. Mục tiêu & Kết quả đạt được

Giai đoạn 02 đã nâng cấp **Chinese Beginner** từ ứng dụng nội dung khởi đầu (34 từ, 2 bài HSK 1, 10 câu ghép, 3 hội thoại) thành nền tảng tự học HSK 1 hoàn chỉnh theo chuẩn **HSK 2.0 (Hanban 2012)**, sẵn sàng cho giai đoạn thử nghiệm Public Beta trên kiến trúc tĩnh React + Vite + Vercel hiện có.

| Hạng mục | Trước Phase 02 | Sau Phase 02 (`v1.0.0-beta`) |
| :--- | :---: | :---: |
| Bài học Pinyin (Level 0) | 10 bài (Hoàn chỉnh) | 10 bài (Hoàn chỉnh) |
| Bài học HSK 1 | 2 bài khởi đầu | **15 bài học tiến bộ** (Hoàn chỉnh) |
| Từ vựng HSK 1 chính thức | 31 / 150 | **150 / 150** (Khớp 1-1 Hanban 2012) |
| Từ bổ trợ giao tiếp bảo lưu | 3 (`你好`, `电话`, `每天`) | **3** (Tách riêng khỏi mẫu số 150) |
| Bài luyện ghép câu | 10 bài | **105 bài** (Lọc theo 15 bài + phân trang) |
| Hội thoại thực tế | 3 tình huống | **20 tình huống** (Nghe 1.0x / 0.75x + Pinyin tương tác) |
| Bài tập Nghe hiểu & Ngữ pháp HSK 1 | 5 bài tập lẻ | **34 bài** (Mỗi bài HSK 1 có Nghe + Ngữ pháp + Xếp câu) |
| Chế độ Ôn tập (`ReviewView`) | 5 chế độ | **6 chế độ** (+ Luyện thanh điệu, SRS 2 chiều, sửa lỗi `Again` & Nghe hiểu) |
| Kiểm tra thực hành HSK 1 | Chưa có | **3 bộ đề × 18 câu = 54 câu** (Đủ 6 kỹ năng) |
| Bộ thủ & Thành phần Hán tự (Tùy chọn) | 6 mục | **10 mục** (+ bảng phân biệt 3 vai trò) |
| Tổng mục tiêu Pinyin tương tác | ~800 | **2.370 mục tiêu** (0 lỗi ánh xạ) |

---

## 2. Các sửa lỗi trọng yếu & Cải tiến kiến trúc

1. **Sửa lỗi phát tuần tự hội thoại (`AudioService.playSequence()`):** Trước đây `playTarget()` bên trong vòng lặp gọi `stop()` làm hủy chính `activeSequenceId` của chuỗi đang phát. Đã tách `clearActiveStream()` và cờ `fromSequence` giúp phát trọn vẹn mọi lượt thoại (đã có regression test tự động trong `scripts/verifyPhase02.ts`).
2. **Sửa lỗi đồng bộ trạng thái nút loa (`AudioTriggerButton`):** Chuyển sang `useId()` + so khớp `status.activeTargetId === buttonTargetId` để chỉ đúng nút đang phát hiển thị trạng thái hoạt động.
3. **Sửa lỗi SRS `Again` và bài Nghe hiểu (`ReviewView`):** Đánh giá `Again` đẩy thẻ xuống cuối phiên thay vì lặp tại chỗ; bài Nghe hiểu chuyển sang lưu đáp án theo `Record<string, string>` độc lập từng câu.
4. **Sửa lỗi thẻ từ trùng lặp & chuyển bài (`CurriculumView`, `ReviewView`):** Dùng `TokenInstance` xáo trộn theo mã bài và tiêu hao thẻ khi chọn; tự động đặt lại trạng thái khi đổi bài học.
5. **Tách biệt minh bạch Tiến độ 150 từ chính thức vs 3 từ bổ trợ:** Hàm `countVocabProgressBySet()` trong `srsScheduler.ts` bảo đảm mẫu số hoàn thành HSK 1 luôn chính xác trên 150 từ chuẩn.
6. **Bảo toàn 100% tương thích ngược:** Giữ nguyên toàn bộ ID di sản, khóa `localStorage` (`chinese_beginner_progress_v1`), schema v2, và không tự động bơm 119 từ mới vào hàng đợi SRS của người dùng cũ. Không thay đổi `package.json` và `package-lock.json` để bảo toàn triển khai sạch trên Vercel.

---

## 3. Kết quả Kiểm thử Tự động vs Kiểm thử Thủ công

- **Kiểm thử tự động đã chạy và đạt 100% (Exit code 0):**
  - `npx tsx scripts/verifyCheckpointA.ts`
  - `npx tsx scripts/verifyInteractiveAudio.ts` (2.370 mục tiêu, 0 unavailable)
  - `npx tsx scripts/verifyAudioHotfixV1_1.ts`
  - `npx tsx scripts/verifyPhase02.ts` (8 nhóm kiểm định Phase 02)
  - `npm ci` (xác minh tương thích khóa phụ thuộc Vercel)
  - `npm run lint` (`tsc --noEmit` — 0 lỗi)
  - `npm run build` (`vite build` — đóng gói sạch vào `dist/`)
- **Kiểm thử thủ công cần thực hiện trước khi phát hành rộng rãi:** Xem `docs/PUBLIC_BETA_TEST_CHECKLIST.md` (đặc biệt kiểm thử âm thanh TTS trên thiết bị thật Android Chrome / ZUX OS và iOS Safari).
