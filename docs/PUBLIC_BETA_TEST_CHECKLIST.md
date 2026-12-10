# Danh mục Kiểm thử Thủ công trên Thiết bị Thật (Public Beta Test Checklist)

> **Lưu ý quan trọng:** Các kiểm thử tự động trong `scripts/verify*.ts`, `npm run lint` và `npm run build` đã được thực thi và đạt 100% trong môi trường Node/CI. Trước khi công bố rộng rãi Public Beta tới người dùng cuối, cần kiểm thử thủ công trên trình duyệt và thiết bị thật theo danh mục dưới đây.

---

## 1. Trình duyệt & Thiết bị cần kiểm tra

- [ ] **Desktop Chrome / Edge (Windows & macOS):** Giao diện rộng (`>= 1280px`), thu gọn/mở rộng thanh bên (sidebar), phát âm TTS `zh-CN`.
- [ ] **Desktop Safari (macOS):** Tương thích CSS Tailwind v4, font chữ Hán (`Noto Sans SC` / hệ thống), phát âm TTS.
- [ ] **Android Chrome (Điện thoại & Máy tính bảng / ZUX OS):**
  - [ ] Kiểm tra danh sách giọng trong **Cài đặt → 2. Kiểm tra hệ thống phát âm**.
  - [ ] Nếu `getVoices()` trả về rỗng: bấm **Nghe thử phát âm tiếng Trung** và xác nhận luồng kích hoạt `browser_managed` (chỉ bật sau khi người dùng xác nhận nghe đúng tiếng Phổ thông).
  - [ ] Kiểm tra thanh điều hướng đáy (5 mục chính) và menu **Luyện tập khác** (gồm Ghép câu, Hội thoại, Kiểm tra HSK 1, Bộ thủ, Cài đặt).
- [ ] **iOS Safari (iPhone / iPad):** Kiểm tra chạm phát âm (user-gesture unlock của iOS WebKit), độ cao nút chạm tối thiểu `44px`, không bị tràn ngang.

---

## 2. Luồng chức năng cốt lõi

### A. Trang chủ & Lộ trình (`DashboardView` & `CurriculumView`)
- [ ] Mở ứng dụng lần đầu (xóa `localStorage`): hiển thị đúng `0 / 150 từ` HSK 1 chính thức, `0 / 25 bài` học, `0 XP`, `0 ngày liên tiếp`.
- [ ] Vào **Lộ trình → HSK 1**: kiểm tra hiển thị đủ 15 bài học (`Bài 1` → `Bài 15`).
- [ ] Mở Bài 1, trả lời bài tập nghe hiểu, trắc nghiệm ngữ pháp, xếp câu (thẻ từ đã chọn bị làm mờ/tiêu hao, không thể chọn lặp vô hạn), sau đó chuyển sang Bài 2 và xác nhận trạng thái câu trả lời cũ được làm sạch hoàn toàn.
- [ ] Hoàn thành 1 bài học HSK 1 → kiểm tra XP cộng đúng 1 lần (không cộng dồn khi bấm lại), các từ vựng trong bài đó được đưa vào SRS và số đếm HSK 1 chính thức trên Trang chủ tăng tương ứng (không tính gộp từ bổ trợ vào mẫu số 150).

### B. Từ vựng (`VocabularyView`)
- [ ] Kiểm tra bộ lọc: **Chính thức (150)**, **Bổ trợ (3)**, **Tất cả (153)**; lọc theo từng **Bài học (Bài 1–14)**; lọc theo 4 trạng thái (`Chưa học`, `Đang học`, `Đã lên lịch`, `Thành thạo`).
- [ ] Kiểm tra tìm kiếm theo chữ Hán (`电脑`), Pinyin có dấu (`diànnǎo`), Pinyin không dấu (`diannao`), và nghĩa tiếng Việt (`máy tính`).
- [ ] Kiểm tra phân trang 24 thẻ/trang hoạt động mượt trên cả Desktop và Mobile.
- [ ] Bấm vào Pinyin tương tác và nút loa trên thẻ từ → xác nhận **chỉ đúng nút vừa bấm** hiển thị trạng thái đang phát (không sáng đồng loạt các thẻ khác).

### C. Luyện ghép câu (`SentenceBuilderView`) & Hội thoại (`ConversationsView`)
- [ ] Kiểm tra bộ lọc 15 bài học và phân trang trên 105 bài ghép câu.
- [ ] Mở **Hội thoại**, chuyển qua lại giữa 20 tình huống bằng danh sách chọn và nút Trước/Sau.
- [ ] Nhấn **Nghe toàn bộ (1.0x)** và **Nghe chậm (0.75x)** → xác nhận phát đủ từng lượt từ đầu đến cuối, khung sáng di chuyển theo đúng lượt đang đọc, và nhấn **Dừng** cắt âm thanh ngay lập tức.
- [ ] Bấm vào từng cụm Pinyin nhỏ trong lời thoại → phát đúng từ tiếng Trung tương ứng.

### D. Ôn tập 6 chế độ (`ReviewView`)
- [ ] **Thẻ SRS:** Chuyển chiều `Hán tự → Tiếng Việt` và `Tiếng Việt → Hán tự`. Đánh giá `Again` khi có ≥ 2 thẻ đến hạn → xác nhận thẻ đó được đẩy xuống cuối phiên thay vì lặp lại ngay lập tức.
- [ ] **Ghép nghĩa:** Kiểm tra cả 2 chiều `Hán tự → Việt` và `Việt → Hán tự`.
- [ ] **Nhận diện Pinyin** & **Luyện thanh điệu:** Xác nhận hiển thị 4 phương án thanh điệu chuẩn xác, có nút nghe thanh điệu.
- [ ] **Nghe hiểu:** Trả lời câu 1 rồi trả lời câu 2 → xác nhận đáp án câu 1 vẫn giữ nguyên (không bị xóa khi chọn câu 2).
- [ ] **Xếp câu nhanh:** Kiểm tra thẻ từ tiêu hao khi chọn và nút nghe đáp án.

### E. Kiểm tra thực hành HSK 1 (`AssessmentsView`)
- [ ] Xác nhận hiển thị rõ tuyên bố miễn trừ không phải đề thi chứng chỉ chính thức.
- [ ] Làm và nộp Đề 01 (18 câu đủ 6 kỹ năng) → xác nhận hiển thị điểm tổng, bảng điểm 6 kỹ năng, danh sách từ yếu kèm nút **+ SRS**, bài học đề xuất, và lưu điểm cao nhất vào `localStorage`.
- [ ] Tải lại trang → xác nhận lịch sử điểm đề kiểm tra vẫn được lưu nguyên vẹn.

### F. Tương thích dữ liệu cũ, Sao lưu & Giao diện (`SettingsView`)
- [ ] Kiểm tra nhập lại tệp sao lưu JSON từ phiên bản cũ (v1 hoặc v2 trước Phase 02):
  - [ ] Giữ nguyên XP, Streak, bài học cũ đã hoàn thành, từ yêu thích và lịch SRS cũ.
  - [ ] **Không** tự động thêm 119 từ HSK 1 mới vào hàng đợi SRS.
- [ ] Kiểm tra Xuất JSON → Đặt lại tiến độ (có hộp xác nhận) → Nhập lại JSON vừa xuất → mọi dữ liệu (bao gồm `assessmentRecords`) khôi phục chính xác 100%.
- [ ] Chuyển đổi **Giao diện Sáng / Tối** trên mọi màn hình, kiểm tra độ tương phản chữ và nút bấm.
- [ ] Kiểm tra mục **5. Thông tin Phiên bản Public Beta**: nếu cấu hình `VITE_FEEDBACK_URL` trên Vercel thì nút phản hồi mở đúng link; nếu để trống thì hiển thị thông báo rõ ràng, không dẫn tới link giả.
