# Chinese Beginner — Hướng dẫn Cấu hình Google Cloud & OAuth (Phase 02)

> **Quan trọng:** Tài liệu này hướng dẫn **chủ dự án thực hiện thủ công** trên Google Cloud Console và Vercel. Không có tài nguyên Google Cloud nào được tạo tự động trong Phase 02. Mọi bước bên ngoài kho mã nguồn phải do chủ dự án tự cấu hình và xác nhận trước khi triển khai Phase 03 (Google Login).

---

## 1. Tạo dự án Google Cloud (Google Cloud Project)

Khuyến nghị tách riêng **hai dự án Google Cloud** độc lập:

- **Môi trường Phát triển / Thử nghiệm (Dev / Testing):** dùng cho `http://localhost:3000` và quá trình kiểm thử nội bộ.
- **Môi trường Production:** dùng riêng cho tên miền ổn định chính thức trên Vercel.

### Thông số đề xuất (Production)

| Mục | Giá trị đề xuất | Ghi chú |
| --- | --- | --- |
| Project Name | `Chinese Beginner` | Tên hiển thị dự án |
| Project ID | `chinese-beginner-auth` | Nếu ID này đã có người dùng trên toàn cầu, hãy chọn ID duy nhất khác (ví dụ: `chinese-beginner-auth-<hậu-tố>`) |

### Các bước thực hiện
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/).
2. Nhấn bộ chọn dự án ở góc trên bên trái → **New Project**.
3. Nhập **Project Name** (`Chinese Beginner`) và chỉnh **Project ID** (`chinese-beginner-auth` hoặc ID duy nhất khả dụng).
4. Nhấn **Create** và chuyển sang dự án vừa tạo.
5. *(Khuyến nghị)* Tạo thêm dự án thứ hai cho môi trường thử nghiệm (ví dụ: `Chinese Beginner Dev`, ID `chinese-beginner-auth-dev`).

---

## 2. Khởi tạo Google Auth Platform

Google Cloud hiện quản lý OAuth Consent Screen và OAuth Clients trong **Google Auth Platform**:

1. Trong menu điều hướng bên trái của Google Cloud Console, chọn **APIs & Services → OAuth consent screen** (hoặc tìm trực tiếp **Google Auth Platform**).
2. Nhấn **Get started** nếu dự án chưa khởi tạo Google Auth Platform.
3. Hoàn tất các mục **Overview → Branding → Audience → Data Access → Clients** theo các phần 3–8 bên dưới.

---

## 3. Cấu hình Thương hiệu (Branding / OAuth Consent Screen)

Điền thông tin ứng dụng theo đúng bảng sau (thay thế các trường giữ chỗ bằng thông tin thật của chủ dự án):

| Trường Google Auth Platform | Giá trị cấu hình |
| --- | --- |
| **App name** | `Chinese Beginner` |
| **App description** *(nếu biểu mẫu yêu cầu)* | `Ứng dụng học tiếng Trung giản thể dành cho người Việt mới bắt đầu.` |
| **App logo** | Tái sử dụng biểu trưng hiện tại của Chinese Beginner: nền xanh ngọc `#059669` bo góc cùng chữ Hán trắng in đậm `汉` (xuất ảnh vuông tối thiểu `120x120 px`, định dạng PNG/JPG, dung lượng ≤ 1 MB). *Lưu ý: logo không bắt buộc khi ở chế độ Testing, nhưng khi tải logo lên bản Production sẽ kích hoạt bước xét duyệt thương hiệu của Google.* |
| **User support email** | `[EMAIL_HỖ_TRỢ_DO_CHỦ_DỰ_ÁN_CUNG_CẤP]` |
| **Developer contact email** | `[EMAIL_NHÀ_PHÁT_TRIỂN_DO_CHỦ_DỰ_ÁN_CUNG_CẤP]` |
| **Application home page** | `https://[TÊN_MIỀN_PRODUCTION_ỔN_ĐỊNH]` |
| **Application privacy policy link** | `https://[TÊN_MIỀN_PRODUCTION_ỔN_ĐỊNH]/privacy` |
| **Application terms of service link** | `https://[TÊN_MIỀN_PRODUCTION_ỔN_ĐỊNH]/terms` |
| **Authorized domains** | `[TÊN_MIỀN_PRODUCTION_ỔN_ĐỊNH]` (chỉ điền tên miền gốc ổn định, không có `https://`) |

> **Lưu ý về định tuyến tĩnh trên Vercel:** Ứng dụng hiện là Vite SPA tĩnh và đã hỗ trợ route `/privacy` và `/terms` trong `src/App.tsx`. Trước khi gửi xác minh Google OAuth, chủ dự án cần kiểm tra việc mở trực tiếp (hoặc tải lại trang) `https://[TÊN_MIỀN_PRODUCTION_ỔN_ĐỊNH]/privacy` và `/terms` trả về **HTTP 200** (không phải 404). Nếu Vercel trả về 404 khi truy cập trực tiếp đường dẫn con do chưa có quy tắc rewrite SPA, cần bổ sung cấu hình rewrite phù hợp cho `/privacy` và `/terms` (chỉ thực hiện khi chủ dự án sẵn sàng cập nhật cấu hình triển khai).

---

## 4. Cấu hình Đối tượng & Người dùng thử (Audience & Test Users)

Ứng dụng hướng đến người học đại chúng sử dụng tài khoản Google cá nhân:

1. Tại mục **Audience**, chọn **External**.
2. Giữ **Publishing status** ở trạng thái **`Testing`** (tuyệt đối **không** chuyển sang `In production` ở giai đoạn Phase 02).
3. Tại mục **Test users**, nhấn **+ Add users** và chỉ thêm danh sách địa chỉ Gmail thử nghiệm do chủ dự án chủ động chọn (tối đa 100 tài khoản ở chế độ Testing).
4. Khi sẵn sàng phát hành công khai (Phase 06), cần hoàn tất rà soát trang `/privacy` & `/terms`, xác minh quyền sở hữu tên miền và quy trình xét duyệt OAuth của Google trước khi chuyển trạng thái sang **Production**.

---

## 5. Cấu hình Phạm vi truy cập (OAuth Data Access / Scopes)

Áp dụng nghiêm ngặt **nguyên tắc đặc quyền tối thiểu (Least Privilege)**:

### Phạm vi khởi tạo cho Phase 03 (Chỉ định danh cơ bản)
Chỉ cấu hình 3 phạm vi không nhạy cảm sau:

- `openid`
- `email`
- `profile`

### Các phạm vi TUYỆT ĐỐI KHÔNG yêu cầu khi đăng nhập ban đầu
- Không yêu cầu toàn quyền Google Drive (`https://www.googleapis.com/auth/drive`).
- Không yêu cầu quyền Gmail, Google Contacts, Google Calendar hoặc các dịch vụ Google Workspace không liên quan.

### Đánh giá phạm vi Google Drive cho giai đoạn tương lai (Phase 04–05 — CHƯA kích hoạt)
Khi triển khai đồng bộ đám mây ở Phase 04–05, ứng dụng sẽ dùng **cấp quyền tăng dần (incremental authorization)** chỉ khi người dùng chủ động bấm bật đồng bộ:
- Phương án ưu tiên cho dữ liệu tiến độ riêng tư của ứng dụng: `https://www.googleapis.com/auth/drive.appdata` (lưu trong thư mục ẩn riêng của ứng dụng, không nhìn thấy tệp khác của người dùng).
- Phương án thay thế nếu muốn người dùng thấy tệp sao lưu trên Drive: `https://www.googleapis.com/auth/drive.file` (chỉ truy cập tệp do chính ứng dụng tạo ra).
- **Không** thêm hoặc yêu cầu bất kỳ scope Google Drive nào trong Phase 02.

---

## 6. Tạo OAuth 2.0 Web Client

1. Vào **Google Auth Platform → Clients** (hoặc **APIs & Services → Credentials → Create Credentials → OAuth client ID**).
2. Chọn **Application type**: **`Web application`**.
3. Đặt **Name**: **`Chinese Beginner — Web`** (hoặc `Chinese Beginner — Web (Dev)` trên dự án thử nghiệm).
4. **Kiến trúc thư viện mục tiêu:** Sử dụng **Google Identity Services (GIS)** hiện đại cho trình duyệt. **Không** sử dụng thư viện đã lỗi thời `gapi.auth2` hoặc Google Sign-In cũ (`apis.google.com/js/platform.js`).
5. Sau khi tạo, sao chép **Client ID** (dạng `<số-dự-án>-<chuỗi-ngẫu-nhiên>.apps.googleusercontent.com`).
6. **Không** sao chép hay đưa **Client Secret** (`GOCSPX-...`) vào bất kỳ mã nguồn frontend hoặc biến `VITE_*` nào.

---

## 7. Authorized JavaScript Origins

Chỉ khai báo đúng các origin thực tế, ổn định:

### Trên dự án Production
```text
https://[TÊN_MIỀN_PRODUCTION_ỔN_ĐỊNH]
```

### Trên dự án Dev / Testing riêng biệt
```text
http://localhost:3000
http://localhost
```
*(Lưu ý của Google Identity Services: khi phát triển cục bộ với cổng tùy chỉnh như `:3000`, Google khuyến nghị khai báo cả `http://localhost:3000` và `http://localhost` trên dự án Dev để tránh lỗi origin trên một số trình duyệt.)*

### Quy tắc bắt buộc
- **Không** sử dụng wildcard domain cho Vercel (Google OAuth không hỗ trợ `https://*.vercel.app` và không nên dùng preview URL ngẫu nhiên trong dự án Production).
- **Không** thêm dấu gạch chéo `/` ở cuối origin (đúng: `https://example.com`, sai: `https://example.com/`).

---

## 8. Yêu cầu về Authorized Redirect URIs

Kiến trúc hiện tại của Chinese Beginner là ứng dụng **Vite React SPA tĩnh** chưa có backend route xác thực. Việc cấu hình **Authorized redirect URIs** phụ thuộc vào luồng xác thực được chọn ở Phase 03:

1. **Luồng Google Identity Services (GIS) Popup + JavaScript Callback (khuyến nghị khởi đầu cho SPA kết hợp endpoint xác minh ID token):**
   - Trong chế độ `ux_mode: 'popup'` kèm `callback` JavaScript (trả về ID token JWT để gửi lên endpoint xác minh phía server), mục **Authorized redirect URIs có thể để trống**.
2. **Luồng OAuth Authorization Code phía máy chủ (nếu Phase 03/04 bổ sung backend redirect flow):**
   - Phải xây dựng và kiểm thử endpoint backend thực tế trước khi khai báo URI (tuyệt đối không bịa sẵn endpoint chưa tồn tại).
   - Bắt buộc dùng HTTPS trên Production, khớp chính xác từng ký tự đường dẫn, kiểm tra `state`, `nonce`/PKCE, và lưu `GOOGLE_CLIENT_SECRET` **độc quyền** trong biến môi trường phía server (không có tiền tố `VITE_`).

---

## 9. Biến môi trường trên Vercel

1. Mở dự án **Chinese Beginner** trên [Vercel Dashboard](https://vercel.com/).
2. Vào **Settings → Environment Variables**.
3. Thêm biến công khai:

| Name | Value | Environment |
| --- | --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | `<Public Web Client ID dạng *.apps.googleusercontent.com>` | Production *(dùng Client ID dự án Production)* / Preview & Development *(tùy chọn, dùng Client ID dự án Dev)* |

4. Giữ nguyên mọi biến hiện có (ví dụ `VITE_FEEDBACK_URL` nếu đang dùng).
5. **Bắt buộc bảo mật:**
   - Coi `VITE_GOOGLE_CLIENT_ID` là cấu hình công khai (sẽ được nhúng vào bundle trình duyệt khi build).
   - **Tuyệt đối không** tạo biến `VITE_GOOGLE_CLIENT_SECRET` hay đặt Client Secret vào bất kỳ biến `VITE_*` nào.
   - Sau khi cập nhật biến `VITE_*` trên Vercel, cần **Redeploy** để Vite đóng gói giá trị mới vào bản build.
   - Nếu chưa đặt `VITE_GOOGLE_CLIENT_ID`, ứng dụng vẫn build và chạy hoàn hảo ở **Chế độ Khách (Guest Mode)**.

---

## 10. Cấu hình môi trường phát triển cục bộ (Local Development)

1. Sao chép tệp mẫu `.env.example` thành `.env.local` (tệp `.env.local` đã được `.gitignore` loại trừ nhờ quy tắc `.env*` và `!.env.example` — **không bao giờ commit `.env.local`**).
2. Điền biến môi trường thử nghiệm:
   ```env
   VITE_FEEDBACK_URL=""
   VITE_GOOGLE_CLIENT_ID="<DEV_PROJECT_NUMBER>-<DEV_HASH>.apps.googleusercontent.com"
   ```
3. Khởi động ứng dụng ở cổng 3000 (`npm run dev`).
4. Vào mục **Cài đặt → Mục 5 (Trạng thái Tài khoản & Chuẩn bị Google OAuth)** để kiểm tra mô-đun `googleAuthConfig.ts`:
   - Khi để trống: báo `Chưa cấu hình`, duy trì Chế độ Khách.
   - Khi nhập sai định dạng (hoặc vô tình dán `GOCSPX-...`): báo lỗi/cảnh báo bảo mật rõ ràng, không làm sập ứng dụng, duy trì Chế độ Khách.
   - Khi nhập đúng định dạng `*.apps.googleusercontent.com`: hiển thị mã rút gọn đã che bớt và ghi chú rõ cần xác minh Google Cloud & chờ Phase 03 kích hoạt đăng nhập.

---

## 11. Quyền sở hữu tên miền & Xác minh ứng dụng (Domain Ownership & Verification)

Trước khi chuyển OAuth Consent Screen từ `Testing` sang `Production` (Phase 06):

1. Xác minh quyền sở hữu tên miền chính thức trên **Google Search Console** bằng cùng tài khoản Google quản trị dự án Cloud.
2. Đảm bảo trang chủ (`/`), Chính sách Quyền riêng tư (`/privacy`) và Điều khoản sử dụng (`/terms`) đều mở công khai không cần đăng nhập và trả về HTTP 200 trên tên miền chính thức.
3. Thay toàn bộ các placeholder email/URL trong `/privacy` và `/terms` bằng thông tin thật đã được chủ dự án phê duyệt.
4. Nếu chỉ dùng các scope cơ bản (`openid`, `email`, `profile`) không có logo tùy chỉnh, quá trình phát hành công khai đơn giản hơn; nếu tải **App logo** hoặc sau này thêm **Google Drive scope** (`drive.appdata` / `drive.file`), Google sẽ yêu cầu quy trình xét duyệt thương hiệu (Brand Verification) và/hoặc xét duyệt phạm vi nhạy cảm (Restricted/Sensitive Scope Verification kèm video minh họa luồng sử dụng).

---

## 12. Các lỗi cấu hình OAuth thường gặp & Cách khắc phục

| Mã / Thông báo lỗi | Nguyên nhân phổ biến | Cách khắc phục |
| --- | --- | --- |
| `Error 400: origin_mismatch` | Origin đang chạy (ví dụ `http://localhost:3000` hoặc URL Vercel) chưa khớp chính xác danh sách **Authorized JavaScript origins** | Kiểm tra giao thức (`http`/`https`), cổng, không có dấu `/` cuối; đợi 5–10 phút để Google đồng bộ cấu hình |
| `Error 400: redirect_uri_mismatch` | Luồng redirect gửi `redirect_uri` chưa có trong **Authorized redirect URIs** | Kiểm tra chính xác URL callback (hoặc chuyển sang GIS popup callback nếu không dùng server redirect) |
| `Error 403: access_denied` | Ứng dụng đang ở trạng thái `Testing` nhưng tài khoản đăng nhập chưa có trong danh sách **Test users** | Thêm email người thử nghiệm vào **Audience → Test users** |
| `Error 401: invalid_client` | Sai `VITE_GOOGLE_CLIENT_ID`, dự án đã bị xóa, hoặc nhầm lẫn giữa Client ID dự án Dev và Production | Kiểm tra lại giá trị `VITE_GOOGLE_CLIENT_ID` trong `.env.local` / Vercel và Redeploy |
| Cảnh báo `GOCSPX-...` trong Cài đặt | Vô tình dán **Client Secret** vào `VITE_GOOGLE_CLIENT_ID` | Xóa ngay khỏi `.env`/Vercel, **thu hồi và tạo lại Client Secret** trên Google Cloud Console |
| Chặn popup / FedCM trên trình duyệt | Trình duyệt chặn cửa sổ bật lên hoặc cookie bên thứ ba | Kiểm tra chế độ GIS FedCM và kích hoạt đăng nhập trực tiếp từ thao tác bấm nút của người dùng |

---

## 13. Yêu cầu Bảo mật bắt buộc cho Phase 03 trở đi

Kiến trúc xác thực ở Phase 03 **bắt buộc** tuân thủ đầy đủ các nguyên tắc sau (tuyệt đối không dùng lối tắt tạm thời thiếu an toàn):

1. **Xác minh ID token phía máy chủ tin cậy (Trusted Backend Verification):** Trước khi thiết lập phiên đăng nhập đáng tin cậy, backend phải xác minh Google ID token (chữ ký mật mã qua JWKS của Google, `iss`, `aud === GOOGLE_CLIENT_ID`, `exp`, `iat`).
2. **Không tin tưởng payload JWT tự giải mã phía trình duyệt** làm bằng chứng danh tính.
3. **Định danh tài khoản bằng `sub`:** Luôn dùng trường `sub` bất biến của Google làm khóa chính định danh tài khoản (không dùng `email` làm khóa chính vì người dùng có thể đổi email).
4. **Không lưu token nhạy cảm trong `localStorage`:** Không lưu access token, refresh token hoặc session secret trong `localStorage` để tránh rủi ro đánh cắp qua XSS.
5. **Cách ly dữ liệu giữa các tài khoản:** Ngăn rò rỉ tiến độ học tập giữa Chế độ Khách và các tài khoản Google khác nhau khi đăng xuất hoặc đổi tài khoản.
6. **Quản lý phiên an toàn & Chống CSRF:** Dùng cookie phiên `HttpOnly; Secure; SameSite` hoặc cơ chế phiên server an toàn, kết hợp kiểm tra `Origin`/CSRF token, `state` và `nonce` tùy theo luồng OAuth đã chọn.

---

## 14. Danh sách kiểm tra xác minh thủ công (Manual Validation Checklist — Chủ dự án)

Chủ dự án cần tự xác nhận từng mục trước khi mở Phase 03:

- [ ] Đã tạo dự án Google Cloud Production (đề xuất: `Chinese Beginner` / `chinese-beginner-auth` hoặc ID duy nhất khả dụng).
- [ ] *(Khuyến nghị)* Đã tạo dự án Google Cloud riêng cho môi trường Dev/Testing.
- [ ] Đã khởi tạo **Google Auth Platform** và điền đầy đủ thông tin **Branding** (tên, mô tả, email hỗ trợ thật, email nhà phát triển thật, trang chủ ổn định, `/privacy`, `/terms`).
- [ ] Đã rà soát nội dung pháp lý trên `/privacy` và `/terms`, thay thế các trường giữ chỗ bằng thông tin thật.
- [ ] Đã kiểm tra `/privacy` và `/terms` trả về HTTP 200 trên tên miền Production ổn định.
- [ ] Đã cấu hình **Audience = External**, giữ **Publishing status = Testing**, và thêm danh sách **Test users**.
- [ ] Đã xác nhận chỉ cấu hình phạm vi tối thiểu `openid`, `email`, `profile` (không thêm bất kỳ scope Google Drive/Gmail/Contacts/Calendar nào).
- [ ] Đã tạo OAuth Client loại **Web application** tên `Chinese Beginner — Web`.
- [ ] Đã cấu hình chính xác **Authorized JavaScript origins** (không có wildcard Vercel domain).
- [ ] Đã xác nhận để trống **Authorized redirect URIs** (nếu dùng GIS popup) hoặc đã chốt thiết kế callback server an toàn cho Phase 03.
- [ ] Đã cấu hình `VITE_GOOGLE_CLIENT_ID` trên `.env.local` (máy dev) và Vercel Environment Variables (không chứa Client Secret).
- [ ] Đã xác minh trên bản build/triển khai rằng mục **Cài đặt → Mục 5** nhận diện đúng định dạng Client ID và **Chế độ Khách** vẫn hoạt động trọn vẹn.

---

## 15. Hướng dẫn Khôi phục / Quay lui an toàn (Rollback Instructions)

Vì ứng dụng luôn duy trì **Chế độ Khách (Guest Mode)** độc lập với OAuth:

1. **Tắt cấu hình OAuth ngay lập tức:** Xóa hoặc đặt rỗng giá trị `VITE_GOOGLE_CLIENT_ID=""` trong Vercel Environment Variables (và `.env.local`), sau đó nhấn **Redeploy** trên Vercel.
2. **Xác nhận không mất dữ liệu học tập:** Tiến độ người dùng trong `localStorage` (`chinese_beginner_progress_v1`) hoàn toàn không bị ảnh hưởng khi xóa cấu hình OAuth.
3. **Nếu nghi ngờ lộ Client Secret:** Vào **Google Auth Platform → Clients → chọn client → Reset secret / Delete credential**, sau đó xóa ngay biến chứa secret khỏi mọi môi trường và lịch sử cấu hình.
