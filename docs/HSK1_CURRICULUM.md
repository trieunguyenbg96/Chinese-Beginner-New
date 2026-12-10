# Đề cương Giáo trình HSK 1 Hoàn chỉnh (Chuẩn HSK 2.0)

Tài liệu này mô tả cấu trúc chi tiết 15 bài học HSK 1 và cách đối chiếu **150 từ vựng HSK 1 chính thức** (theo danh sách HSK 2.0 — Hanban 2012) cùng **3 từ bổ trợ giao tiếp** trong ứng dụng **Chinese Beginner**.

---

## 1. Đối chiếu danh sách từ vựng HSK 1 (150 chính thức + 3 bổ trợ)

- **150 từ HSK 1 chính thức (`isOfficialHsk1: true`):** Khớp 1-1 với danh sách chuẩn 150 từ HSK 2.0 cấp 1 (bao gồm đầy đủ các từ đơn và từ ghép chuẩn như `打电话`, `不客气`, `没关系`, `对不起`, `一点儿`, `什么时候`, `怎么样`, `出租车`, `火车站`, `飞机场`, `电脑`, `电视`, `电影`, v.v.). Tiến độ hoàn thành từ vựng HSK 1 trên Trang chủ và mục Từ vựng luôn tính nghiêm ngặt trên mẫu số **150**.
- **3 từ bổ trợ giao tiếp được bảo lưu từ giai đoạn khởi đầu (`isOfficialHsk1: false`):**
  1. `voc-hsk1-01` — **你好** (*nǐ hǎo*, đọc biến điệu *ní hǎo*): Xin chào (danh sách chuẩn Hanban tách riêng `你` và `好`, nhưng `你好` là cụm chào hỏi thiết yếu ngay Bài 1 nên được giữ nguyên ID di sản và gắn nhãn *Từ bổ trợ*).
  2. `voc-hsk1-26` — **电话** (*diànhuà*): Điện thoại (danh sách chuẩn HSK 1 ghi cụm `打电话` — gọi điện thoại; `电话` được bảo lưu làm từ bổ trợ minh họa cấu tạo từ `电 + 话`).
  3. `voc-hsk1-30` — **每天** (*měitiān*): Mỗi ngày (từ HSK 2 quen thuộc xuất hiện trong bài tập ghép câu khởi đầu; được bảo lưu không làm mất dữ liệu cũ và gắn nhãn *Từ bổ trợ*).

---

## 2. Cấu trúc 15 Bài học HSK 1 (`lesson-hsk1-1` → `lesson-hsk1-15`)

| Bài | ID | Chủ đề chính | Từ vựng (Chính thức + Bổ trợ) | Trọng tâm ngữ pháp & giao tiếp |
| :---: | :--- | :--- | :---: | :--- |
| **1** | `lesson-hsk1-1` | Chào hỏi, Cảm ơn & Câu với 是 | 11 + 1 (`你好`) | Biến điệu `你好`, câu khẳng định/phủ định `是 / 不是`, câu hỏi `吗`, đối đáp `谢谢 / 不客气`, `对不起 / 没关系`. |
| **2** | `lesson-hsk1-2` | Tự giới thiệu, Tên tuổi & Quốc tịch | 15 | Động từ `叫`, từ để hỏi `什么 / 哪 / 谁`, cấu trúc `我是…人`, giới thiệu quen biết `很高兴认识你`. |
| **3** | `lesson-hsk1-3` | Gia đình, Bạn bè & Sở hữu 的 / 有 | 12 | Trợ từ sở hữu `的`, khẳng định/phủ định `有 / 没有` (không dùng `不有`), phó từ `都` và liên từ `和`. |
| **4** | `lesson-hsk1-4` | Số đếm 1–10, Tuổi tác & Lượng từ | 17 | Số đếm `一` → `十`, cấu trúc `Số + Lượng từ (个/本/块/岁) + Danh từ`, hỏi số lượng nhỏ `几` và số lượng chung `多少`. |
| **5** | `lesson-hsk1-5` | Thời gian, Thứ ngày tháng & Giờ giấc | 14 + 1 (`每天`) | Trật tự thời gian lớn → nhỏ (`年 → 月 → 日/号 → 星期 → 上午/中午/下午 → 点/分钟`), vị trí trạng ngữ thời gian trong câu. |
| **6** | `lesson-hsk1-6` | Ăn uống, Trái cây & Đặt món | 12 | Động từ `吃 / 喝 / 想`, cách dùng `一点儿`, hỏi và gọi món lịch sự với `请`. |
| **7** | `lesson-hsk1-7` | Mua sắm, Giá tiền & Chỉ định 这 / 那 | 7 + 1 (`电话`) | Đại từ chỉ định `这 / 那`, hỏi giá `多少钱`, đơn vị tiền tệ `块`, cấu trúc `买东西`, cụm `打电话`. |
| **8** | `lesson-hsk1-8` | Phương vị, Địa điểm & Câu với 在 | 11 | Động từ/giới từ `在`, phương vị từ `上 / 下 / 前面 / 后面 / 里`, câu `Chủ ngữ + 在 + Địa điểm + Động từ`. |
| **9** | `lesson-hsk1-9` | Di chuyển, Phương tiện & Đi lại | 12 | Động từ `去 / 来 / 回`, phương tiện với `坐` (tàu, xe, máy bay) vs `开` (lái xe), cấu trúc `怎么 + Động từ`. |
| **10** | `lesson-hsk1-10` | Thời tiết, Cảm xúc & Tính từ với 很 | 10 | Câu vị ngữ tính từ bắt buộc có phó từ mức độ (`很 / 太…了`), hỏi tình trạng `怎么样`, cấu trúc `下雨`. |
| **11** | `lesson-hsk1-11` | Học tập, Ngôn ngữ & Khả năng 会 / 能 | 8 | Phân biệt `会` (kỹ năng qua học tập) và `能` (khả năng/điều kiện/xin phép), động từ học tập `读 / 写 / 听 / 说`. |
| **12** | `lesson-hsk1-12` | Sinh hoạt hằng ngày, Giải trí & 正在 | 8 | Diễn tả hành động đang diễn ra (`在 / 呢`), hoạt động `看书 / 看电视 / 看电影 / 睡觉 / 打电话`. |
| **13** | `lesson-hsk1-13` | Công việc, Sức khỏe & Lời mời lịch sự | 6 | Nghề nghiệp & nơi làm việc (`医院 / 医生 / 工作`), thăm hỏi sức khỏe và cấu trúc mời `请 + Động từ`. |
| **14** | `lesson-hsk1-14` | Quá khứ gần với 了, Nhấn mạnh 是…的 & Nối ý | 7 | Trợ từ động thái/ngữ khí `了`, nhấn mạnh thời gian/phương thức `是…的`, kết cấu `没 + Động từ`, `喂`, `些`. |
| **15** | `lesson-hsk1-15` | Tổng ôn HSK 1 & Chuẩn bị Kiểm tra | Tổng hợp 12 từ tiêu biểu | Hệ thống hóa toàn bộ trật tự câu HSK 1 (`Chủ ngữ + Thời gian + Địa điểm + Động từ + Tân ngữ`) và chuẩn bị cho 3 bộ đề thực hành. |

**Tổng cộng:** 150 từ chính thức + 3 từ bổ trợ = **153 từ** (0 từ mồ côi, 100% phủ sóng qua Bài 1–14).

---

## 3. Liên kết các học phần thực hành

- **Luyện ghép câu (`SentenceBuilderView`):** 105 bài tập phân bổ đều theo 15 bài học, rèn phản xạ trật tự câu chuẩn HSK 1.
- **Hội thoại thực tế (`ConversationsView`):** 20 tình huống đời sống (chào hỏi, giới thiệu, gia đình, quán ăn, mua sắm, hỏi đường, đặt taxi, bệnh viện, thời tiết, hẹn bạn bè, v.v.).
- **Ôn tập 6 chế độ (`ReviewView`):** Thẻ nhớ SRS 2 chiều, Ghép nghĩa 2 chiều, Nhận diện Pinyin, Luyện thanh điệu, Nghe hiểu (17 bài), và Xếp câu nhanh.
- **Kiểm tra thực hành (`AssessmentsView`):** 3 bộ đề nguyên bản (Đề 01: Bài 1–5; Đề 02: Bài 6–10; Đề 03: Tổng hợp toàn bộ HSK 1), mỗi đề 18 câu chia đều 6 kỹ năng.
