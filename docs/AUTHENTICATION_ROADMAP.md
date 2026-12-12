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
| **Phase 03** | Google Login, Drive `appDataFolder` & Multi-Device Sync (`v1.1.0-beta`) | **Đã triển khai mã nguồn & kiểm thử tự động; chờ xác minh thủ công với tài khoản Google thật & Vercel** | Đã triển khai GIS tách biệt 2 bước (`openid email profile` → incremental `drive.appdata`), `CloudSyncService` (`chinese-beginner-progress.json`, schema v3), cô lập tài khoản theo `sub`, gộp xung đột đa thiết bị, hộp thoại di trú/sao lưu khôi phục cục bộ, UI sidebar & Cài đặt. Xem `docs/PHASE03_IMPLEMENTATION.md` và `docs/PHASE03_TEST_CHECKLIST.md`. |
| **Phase 04** | Google Drive Hardening & Real-Device Verification | **Đang chờ kiểm thử thủ công trên thiết bị thật** | Đã gộp kiến trúc Google Drive `appDataFolder` vào Phase 03; cần chủ dự án kiểm thử với tài khoản Google thật trên Desktop, Android Chrome, iOS Safari và Vercel Production. |
| **Phase 05** | Multi-Device Sync Edge Cases & HSK 2–3 Readiness | **Đã hoàn thiện nền tảng schema v3** | Schema `schemaVersion: 3` hỗ trợ mở rộng bài học và lịch sử đánh giá cho HSK 2–3 sau này mà không làm vỡ dữ liệu HSK 1. |
| **Phase 06** | Production Release | **Planned (Chờ xác minh thủ công & Google OAuth Production)** | Xác minh tên miền, cập nhật thông tin liên hệ chính thức trên `/privacy` & `/terms`, chuyển Publishing Status → Production trên Google Auth Platform. |

---

## Chi tiết từng giai đoạn

### Phase 01 — Authentication Foundation
- **Đã triển khai:**
  - Chế độ Khách (Guest Mode) mặc định, toàn bộ giáo trình Level 0 & HSK 1 hoạt động không cần đăng nhập.
  - Hệ thống lưu trữ cục bộ có phiên bản (`src/services/storageService.ts`, schema v2, sao lưu tự động v1→v2, JSON Export/Import và Reset Progress có xác nhận).
  - Lớp cô lập tài khoản và metadata đồng bộ theo Google `sub` (`src/services/accountStorageService.ts`, hoàn thiện trong Phase 03).

---

### Phase 02 — Google Cloud Configuration & OAuth Preparation *(Hoàn tất mã nguồn & Vercel SPA routing)*
- **Đã triển khai trong mã nguồn (Implemented):**
  - `.env.example` với `VITE_GOOGLE_CLIENT_ID=""` (không chứa secret).
  - `src/config/googleAuthConfig.ts`, `/privacy` và `/terms` (`src/components/LegalPagesView.tsx`), `vercel.json` rewrite tối thiểu cho `/privacy` & `/terms`.
  - Tài liệu `docs/GOOGLE_CLOUD_SETUP.md` và kiểm thử `scripts/verifyGoogleAuthPrep.ts`.

---

### Phase 03 — Google Authentication & Cross-Device Learning Progress Sync (`v1.1.0-beta`) *(Đã triển khai mã nguồn)*
- **Đã triển khai trong mã nguồn (Implemented):**
  - **Đăng nhập Google (GIS):** `src/services/googleAuthService.ts` tải lười `https://accounts.google.com/gsi/client`, tách biệt hoàn toàn Bước 1 (`openid email profile` → OIDC `userinfo` lấy `sub` ổn định rồi hủy token định danh) và Bước 2 (`drive.appdata` chỉ lưu token trong RAM).
  - **Đồng bộ Google Drive `appDataFolder`:** `src/services/cloudSyncService.ts` quản lý duy nhất tệp `chinese-beginner-progress.json` (tạo multipart `POST` lần đầu, cập nhật `PATCH` tại chỗ, gộp & dọn tệp trùng lặp, kiểm tra stale `modifiedTime` + retry-merge, khóa single-flight, xóa dữ liệu đám mây có xác nhận).
  - **Hợp nhất đa thiết bị & Di trú an toàn:** `src/utils/progressSyncMerge.ts` chuẩn hóa `schemaVersion: 3`, hợp tập bài học, khử trùng lặp `xpEvents`, tính đúng Streak, giữ tombstone xóa yêu thích, hợp nhất SRS kèm `conflict_snapshot`, tạo bản sao lưu khôi phục cục bộ trước khi di trú và tuyệt đối không ghi đè hồ sơ trống lên đám mây.
  - **Giao diện người dùng tiếng Việt:** `src/components/AuthAccountModal.tsx`, `src/components/AccountSidebarCard.tsx`, mục 1 trong `src/components/SettingsView.tsx` và cập nhật `/privacy` & `/terms`.
  - **Tài liệu & Kiểm thử tự động:** `docs/PHASE03_IMPLEMENTATION.md`, `docs/GOOGLE_AUTH_SETUP.md`, `docs/CLOUD_SYNC_ARCHITECTURE.md`, `docs/PHASE03_TEST_CHECKLIST.md`, `scripts/verifyPhase03AuthSync.ts`.
- **Chưa xác minh tự động — Cần chủ dự án kiểm thử thủ công (Manually Verified):**
  - Hoàn tất toàn bộ Phần B trong `docs/PHASE03_TEST_CHECKLIST.md` với tài khoản Google thật, dự án `chinese-beginner-auth` và bản triển khai Vercel Production (`https://chinese-beginner.vercel.app`).

---

### Phase 06 — Production Release *(Planned)*
- **Phạm vi dự kiến:**
  - Hoàn tất xác minh tên miền trên Google Search Console và quy trình xác minh OAuth của Google (nếu sử dụng logo tùy chỉnh hoặc Drive scope).
  - Kiểm thử hồi quy đầy đủ trên Desktop, Android Chrome và iOS Safari với tài khoản Google thật.
  - Chuyển **Publishing status** trên Google Auth Platform từ `Testing` sang `Production`.
  - Cập nhật ngày hiệu lực chính thức cho `/privacy` và `/terms`.
