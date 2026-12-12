# Chinese Beginner — Hướng dẫn Cấu hình Google Auth & Drive Sync (`v1.1.0-beta`)

Tài liệu này hướng dẫn chi tiết cách cấu hình Google Cloud Project **`chinese-beginner-auth`** và **Vercel** để kích hoạt tính năng Đăng nhập Google (GIS) và Đồng bộ Google Drive (`appDataFolder`) cho **Chinese Beginner**.

---

## 1. Biến môi trường yêu cầu

| Biến môi trường | Phạm vi | Bắt buộc? | Mô tả |
| --- | --- | --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | Frontend (Vite public env) | Tùy chọn | OAuth 2.0 Web Application Client ID dạng `<số-dự-án>-<chuỗi>.apps.googleusercontent.com`. Khi để trống, ứng dụng chạy Chế độ Khách hoàn chỉnh không lỗi. |
| `GOOGLE_CLIENT_ID` | Server-only (Vercel Serverless) | Khuyến nghị cho Production | Trùng giá trị với `VITE_GOOGLE_CLIENT_ID` (dùng cho `/api/auth/*`; hệ thống tự đọc `VITE_GOOGLE_CLIENT_ID` làm dự phòng nếu bỏ trống). |
| `GOOGLE_CLIENT_SECRET` | Server-only (Vercel Serverless) | Cần để tự khôi phục sau F5 / tắt trình duyệt | OAuth 2.0 Web Client Secret dùng để đổi Authorization Code (`redirect_uri: postmessage`) và làm mới access token ở phía máy chủ. |
| `AUTH_COOKIE_SECRET` | Server-only (Vercel Serverless) | Cần để tự khôi phục sau F5 / tắt trình duyệt | Chuỗi ngẫu nhiên tối thiểu 32 ký tự dùng để mã hóa cookie phiên `HttpOnly` bằng AES-256-GCM (tạo bằng `openssl rand -hex 32`). |

> **Cảnh báo bảo mật tuyệt đối:**
> - **KHÔNG BAO GIỜ** đặt `GOOGLE_CLIENT_SECRET`, `AUTH_COOKIE_SECRET` hay bất kỳ khóa bí mật nào vào biến có tiền tố `VITE_*`, mã nguồn frontend hoặc `localStorage`.
> - Nếu chưa cấu hình `GOOGLE_CLIENT_SECRET` và `AUTH_COOKIE_SECRET`, ứng dụng tự động chạy ở chế độ **Frontend-only GIS**: vẫn giữ nguyên tùy chọn đã bật đồng bộ (`driveEnabled = true`), hiển thị trung thực trạng thái **`Cần kết nối lại Google Drive`** sau khi bấm `F5` (tuyệt đối không reset về `"Bật đồng bộ"` và không tự mở popup).

---

## 2. Danh sách cấu hình trên Google Cloud Console (`chinese-beginner-auth`)

Thực hiện tại [Google Cloud Console](https://console.cloud.google.com/) trong dự án **`chinese-beginner-auth`**:

### Bước 2.1: Bật Google Drive API
1. Vào **APIs & Services → Library**.
2. Tìm **Google Drive API** và nhấn **Enable**.

### Bước 2.2: Cấu hình Google Auth Platform (OAuth Consent Screen)
1. **Branding:**
   - App name: `Chinese Beginner`
   - User support email: email hỗ trợ chính thức của chủ dự án
   - App home page: `https://chinese-beginner.vercel.app`
   - Privacy Policy link: `https://chinese-beginner.vercel.app/privacy`
   - Terms of Service link: `https://chinese-beginner.vercel.app/terms`
   - Authorized domains: `vercel.app` (hoặc tên miền riêng nếu gắn custom domain)
2. **Audience:**
   - User type: **External**
   - Trong giai đoạn thử nghiệm nội bộ/beta: giữ **Publishing status = Testing** và thêm danh sách email người kiểm thử vào mục **Test users** (tối đa 100 tài khoản).
   - Khi phát hành công khai rộng rãi: chuyển **Publishing status = In production** và hoàn tất quy trình xác minh OAuth của Google (nếu Google yêu cầu cho scope `drive.appdata`).
3. **Data Access (Scopes tối thiểu):**
   - `openid`
   - `https://www.googleapis.com/auth/userinfo.email`
   - `https://www.googleapis.com/auth/userinfo.profile`
   - `https://www.googleapis.com/auth/drive.appdata` *(Non-sensitive / App-specific hidden folder — chỉ truy cập tệp do chính ứng dụng tạo)*
   - **KHÔNG** thêm `drive`, `drive.readonly` hay bất kỳ scope Gmail/Calendar/Contacts nào.

### Bước 2.3: Cấu hình OAuth 2.0 Web Application Client
Vào **Google Auth Platform → Clients** (hoặc **APIs & Services → Credentials**) → chọn hoặc tạo client kiểu **Web application** (`Chinese Beginner — Web`):

- **Authorized JavaScript origins** *(phải khớp chính xác giao thức, tên miền, cổng và KHÔNG có dấu `/` ở cuối)*:
  - `http://localhost:3000`
  - `https://chinese-beginner.vercel.app`
  - *(Tùy chọn)* Thêm URL preview/custom domain nếu bạn dùng để kiểm thử Google Login.
- **Authorized redirect URIs:**
  - Không cần thêm URI mới cho luồng GIS popup Authorization Code (`ux_mode: 'popup'`, `redirect_uri: 'postmessage'`) — chỉ cần khai báo đúng **Authorized JavaScript origins**.

---

## 3. Thiết lập trên Local & Vercel

### Môi trường Local (`.env.local`, đã nằm trong `.gitignore`)
```env
VITE_GOOGLE_CLIENT_ID="123456789012-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com"
```

### Môi trường Vercel Production (Khôi phục đồng bộ mượt mà qua F5 & tắt/mở trình duyệt)
1. Mở dự án **Chinese Beginner** trên [Vercel Dashboard](https://vercel.com/).
2. Vào **Settings → Environment Variables**.
3. Thêm các biến sau cho **Production**:
   - `VITE_GOOGLE_CLIENT_ID`: Web Client ID từ Google Cloud (`*.apps.googleusercontent.com`)
   - `GOOGLE_CLIENT_ID`: trùng giá trị Web Client ID *(server-only)*
   - `GOOGLE_CLIENT_SECRET`: OAuth Client Secret từ Google Cloud *(server-only — KHÔNG dùng tiền tố `VITE_`)*
   - `AUTH_COOKIE_SECRET`: chuỗi bí mật ngẫu nhiên ≥ 32 ký tự để mã hóa cookie `HttpOnly` *(server-only)*
4. Nhấn **Save** và **Redeploy**.

---

## 4. Xử lý sự cố thường gặp (Troubleshooting)

| Triệu chứng / Mã lỗi | Nguyên nhân | Cách khắc phục |
| --- | --- | --- |
| Nút `Đăng nhập với Google` báo chưa cấu hình | Thiếu `VITE_GOOGLE_CLIENT_ID` hoặc chưa redeploy Vercel sau khi thêm biến | Kiểm tra biến môi trường trong Vercel và chạy lại Deploy. |
| Cảnh báo phát hiện chuỗi giống Client Secret | Dán nhầm giá trị `GOCSPX-...` vào `VITE_GOOGLE_CLIENT_ID` | Thay `VITE_GOOGLE_CLIENT_ID` bằng Web Client ID (`.apps.googleusercontent.com`); đặt Client Secret vào `GOOGLE_CLIENT_SECRET` (server-only) và xoay (rotate) secret nếu đã lỡ lộ ra frontend. |
| Lỗi `origin_mismatch` / `redirect_uri_mismatch` / `invalid_client` | Tên miền hiện tại chưa có trong **Authorized JavaScript origins** | Thêm đúng origin (ví dụ `http://localhost:3000` hoặc `https://chinese-beginner.vercel.app`, không có dấu `/` cuối) và chờ Google cập nhật (~5 phút). |
| Lỗi `Error 403: access_denied` khi tài khoản lạ đăng nhập | OAuth Consent Screen đang ở trạng thái **Testing** | Thêm email đó vào mục **Test users** trên Google Auth Platform hoặc đưa ứng dụng lên **Production**. |
| Trình duyệt chặn cửa sổ đăng nhập (`popup_failed_to_open`) | Trình chặn popup hoặc trình duyệt nhúng (In-App Browser như Zalo/Facebook) | Cho phép cửa sổ bật lên cho trang web, hoặc mở ứng dụng bằng Chrome/Safari chính thức. |
| Sau khi F5 hiện `Cần kết nối lại Google Drive` | Chưa cấu hình `GOOGLE_CLIENT_SECRET` & `AUTH_COOKIE_SECRET` trên Vercel (chế độ frontend-only GIS), hoặc quyền Drive đã bị thu hồi từ tài khoản Google | Bấm **Kết nối lại Google Drive** (1 chạm, không ép `prompt=consent`), hoặc cấu hình đủ 2 biến server-only trên Vercel để tự khôi phục không cần popup. |
