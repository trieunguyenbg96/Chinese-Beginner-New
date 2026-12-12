# Chinese Beginner — Kiến trúc Đồng bộ Đám mây (Cloud Sync Architecture)

Tài liệu mô tả kiến trúc kỹ thuật của `CloudSyncService` (`src/services/cloudSyncService.ts`), bộ hợp nhất tiến độ (`src/utils/progressSyncMerge.ts`) và cơ chế cô lập tài khoản (`src/services/accountStorageService.ts`) trong **Chinese Beginner v1.1.0-beta**.

---

## 1. Lưu trữ trên Google Drive API v3 (`appDataFolder`)

- **Phạm vi truy cập duy nhất:** `https://www.googleapis.com/auth/drive.appdata`
- **Không gian lưu trữ:** Thư mục ẩn riêng của ứng dụng (`spaces=appDataFolder`). Ứng dụng không nhìn thấy và không thể đọc/sửa bất kỳ tệp cá nhân nào trong `My Drive`.
- **Tệp đồng bộ duy nhất:** `chinese-beginner-progress.json`
- **Thao tác API chính:**
  1. **Tìm tệp:** `GET /drive/v3/files?spaces=appDataFolder&q=name='chinese-beginner-progress.json' and trashed=false&fields=files(id,name,modifiedTime,size,version)&orderBy=modifiedTime desc`
  2. **Tải nội dung & kiểm duyệt:** `GET /drive/v3/files/{fileId}?alt=media` → chạy `validateCloudProgressDocument()` nghiêm ngặt trước khi dùng.
  3. **Tạo mới (chỉ lần đầu tiên):** `POST /upload/drive/v3/files?uploadType=multipart` với `parents: ["appDataFolder"]`.
  4. **Cập nhật tại chỗ (mọi lần đồng bộ sau):** `PATCH /upload/drive/v3/files/{fileId}?uploadType=multipart` — tuyệt đối không tạo tệp mới cho mỗi lần đồng bộ.
  5. **Xử lý tệp trùng lặp an toàn:** Nếu phát hiện nhiều tệp `chinese-beginner-progress.json` (do tạo đồng thời từ 2 thiết bị ở lần đồng bộ đầu tiên), `resolveCanonicalRemoteFile()` tải và hợp nhất tất cả các bản hợp lệ bằng `mergeProgressDocuments()`, ghi bản gộp chuẩn vào tệp chính rồi mới xóa các tệp thừa.
  6. **Xóa dữ liệu đám mây:** `DELETE /drive/v3/files/{fileId}` — chỉ chạy sau khi người dùng xác nhận rõ ràng trong Cài đặt; giữ nguyên dữ liệu cục bộ trên máy.

---

## 2. Cấu trúc dữ liệu đám mây (`schemaVersion: 3`)

Mọi tệp `chinese-beginner-progress.json` tuân thủ schema phiên bản `CloudProgressDocument`:

```json
{
  "schemaVersion": 3,
  "accountId": "<google-sub>",
  "revision": 4,
  "updatedAt": "2026-12-12T10:00:00.000Z",
  "deviceId": "dev_...",
  "completedLessons": ["pinyin-01", "hsk1-01"],
  "lastVisitedLessonId": "hsk1-01",
  "vocabularyProgress": { "hsk1-v001": { "learned": true, "mastered": false, "reviewCount": 3, "lastReviewedAt": "2026-12-12" } },
  "masteredVocabulary": [],
  "favoriteVocabulary": {
    "ids": ["hsk1-v001"],
    "updatedAt": { "hsk1-v001": "2026-12-12T09:00:00.000Z" },
    "removedAt": { "hsk1-v002": "2026-12-12T09:30:00.000Z" }
  },
  "srsProgress": { "hsk1-v001": { "itemId": "hsk1-v001", "itemType": "vocab", "repetitions": 2, "intervalDays": 6, "easeFactor": 2.5, "dueDateIso": "2026-12-18", "lastRating": "good", "lapses": 0, "revision": 3, "historyCount": 2, "updatedAt": "2026-12-12T09:10:00.000Z" } },
  "pinyinProgress": ["pinyin_tone_drill_1"],
  "sentenceProgress": ["sentence_ex_01"],
  "conversationProgress": ["dialogue_01"],
  "assessmentHistory": {},
  "xpEvents": { "lesson:pinyin-01": { "id": "lesson:pinyin-01", "xp": 30, "dateIso": "2026-12-12" } },
  "studyActivityDates": ["2026-12-12"],
  "dailyGoal": 50,
  "userPreferences": {
    "theme": "light",
    "hanziSize": "large",
    "audioSpeed": "normal",
    "showPinyinDefault": true,
    "showTranslationDefault": true,
    "showPronunciationIcons": true,
    "autoplayNewVocab": false,
    "updatedAt": "2026-12-12T09:00:00.000Z"
  }
}
```

> **Dữ liệu bị loại trừ khỏi bản đồng bộ đám mây:** OAuth access token, `preferredVoiceURI` (phụ thuộc hệ điều hành), `browserManagedTtsConfirmed`, `serverTtsEndpoint` và mọi khóa `localStorage` không liên quan.

---

## 3. Quy tắc hợp nhất xung đột đa thiết bị (`mergeProgressDocuments`)

| Thành phần dữ liệu | Quy tắc hợp nhất | Đảm bảo |
| --- | --- | --- |
| `completedLessons`, `pinyinProgress`, `sentenceProgress`, `conversationProgress` | Hợp tập ổn định (stable union) | Không bao giờ mất bài học đã hoàn thành trên bất kỳ thiết bị nào. |
| `xpEvents` → `totalXp` & `xpByDate` | Khử trùng lặp theo `event.id`, lấy `max(xp)` và ngày sớm nhất nếu trùng ID; tính lại `totalXp` và `xpByDate` từ danh sách sự kiện chuẩn hóa | **Không bao giờ cộng dồn lặp XP** khi đồng bộ nhiều lần. |
| `studyActivityDates` & Streak | Hợp tập ngày học thực tế từ `xpEvents`, ngày hoàn thành bài kiểm tra và `studyActivityDates`; Streak được tính trực tiếp từ `xpByDate` | Chuỗi ngày học (Streak) phản ánh đúng ngày học thật. |
| `favoriteVocabulary` | So sánh dấu thời gian `updatedAt[id]` vs `removedAt[id]` (tombstone) giữa local và remote | Xóa từ yêu thích có chủ đích trên thiết bị A **không bị bật lại** khi gộp với thiết bị B. |
| `srsProgress` (per-item) | So sánh theo từng `itemId`: ưu tiên `revision` cao hơn → `historyCount` cao hơn → `updatedAt` mới hơn → tổng `repetitions + lapses` cao hơn. Nếu 2 thiết bị sửa đồng thời cùng một `revision` với kết quả khác nhau, bật cờ `hadConflict = true` và tự động lưu `LocalRecoverySnapshot` (`conflict_snapshot`) trước khi ghi | Bảo toàn lịch ôn tập SRS chính xác và luôn có bản khôi phục cục bộ nếu có xung đột đồng thời. |
| `assessmentHistory` | Giữ bản có điểm số tốt hơn (`score`) hoặc hoàn thành mới hơn (`completedAtIso`) | Không mất kết quả thi đạt. |
| `userPreferences` & `dailyGoal` | Chọn bản có `userPreferences.updatedAt` mới hơn; giữ nguyên cài đặt TTS cục bộ của từng máy | Giữ đồng nhất theme/mục tiêu XP mà không làm hỏng giọng đọc trên thiết bị khác. |

---

## 4. Kiến trúc Local-First, Kiểm soát đồng thời & Giới hạn trung thực

1. **Local-First & Debouncing:**
   - Mọi thay đổi (hoàn thành bài học, ôn tập SRS, làm đề kiểm tra, bật/tắt yêu thích, đổi cài đặt) ghi tức thì vào `localStorage` của namespace đang hoạt động.
   - Đánh dấu bền vững `AccountSyncMeta.dirty = true`, trì hoãn gửi lên Drive khoảng **2.5 giây** (debounce) để gom nhiều thao tác liên tiếp và tránh vượt hạn mức API.
   - Tự động kiểm tra đồng bộ khi: vừa cấp quyền Drive, quay lại tab trình duyệt (`visibilitychange`), có mạng trở lại (`online`), hoặc bấm **Đồng bộ ngay**.
   - Khóa `inFlightByAccount` (single-flight) ngăn chạy chồng chéo nhiều phiên đồng bộ cùng lúc.
2. **Kiểm tra phiên bản cũ từ xa (Optimistic Stale Check & Retry-Merge):**
   - Trước mỗi lệnh `PATCH`, `CloudSyncService` kiểm tra lại `modifiedTime` của tệp trên Drive. Nếu thiết bị khác vừa cập nhật trong lúc đang chuẩn bị ghi, dịch vụ tải lại bản mới, hợp nhất lần nữa và thử lại tối đa 2 lần.
   - **Giới hạn trung thực:** Google Drive API v3 không cung cấp khóa giao dịch ACID hay `If-Match` ETag bắt buộc trên nội dung multipart upload trong mọi kịch bản trình duyệt. Do đó, kiến trúc này là **đồng bộ tối ưu có gộp xung đột (optimistic merge-retry)**, không tuyên bố là đồng bộ nguyên tử tuyệt đối (ACID).
3. **Cô lập tài khoản & Vòng đời Token:**
   - Khách: `chinese_beginner_progress_v1`
   - Tài khoản Google: `chinese_beginner_acct_<sanitized_sub>_progress_v2`
   - Metadata đồng bộ: `chinese_beginner_acct_<sanitized_sub>_sync_meta_v1`
   - Bản sao lưu khôi phục cục bộ: `chinese_beginner_acct_<sanitized_sub>_recovery_backups_v1` (tối đa 5 bản)
   - Access token Google Drive chỉ tồn tại trong biến JS trong RAM (`inMemoryDriveToken`), tự hủy khi hết hạn (cùng biên an toàn 30 giây), khi nhận `401/403`, khi ngắt kết nối hoặc khi đăng xuất.

---

## 5. Khôi phục phiên và đồng bộ qua F5 / tải lại trình duyệt (Persistence Hotfix)

Ứng dụng tách bạch nghiêm ngặt 5 trạng thái độc lập:
1. **Phiên xác thực Google (`sessionTrust`)**: `verified_server` | `verified_client` | `cached_unverified` | `none`. Hồ sơ hiển thị trong `sessionStorage` tuyệt đối không được coi là bằng chứng xác thực.
2. **Danh tính tài khoản (`account.sub`)**: khóa cô lập dữ liệu duy nhất.
3. **Tùy chọn đồng bộ đã lưu (`AccountSyncMeta.driveEnabled`)**: lưu tức thì vào `localStorage` ngay khi người dùng đồng ý cấp quyền Google Drive.
4. **Tính hợp lệ của Access Token Google Drive**: chỉ lưu trong RAM trình duyệt.
5. **Trạng thái đồng bộ thực tế (`CloudSyncStatusCode`)**: 9 trạng thái chính xác bằng tiếng Việt; chỉ hiển thị `Đã đồng bộ` sau khi thao tác Google Drive API thành công thật sự.

### Hai chế độ vận hành trung thực:
- **Chế độ `server_session` (Vercel Serverless `/api/auth/{session,exchange,refresh,logout}`):** Khi cấu hình `GOOGLE_CLIENT_SECRET` và `AUTH_COOKIE_SECRET` (server-only), ứng dụng dùng luồng GIS Authorization Code (`ux_mode: 'popup'`, `redirect_uri: 'postmessage'`) để niêm phong `refresh_token` trong cookie `HttpOnly; Secure; SameSite=Lax` mã hóa AES-256-GCM. Khi bấm `F5` hoặc mở lại trình duyệt, `GET /api/auth/session` khôi phục phiên đã xác thực và cấp lại access token ngắn hạn vào RAM **không cần mở lại popup OAuth**, sau đó tải tệp trên Drive trước khi đối chiếu và đồng bộ.
- **Chế độ `client_gis_only` (Frontend-only GIS khi chưa đặt biến server-only):** Không giả lập đồng bộ và không lưu token vào `localStorage`. Sau khi `F5`, tùy chọn `driveEnabled = true` vẫn được giữ nguyên, ứng dụng chuyển trung thực sang trạng thái **`Cần kết nối lại Google Drive`** kèm nút **`Kết nối lại Google Drive`** (không ép `prompt=consent`, không quay về `"Bật đồng bộ"`).

