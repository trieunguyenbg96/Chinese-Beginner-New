# Chinese Beginner — Lộ trình Xác thực & Đồng bộ Đám mây (Authentication Roadmap)

Tài liệu này theo dõi trung thực tiến độ triển khai hệ thống **Đăng nhập Google (Google Identity Services)** và **Đồng bộ Google Drive** cho **Chinese Beginner**, phân tách rõ ràng giữa:

- **Đã triển khai trong mã nguồn (Implemented)**
- **Đã cấu hình cục bộ / mẫu (Configured)**
- **Cần chủ dự án xác minh thủ công (Manually Verified)**
- **Dự kiến tương lai (Planned)**

> **Nguyên tắc xuyên suốt:** **Chế độ Khách (Guest Mode)** sử dụng `localStorage` (schema v2) luôn được giữ nguyên và hoạt động đầy đủ 100% tính năng học tập ngay cả khi không đăng nhập hoặc chưa cấu hình Google OAuth.

---

## Tổng quan 6 giai đoạn

| Giai đoạn | Tên giai đoạn | Trạng thái hiện tại | Ghi chú thực tế |
| --- | --- | --- | --- |
| **Phase 01** | Authentication Foundation | **Chưa có module Auth trong repo** *(Chế độ Khách & LocalStorage v2 đã hoàn chỉnh)* | Kết quả kiểm toán mã nguồn: chưa có `AuthContext`, `authService` hay UI đăng nhập; cần xây dựng nền tảng trạng thái tài khoản trước khi bật đăng nhập ở Phase 03. |
| **Phase 02** | Google Cloud Configuration & OAuth Preparation | **Đã hoàn tất phần mã nguồn & tài liệu; chờ chủ dự án cấu hình thủ công Google Cloud Console** | Đã hoàn thiện `.env.example`, `googleAuthConfig.ts`, `/privacy`, `/terms`, chẩn đoán readiness trong Cài đặt, tài liệu setup và kiểm thử tự động. |
| **Phase 03** | Google Login Integration | **Planned (Chưa triển khai)** | Tích hợp Google Identity Services (GIS) + xác minh ID token phía backend tin cậy + quản lý phiên & chuyển đổi Guest → Tài khoản Google. |
| **Phase 04** | Google Drive Integration | **Planned (Chưa triển khai)** | Cấp quyền tăng dần (incremental authorization) khi người dùng chủ động bật đồng bộ; đánh giá `drive.appdata` vs `drive.file`. |
| **Phase 05** | Learning Progress Synchronization | **Planned (Chưa triển khai)** | Đồng bộ tiến độ schema v2, xử lý xung đột giữa nhiều thiết bị, cách ly dữ liệu giữa các tài khoản. |
| **Phase 06** | Production Release | **Planned (Chưa triển khai)** | Xác minh tên miền, xét duyệt Google OAuth (nếu áp dụng), chuyển Publishing Status → Production, giám sát vận hành. |

---

## Chi tiết từng giai đoạn

### Phase 01 — Authentication Foundation
- **Đã triển khai (nền tảng sẵn có trong ứng dụng):**
  - Chế độ Khách (Guest Mode) mặc định, toàn bộ giáo trình Level 0 & HSK 1 hoạt động không cần đăng nhập.
  - Hệ thống lưu trữ cục bộ có phiên bản (`src/services/storageService.ts`, schema v2, sao lưu tự động v1→v2, JSON Export/Import và Reset Progress có xác nhận).
- **Thiếu / cần bổ sung trước hoặc đầu Phase 03 (phát hiện qua kiểm toán mã nguồn):**
  - Chưa có lớp trừu tượng trạng thái phiên người dùng (`AuthState` / `AuthContext`: `guest` vs `authenticated`).
  - Chưa có backend endpoint xác minh Google ID token (`POST /api/auth/google` hoặc serverless function tương đương trên Vercel).
  - Chưa có cơ chế tách không gian khóa dữ liệu theo từng người dùng để tránh trộn dữ liệu giữa Chế độ Khách và các tài khoản Google khác nhau.

---

### Phase 02 — Google Cloud Configuration & OAuth Preparation *(Giai đoạn hiện tại)*
- **Đã triển khai trong mã nguồn (Implemented):**
  - Cập nhật `.env.example` bổ sung `VITE_GOOGLE_CLIENT_ID=""` (giữ nguyên `GEMINI_API_KEY`, `APP_URL`, `VITE_FEEDBACK_URL`, không chứa secret).
  - Tạo mô-đun kiểm tra sẵn sàng cấu hình `src/config/googleAuthConfig.ts`: đọc `VITE_GOOGLE_CLIENT_ID`, phát hiện thiếu cấu hình / sai định dạng / dán nhầm Client Secret (`GOCSPX-...`), luôn giữ `loginEnabled: false`, `driveSyncEnabled: false`, `guestModeActive: true`.
  - Tạo 2 trang pháp lý tiếng Việt công khai `/privacy` và `/terms` (`src/components/LegalPagesView.tsx`) phản ánh trung thực lưu trữ `localStorage`, các dịch vụ bên thứ ba thực tế (Vercel, Google Fonts, Web Speech API, nguồn TTS tùy chọn, liên kết phản hồi tùy chọn), quyền xóa dữ liệu thực tế và phân biệt rõ tính năng tương lai.
  - Tích hợp định tuyến `/privacy`, `/terms` trong `src/App.tsx` cùng liên kết dễ truy cập ở footer và phần Cài đặt (`src/components/SettingsView.tsx`).
  - Tạo tài liệu cấu hình `docs/GOOGLE_CLOUD_SETUP.md` và lộ trình `docs/AUTHENTICATION_ROADMAP.md`.
  - Tạo bộ kiểm thử tự động `scripts/verifyGoogleAuthPrep.ts`.
- **Chưa hoàn tất — Cần chủ dự án cấu hình & xác minh thủ công (Manually Verified):**
  - Tạo dự án Google Cloud (`chinese-beginner-auth` / dự án Dev riêng).
  - Thiết lập Google Auth Platform (Branding, Audience = External, Status = Testing, Test Users, Scopes = `openid`, `email`, `profile`, OAuth Web Client `Chinese Beginner — Web`, Authorized JavaScript origins).
  - Thay thế các trường giữ chỗ email hỗ trợ và URL production ổn định trên `/privacy` và `/terms` sau khi chủ dự án rà soát pháp lý.
  - Thêm `VITE_GOOGLE_CLIENT_ID` vào Vercel Environment Variables và xác minh truy cập trực tiếp `/privacy` & `/terms` trả về HTTP 200 trên tên miền Production.

---

### Phase 03 — Google Login Integration *(Planned)*
- **Điều kiện tiên quyết:** Chủ dự án hoàn tất toàn bộ danh sách kiểm tra thủ công ở mục 14 trong `docs/GOOGLE_CLOUD_SETUP.md` và chốt kiến trúc backend xác minh ID token (ví dụ: Vercel Serverless Functions `/api/auth/*`).
- **Phạm vi dự kiến:**
  - Xây dựng `AuthContext` hỗ trợ 2 trạng thái `guest` và `authenticated` (không giả lập phiên đăng nhập).
  - Tải Google Identity Services (`https://accounts.google.com/gsi/client`) chỉ khi `VITE_GOOGLE_CLIENT_ID` hợp lệ và tính năng đăng nhập được bật.
  - Xác minh Google ID token trên backend tin cậy (chữ ký, `iss`, `aud`, `exp`), định danh tài khoản bằng Google `sub`, thiết lập phiên an toàn (không lưu token nhạy cảm trong `localStorage`), bảo vệ CSRF / `nonce` / `state`.
  - Chỉ yêu cầu 3 scope cơ bản `openid`, `email`, `profile` (không yêu cầu Google Drive).
  - Cho phép đăng xuất an toàn về Chế độ Khách mà không làm rò rỉ dữ liệu giữa các tài khoản.

---

### Phase 04 — Google Drive Integration *(Planned)*
- **Phạm vi dự kiến:**
  - Không xin quyền Google Drive khi đăng nhập ban đầu; chỉ kích hoạt qua **incremental authorization** khi người dùng chủ động bật "Đồng bộ tiến độ lên Google Drive".
  - Chốt lựa chọn phạm vi tối thiểu: `https://www.googleapis.com/auth/drive.appdata` (khuyên dùng cho tệp tiến độ riêng tư của ứng dụng) hoặc `https://www.googleapis.com/auth/drive.file` (nếu cần tệp sao lưu người dùng nhìn thấy được).
  - Cơ chế thu hồi quyền (revoke) và ngắt kết nối Google Drive minh bạch trong Cài đặt.

---

### Phase 05 — Learning Progress Synchronization *(Planned)*
- **Phạm vi dự kiến:**
  - Đồng bộ hai chiều tệp tiến độ schema v2 (bài học đã hoàn thành, XP theo ngày, Streak, từ yêu thích, trạng thái SRS, kết quả kiểm tra HSK 1, tùy chọn học tập).
  - Chiến lược hợp nhất (merge) an toàn giữa tiến độ Chế độ Khách cục bộ và bản sao đám mây (không ghi đè làm mất XP/SRS, có xác nhận rõ ràng khi phát hiện xung đột).
  - Giữ khả năng hoạt động ngoại tuyến (offline-first) kèm sao lưu JSON thủ công làm lớp dự phòng.

---

### Phase 06 — Production Release *(Planned)*
- **Phạm vi dự kiến:**
  - Hoàn tất xác minh tên miền trên Google Search Console và quy trình xác minh OAuth của Google (nếu sử dụng logo tùy chỉnh hoặc Drive scope).
  - Kiểm thử hồi quy đầy đủ trên Desktop, Android Chrome và iOS Safari với tài khoản Google thật.
  - Chuyển **Publishing status** trên Google Auth Platform từ `Testing` sang `Production`.
  - Cập nhật ngày hiệu lực chính thức cho `/privacy` và `/terms`.
