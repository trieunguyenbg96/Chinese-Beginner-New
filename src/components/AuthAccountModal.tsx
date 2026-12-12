import React from 'react';
import {
  AlertTriangle,
  Cloud,
  CloudUpload,
  CloudDownload,
  GitMerge,
  Loader2,
  ShieldCheck,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  MigrationDecision,
  MigrationPlan,
  ProgressComparisonMetrics,
} from '../types/authSync';
import { GoogleAuthReadinessReport } from '../config/googleAuthConfig';

export const GoogleLogoSvg: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4 shrink-0',
}) => (
  <svg
    viewBox="0 0 48 48"
    className={className}
    aria-hidden="true"
  >
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

interface LoginModalProps {
  open: boolean;
  readiness: GoogleAuthReadinessReport;
  isLoading: boolean;
  errorVi: string | null;
  onSignInWithGoogle: () => void;
  onContinueAsGuest: () => void;
  onOpenLegalPage?: (page: 'privacy' | 'terms') => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  readiness,
  isLoading,
  errorVi,
  onSignInWithGoogle,
  onContinueAsGuest,
  onOpenLegalPage,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cb-login-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-[#059669] text-white font-hanzi font-bold text-2xl flex items-center justify-center shrink-0 shadow-2xs">
              汉
            </span>
            <div>
              <h2
                id="cb-login-modal-title"
                className="text-lg sm:text-xl font-bold text-stone-900 dark:text-slate-100 leading-snug"
              >
                Chào mừng bạn đến với Chinese Beginner
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                Tiếng Trung giản thể &amp; Hanyu Pinyin cho người Việt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinueAsGuest}
            aria-label="Đóng hộp thoại đăng nhập"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pb-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-2 text-xs sm:text-sm text-stone-700 dark:text-slate-300">
            <div className="flex items-center gap-2 font-semibold text-stone-900 dark:text-slate-100">
              <Cloud className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
              <span>Đồng bộ tiến độ học tập trên nhiều thiết bị</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-slate-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0" aria-hidden="true" />
              <span>Miễn phí và không bắt buộc đăng nhập</span>
            </div>
            <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed">
              Đăng nhập Google ban đầu chỉ đọc tên, email và ảnh đại diện cơ bản. Quyền lưu tiến độ trên Google Drive chỉ được hỏi riêng nếu bạn chủ động bật đồng bộ đám mây.
            </p>
          </div>

          {!readiness.loginEnabled && (
            <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Đăng nhập Google chưa được cấu hình cho bản triển khai này
                </p>
                <p className="leading-relaxed">
                  {readiness.diagnosticMessageVi}
                </p>
              </div>
            </div>
          )}

          {errorVi && (
            <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/90 dark:bg-red-950/40 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <span className="leading-relaxed">{errorVi}</span>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={!readiness.loginEnabled || isLoading}
              onClick={onSignInWithGoogle}
              className={`w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 min-h-[46px] text-sm font-semibold rounded-xl border transition-colors ${
                readiness.loginEnabled && !isLoading
                  ? 'bg-white hover:bg-stone-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-stone-900 dark:text-slate-100 border-stone-300 dark:border-slate-700 shadow-2xs cursor-pointer'
                  : 'bg-stone-100 dark:bg-slate-800/60 text-stone-400 dark:text-slate-500 border-stone-200 dark:border-slate-800 cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
              ) : (
                <GoogleLogoSvg className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isLoading ? 'Đang mở đăng nhập Google...' : 'Đăng nhập với Google'}
              </span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={onContinueAsGuest}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
            >
              <span>Tiếp tục với tư cách khách</span>
            </button>
          </div>

          {onOpenLegalPage && (
            <div className="text-[11px] text-center text-stone-500 dark:text-slate-400 pt-1">
              Xem{' '}
              <button
                type="button"
                onClick={() => {
                  onContinueAsGuest();
                  onOpenLegalPage('privacy');
                }}
                className="underline hover:text-[#059669] dark:hover:text-emerald-400"
              >
                Chính sách Quyền riêng tư
              </button>{' '}
              và{' '}
              <button
                type="button"
                onClick={() => {
                  onContinueAsGuest();
                  onOpenLegalPage('terms');
                }}
                className="underline hover:text-[#059669] dark:hover:text-emerald-400"
              >
                Điều khoản sử dụng
              </button>
              .
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface DriveConsentModalProps {
  open: boolean;
  isAuthorizing: boolean;
  errorVi: string | null;
  accountEmail?: string;
  onAllowSync: () => void;
  onDefer: () => void;
}

export const DriveConsentModal: React.FC<DriveConsentModalProps> = ({
  open,
  isAuthorizing,
  errorVi,
  accountEmail,
  onAllowSync,
  onDefer,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cb-drive-consent-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-[#059669] dark:text-emerald-400 shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="cb-drive-consent-title"
                className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100"
              >
                Bật đồng bộ tiến độ với Google Drive
              </h2>
              {accountEmail && (
                <p className="text-xs text-stone-500 dark:text-slate-400 truncate">
                  Tài khoản: {accountEmail}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onDefer}
            aria-label="Đóng hộp thoại cấp quyền Drive"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-stone-700 dark:text-slate-200 leading-relaxed">
          Chinese Beginner cần quyền lưu dữ liệu riêng của ứng dụng trên Google Drive để sao lưu và đồng bộ tiến độ học tập của bạn giữa các thiết bị. Ứng dụng không truy cập ảnh, tài liệu hoặc các tệp cá nhân khác của bạn.
        </p>

        <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 text-xs text-stone-600 dark:text-slate-400 space-y-1">
          <div>
            <strong>Phạm vi tối thiểu:</strong>{' '}
            <code className="font-mono text-[11px]">drive.appdata</code> (thư mục ẩn riêng của ứng dụng)
          </div>
          <div>
            <strong>Tệp đồng bộ duy nhất:</strong>{' '}
            <code className="font-mono text-[11px]">chinese-beginner-progress.json</code>
          </div>
        </div>

        {errorVi && (
          <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/90 dark:bg-red-950/40 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <span className="leading-relaxed">{errorVi}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            disabled={isAuthorizing}
            onClick={onAllowSync}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors"
          >
            {isAuthorizing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Cloud className="w-4 h-4" />
            )}
            <span>{isAuthorizing ? 'Đang kết nối...' : 'Cho phép đồng bộ'}</span>
          </button>

          <button
            type="button"
            disabled={isAuthorizing}
            onClick={onDefer}
            className="px-4 py-2.5 min-h-[42px] text-sm font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
          >
            Để sau
          </button>
        </div>
      </div>
    </div>
  );
};

interface MetricsColumnProps {
  title: string;
  subtitle: string;
  metrics: ProgressComparisonMetrics;
  highlight?: boolean;
}

const MetricsColumn: React.FC<MetricsColumnProps> = ({
  title,
  subtitle,
  metrics,
  highlight = false,
}) => (
  <div
    className={`p-4 rounded-xl border space-y-2 text-xs ${
      highlight
        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
        : 'border-stone-200 dark:border-slate-800 bg-[#F8F7F2] dark:bg-slate-900/70'
    }`}
  >
    <div>
      <div className="font-bold text-stone-900 dark:text-slate-100">{title}</div>
      <div className="text-[11px] text-stone-500 dark:text-slate-400">{subtitle}</div>
    </div>
    <dl className="space-y-1 tabular-nums text-stone-700 dark:text-slate-300">
      <div className="flex justify-between gap-2">
        <dt>Bài học hoàn thành:</dt>
        <dd className="font-bold">{metrics.completedLessonsCount}</dd>
      </div>
      <div className="flex justify-between gap-2">
        <dt>Tổng điểm XP:</dt>
        <dd className="font-bold text-[#059669] dark:text-emerald-400">
          {metrics.totalXp} XP
        </dd>
      </div>
      <div className="flex justify-between gap-2">
        <dt>Từ vựng đã học / thuộc:</dt>
        <dd className="font-bold">
          {metrics.learnedVocabCount} / {metrics.masteredVocabCount}
        </dd>
      </div>
      <div className="flex justify-between gap-2">
        <dt>Từ yêu thích / Đề HSK 1:</dt>
        <dd className="font-bold">
          {metrics.favoriteCount} / {metrics.assessmentCount}
        </dd>
      </div>
    </dl>
  </div>
);

interface MigrationConfirmModalProps {
  plan: MigrationPlan | null;
  accountEmail?: string;
  isBusy: boolean;
  errorVi: string | null;
  onSelectDecision: (decision: MigrationDecision) => void;
  onCancel: () => void;
}

export const MigrationConfirmModal: React.FC<MigrationConfirmModalProps> = ({
  plan,
  accountEmail,
  isBusy,
  errorVi,
  onSelectDecision,
  onCancel,
}) => {
  if (!plan || plan.scenario === 'both_empty') return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cb-migration-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] shadow-xl p-6 space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="cb-migration-modal-title"
              className="text-lg font-bold text-stone-900 dark:text-slate-100"
            >
              {plan.scenario === 'upload_local_to_empty_cloud'
                ? 'Chuyển tiến độ học tập hiện có lên Google Drive?'
                : plan.scenario === 'restore_cloud_to_empty_local'
                ? 'Đã tìm thấy dữ liệu học tập trên Google Drive'
                : 'Phát hiện dữ liệu ở cả thiết bị này và Google Drive'}
            </h2>
            {accountEmail && (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Tài khoản Google: {accountEmail}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            aria-label="Hủy di trú dữ liệu"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
          {plan.scenario === 'upload_local_to_empty_cloud'
            ? 'Google Drive của tài khoản này hiện chưa có bản sao lưu tiến độ. Hệ thống sẽ tạo bản sao lưu khôi phục cục bộ trước khi tải dữ liệu lên đám mây.'
            : plan.scenario === 'restore_cloud_to_empty_local'
            ? 'Thiết bị này chưa có tiến độ học tập cho tài khoản này, nhưng Google Drive đã có bản sao lưu. Ứng dụng tuyệt đối không ghi đè dữ liệu trống lên đám mây.'
            : 'Cả thiết bị này và Google Drive đều có tiến độ học tập. Chọn "Gộp thông minh" để hợp nhất bài học, chống trùng XP, giữ chuẩn Streak và lịch ôn SRS (kèm bản sao lưu khôi phục cục bộ).'}
        </p>

        {/* Side-by-side comparison */}
        <div
          className={`grid gap-3 ${
            plan.cloudMetrics ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          <MetricsColumn
            title={
              plan.sourceNamespace === 'guest'
                ? 'Dữ liệu Khách trên máy này'
                : 'Dữ liệu cục bộ trên máy này'
            }
            subtitle="LocalStorage hiện tại"
            metrics={plan.localMetrics}
          />
          {plan.cloudMetrics && (
            <MetricsColumn
              title="Dữ liệu trên Google Drive"
              subtitle={`Phiên bản đồng bộ #${plan.cloudDoc?.revision ?? 1}`}
              metrics={plan.cloudMetrics}
              highlight={true}
            />
          )}
        </div>

        {errorVi && (
          <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/90 dark:bg-red-950/40 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <span>{errorVi}</span>
          </div>
        )}

        {/* Action buttons per scenario */}
        <div className="space-y-2.5 pt-1">
          {plan.scenario === 'upload_local_to_empty_cloud' && (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSelectDecision('upload_local')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors"
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CloudUpload className="w-4 h-4" />
                )}
                <span>Tải tiến độ hiện có lên Google Drive (Khuyên dùng)</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSelectDecision('start_fresh_cloud')}
                className="w-full px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
              >
                Bắt đầu hồ sơ Google mới từ 0 (giữ nguyên dữ liệu Khách cục bộ)
              </button>
            </>
          )}

          {plan.scenario === 'restore_cloud_to_empty_local' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onSelectDecision('use_cloud')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudDownload className="w-4 h-4" />
              )}
              <span>Khôi phục tiến độ từ Google Drive</span>
            </button>
          )}

          {plan.scenario === 'reconcile_both_non_empty' && (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSelectDecision('merge_both')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors"
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <GitMerge className="w-4 h-4" />
                )}
                <span>Gộp thông minh cả hai dữ liệu (Khuyên dùng)</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSelectDecision('use_cloud')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl transition-colors"
              >
                <CloudDownload className="w-4 h-4" />
                <span>Chỉ dùng dữ liệu trên Google Drive (sao lưu bản máy trước)</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSelectDecision('keep_local_overwrite_cloud')}
                className="w-full px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
              >
                Dùng dữ liệu máy này và cập nhật lên Google Drive
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
