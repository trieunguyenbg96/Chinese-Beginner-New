# Chinese Beginner — Phase 03 Implementation Report (`v1.1.0-beta`)

## 1. Tổng quan mục tiêu & Phiên bản phát hành

- **Phiên bản mục tiêu:** `Chinese Beginner v1.1.0-beta`
- **Hạ tầng triển khai:** React 19 + Vite 8.3 + TypeScript + Tailwind CSS v4 (static SPA) trên **Vercel** (`https://chinese-beginner.vercel.app`), mã nguồn trên GitHub, phát triển trên Google AI Studio.
- **Google Cloud Project:** `chinese-beginner-auth`
- **Biến môi trường công khai frontend:** `VITE_GOOGLE_CLIENT_ID` (tùy chọn; thiếu hoặc không hợp lệ sẽ tự động chạy Chế độ Khách an toàn).
- **Phạm vi triển khai:**
  1. **Đăng nhập Google (Google Identity Services — GIS)** tách biệt hoàn toàn với quyền Google Drive (`openid email profile` ở Bước 1).
  2. **Cấp quyền tăng dần Google Drive (`https://www.googleapis.com/auth/drive.appdata`)** ở Bước 2 với hộp thoại giải thích tiếng Việt rõ ràng trước khi mở popup Google.
  3. **Dịch vụ đồng bộ `CloudSyncService`** dùng Google Drive API v3 `appDataFolder`, đọc/ghi duy nhất tệp `chinese-beginner-progress.json` theo schema phiên bản `schemaVersion: 3`.
  4. **Đồng bộ đa thiết bị local-first + xử lý xung đột & di trú dữ liệu** (gộp bài học, chống lặp XP bằng `xpEvents`, tính lại Streak theo ngày thực tế, bảo toàn xóa yêu thích bằng tombstone, hợp nhất SRS theo `revision`/`updatedAt` kèm sao lưu khôi phục cục bộ).
  5. **Tách biệt không gian dữ liệu tài khoản** giữa Khách và từng tài khoản Google theo `sub`, bảo mật token chỉ trong bộ nhớ RAM (không lưu `localStorage`/`sessionStorage`), hỗ trợ ngắt kết nối và xóa dữ liệu đám mây có xác nhận.

---

## 2. Danh sách tệp tạo mới và chỉnh sửa

### Tệp tạo mới (New Files)

| Tệp | Vai trò |
| --- | --- |
| `src/types/authSync.ts` | Định nghĩa kiểu dữ liệu `GoogleAccountProfile`, `CloudProgressDocument` (`schemaVersion: 3`), `AccountSyncMeta`, `LocalRecoverySnapshot`, `MigrationPlan`, `MigrationDecision`, 7 nhãn trạng thái đồng bộ tiếng Việt chuẩn và `APP_RELEASE_VERSION = 'v1.1.0-beta'`. |
| `src/utils/progressSyncMerge.ts` | Chuyển đổi tuần tự hai chiều `UserProgress <-> CloudProgressDocument`, kiểm duyệt cấu trúc JSON đám mây không tin cậy (`validateCloudProgressDocument`), chuẩn hóa `xpEvents` & tính lại `totalXp`/`xpByDate`, bộ hợp nhất xung đột đa thiết bị (`mergeProgressDocuments`) và thống kê so sánh di trú (`summarizeProgressMetrics`). |
| `src/services/accountStorageService.ts` | Cô lập `localStorage` giữa Chế độ Khách (`chinese_beginner_progress_v1`) và từng tài khoản Google (`chinese_beginner_acct_<sub>_progress_v2`), quản lý `AccountSyncMeta`, hàng đợi bản sao lưu khôi phục cục bộ (tối đa 5 bản gần nhất), `deviceId` ẩn danh và hồ sơ hiển thị tạm theo tab trong `sessionStorage` (0 token). |
| `src/services/googleAuthService.ts` | Tải lười (lazy-load) thư viện Google Identity Services (`https://accounts.google.com/gsi/client`), tách biệt 2 OAuth2 token client (`openid email profile` → gọi OIDC `userinfo` lấy `sub` rồi hủy token định danh ngay; `drive.appdata` lưu token truy cập duy nhất trong RAM). |
| `src/services/cloudSyncService.ts` | Tích hợp Google Drive API v3 `appDataFolder`: tìm tệp, tải & kiểm duyệt JSON, tạo tệp multipart `POST`, cập nhật tại chỗ multipart `PATCH`, gộp & dọn tệp trùng lặp, kiểm tra phiên bản cũ từ xa (stale check + retry-merge), khóa single-flight, kiểm tra di trú & thực thi quyết định di trú, xóa dữ liệu đám mây có xác nhận. |
| `src/components/AuthAccountModal.tsx` | 3 hộp thoại tiếng Việt: `LoginModal`, `DriveConsentModal` (đúng nội dung cam kết quyền riêng tư), và `MigrationConfirmModal` (so sánh trực quan dữ liệu cục bộ vs Google Drive). |
| `src/components/AccountSidebarCard.tsx` | Thẻ tài khoản gọn gàng trong Desktop sticky sidebar (cả chế độ mở rộng và thu gọn), component `UserAvatar` (`referrerPolicy="no-referrer"` + chữ cái viết tắt dự phòng) và định dạng thời gian đồng bộ tiếng Việt. |
| `scripts/verifyPhase03AuthSync.ts` | Bộ kiểm thử tự động kiểm tra toàn bộ 18 kịch bản kỹ thuật của Phase 03 (Guest fallback, account isolation, create/PATCH reuse, migration, empty-local guard, 2-device merge, XP dedup, Streak, favorite tombstone, SRS conflict snapshot, duplicate file cleanup, stale retry, offline/online, 401/expired token, invalid JSON, cloud deletion, exact Vietnamese labels, security scan). |
| `docs/PHASE03_IMPLEMENTATION.md` | Báo cáo triển khai Phase 03 (tệp này). |
| `docs/GOOGLE_AUTH_SETUP.md` | Hướng dẫn cấu hình Google Cloud (`chinese-beginner-auth`), biến môi trường Vercel và xử lý sự cố OAuth. |
| `docs/CLOUD_SYNC_ARCHITECTURE.md` | Tài liệu kiến trúc Google Drive `appDataFolder`, schema v3, quy tắc hợp nhất xung đột và giới hạn kỹ thuật trung thực. |
| `docs/PHASE03_TEST_CHECKLIST.md` | Bảng phân tách rõ ràng giữa kiểm thử tự động đã chạy và danh sách kiểm thử thủ công cần chạy trên tài khoản Google thật & thiết bị thật. |

### Tệp chỉnh sửa (Modified Files)

| Tệp | Nội dung cập nhật |
| --- | --- |
| `src/types/curriculum.ts` | Bổ sung các trường tùy chọn tương thích ngược (`revision?`, `updatedAt?`, `historyCount?` trên `ReviewState`; `XpEventRecord`; `xpEvents?`, `favoriteUpdatedAt?`, `favoriteRemovedAt?`, `preferencesUpdatedAt?` trên `UserProgress`). |
| `src/services/storageService.ts` | Giữ nguyên khóa v1/v2 & logic sao lưu; bảo toàn trường sync tùy chọn trong `validateUserProgressPayload`; ghi nhận `xpEvents[activityId]` trong `awardIdempotentActivityXp`; tăng `revision`/`historyCount`/`updatedAt` trong `recordItemReview`. |
| `src/config/googleAuthConfig.ts` | Nâng lên `phase-03-google-auth-and-sync`, bổ sung `GOOGLE_DRIVE_APPDATA_SCOPE`, chỉ bật `loginEnabled: true` và `driveSyncEnabled: true` khi `VITE_GOOGLE_CLIENT_ID` hợp lệ cú pháp (thiếu/sai định dạng/nhầm secret vẫn fallback an toàn sang Chế độ Khách). |
| `src/App.tsx` | Tích hợp trạng thái tài khoản, namespace storage theo `activeAccount?.sub`, pipeline `commitProgressMutation` ghi cục bộ tức thì + đánh dấu `dirty` + debounce 2.5 giây, lắng nghe `visibilitychange`/`online`/`offline`, ghi dấu thời gian favorite tombstone & preferences, gắn `AccountSidebarCard` vào Desktop sidebar, nút tài khoản gọn vào Mobile header, truyền handler sang `SettingsView`, render 3 modal và cập nhật nhãn `v1.1.0-beta`. |
| `src/components/SettingsView.tsx` | Bổ sung mục **1. Tài khoản Google & Đồng bộ Đám mây** (avatar, tên, email, trạng thái đồng bộ, thời điểm đồng bộ gần nhất, `Đồng bộ ngay`, `Bật / Cấp lại quyền Google Drive`, `Ngắt kết nối Google Drive`, `Đăng xuất`, `Xóa dữ liệu đám mây` với xác nhận 2 bước, danh sách bản sao lưu khôi phục cục bộ 1 chạm) và cập nhật thông tin `v1.1.0-beta (Phase 03)`. |
| `src/components/LegalPagesView.tsx` | Cập nhật `/privacy` và `/terms` phản ánh trung thực trạng thái `v1.1.0-beta` (Chế độ Khách mặc định, Google Sign-In tùy chọn, Google Drive `drive.appdata` cấp quyền tăng dần, token chỉ nằm trong RAM, quyền ngắt kết nối và xóa dữ liệu đám mây). |
| `docs/AUTHENTICATION_ROADMAP.md` | Cập nhật trạng thái Phase 03 thành đã triển khai mã nguồn (chờ xác minh thủ công với tài khoản Google thật và Vercel Production). |
| `scripts/verifyGoogleAuthPrep.ts` | Cập nhật assertion từ Phase 02 sang Phase 03 (cho phép lazy-load GIS trong `googleAuthService.ts`, vẫn cấm tải GIS trong `index.html`, cấm `gapi.auth2`, cấm Client Secret và giữ kiểm tra `vercel.json`). |

---

## 3. Quyết định kiến trúc & Chiến lược di trú dữ liệu

1. **Tách biệt hoàn toàn 2 bước OAuth (Incremental Authorization):**
   - Bước 1 (`signInWithGoogleIdentity`) chỉ yêu cầu `openid email profile`, gọi `https://openidconnect.googleapis.com/v1/userinfo` để lấy `sub` ổn định rồi hủy ngay token định danh.
   - Bước 2 (`authorizeGoogleDriveAppData`) chỉ chạy sau khi người dùng đọc rõ hộp thoại tiếng Việt và bấm `Cho phép đồng bộ`, yêu cầu duy nhất `https://www.googleapis.com/auth/drive.appdata`.
2. **Bảo toàn dữ liệu người dùng hiện hữu (Safe Migration):**
   - Trước khi bất kỳ thao tác di trú, khôi phục hay gộp dữ liệu nào sửa đổi tiến độ, hệ thống tự động tạo `LocalRecoverySnapshot` (lưu cục bộ tối đa 5 bản gần nhất, có thể khôi phục 1 chạm trong Cài đặt).
   - Khi thiết bị mới đăng nhập tài khoản Google đã có dữ liệu trên Drive, hệ thống đề xuất **Khôi phục tiến độ từ Google Drive** và tuyệt đối không ghi đè hồ sơ cục bộ rỗng lên đám mây.
   - Không bao giờ tự ý nhập tiến độ của tài khoản Google A sang tài khoản Google B; mỗi tài khoản dùng khóa `chinese_beginner_acct_<sub>_progress_v2` độc lập.
3. **Không phá vỡ tính năng hiện có:**
   - Toàn bộ giáo trình Level 0 (10 bài Pinyin), HSK 1 (15 bài, 150 từ chính thức + 3 bổ trợ, 105 bài ghép câu, 20 hội thoại có đồng bộ highlight Hán tự–Pinyin, 3 bộ đề HSK 1), `AudioService` (bao gồm Android TTS Hotfix), `localStorage` schema v1/v2, `vercel.json` (`/privacy` & `/terms`), Light/Dark theme và sticky sidebar đều được bảo toàn nguyên vẹn.

---

## 4. Giới hạn đã biết (Known Limitations)

- **Token chỉ lưu trong RAM (theo yêu cầu bảo mật):** Do ứng dụng là static SPA không dùng backend lưu refresh token, access token Google Drive không lưu trong `localStorage` và không tự làm mới ngầm giả mạo. Khi tải lại trang hoặc sau ~60 phút hết hạn, trạng thái chuyển sang `Cần cấp lại quyền Google Drive` để người dùng bấm cấp lại một chạm.
- **Đồng bộ tối ưu (Optimistic Check-Merge-Retry, không phải giao dịch ACID):** Google Drive API v3 không cung cấp khóa nguyên tử trên tệp JSON. `CloudSyncService` sử dụng kiểm tra `modifiedTime` trước khi `PATCH` và tự động tải lại + gộp + thử lại tối đa 2 lần, nhưng trong trường hợp hiếm hai thiết bị ghi cùng một mili-giây, bản ghi cuối cùng thắng trên Drive (thiết bị còn lại sẽ tự gộp lại ở lần đồng bộ kế tiếp).
- **Xác minh thực tế chưa hoàn tất trên môi trường tự động:** Kiểm thử tự động đã mô phỏng đầy đủ HTTP Google Drive API v3 và kho lưu trữ cục bộ; các bài kiểm thử với tài khoản Google thật, popup trên iOS Safari/Android Chrome và Vercel Production vẫn cần chủ dự án thực hiện theo `docs/PHASE03_TEST_CHECKLIST.md`.

---

## 5. Hướng dẫn Rollback an toàn

Nếu cần tạm tắt tính năng Đăng nhập Google & Đồng bộ Drive trên Production mà không ảnh hưởng người học:

1. **Rollback tức thì qua biến môi trường (0 sửa mã nguồn):**
   - Trong Vercel Project Settings → Environment Variables, xóa hoặc đặt trống `VITE_GOOGLE_CLIENT_ID` và redeploy.
   - Ứng dụng lập tức chuyển sang Chế độ Khách an toàn (`loginEnabled: false`, `driveSyncEnabled: false`), toàn bộ dữ liệu `localStorage` vẫn nguyên vẹn.
2. **Rollback mã nguồn:**
   - Revert commit Phase 03 trên nhánh `main` của GitHub; do `UserProgress` chỉ bổ sung các trường tùy chọn (`xpEvents?`, `favoriteUpdatedAt?`, `favoriteRemovedAt?`, `preferencesUpdatedAt?`), bản v1.0.0-beta cũ vẫn đọc bình thường khóa `chinese_beginner_progress_v1`.
