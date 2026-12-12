# Chinese Beginner — Phase 03 Verification & Test Checklist (`v1.1.0-beta`)

Tài liệu phân tách rõ ràng giữa:
- **Phần A: Kiểm thử tự động (Automated Local Verification)** — chạy bằng `npx tsx`, `npm run lint`, `npm run build` trên môi trường phát triển.
- **Phần B: Kiểm thử thủ công bắt buộc (Manual Verification Required)** — cần chủ dự án thực hiện với **tài khoản Google thật**, **thiết bị thật (Desktop/Tablet/Mobile)** và **Vercel Production (`https://chinese-beginner.vercel.app`)**.

---

## Phần A — Kiểm thử tự động (Automated Verification Suite)

Chạy toàn bộ bằng các lệnh:
- `npx tsx scripts/verifyPhase03AuthSync.ts`
- `npx tsx scripts/verifyGoogleAuthPrep.ts`
- `npx tsx scripts/verifyHanziPinyinAlignment.ts`
- `npx tsx scripts/verifyCheckpointA.ts`
- `npx tsx scripts/verifyInteractiveAudio.ts`
- `npx tsx scripts/verifyAudioHotfixV1_1.ts`
- `npx tsx scripts/verifyPhase02.ts`
- `npm run lint && npm run build`

| # | Kịch bản kiểm thử tự động | Phạm vi kiểm tra |
| --- | --- | --- |
| A1 | Chế độ Khách khi thiếu hoặc sai `VITE_GOOGLE_CLIENT_ID` | `loginEnabled: false`, `driveSyncEnabled: false`, `guestModeActive: true`, không crash. |
| A2 | Cô lập tài khoản (Guest vs Account A vs Account B) & Đăng xuất | Lưu tách biệt theo `sub`; đăng xuất xóa token & session mà không xóa dữ liệu Drive và không rò rỉ dữ liệu Account A sang Guest hay Account B. |
| A3 | Tạo tệp lần đầu (`POST`) và cập nhật tại chỗ (`PATCH`) | Tạo đúng 1 tệp `chinese-beginner-progress.json` trong `appDataFolder`; các lần sync sau dùng `PATCH` tái sử dụng cùng `fileId`. |
| A4 | Di trú dữ liệu Khách cục bộ lên Drive trống | `inspectMigrationPlan` phát hiện `upload_local_to_empty_cloud`; tự động tạo `LocalRecoverySnapshot` trước khi tải lên. |
| A5 | Khôi phục từ Drive về thiết bị mới trống | `inspectMigrationPlan` phát hiện `restore_cloud_to_empty_local`; xác minh hồ sơ cục bộ rỗng **không bao giờ** ghi đè dữ liệu đám mây. |
| A6 | Hợp nhất đa thiết bị (2 thiết bị cùng học) | Hợp tập bài học, khử trùng lặp `xpEvents` (không lạm phát XP), tính đúng Streak theo `studyActivityDates`. |
| A7 | Tombstone xóa từ yêu thích | Xóa từ yêu thích trên thiết bị A với timestamp mới hơn được giữ nguyên sau khi gộp với thiết bị B. |
| A8 | Hợp nhất SRS & Bản sao lưu xung đột | Chọn bản có `revision`/`updatedAt` mới hơn; khi 2 thiết bị sửa đồng thời cùng `revision`, tạo `conflict_snapshot` cục bộ. |
| A9 | Hợp nhất tệp trùng lặp trên Drive | 2 tệp `chinese-beginner-progress.json` được tải, gộp vào tệp chính và xóa bản thừa an toàn. |
| A10 | Phát hiện stale remote `modifiedTime` & retry-merge | Khi remote thay đổi ngay trước lúc `PATCH`, dịch vụ tự tải lại, gộp lại và ghi thành công. |
| A11 | Học ngoại tuyến (`offline`) → kết nối lại (`online`) | Lưu cục bộ + đánh dấu `dirty = true` + trạng thái `Đang học ngoại tuyến`; khi trực tuyến lại tự đồng bộ lên Drive → `Đã đồng bộ`. |
| A12 | Hết hạn token (`401` hoặc expired RAM token) | Tự xóa token RAM, chuyển trạng thái `Cần cấp lại quyền Google Drive`, không làm mới ngầm giả mạo. |
| A13 | Dữ liệu JSON đám mây bị hỏng / sai `accountId` | Từ chối an toàn, không crash và không phá hỏng dữ liệu cục bộ. |
| A14 | Xóa dữ liệu đám mây có xác nhận | `deleteAllCloudProgress` xóa tệp trên Drive, giữ nguyên tiến độ cục bộ. |
| A15 | 7 nhãn tiếng Việt & Kiểm tra bảo mật mã nguồn | Đủ 7 nhãn trạng thái chuẩn; không lộ Client Secret, không dùng `gapi.auth2`, không lưu token vào `localStorage`. |
| A16 | Hồi quy toàn bộ chức năng Phase 01–02.1 | Pinyin, HSK 1 (150+3 từ, 105 câu, 20 hội thoại highlight, 3 đề), AudioService, `/privacy`, `/terms`, `vercel.json`, `lint`, `build`. |

---

## Phần B — Danh sách kiểm thử thủ công (Manual Verification — CHƯA TỰ ĐỘNG XÁC NHẬN)

> **Lưu ý trung thực:** Các mục dưới đây yêu cầu tài khoản Google thật, trình duyệt thật và môi trường Vercel Production nên chưa thể xác nhận trong môi trường sandbox. Chủ dự án cần kiểm tra từng mục trước khi công bố rộng rãi `v1.1.0-beta`:

- [ ] **M1. Cấu hình Google Cloud & Vercel:** Đã bật Google Drive API trong dự án `chinese-beginner-auth`, khai báo `http://localhost:3000` và `https://chinese-beginner.vercel.app` trong Authorized JavaScript origins, thêm `VITE_GOOGLE_CLIENT_ID` vào Vercel Production và redeploy.
- [ ] **M2. Chế độ Khách không đăng nhập:** Mở trình duyệt ẩn danh tại `https://chinese-beginner.vercel.app`, bấm `Tiếp tục với tư cách khách` (hoặc học thẳng), hoàn thành 1 bài Pinyin/HSK 1, tải lại trang → tiến độ vẫn lưu cục bộ đầy đủ.
- [ ] **M3. Đăng nhập Google tách biệt Drive (Bước 1):** Bấm `Đăng nhập với Google` → xác nhận màn hình Google chỉ xin tên/email/ảnh đại diện (CHƯA xin quyền Google Drive). Kiểm tra hiển thị avatar, tên, email trong Desktop sidebar và Cài đặt.
- [ ] **M4. Hủy đăng nhập & Chặn popup:** Đóng popup Google giữa chừng → thông báo tiếng Việt thân thiện, không treo UI, vẫn học bình thường.
- [ ] **M5. Cấp quyền tăng dần Google Drive (Bước 2):** Đọc hộp thoại giải thích tiếng Việt → bấm `Để sau` (tiếp tục học cục bộ không lỗi) → sau đó vào Cài đặt bấm `Bật đồng bộ Google Drive` → bấm `Cho phép đồng bộ` → kiểm tra màn hình Google chỉ xin quyền lưu dữ liệu ẩn của ứng dụng (`drive.appdata`).
- [ ] **M6. Di trú tiến độ hiện có → Thiết bị thứ 2:** Học một bài trên Desktop và đồng bộ (`Đã đồng bộ`) → mở Điện thoại/Tablet (Android Chrome & iOS Safari), đăng nhập cùng tài khoản Google, cấp quyền Drive → xác nhận hộp thoại di trú khôi phục đúng bài học, XP, Streak, từ yêu thích và SRS.
- [ ] **M7. Đồng bộ hai chiều thực tế giữa 2 thiết bị:** Hoàn thành bài mới và xóa 1 từ yêu thích trên Thiết bị A → đợi ~3 giây thấy `Đã đồng bộ` → mở lại tab Thiết bị B → xác nhận tự đồng bộ và giữ đúng trạng thái xóa yêu thích, không nhân đôi XP.
- [ ] **M8. Ngoại tuyến & Tải lại trang (RAM Token):** Tắt Wi-Fi trên điện thoại → ôn 1 thẻ SRS (thấy `Đang học ngoại tuyến`) → bật lại mạng → xác nhận đồng bộ lại. Tải lại trang (F5) → xác nhận hiện `Cần cấp lại quyền Google Drive` → bấm cấp lại quyền một chạm hoạt động trơn tru.
- [ ] **M9. Chuyển đổi 2 tài khoản Google thật (Account A ↔ Account B):** Đăng xuất Account A → đăng nhập Account B → xác nhận tiến độ của Account A không xuất hiện ở Account B.
- [ ] **M10. Ngắt kết nối & Xóa dữ liệu đám mây:** Trong Cài đặt mục 1, thử `Ngắt kết nối Google Drive` (dữ liệu máy còn nguyên) và thử `Xóa dữ liệu đám mây` với xác nhận 2 bước (tệp Drive bị xóa, dữ liệu cục bộ còn nguyên).
- [ ] **M11. Truy cập trực tiếp `/privacy` và `/terms` trên Vercel Production:** Mở trực tiếp `https://chinese-beginner.vercel.app/privacy` và `/terms` trả về HTTP 200 với nội dung cập nhật `v1.1.0-beta`.
- [ ] **M12. Kiểm tra hồi quy Mobile/Tablet/Desktop & Audio:** Kiểm tra sticky sidebar trên Desktop, nút avatar/đăng nhập trên Mobile header, Light/Dark mode và phát âm Pinyin/Hội thoại highlight trên Android & Desktop.
