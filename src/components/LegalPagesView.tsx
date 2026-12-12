import React from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  AlertTriangle,
  Database,
  Globe,
  Trash2,
  Lock,
  BookOpen,
  Settings,
} from 'lucide-react';
import { NavigationTab } from '../types/curriculum';

interface LegalPageProps {
  onNavigate: (tab: NavigationTab) => void;
  onNavigateLegal: (page: 'privacy' | 'terms') => void;
}

const LAST_UPDATED_LABEL = 'Cập nhật cho phiên bản v1.1.0-beta (Phase 03 — Đăng nhập Google & Đồng bộ Google Drive tùy chọn)';

export const PrivacyPolicyView: React.FC<LegalPageProps> = ({
  onNavigate,
  onNavigateLegal,
}) => {
  return (
    <article className="space-y-6 max-w-4xl">
      {/* Top Navigation & Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Quay lại ứng dụng</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateLegal('terms')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#059669] dark:text-emerald-400 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-950 rounded-xl transition-colors"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Xem Điều khoản sử dụng (/terms)</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#059669] dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>CHÍNH SÁCH QUYỀN RIÊNG TƯ · /privacy</span>
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
            Chính sách Quyền riêng tư — Chinese Beginner
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
            Trạng thái tài liệu: {LAST_UPDATED_LABEL}
          </p>
        </div>
      </div>

      {/* Owner Review Notice */}
      <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
        <AlertTriangle
          className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <div className="font-bold">
            Lưu ý rà soát pháp lý trước khi phát hành công khai
          </div>
          <p className="leading-relaxed">
            Nội dung trang này phản ánh chính xác hành vi kỹ thuật hiện tại của
            ứng dụng <strong>Chinese Beginner</strong> ở phiên bản{' '}
            <strong>v1.1.0-beta</strong>. Chủ dự án cần rà soát nội dung và thay
            thế các mục giữ chỗ (email hỗ trợ và thông tin liên hệ chính thức)
            trước khi gửi xác minh Google OAuth hoặc phát hành rộng rãi.
          </p>
        </div>
      </div>

      {/* 1. Scope & Current Auth Status */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
          <Lock className="w-5 h-5 text-[#059669]" aria-hidden="true" />
          <span>1. Phạm vi áp dụng &amp; Tùy chọn Chế độ Khách / Tài khoản Google</span>
        </h2>
        <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          <strong>Chinese Beginner</strong> là ứng dụng web miễn phí hỗ trợ người
          Việt mới bắt đầu học tiếng Trung giản thể và Hanyu Pinyin (Level 0,
          HSK 1 và lộ trình mở rộng HSK 2–3).
        </p>
        <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 text-xs sm:text-sm space-y-2 text-stone-700 dark:text-slate-300">
          <div className="font-bold text-stone-900 dark:text-slate-100">
            Nguyên tắc sử dụng tài khoản ở phiên bản v1.1.0-beta:
          </div>
          <ul className="list-disc pl-5 space-y-1 leading-relaxed">
            <li>
              <strong>Chế độ Khách (Guest Mode) luôn là mặc định:</strong> Bạn
              có thể học toàn bộ nội dung Pinyin và HSK 1 hoàn toàn miễn phí mà
              không cần tạo tài khoản hay đăng nhập.
            </li>
            <li>
              <strong>Đăng nhập với Google (Tùy chọn):</strong> Sử dụng Google
              Identity Services chỉ với phạm vi định danh tối thiểu (
              <code>openid</code>, <code>email</code>, <code>profile</code>) để
              hiển thị tên, email, ảnh đại diện và tách biệt không gian lưu trữ
              cục bộ theo mã tài khoản (<code>sub</code>).
            </li>
            <li>
              <strong>Đồng bộ Google Drive (Tùy chọn, cấp quyền tăng dần):</strong>{' '}
              Chỉ kích hoạt sau khi bạn chủ động chọn <em>Cho phép đồng bộ</em>{' '}
              với phạm vi tối thiểu{' '}
              <code>https://www.googleapis.com/auth/drive.appdata</code>. Ứng
              dụng chỉ đọc/ghi duy nhất tệp{' '}
              <code>chinese-beginner-progress.json</code> trong thư mục ẩn riêng
              của ứng dụng và <strong>không bao giờ</strong> truy cập ảnh, tài
              liệu hay các tệp Google Drive cá nhân khác của bạn.
            </li>
          </ul>
        </div>
      </section>

      {/* 2. Local Data Storage */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
          <Database className="w-5 h-5 text-[#059669]" aria-hidden="true" />
          <span>2. Dữ liệu học tập được lưu cục bộ trên trình duyệt (LocalStorage)</span>
        </h2>
        <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          Để lưu tiến độ học tập giữa các lần mở trình duyệt mà không cần tài
          khoản, ứng dụng lưu trực tiếp các dữ liệu sau trong bộ nhớ cục bộ của
          trình duyệt (<code>localStorage</code>, khóa{' '}
          <code>chinese_beginner_progress_v1</code> và bản sao lưu chuyển đổi
          phiên bản <code>chinese_beginner_progress_v1_backup</code> nếu nâng cấp
          từ schema v1 lên v2):
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          <li>
            <strong>Tiến độ bài học &amp; hoạt động:</strong> Danh sách mã bài
            học và hoạt động đã hoàn thành, bài học gần nhất đang mở.
          </li>
          <li>
            <strong>Điểm kinh nghiệm (XP) &amp; Chuỗi ngày học (Streak):</strong>{' '}
            Tổng điểm XP và điểm XP theo từng ngày theo lịch thiết bị để tính
            chuỗi học liên tục.
          </li>
          <li>
            <strong>Từ vựng yêu thích:</strong> Danh sách mã từ vựng HSK 1 bạn đã
            đánh dấu lưu.
          </li>
          <li>
            <strong>Lịch ôn tập ngắt quãng (SRS):</strong> Trạng thái ôn tập,
            khoảng thời gian nhắc lại, hệ số ghi nhớ và ngày đến hạn của từng thẻ
            từ/bài tập.
          </li>
          <li>
            <strong>Kết quả tự kiểm tra HSK 1:</strong> Điểm số và trạng thái đạt
            của các bài thực hành HSK 1.
          </li>
          <li>
            <strong>Tùy chọn cá nhân hóa:</strong> Giao diện Sáng/Tối, mục tiêu
            XP/ngày, cỡ chữ Hán, tốc độ phát âm, giọng đọc tiếng Trung đã chọn,
            cờ xác nhận chế độ TTS trình duyệt, tùy chọn hiện Pinyin/dịch nghĩa
            và địa chỉ nguồn TTS máy chủ tùy chọn (chỉ có nếu bạn tự nhập).
          </li>
        </ul>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-400">
          Dữ liệu Khách nằm tại khóa <code>chinese_beginner_progress_v1</code>;
          khi đăng nhập Google, dữ liệu được tách riêng theo khóa{' '}
          <code>chinese_beginner_acct_&lt;sub&gt;_progress_v2</code>. Token truy
          cập Google Drive chỉ tồn tại trong bộ nhớ RAM của thẻ trình duyệt và
          không bao giờ được lưu vào <code>localStorage</code>.
        </p>
      </section>

      {/* 3. Actual Third-Party Services */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
          <Globe className="w-5 h-5 text-[#059669]" aria-hidden="true" />
          <span>3. Các dịch vụ bên thứ ba &amp; Kết nối mạng đang thực sự sử dụng</span>
        </h2>
        <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          Mặc dù tiến độ học tập được lưu cục bộ, việc tải và vận hành ứng dụng
          trên trình duyệt hiện có tương tác với các dịch vụ kỹ thuật sau:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          <li>
            <strong>Hạ tầng lưu trữ web (Vercel):</strong> Ứng dụng tĩnh được phân
            phối qua nền tảng lưu trữ web (Vercel). Nhà cung cấp hạ tầng có thể
            xử lý dữ liệu kết nối HTTP tiêu chuẩn (như địa chỉ IP, thời điểm yêu
            cầu, trình duyệt) nhằm đảm bảo vận hành và bảo mật hệ thống.
          </li>
          <li>
            <strong>Google Fonts:</strong> Trang web tải phông chữ{' '}
            <code>Plus Jakarta Sans</code>, <code>Noto Sans SC</code> và{' '}
            <code>IBM Plex Mono</code> từ <code>fonts.googleapis.com</code> và{' '}
            <code>fonts.gstatic.com</code> để hiển thị rõ nét tiếng Việt và chữ
            Hán giản thể.
          </li>
          <li>
            <strong>Web Speech API (Phát âm của trình duyệt / hệ điều hành):</strong>{' '}
            Tính năng nghe phát âm gửi văn bản chữ Hán đến bộ tổng hợp giọng nói
            (<code>window.speechSynthesis</code>) do trình duyệt hoặc hệ điều hành
            cung cấp (ví dụ Google Speech Recognition &amp; Synthesis trên Android,
            giọng hệ thống trên Windows/macOS/iOS). Tùy thiết lập thiết bị, một số
            giọng đọc trực tuyến có thể được xử lý qua máy chủ của nhà cung cấp
            trình duyệt/hệ điều hành.
          </li>
          <li>
            <strong>Nguồn TTS máy chủ tùy chọn (mặc định tắt):</strong> Trong mục
            Cài đặt, người dùng nâng cao có thể tự nhập URL máy chủ TTS riêng.
            Khi để trống (mặc định), ứng dụng không gửi yêu cầu TTS ra máy chủ
            ngoài. Khi người dùng tự cấu hình, ứng dụng chỉ gửi đoạn chữ Hán và
            tốc độ phát đến địa chỉ do người dùng chỉ định.
          </li>
          <li>
            <strong>Liên kết biểu mẫu phản hồi ngoài (tùy chọn):</strong> Nếu bản
            triển khai cấu hình biến <code>VITE_FEEDBACK_URL</code>, liên kết chỉ
            mở sang trang ngoài khi bạn chủ động nhấp vào nút gửi phản hồi trong
            Cài đặt.
          </li>
        </ul>
      </section>

      {/* 4. Google Identity Services & Google Drive appDataFolder */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
          4. Xử lý dữ liệu khi bạn chủ động Đăng nhập Google &amp; Bật đồng bộ Drive
        </h2>
        <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          Chỉ khi bạn tự bấm đăng nhập Google và/hoặc bật đồng bộ Google Drive,
          trình duyệt của bạn sẽ kết nối trực tiếp tới các dịch vụ chính thức của
          Google (ứng dụng không vận hành máy chủ trung gian lưu mật khẩu hay dữ
          liệu học tập của bạn):
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          <li>
            <strong>Đăng nhập bằng Google (<code>openid</code>, <code>email</code>, <code>profile</code>):</strong>{' '}
            Nhận mã định danh tài khoản ổn định (<code>sub</code>), tên hiển thị,
            địa chỉ email và ảnh đại diện từ Google Identity Services để phân
            tách không gian học tập.
          </li>
          <li>
            <strong>Đồng bộ tiến độ qua Google Drive (<code>drive.appdata</code>):</strong>{' '}
            Chỉ lưu tệp JSON có phiên bản <code>chinese-beginner-progress.json</code>{' '}
            chứa bài học đã hoàn thành, từ vựng, SRS, lịch sử bài kiểm tra, sự
            kiện XP, ngày học và tùy chọn hiển thị chung. Ứng dụng không đồng bộ
            token xác thực, mật khẩu hoặc cấu hình TTS riêng của thiết bị.
          </li>
          <li>
            <strong>Cam kết giới hạn quyền (Google API Services User Data Policy):</strong>{' '}
            Ứng dụng không bao giờ yêu cầu quyền đọc toàn bộ Google Drive, Gmail,
            Danh bạ hay Lịch, và không bán hay chia sẻ dữ liệu người dùng cho bên
            thứ ba.
          </li>
        </ul>
      </section>

      {/* 5. User Controls & Data Deletion */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
          <Trash2 className="w-5 h-5 text-[#059669]" aria-hidden="true" />
          <span>5. Quyền sao lưu, xuất, ngắt kết nối và xóa dữ liệu của bạn</span>
        </h2>
        <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          Các tùy chọn kiểm soát dữ liệu sau đã được triển khai thực tế và sẵn
          sàng sử dụng ngay trong trang Cài đặt:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          <li>
            <strong>Ngắt kết nối Google Drive hoặc Đăng xuất:</strong> Vào{' '}
            <em>Cài đặt → Mục 1</em> để ngắt quyền đồng bộ Google Drive hoặc đăng
            xuất bất kỳ lúc nào (dữ liệu cục bộ vẫn được bảo toàn).
          </li>
          <li>
            <strong>Xóa dữ liệu đám mây trên Google Drive:</strong> Vào{' '}
            <em>Cài đặt → Mục 1 → Xóa dữ liệu đám mây trên Google Drive</em> và
            xác nhận để xóa vĩnh viễn tệp <code>chinese-beginner-progress.json</code>{' '}
            khỏi thư mục <code>appDataFolder</code>. Bạn cũng có thể thu hồi quyền
            ứng dụng tại trang quản lý Tài khoản Google của bạn.
          </li>
          <li>
            <strong>Sao lưu &amp; Xuất dữ liệu JSON:</strong> Vào{' '}
            <em>Cài đặt → Mục 5</em> và chọn <strong>Tải xuống tệp sao lưu (.json)</strong>{' '}
            để lưu bản sao tiến độ về máy.
          </li>
          <li>
            <strong>Xóa tiến độ cục bộ trên trình duyệt:</strong> Vào{' '}
            <em>Cài đặt → Mục 7: Đặt lại tiến độ cục bộ</em> hoặc xóa{' '}
            <code>Site Data / Local Storage</code> trong cài đặt trình duyệt.
          </li>
        </ul>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mở Cài đặt tài khoản &amp; dữ liệu</span>
          </button>
        </div>
      </section>

      {/* 6. Contact Information */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-2 shadow-2xs text-sm text-stone-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
          6. Liên hệ về quyền riêng tư
        </h2>
        <p className="leading-relaxed">
          Nếu bạn có câu hỏi về quyền riêng tư hoặc cách xử lý dữ liệu của
          Chinese Beginner, vui lòng liên hệ chủ sở hữu ứng dụng qua:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>
            <strong>Tên ứng dụng:</strong> Chinese Beginner
          </li>
          <li>
            <strong>Email hỗ trợ người dùng:</strong>{' '}
            <code className="text-amber-800 dark:text-amber-300">
              [EMAIL_HỖ_TRỢ_DO_CHỦ_DỰ_ÁN_CUNG_CẤP]
            </code>
          </li>
          <li>
            <strong>Địa chỉ trang chủ chính thức:</strong>{' '}
            <code className="text-amber-800 dark:text-amber-300">
              [URL_PRODUCTION_ỔN_ĐỊNH_DO_CHỦ_DỰ_ÁN_CUNG_CẤP]
            </code>
          </li>
        </ul>
      </section>
    </article>
  );
};

export const TermsOfServiceView: React.FC<LegalPageProps> = ({
  onNavigate,
  onNavigateLegal,
}) => {
  return (
    <article className="space-y-6 max-w-4xl">
      {/* Top Navigation & Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Quay lại ứng dụng</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateLegal('privacy')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#059669] dark:text-emerald-400 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-950 rounded-xl transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Xem Chính sách Quyền riêng tư (/privacy)</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#059669] dark:text-emerald-400">
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>ĐIỀU KHOẢN SỬ DỤNG · /terms</span>
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
            Điều khoản sử dụng — Chinese Beginner
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
            Trạng thái tài liệu: {LAST_UPDATED_LABEL}
          </p>
        </div>
      </div>

      {/* Owner Review Notice */}
      <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
        <AlertTriangle
          className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <div className="font-bold">
            Lưu ý rà soát pháp lý trước khi phát hành công khai
          </div>
          <p className="leading-relaxed">
            Đây là bản dự thảo Điều khoản sử dụng phù hợp với trạng thái hiện tại
            của Chinese Beginner. Chủ dự án cần kiểm tra, điều chỉnh theo quy
            định pháp luật áp dụng và điền thông tin liên hệ chính thức trước khi
            phát hành công khai hoặc gửi xác minh Google OAuth.
          </p>
        </div>
      </div>

      {/* 1. Purpose */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#059669]" aria-hidden="true" />
          <span>1. Mục đích dịch vụ &amp; Chấp nhận điều khoản</span>
        </h2>
        <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          Khi truy cập và sử dụng <strong>Chinese Beginner</strong>, bạn đồng ý
          tuân thủ các điều khoản dưới đây. Ứng dụng được cung cấp miễn phí nhằm
          hỗ trợ người Việt tự học tiếng Trung giản thể, Hanyu Pinyin và từ vựng
          theo khung tham chiếu HSK 2.0 (hiện bao gồm Level 0 và HSK 1; HSK 2–3
          đang trong lộ trình phát triển).
        </p>
      </section>

      {/* 2. Educational Disclaimer */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
          2. Tính chất tham khảo giáo dục &amp; Miễn trừ chứng chỉ
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          <li>
            Các bài học Pinyin, danh sách 150 từ vựng HSK 1, bài luyện ghép câu,
            hội thoại và 3 bộ đề tự kiểm tra là tài liệu luyện tập độc lập mang
            tính tham khảo giáo dục.
          </li>
          <li>
            Chinese Beginner không phải tổ chức khảo thí HSK chính thức và không
            cấp chứng chỉ HSK có giá trị pháp lý.
          </li>
          <li>
            Tính năng phát âm sử dụng công nghệ chuyển văn bản thành giọng nói
            (TTS) của trình duyệt/thiết bị nên chất lượng và ngữ điệu có thể khác
            nhau giữa các hệ điều hành và không thay thế hoàn toàn giáo viên bản
            xứ.
          </li>
        </ul>
      </section>

      {/* 3. Guest Mode & Backup */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
          3. Chế độ Khách, Lưu trữ cục bộ &amp; Trách nhiệm sao lưu
        </h2>
        <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          Khi sử dụng Chế độ Khách hoặc chưa bật đồng bộ Google Drive, toàn bộ
          tiến độ học tập được lưu cục bộ trong <code>localStorage</code> trên
          trình duyệt của bạn. Nếu bạn xóa bộ nhớ trình duyệt, dùng chế độ ẩn
          danh hoặc đổi thiết bị mà chưa xuất tệp sao lưu JSON hoặc chưa bật đồng
          bộ Google Drive, tiến độ cục bộ có thể bị mất.
        </p>
      </section>

      {/* 4. Optional Google Account & Cloud Sync */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
          4. Đăng nhập Google &amp; Đồng bộ Google Drive tùy chọn
        </h2>
        <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          Tính năng Đăng nhập với Google và đồng bộ tiến độ qua Google Drive{' '}
          <code>appDataFolder</code> hoàn toàn <strong>tùy chọn</strong>; bạn vẫn
          có thể sử dụng đầy đủ nội dung học ở Chế độ Khách. Khi bật đồng bộ, dữ
          liệu tiến độ được lưu trong chính tài khoản Google Drive của bạn theo cơ
          chế gộp tối ưu đa thiết bị và chịu sự điều chỉnh của Điều khoản dịch vụ
          Google. Bạn có thể ngắt kết nối hoặc xóa dữ liệu đám mây bất cứ lúc nào
          trong phần Cài đặt.
        </p>
      </section>

      {/* 5. Acceptable Use & Updates */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-3 shadow-2xs">
        <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
          5. Sử dụng hợp lệ, Giới hạn trách nhiệm &amp; Cập nhật điều khoản
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
          <li>
            Bạn cam kết sử dụng ứng dụng cho mục đích học tập hợp pháp, không can
            thiệp trái phép vào hạ tầng vận hành hoặc lạm dụng tài nguyên dịch
            vụ.
          </li>
          <li>
            Ứng dụng được cung cấp theo nguyên trạng (&ldquo;as is&rdquo;) trong
            giai đoạn Public Beta; chủ dự án có quyền cập nhật, cải tiến hoặc
            điều chỉnh nội dung bài học và điều khoản sử dụng khi cần thiết.
          </li>
          <li>
            Mọi thắc mắc về Điều khoản sử dụng xin gửi về:{' '}
            <code className="text-amber-800 dark:text-amber-300">
              [EMAIL_LIÊN_HỆ_DO_CHỦ_DỰ_ÁN_CUNG_CẤP]
            </code>
            .
          </li>
        </ul>
      </section>
    </article>
  );
};
