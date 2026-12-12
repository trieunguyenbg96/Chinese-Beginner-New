# Chinese Beginner — Hướng dẫn Cấu hình Google Auth & Drive Sync (`v1.1.0-beta`)

Tài liệu này hướng dẫn chi tiết cách cấu hình Google Cloud Project **`chinese-beginner-auth`** và **Vercel** để kích hoạt tính năng Đăng nhập Google (GIS) và Đồng bộ Google Drive (`appDataFolder`) cho **Chinese Beginner**.

---

## 1. Biến môi trường yêu cầu

Chỉ duy nhất **1 biến môi trường công khai** cần cho Google Authentication & Google Drive Sync:

| Biến môi trường | Phạm vi | Bắt buộc? | Mô tả |
| --- | --- | --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | Frontend (Vite public env) | Tùy chọn | OAuth 2.0 Web Application Client ID dạng `<số-dự-án>-<chuỗi>.apps.googleusercontent.com`. Khi để trống, ứng dụng chạy Chế độ Khách hoàn chỉnh không lỗi. |

> **Cảnh báo bảo mật tuyệt đối:**
> - **KHÔNG BAO GIỜ** đặt OAuth Client Secret (`GOCSPX-...`), refresh token hoặc khóa bí mật vào `VITE_*`, `.env.example`, mã nguồn frontend hoặc `localStorage`.
> - Ứng dụng chỉ sử dụng Google Identity Services (GIS) client-side OAuth2 Token Client, không yêu cầu Client Secret ở trình duyệt.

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
  - Không bắt buộc cho luồng GIS popup Token Client hiện tại (có thể để trống).

---

## 3. Thiết lập trên Local & Vercel

### Môi trường Local (`.env.local`, đã nằm trong `.gitignore`)
```env
VITE_GOOGLE_CLIENT_ID="123456789012-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com"
```

### Môi trường Vercel Production
1. Mở dự án **Chinese Beginner** trên [Vercel Dashboard](https://vercel.com/).
2. Vào **Settings → Environment Variables**.
3. Thêm biến:
   - **Key:** `VITE_GOOGLE_CLIENT_ID`
   - **Value:** Web Client ID từ Google Cloud (`*.apps.googleusercontent.com`)
   - **Environments:** Production (và Preview nếu origin preview đã được khai báo trong Authorized JavaScript origins).
4. Nhấn **Save** và **Redeploy** (bắt buộc redeploy vì Vite nhúng biến `VITE_*` tại thời điểm build).

---

## 4. Xử lý sự cố thường gặp (Troubleshooting)

| Triệu chứng / Mã lỗi | Nguyên nhân | Cách khắc phục |
| --- | --- | --- |
| Nút `Đăng nhập với Google` báo chưa cấu hình | Thiếu `VITE_GOOGLE_CLIENT_ID` hoặc chưa redeploy Vercel sau khi thêm biến | Kiểm tra biến môi trường trong Vercel và chạy lại Deploy. |
| Cảnh báo phát hiện chuỗi giống Client Secret | Dán nhầm giá trị `GOCSPX-...` thay vì Client ID | Thay bằng Web Client ID kết thúc bằng `.apps.googleusercontent.com` và xoay (rotate) Client Secret nếu đã lỡ lộ. |
| Lỗi `origin_mismatch` / `redirect_uri_mismatch` / `invalid_client` | Tên miền hiện tại chưa có trong **Authorized JavaScript origins** | Thêm đúng origin (ví dụ `http://localhost:3000` hoặc `https://chinese-beginner.vercel.app`, không có dấu `/` cuối) và chờ Google cập nhật (~5 phút). |
| Lỗi `Error 403: access_denied` khi tài khoản lạ đăng nhập | OAuth Consent Screen đang ở trạng thái **Testing** | Thêm email đó vào mục **Test users** trên Google Auth Platform hoặc hoàn tất quy trình đưa ứng dụng lên **Production**. |
| Trình duyệt chặn cửa sổ đăng nhập (`popup_failed_to_open`) | Trình chặn popup hoặc trình duyệt nhúng (In-App Browser như Zalo/Facebook) | Cho phép cửa sổ bật lên cho trang web, hoặc mở ứng dụng bằng Chrome/Safari chính thức. |
| Trạng thái hiển thị `Cần cấp lại quyền Google Drive` sau khi F5 | Thiết kế bảo mật giữ token trong bộ nhớ RAM (không lưu vào `localStorage`) | Bấm **Cấp lại quyền Google Drive** để làm mới token một chạm cho phiên hiện tại. |
