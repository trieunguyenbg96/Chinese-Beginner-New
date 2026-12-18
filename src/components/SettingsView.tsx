import React, { useEffect, useState } from 'react';
import {
  Download,
  Upload,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  Square,
  Sun,
  Moon,
  RotateCcw,
  RefreshCw,
  Stethoscope,
  Smartphone,
  ShieldCheck,
  Info,
  ExternalLink,
  FileText,
  Cloud,
  CloudOff,
  LogOut,
  Unlink,
  History,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  Database,
  Gauge,
  Activity,
} from 'lucide-react';
import { evaluateGoogleAuthReadiness } from '../config/googleAuthConfig';
import {
  AudioSystemStatus,
  audioService,
  BrowserManagedTestOutcome,
  detectBrowserAndOsInfo,
  formatDiagnosticsReportText,
} from '../services/audioService';
import {
  ESSENTIAL_CHINESE_NEW_ENTRIES,
  OFFICIAL_HSK1_VOCABULARY,
  SUPPLEMENTARY_HSK1_VOCABULARY,
} from '../data/vocabData';
import {
  DIALOGUES,
  SENTENCE_EXERCISES,
} from '../data/exercisesAndDialoguesData';
import { HSK1_PRACTICE_ASSESSMENTS } from '../data/assessmentsData';
import {
  BACKUP_V1_STORAGE_KEY,
  CURRENT_SCHEMA_VERSION,
  getV1BackupRawJson,
  rollbackToV1Backup,
  validateUserProgressPayload,
} from '../services/storageService';
import {
  AccountSyncMeta,
  APP_RELEASE_VERSION,
  AuthBackendMode,
  AuthSessionTrust,
  CLOUD_PROGRESS_FILENAME,
  CLOUD_SYNC_STATUS_LABELS_VI,
  CloudSyncStatusCode,
  GoogleAccountProfile,
  LocalRecoverySnapshot,
} from '../types/authSync';
import {
  AudioCacheStats,
  AudioDiagnosticStatus,
  AudioDiagnosticsReport,
  AudioPlaybackMode,
  AudioSourcePriority,
  UserPreferences,
  UserProgress,
  VoiceInitStatus,
} from '../types/curriculum';
import { formatSyncTimestampVi, UserAvatar } from './AccountSidebarCard';
import { GoogleLogoSvg } from './AuthAccountModal';

interface SettingsViewProps {
  progress: UserProgress;
  onUpdatePreferences: (nextPrefs: Partial<UserPreferences>) => void;
  onImportProgress: (imported: UserProgress) => void;
  onResetProgress: () => void;
  onOpenLegalPage?: (page: 'privacy' | 'terms') => void;
  activeAccount: GoogleAccountProfile | null;
  sessionTrust: AuthSessionTrust;
  backendMode: AuthBackendMode;
  driveRevoked: boolean;
  syncMeta: AccountSyncMeta;
  syncStatus: CloudSyncStatusCode;
  syncFeedbackVi: string | null;
  recoverySnapshots: LocalRecoverySnapshot[];
  isCloudActionBusy: boolean;
  onOpenLoginModal: () => void;
  onEnableOrReauthDrive: () => void;
  onSyncNow: () => void;
  onDisconnectDrive: () => void;
  onSignOut: () => void;
  onDeleteCloudData: () => Promise<void>;
  onRestoreRecoverySnapshot: (snapshot: LocalRecoverySnapshot) => void;
}

const TEST_HANZI_PHRASE = '你好！我正在学习汉语。';

function formatVoiceInitStatusVi(status: VoiceInitStatus): string {
  switch (status) {
    case 'initializing':
      return 'Đang khởi tạo / chờ hệ điều hành nạp danh sách giọng...';
    case 'voices_found':
      return 'Đã nạp danh sách giọng đọc từ trình duyệt';
    case 'empty_after_retries':
      return 'Danh sách giọng trả về rỗng sau các lần thử (thường gặp trên một số ROM Android)';
    case 'unsupported':
      return 'Trình duyệt không hỗ trợ SpeechSynthesis API';
  }
}

function formatAudioSourcePriorityVi(source: AudioSourcePriority): string {
  switch (source) {
    case 'cached_static':
      return 'Ưu tiên 1: Audio tĩnh trong Bộ nhớ đệm thông minh (Tức thì)';
    case 'hosted_static':
      return 'Ưu tiên 2: Thư viện Audio MP3 tĩnh tạo sẵn';
    case 'recorded':
      return 'Ưu tiên 2: Tệp âm thanh bản xứ đã thu âm';
    case 'system_mandarin_voice':
      return 'Ưu tiên 3: Giọng tiếng Phổ thông (Mandarin) của thiết bị (Native TTS)';
    case 'browser_managed':
      return 'Ưu tiên 3: Trình duyệt tự chọn giọng (zh-CN · Người dùng đã xác nhận)';
    case 'server_tts':
      return 'Ưu tiên 3 (Phụ): Nguồn TTS máy chủ tùy chọn';
    case 'sample_fallback':
      return 'Âm tiết minh họa (Mandarin TTS)';
    case 'unavailable':
      return 'Ưu tiên 4: Chưa khả dụng (Mở Chẩn đoán Âm thanh 2.0 để kiểm tra)';
  }
}

function formatBytesVi(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDiagStatusVi(status: AudioDiagnosticStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'pass':
      return {
        label: 'Đạt',
        classes:
          'bg-emerald-100/90 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      };
    case 'warn':
      return {
        label: 'Cảnh báo',
        classes:
          'bg-amber-100/90 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      };
    case 'fail':
      return {
        label: 'Lỗi',
        classes:
          'bg-red-100/90 dark:bg-red-950/70 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800',
      };
    case 'info':
      return {
        label: 'Thông tin',
        classes:
          'bg-blue-100/90 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
      };
    case 'not_run':
      return {
        label: 'Chưa chạy',
        classes:
          'bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-400 border-stone-200 dark:border-slate-700',
      };
  }
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  progress,
  onUpdatePreferences,
  onImportProgress,
  onResetProgress,
  onOpenLegalPage,
  activeAccount,
  sessionTrust,
  backendMode,
  driveRevoked,
  syncMeta,
  syncStatus,
  syncFeedbackVi,
  recoverySnapshots,
  isCloudActionBusy,
  onOpenLoginModal,
  onEnableOrReauthDrive,
  onSyncNow,
  onDisconnectDrive,
  onSignOut,
  onDeleteCloudData,
  onRestoreRecoverySnapshot,
}) => {
  const [importJsonText, setImportJsonText] = useState('');
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    messageVi: string;
  } | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showDeleteCloudConfirm, setShowDeleteCloudConfirm] = useState(false);
  const [isDeletingCloud, setIsDeletingCloud] = useState(false);
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(() =>
    audioService.getStatus()
  );
  const [audioFeedbackVi, setAudioFeedbackVi] = useState<string | null>(null);
  const [diagTestOutcome, setDiagTestOutcome] =
    useState<BrowserManagedTestOutcome | null>(null);
  const [awaitingBrowserManagedConfirm, setAwaitingBrowserManagedConfirm] =
    useState(false);
  const [serverEndpointDraft, setServerEndpointDraft] = useState(
    progress.preferences.serverTtsEndpoint || ''
  );
  const [serverEndpointSavedMsg, setServerEndpointSavedMsg] = useState<
    string | null
  >(null);
  const [cacheStats, setCacheStats] = useState<AudioCacheStats | null>(null);
  const [cacheClearing, setCacheClearing] = useState(false);
  const [diagReport, setDiagReport] = useState<AudioDiagnosticsReport | null>(
    null
  );
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagCopied, setDiagCopied] = useState(false);

  const refreshCacheStats = async () => {
    const stats = await audioService.getCacheStats();
    setCacheStats(stats);
  };

  useEffect(() => {
    void refreshCacheStats();
    return audioService.subscribe((nextStatus) => {
      setAudioStatus(nextStatus);
    });
  }, []);

  useEffect(() => {
    setServerEndpointDraft(progress.preferences.serverTtsEndpoint || '');
  }, [progress.preferences.serverTtsEndpoint]);

  const feedbackUrl = (import.meta.env.VITE_FEEDBACK_URL || '').trim();
  const googleAuthReadiness = evaluateGoogleAuthReadiness();

  const browserOs = detectBrowserAndOsInfo();
  const availableVoices = audioStatus.availableMandarinVoices;
  const hasV1Backup = Boolean(getV1BackupRawJson());
  const activeAudioMode: AudioPlaybackMode =
    progress.preferences.audioMode ?? 'auto';

  const handleSelectAudioMode = (mode: AudioPlaybackMode) => {
    audioService.setAudioMode(mode);
    onUpdatePreferences({ audioMode: mode });
    const labelMap: Record<AudioPlaybackMode, string> = {
      auto: 'Tự động (Khuyến nghị)',
      static_first: 'Audio chất lượng cao (Ưu tiên audio tạo sẵn)',
      native_tts: 'Giọng nói thiết bị (Native TTS)',
    };
    setAudioFeedbackVi(`Đã chuyển chế độ phát âm sang: ${labelMap[mode]}.`);
  };

  const handleQuickTestAudio = () => {
    setAudioFeedbackVi(null);
    const played = audioService.speak(
      TEST_HANZI_PHRASE,
      progress.preferences.audioSpeed,
      () => {
        void refreshCacheStats();
      },
      'settings-quick-test'
    );
    if (!played) {
      setAudioFeedbackVi(
        'Chưa thể phát âm ngay — hãy bấm "Chạy chẩn đoán toàn diện" hoặc "Nghe thử phát âm tiếng Trung" bên dưới để kiểm tra chi tiết.'
      );
    } else {
      setAudioFeedbackVi(
        `Đang phát câu kiểm tra (${TEST_HANZI_PHRASE}) theo chế độ hiện tại...`
      );
    }
  };

  const handleClearAudioCache = async () => {
    setCacheClearing(true);
    try {
      await audioService.clearAudioCache();
      await refreshCacheStats();
      setAudioFeedbackVi(
        'Đã xóa sạch bộ nhớ đệm âm thanh. Toàn bộ tiến độ học tập, XP, SRS và dữ liệu đồng bộ vẫn được giữ nguyên 100%.'
      );
    } finally {
      setCacheClearing(false);
    }
  };

  const handleResetAudioSettings = () => {
    audioService.setAudioMode('auto');
    audioService.setPlaybackRate('normal');
    audioService.setPreferredVoice(null);
    audioService.setServerTtsEndpoint(null);
    setServerEndpointDraft('');
    onUpdatePreferences({
      audioMode: 'auto',
      audioSpeed: 'normal',
      preferredVoiceURI: null,
      showPronunciationIcons: true,
      autoplayNewVocab: false,
      serverTtsEndpoint: null,
    });
    setAudioFeedbackVi(
      'Đã khôi phục toàn bộ cài đặt Âm thanh & Phát âm về mặc định (Tự động · 1.0x). Tiến độ học tập không bị thay đổi.'
    );
  };

  const handleRunFullDiagnostics = async () => {
    setDiagRunning(true);
    setDiagCopied(false);
    try {
      const report = await audioService.runDiagnostics({
        runNetworkProbe: true,
      });
      setDiagReport(report);
      await refreshCacheStats();
    } finally {
      setDiagRunning(false);
    }
  };

  const handleCopyDiagnosticsReport = async () => {
    if (!diagReport) return;
    const safeReportText = formatDiagnosticsReportText(diagReport);
    try {
      await navigator.clipboard.writeText(safeReportText);
      setDiagCopied(true);
      setTimeout(() => setDiagCopied(false), 3000);
    } catch {
      setAudioFeedbackVi(
        'Trình duyệt không cho phép sao chép tự động. Bạn có thể chọn và sao chép thủ công bảng chẩn đoán bên trên.'
      );
    }
  };

  const handleRefreshVoices = () => {
    const refreshed = audioService.refreshVoices();
    setAudioFeedbackVi(
      refreshed.length > 0
        ? `Đã làm mới: phát hiện ${refreshed.length} giọng tiếng Phổ thông tương thích.`
        : `Đã làm mới danh sách giọng (tổng ${audioService.getStatus().totalVoicesCount} giọng từ trình duyệt, 0 giọng tiếng Phổ thông hiển thị công khai).`
    );
  };

  const handleRunDiagnosticsTest = () => {
    setDiagTestOutcome(null);
    setAudioFeedbackVi(null);
    setAwaitingBrowserManagedConfirm(false);

    const needsBrowserManagedConfirmation = !audioStatus.mandarinVoiceAvailable;

    audioService.testBrowserManagedMandarinPlayback(
      TEST_HANZI_PHRASE,
      progress.preferences.audioSpeed,
      (outcome) => {
        setDiagTestOutcome(outcome);
        if (
          needsBrowserManagedConfirmation &&
          (outcome.status === 'started' || outcome.status === 'completed')
        ) {
          setAwaitingBrowserManagedConfirm(true);
        }
      }
    );
  };

  const handleStopAudio = () => {
    audioService.stop();
    setAudioFeedbackVi('Đã dừng phát âm thanh hiện tại.');
  };

  const handleSaveServerEndpoint = () => {
    const cleaned = serverEndpointDraft.trim() || null;
    audioService.setServerTtsEndpoint(cleaned);
    onUpdatePreferences({ serverTtsEndpoint: cleaned });
    setServerEndpointSavedMsg(
      cleaned
        ? 'Đã lưu địa chỉ nguồn TTS máy chủ tùy chọn.'
        : 'Đã xóa cấu hình nguồn TTS máy chủ.'
    );
  };

  const handleExportJson = () => {
    const jsonString = JSON.stringify(progress, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chinese-beginner-progress-v${progress.version}-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRollbackV1 = () => {
    const restoredProgress = rollbackToV1Backup();
    if (restoredProgress) {
      onImportProgress(restoredProgress);
      setImportStatus({
        type: 'success',
        messageVi: `Đã khôi phục thành công bản sao lưu tự động từ phiên bản v1 (${restoredProgress.totalXp} XP, ${restoredProgress.completedLessonIds.length} bài học).`,
      });
    } else {
      setImportStatus({
        type: 'error',
        messageVi: 'Không tìm thấy bản sao lưu v1 hợp lệ trong trình duyệt.',
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        setImportJsonText(content);
        validateAndApplyImport(content);
      }
    };
    reader.readAsText(file);
  };

  const validateAndApplyImport = (rawText: string) => {
    setImportStatus(null);
    if (!rawText.trim()) {
      setImportStatus({
        type: 'error',
        messageVi: 'Vui lòng dán nội dung JSON hoặc chọn tệp sao lưu (.json).',
      });
      return;
    }

    try {
      const parsed = JSON.parse(rawText);
      const validation = validateUserProgressPayload(parsed);
      if (!validation.valid || !validation.progress) {
        setImportStatus({
          type: 'error',
          messageVi:
            validation.errorVi || 'Cấu trúc tệp JSON không đúng chuẩn.',
        });
        return;
      }

      onImportProgress(validation.progress);
      setImportStatus({
        type: 'success',
        messageVi: `Đã khôi phục tiến độ thành công (Schema v${validation.progress.version}, ${validation.progress.totalXp} XP, ${validation.progress.completedLessonIds.length} bài học đã hoàn thành).`,
      });
    } catch {
      setImportStatus({
        type: 'error',
        messageVi: 'Lỗi cú pháp JSON: Nội dung không phải là chuỗi JSON hợp lệ.',
      });
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
          Cài đặt, Tài khoản &amp; Đồng bộ
        </h1>
        <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
          Quản lý đăng nhập Google, đồng bộ tiến độ đa thiết bị qua Google Drive, phát âm Pinyin tương tác, mục tiêu XP và sao lưu JSON.
        </p>
      </div>

      {/* Section 1: Tài khoản Google & Đồng bộ Đám mây (Google Drive appDataFolder) */}
      <section
        id="account-sync-section"
        className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-5 shadow-2xs scroll-mt-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-[20px] font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
              <Cloud className="w-5 h-5 text-[#059669]" aria-hidden="true" />
              <span>1. Tài khoản Google &amp; Đồng bộ Đám mây</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
              Miễn phí và không bắt buộc đăng nhập. Khi bật đồng bộ, ứng dụng chỉ lưu duy nhất tệp{' '}
              <code className="font-mono text-[11px]">{CLOUD_PROGRESS_FILENAME}</code> trong thư mục ẩn riêng của ứng dụng (<code>drive.appdata</code>).
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
              activeAccount
                ? 'bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                : 'bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-300'
            }`}
          >
            {activeAccount ? 'Đã đăng nhập Google' : 'Chế độ Khách'}
          </span>
        </div>

        {!activeAccount ? (
          <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-4">
            <div className="space-y-1.5 text-xs sm:text-sm text-stone-700 dark:text-slate-300">
              <div className="font-bold text-stone-900 dark:text-slate-100">
                Bạn đang học ở Chế độ Khách (lưu cục bộ trên trình duyệt này)
              </div>
              <p className="leading-relaxed">
                Đăng nhập với Google để đồng bộ bài học, điểm XP, chuỗi học (Streak), từ vựng yêu thích và lịch ôn tập SRS trên nhiều thiết bị. Dữ liệu Khách hiện có sẽ được hỏi xác nhận chuyển lên an toàn (không tự ý ghi đè).
              </p>
            </div>

            {!googleAuthReadiness.loginEnabled && (
              <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>{googleAuthReadiness.diagnosticMessageVi}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenLoginModal}
                className="inline-flex items-center gap-2.5 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold rounded-xl border border-stone-300 dark:border-slate-700 bg-white hover:bg-stone-50 dark:bg-[#131F2E] dark:hover:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-2xs transition-colors"
              >
                <GoogleLogoSvg className="w-4 h-4 shrink-0" />
                <span>Đăng nhập với Google</span>
              </button>
              <span className="text-xs text-stone-500 dark:text-slate-400">
                Miễn phí · Không truy cập tệp cá nhân trên Drive
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Signed-in Profile & Live Sync Status Card */}
            <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar account={activeAccount} sizeClass="w-12 h-12" />
                  <div className="min-w-0">
                    <div className="text-sm sm:text-base font-bold text-stone-900 dark:text-slate-100 truncate">
                      {activeAccount.name}
                    </div>
                    <div className="text-xs text-stone-600 dark:text-slate-400 truncate">
                      {activeAccount.email}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-stone-800 dark:text-slate-200">
                        {syncStatus === 'restoring_session' ||
                        syncStatus === 'connecting_drive' ||
                        syncStatus === 'syncing' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#059669]" />
                        ) : syncStatus === 'synced' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400" />
                        ) : syncStatus === 'offline' ? (
                          <CloudOff className="w-3.5 h-3.5 text-stone-500" />
                        ) : syncStatus === 'reauth_required' ||
                          syncStatus === 'error' ? (
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Cloud className="w-3.5 h-3.5 text-stone-500" />
                        )}
                        <span>{CLOUD_SYNC_STATUS_LABELS_VI[syncStatus]}</span>
                      </span>
                      <span className="text-stone-500 dark:text-slate-400 tabular-nums">
                        Đồng bộ lần cuối: {formatSyncTimestampVi(syncMeta.lastSyncedAt)}
                      </span>
                      {syncMeta.lastSyncedRevision > 0 && (
                        <span className="text-[11px] font-mono text-stone-500 dark:text-slate-400">
                          Rev #{syncMeta.lastSyncedRevision}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {syncStatus === 'restoring_session' ||
                  syncStatus === 'connecting_drive' ||
                  syncStatus === 'syncing' ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#059669] opacity-70 rounded-xl"
                    >
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{CLOUD_SYNC_STATUS_LABELS_VI[syncStatus]}</span>
                    </button>
                  ) : !syncMeta.driveEnabled ? (
                    <button
                      type="button"
                      disabled={isCloudActionBusy}
                      onClick={onEnableOrReauthDrive}
                      className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors"
                    >
                      <Cloud className="w-4 h-4" />
                      <span>Bật đồng bộ Google Drive</span>
                    </button>
                  ) : syncStatus === 'reauth_required' ? (
                    <button
                      type="button"
                      disabled={isCloudActionBusy}
                      onClick={onEnableOrReauthDrive}
                      className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60 rounded-xl transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Kết nối lại Google Drive</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isCloudActionBusy}
                      onClick={onSyncNow}
                      className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>
                        {syncStatus === 'error' ? 'Thử đồng bộ lại' : 'Đồng bộ ngay'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isCloudActionBusy}
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-stone-200 dark:border-slate-700 rounded-xl transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>

              {/* Strictly Separated Auth / Preference / Drive Connection Readouts */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-stone-200/80 dark:border-slate-800 text-xs">
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-[#131F2E] border border-stone-200/70 dark:border-slate-800">
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    Phiên xác thực Google
                  </div>
                  <div className="font-semibold text-stone-900 dark:text-slate-100 mt-0.5">
                    {sessionTrust === 'verified_server'
                      ? 'Đã xác thực máy chủ (HttpOnly)'
                      : sessionTrust === 'verified_client'
                      ? 'Đã xác thực trong phiên hiện tại'
                      : 'Hồ sơ tạm sau tải lại (chưa xác thực lại)'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-[#131F2E] border border-stone-200/70 dark:border-slate-800">
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    Tùy chọn đồng bộ đã lưu
                  </div>
                  <div className="font-semibold text-stone-900 dark:text-slate-100 mt-0.5">
                    {syncMeta.driveEnabled
                      ? 'Đã bật cho tài khoản này'
                      : 'Đang tắt'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-[#131F2E] border border-stone-200/70 dark:border-slate-800">
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    Ủy quyền Google Drive
                  </div>
                  <div className="font-semibold text-stone-900 dark:text-slate-100 mt-0.5">
                    {!syncMeta.driveEnabled
                      ? 'Chưa kích hoạt'
                      : driveRevoked
                      ? 'Quyền đã bị thu hồi — cần kết nối lại'
                      : syncStatus === 'reauth_required'
                      ? 'Cần kết nối lại Google Drive'
                      : syncStatus === 'restoring_session' ||
                        syncStatus === 'connecting_drive'
                      ? 'Đang khôi phục kết nối...'
                      : 'Đang kết nối (appDataFolder)'}
                  </div>
                </div>
              </div>
            </div>

            {syncFeedbackVi && (
              <div className="p-3.5 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-900/60 text-xs sm:text-sm text-stone-700 dark:text-slate-300">
                {syncFeedbackVi}
              </div>
            )}

            {/* Account & Cloud Privacy Controls */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {syncMeta.driveEnabled && (
                <button
                  type="button"
                  disabled={isCloudActionBusy}
                  onClick={onDisconnectDrive}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Ngắt kết nối Google Drive (giữ dữ liệu cục bộ)</span>
                </button>
              )}

              {syncMeta.driveEnabled && !showDeleteCloudConfirm && (
                <button
                  type="button"
                  disabled={isCloudActionBusy}
                  onClick={() => setShowDeleteCloudConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 rounded-xl transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa dữ liệu đám mây trên Google Drive...</span>
                </button>
              )}
            </div>

            {showDeleteCloudConfirm && (
              <div className="p-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/40 space-y-3 text-xs sm:text-sm">
                <div className="font-bold text-red-950 dark:text-red-200">
                  Xác nhận xóa vĩnh viễn tệp tiến độ trên Google Drive ({CLOUD_PROGRESS_FILENAME})?
                </div>
                <p className="text-red-900/90 dark:text-red-200/90 leading-relaxed">
                  Hành động này chỉ xóa tệp sao lưu của ứng dụng trên Google Drive và tắt đồng bộ cho tài khoản này. Dữ liệu học tập cục bộ trên thiết bị hiện tại vẫn được giữ nguyên.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isDeletingCloud}
                    onClick={async () => {
                      setIsDeletingCloud(true);
                      try {
                        await onDeleteCloudData();
                        setShowDeleteCloudConfirm(false);
                      } finally {
                        setIsDeletingCloud(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-xl transition-colors"
                  >
                    {isDeletingCloud && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Xác nhận xóa dữ liệu đám mây</span>
                  </button>
                  <button
                    type="button"
                    disabled={isDeletingCloud}
                    onClick={() => setShowDeleteCloudConfirm(false)}
                    className="px-4 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl"
                  >
                    Hủy bỏ
                  </button>
                </div>
              </div>
            )}

            <p className="text-[11px] text-stone-500 dark:text-slate-400 leading-relaxed">
              {backendMode === 'server_session'
                ? 'Bảo mật phiên máy chủ: Phiên đồng bộ được bảo vệ bằng cookie HttpOnly mã hóa AES-256-GCM ở phía máy chủ và token truy cập Google Drive chỉ lưu trong RAM trình duyệt — tự động khôi phục khi bấm F5 hoặc mở lại trình duyệt mà không hiện lại popup cấp quyền.'
                : 'Bảo mật phiên trình duyệt (GIS): Token truy cập Google Drive chỉ lưu trong bộ nhớ RAM và không bao giờ lưu vào localStorage. Do máy chủ phiên chưa bật GOOGLE_CLIENT_SECRET/AUTH_COOKIE_SECRET, sau khi tải lại trang (F5) bạn chỉ cần bấm "Kết nối lại Google Drive" một chạm (tùy chọn bật đồng bộ vẫn được giữ nguyên).'}
            </p>
          </div>
        )}

        {/* Local Recovery Backups Created Before Migration/Merge/Conflict */}
        {recoverySnapshots.length > 0 && (
          <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-bold text-stone-800 dark:text-slate-200 flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#059669]" aria-hidden="true" />
              <span>Bản sao lưu khôi phục tự động trước khi đồng bộ / gộp ({recoverySnapshots.length})</span>
            </div>
            <div className="divide-y divide-stone-100 dark:divide-slate-800 rounded-xl border border-stone-200 dark:border-slate-800 overflow-hidden text-xs">
              {recoverySnapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#F8F7F2]/70 dark:bg-slate-900/50"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-stone-800 dark:text-slate-200 truncate">
                      {snap.labelVi}
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-slate-400 tabular-nums">
                      {formatSyncTimestampVi(snap.createdAt)} · {snap.progress.completedLessonIds.length} bài · {snap.progress.totalXp} XP
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestoreRecoverySnapshot(snap)}
                    className="px-3 py-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors shrink-0"
                  >
                    Khôi phục bản này
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Âm thanh & Phát âm (Universal Audio Engine 2.0) */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[20px] font-bold text-stone-900 dark:text-slate-100">
              2. Âm thanh &amp; Phát âm (Universal Audio Engine {audioStatus.engineVersion})
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
              Hệ thống phát âm đa nền tảng ưu tiên tệp âm thanh tĩnh kèm bộ nhớ đệm thông minh, tự động chuyển sang giọng đọc thiết bị (Native TTS) khi cần và hỗ trợ phát chậm giữ nguyên cao độ.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border shrink-0 self-start ${
              audioStatus.canPlayMandarin
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800'
            }`}
          >
            {audioStatus.canPlayMandarin ? (
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {audioStatus.canPlayMandarin
                ? 'Audio Engine sẵn sàng'
                : 'Cần kiểm tra / kích hoạt'}
            </span>
          </span>
        </div>

        {/* Notice if audio is not yet ready */}
        {!audioStatus.canPlayMandarin && (
          <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/50 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <div className="font-bold">
                Trình duyệt chưa hiển thị giọng tiếng Phổ thông (zh-CN / cmn-CN)
              </div>
              <p>
                Trên một số máy tính bảng/điện thoại Android (như ZUX OS / ROM nội địa), danh sách giọng của trình duyệt có thể bị ẩn. Hãy bấm <strong>Nghe thử phát âm tiếng Trung</strong> ở mục <strong>3. Chẩn đoán Âm thanh 2.0</strong> ngay bên dưới để kích hoạt chế độ trình duyệt tự quản lý hoặc xem hướng dẫn cài Google Speech Recognition &amp; Synthesis.
              </p>
            </div>
          </div>
        )}

        {/* Audio Engine Status Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
              <span>Nguồn đang hoạt động</span>
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100 leading-snug">
              {formatAudioSourcePriorityVi(audioStatus.selectedAudioSource)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
              <span>Thư viện Audio tĩnh</span>
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100 tabular-nums">
              {audioStatus.htmlAudioSupported
                ? `${audioStatus.staticAudioAvailableCount} / ${audioStatus.staticAudioExpectedCount} tệp MP3 sẵn sàng`
                : 'HTMLAudio không khả dụng'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
              <span>Bộ nhớ đệm âm thanh</span>
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100 tabular-nums">
              {cacheStats
                ? `${cacheStats.totalUniqueEntries} tệp · ${formatBytesVi(
                    cacheStats.totalEstimatedBytes
                  )}`
                : 'Đang kiểm tra...'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
              <span>Độ trễ khởi phát gần nhất</span>
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100 tabular-nums">
              {audioStatus.lastStartupLatencyMs !== null
                ? `${Math.round(audioStatus.lastStartupLatencyMs)} ms`
                : 'Chưa đo (bấm Kiểm tra)'}
            </div>
          </div>
        </div>

        {/* 3-Mode Audio Playback Selector */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-stone-700 dark:text-slate-300">
            Chế độ phát âm (Audio Mode)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'auto',
                  title: 'Tự động (Khuyến nghị)',
                  desc: 'Ưu tiên bộ nhớ đệm và audio tạo sẵn; tự động dùng giọng đọc thiết bị nếu mục đó chưa có tệp tĩnh.',
                },
                {
                  id: 'static_first',
                  title: 'Audio chất lượng cao (Ưu tiên tạo sẵn)',
                  desc: 'Ưu tiên tuyệt đối thư viện MP3 tĩnh khi đã có trong manifest; báo rõ nếu lỗi mạng khi tải tệp tĩnh.',
                },
                {
                  id: 'native_tts',
                  title: 'Giọng nói thiết bị (Native TTS)',
                  desc: 'Phát trực tiếp bằng Web Speech API của hệ điều hành, không tải tệp MP3 tĩnh.',
                },
              ] as const
            ).map((opt) => {
              const selected = activeAudioMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectAudioMode(opt.id)}
                  aria-pressed={selected}
                  className={`text-left p-3.5 rounded-xl border transition-colors space-y-1 cursor-pointer ${
                    selected
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-[#059669] ring-1 ring-[#059669]'
                      : 'bg-[#F8F7F2]/60 dark:bg-slate-900/50 border-stone-200 dark:border-slate-800 hover:border-stone-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-stone-900 dark:text-slate-100 flex items-center justify-between gap-2">
                    <span>{opt.title}</span>
                    {selected && (
                      <CheckCircle2
                        className="w-4 h-4 text-[#059669] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="text-[11px] text-stone-600 dark:text-slate-400 leading-relaxed">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Mandarin Voice Selector */}
          <div className="space-y-2">
            <label
              htmlFor="mandarin-voice-select"
              className="block text-xs font-semibold text-stone-700 dark:text-slate-300"
            >
              Giọng đọc thiết bị dự phòng (Ưu tiên tiếng Phổ thông Đại lục)
            </label>
            <select
              id="mandarin-voice-select"
              value={progress.preferences.preferredVoiceURI || ''}
              onChange={(e) => {
                const uri = e.target.value ? e.target.value : null;
                audioService.setPreferredVoice(uri);
                onUpdatePreferences({ preferredVoiceURI: uri });
              }}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-800 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-[#059669]"
            >
              <option value="">
                Tự động chọn giọng tiếng Phổ thông tốt nhất (Ưu tiên zh-CN / cmn-CN)
              </option>
              {availableVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang}) ·{' '}
                  {v.isMainland ? 'Đại lục' : 'Thay thế'}
                </option>
              ))}
            </select>
            <div className="text-xs text-stone-500 dark:text-slate-400 flex items-center gap-1.5 pt-0.5">
              <Volume2 className="w-3.5 h-3.5 shrink-0 text-[#059669]" />
              <span>
                {audioStatus.mandarinVoiceAvailable
                  ? `Đang dùng: ${audioStatus.voiceName} (${audioStatus.voiceLang}) · ${audioStatus.voiceQualityLabelVi}`
                  : audioStatus.browserManagedConfirmed
                  ? 'Đang dùng chế độ trình duyệt tự quản lý (lang=zh-CN · Đã xác nhận)'
                  : 'Chưa có giọng hệ thống được chọn'}
              </span>
            </div>
          </div>

          {/* Default Playback Speed */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300">
              Tốc độ phát âm mặc định
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'normal', label: 'Bình thường (1.0x)' },
                  { id: 'slow', label: 'Chậm rõ âm (0.75x · giữ cao độ)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    audioService.setPlaybackRate(opt.id);
                    onUpdatePreferences({ audioSpeed: opt.id });
                  }}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    progress.preferences.audioSpeed === opt.id
                      ? 'bg-[#059669] text-white border-[#059669]'
                      : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-stone-500 dark:text-slate-400 leading-relaxed">
              Chế độ chậm (0.75x) tự động bật <code>preservesPitch</code> cho tệp MP3 tĩnh để giữ đúng thanh điệu tiếng Trung mà không làm méo giọng.
            </p>
          </div>

          {/* Quick Audio Engine Actions: Test, Clear Cache, Reset Audio Settings */}
          <div className="md:col-span-2 pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleQuickTestAudio}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kiểm tra âm thanh</span>
              </button>

              <button
                type="button"
                disabled={cacheClearing}
                onClick={() => void handleClearAudioCache()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-stone-200 dark:border-slate-700 rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
              >
                {cacheClearing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Xóa bộ nhớ đệm âm thanh</span>
              </button>

              <button
                type="button"
                onClick={handleResetAudioSettings}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-white hover:bg-stone-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Khôi phục cài đặt âm thanh mặc định</span>
              </button>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">
              Lưu ý an toàn: Xóa bộ nhớ đệm âm thanh hoặc khôi phục cài đặt âm thanh mặc định <strong>không bao giờ</strong> ảnh hưởng đến tiến độ học, XP, SRS hay dữ liệu đồng bộ Google Drive của bạn.
            </p>
          </div>

          {/* Pronunciation UI & Autoplay Toggles */}
          <div className="space-y-3 md:col-span-2 pt-3 border-t border-stone-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-stone-700 dark:text-slate-300">
              Tùy chọn tương tác Pinyin &amp; Tự động phát:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 dark:border-slate-800 bg-[#F8F7F2]/60 dark:bg-slate-900/50 text-xs text-stone-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={progress.preferences.showPronunciationIcons !== false}
                  onChange={(e) =>
                    onUpdatePreferences({
                      showPronunciationIcons: e.target.checked,
                    })
                  }
                  className="mt-0.5 rounded border-stone-300 text-[#059669] focus:ring-[#059669]"
                />
                <div>
                  <span className="font-semibold block text-stone-900 dark:text-slate-100">
                    Hiển thị biểu tượng loa bên cạnh Pinyin tương tác
                  </span>
                  <span className="text-[11px] text-stone-500 dark:text-slate-400">
                    Khi tắt, bạn vẫn có thể bấm trực tiếp vào bất kỳ chữ Pinyin nào để nghe phát âm.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 dark:border-slate-800 bg-[#F8F7F2]/60 dark:bg-slate-900/50 text-xs text-stone-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(progress.preferences.autoplayNewVocab)}
                  onChange={(e) =>
                    onUpdatePreferences({
                      autoplayNewVocab: e.target.checked,
                    })
                  }
                  className="mt-0.5 rounded border-stone-300 text-[#059669] focus:ring-[#059669]"
                />
                <div>
                  <span className="font-semibold block text-stone-900 dark:text-slate-100">
                    Tự động phát âm khi mở thẻ từ vựng mới (Flashcards)
                  </span>
                  <span className="text-[11px] text-stone-500 dark:text-slate-400">
                    Mặc định tắt để tránh phát âm thanh bất ngờ khi chuyển thẻ.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Chẩn đoán Âm thanh 2.0 (Audio Diagnostics Panel) */}
      <section
        id="audio-diagnostics-panel"
        className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-6 shadow-2xs scroll-mt-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[20px] font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-[#059669]" aria-hidden="true" />
              <span>3. Chẩn đoán Âm thanh 2.0</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
              Kiểm tra đầy đủ HTMLAudioElement, Web Audio API, Web Speech API, tính toàn vẹn Audio Manifest, kết nối mạng, bộ nhớ đệm và độ trễ khởi phát thực tế trên thiết bị hiện tại.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={diagRunning}
              onClick={() => void handleRunFullDiagnostics()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
            >
              {diagRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {diagRunning ? 'Đang chẩn đoán...' : 'Chạy chẩn đoán toàn diện'}
              </span>
            </button>

            {diagReport && (
              <button
                type="button"
                onClick={() => void handleCopyDiagnosticsReport()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-stone-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                {diagCopied ? (
                  <Check className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {diagCopied ? 'Đã sao chép báo cáo' : 'Sao chép báo cáo chẩn đoán'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Audio Diagnostics 2.0 Check Results Table (Never fakes PASS before execution!) */}
        {diagReport ? (
          <div className="rounded-xl border border-stone-200 dark:border-slate-800 divide-y divide-stone-100 dark:divide-slate-800 overflow-hidden text-xs">
            <div className="px-4 py-2.5 bg-[#F8F7F2] dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600 dark:text-slate-400">
              <span>
                Kết quả đo lúc {new Date(diagReport.executedAtIso).toLocaleTimeString('vi-VN')} · {diagReport.browserVi} · {diagReport.osVi}
              </span>
              <span className="font-mono">
                Báo cáo đã ẩn toàn bộ token / thông tin tài khoản
              </span>
            </div>
            {diagReport.checks.map((check) => {
              const badge = formatDiagStatusVi(check.status);
              return (
                <div
                  key={check.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-[#131F2E]"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold text-stone-900 dark:text-slate-100">
                      {check.labelVi}
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-slate-400 leading-relaxed">
                      {check.detailVi}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 self-start sm:self-center ${badge.classes}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/60 border border-stone-200 dark:border-slate-800 text-xs text-stone-600 dark:text-slate-300">
            Trạng thái kiểm tra chuyên sâu: <strong>Chưa chạy</strong>. Bấm <strong>Chạy chẩn đoán toàn diện</strong> ở trên để kiểm tra mạng, Audio Manifest, bộ nhớ đệm và API trình duyệt theo thời gian thực.
          </div>
        )}

        {/* Live Environment Snapshot Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium">
              Trình duyệt &amp; Hệ điều hành
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100">
              {browserOs.browserVi} · {browserOs.osVi}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium">
              HTMLAudio / Web Audio / Web Speech
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100">
              {audioStatus.htmlAudioSupported ? 'HTMLAudio ✓' : 'HTMLAudio ✗'} ·{' '}
              {audioStatus.webAudioSupported ? 'WebAudio ✓' : 'WebAudio ✗'} ·{' '}
              {audioStatus.supported ? 'SpeechSynthesis ✓' : 'SpeechSynthesis ✗'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium">
              Trạng thái khởi tạo giọng Native TTS
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100">
              {formatVoiceInitStatusVi(audioStatus.voiceInitStatus)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium">
              Số lượng giọng hệ thống phát hiện được
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100 tabular-nums">
              Tổng {audioStatus.totalVoicesCount} giọng ·{' '}
              {availableVoices.length} giọng tiếng Phổ thông tương thích
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium">
              Tên giọng &amp; Mã ngôn ngữ đang chọn
            </div>
            <div className="font-semibold text-stone-900 dark:text-slate-100">
              {audioStatus.voiceName
                ? `${audioStatus.voiceName} (${audioStatus.voiceLang})`
                : audioStatus.browserManagedConfirmed
                ? 'Trình duyệt tự quản lý (lang=zh-CN)'
                : 'Chưa có giọng được gán'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium">
              Nguồn phát âm đang kích hoạt
            </div>
            <div className="font-semibold text-[#059669] dark:text-emerald-400">
              {formatAudioSourcePriorityVi(audioStatus.selectedAudioSource)}
            </div>
          </div>

          <div className="sm:col-span-2 p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
            <div className="text-stone-500 dark:text-slate-400 font-medium">
              Lỗi phát âm gần nhất
            </div>
            <div className="font-medium text-stone-800 dark:text-slate-200">
              {audioStatus.lastErrorVi || 'Không có lỗi nào được ghi nhận.'}
            </div>
          </div>
        </div>

        {/* Detected Mandarin Voices List */}
        {availableVoices.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-700 dark:text-slate-300">
              Danh sách giọng tiếng Phổ thông tương thích phát hiện được ({availableVoices.length}):
            </div>
            <div className="max-h-40 overflow-y-auto rounded-xl border border-stone-200 dark:border-slate-800 divide-y divide-stone-100 dark:divide-slate-800 text-xs">
              {availableVoices.map((v) => (
                <div
                  key={v.voiceURI}
                  className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 bg-stone-50/50 dark:bg-slate-900/40"
                >
                  <div>
                    <span className="font-semibold text-stone-900 dark:text-slate-100">
                      {v.name}
                    </span>
                    <span className="ml-2 font-mono text-[11px] text-stone-500 dark:text-slate-400">
                      [{v.lang}]
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                      v.isMainland
                        ? 'bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'bg-blue-100/80 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                    }`}
                  >
                    {v.labelVi}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Controls: Refresh, Test Pronunciation, Stop */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefreshVoices}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold text-stone-800 dark:text-slate-100 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-stone-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Làm mới danh sách giọng</span>
          </button>

          <button
            type="button"
            onClick={handleRunDiagnosticsTest}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>Nghe thử phát âm tiếng Trung ({TEST_HANZI_PHRASE})</span>
          </button>

          <button
            type="button"
            onClick={handleStopAudio}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>Dừng âm thanh</span>
          </button>
        </div>

        {/* Feedback / Test Outcome */}
        {(audioFeedbackVi || diagTestOutcome || audioStatus.activeNoticeVi) && (
          <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-900/70 border border-stone-200 dark:border-slate-800 text-xs sm:text-sm text-stone-700 dark:text-slate-300">
            {diagTestOutcome?.messageVi ||
              audioFeedbackVi ||
              audioStatus.activeNoticeVi}
          </div>
        )}

        {/* User Confirmation Gate for Browser-Managed Mandarin Playback */}
        {(awaitingBrowserManagedConfirm ||
          (!audioStatus.mandarinVoiceAvailable &&
            audioStatus.browserManagedConfirmed)) && (
          <div className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 space-y-3 text-xs sm:text-sm">
            {audioStatus.browserManagedConfirmed && !awaitingBrowserManagedConfirm ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
                  <span>
                    Đã bật chế độ trình duyệt tự quản lý phát âm tiếng Trung (lang=zh-CN).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioService.setBrowserManagedConfirmed(false);
                    onUpdatePreferences({ browserManagedTtsConfirmed: false });
                    setAudioFeedbackVi(
                      'Đã tắt chế độ trình duyệt tự quản lý.'
                    );
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-stone-300 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Tắt chế độ này
                </button>
              </div>
            ) : (
              <>
                <div className="font-bold text-emerald-950 dark:text-emerald-100">
                  Xác nhận chất lượng phát âm thử nghiệm ({TEST_HANZI_PHRASE})
                </div>
                <p className="text-emerald-900 dark:text-emerald-200 leading-relaxed">
                  Vì trình duyệt không liệt kê sẵn tên giọng trong <code>getVoices()</code>, ứng dụng chỉ bật chế độ phát dự phòng này khi <strong>chính bạn xác nhận</strong> đã nghe đúng tiếng Trung Phổ thông (<em>&ldquo;Nǐ hǎo! Wǒ zhèngzài xuéxí Hànyǔ.&rdquo;</em>), không bị đọc nhầm sang tiếng Anh hoặc im lặng.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      audioService.setBrowserManagedConfirmed(true);
                      onUpdatePreferences({ browserManagedTtsConfirmed: true });
                      setAwaitingBrowserManagedConfirm(false);
                      setAudioFeedbackVi(
                        'Đã xác nhận! Toàn bộ nút phát âm Pinyin và Từ vựng đã được kích hoạt qua chế độ trình duyệt tự chọn giọng.'
                      );
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer"
                  >
                    Đúng, phát âm tiếng Trung chuẩn — Kích hoạt ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioService.setBrowserManagedConfirmed(false);
                      onUpdatePreferences({ browserManagedTtsConfirmed: false });
                      setAwaitingBrowserManagedConfirm(false);
                      setAudioFeedbackVi(
                        'Chế độ dự phòng chưa được bật. Vui lòng xem hướng dẫn cài đặt Google Speech Recognition & Synthesis bên dưới.'
                      );
                    }}
                    className="px-4 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-stone-300 dark:border-slate-700 rounded-xl cursor-pointer"
                  >
                    Không nghe thấy / Sai giọng
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Android Troubleshooting Instructions */}
        <div className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 bg-[#F8F7F2]/80 dark:bg-slate-900/50 space-y-2.5 text-xs sm:text-sm">
          <div className="font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#059669]" aria-hidden="true" />
            <span>
              Hướng dẫn cài đặt &amp; bật giọng tiếng Trung trên Android (bao gồm máy tính bảng Lenovo ZUX OS / ROM nội địa &amp; Chrome for Android)
            </span>
          </div>
          <ol className="list-decimal pl-5 space-y-1.5 text-stone-700 dark:text-slate-300 leading-relaxed">
            <li>
              Mở Google Play Store (hoặc kho ứng dụng tin cậy), cài đặt hoặc cập nhật ứng dụng <strong>Google Speech Recognition &amp; Synthesis</strong> (Dịch vụ Nhận dạng &amp; Tổng hợp giọng nói của Google).
            </li>
            <li>
              Vào <strong>Cài đặt Android (Settings)</strong> → <strong>Ngôn ngữ &amp; nhập liệu / Trợ năng</strong> → <strong>Đầu ra chuyển văn bản thành giọng nói (Text-to-speech output)</strong>.
            </li>
            <li>
              Chọn <strong>Công cụ ưu tiên (Preferred engine)</strong> là <strong>Speech Recognition and Synthesis from Google</strong> (hoặc bộ TTS tiếng Trung mặc định của máy).
            </li>
            <li>
              Nhấn biểu tượng bánh răng bên cạnh công cụ TTS → <strong>Cài đặt dữ liệu giọng nói (Install voice data)</strong> → tìm <strong>Chinese (China) / 中文（中国大陆）</strong> và tải về.
            </li>
            <li>
              Đóng hoàn toàn Chrome rồi mở lại trang này, nhấn <strong>Làm mới danh sách giọng</strong> hoặc nhấn <strong>Nghe thử phát âm tiếng Trung</strong> ở trên để xác nhận.
            </li>
          </ol>
        </div>

        {/* Optional Configurable Server-Side Mandarin TTS Provider */}
        <div className="pt-2 border-t border-stone-100 dark:border-slate-800 space-y-2">
          <label
            htmlFor="server-tts-endpoint"
            className="block text-xs font-semibold text-stone-700 dark:text-slate-300"
          >
            Nguồn TTS máy chủ tùy chọn (Không bắt buộc — dành cho người tự triển khai backend)
          </label>
          <p className="text-[11px] text-stone-500 dark:text-slate-400">
            Ứng dụng không yêu cầu API trả phí và không lưu khóa API trên trình duyệt. Nếu bạn tự vận hành một API đọc chữ Hán trả về âm thanh (ví dụ <code>/api/tts</code>), có thể điền địa chỉ tại đây làm lớp dự phòng bổ sung.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="server-tts-endpoint"
              type="url"
              value={serverEndpointDraft}
              onChange={(e) => setServerEndpointDraft(e.target.value)}
              placeholder="https://example.com/api/mandarin-tts (để trống nếu không dùng)"
              className="flex-1 min-w-[220px] px-3.5 py-2 text-xs rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-800 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-[#059669]"
            />
            <button
              type="button"
              onClick={handleSaveServerEndpoint}
              className="px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-slate-100 bg-stone-200/80 hover:bg-stone-300 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              Lưu nguồn TTS
            </button>
          </div>
          {serverEndpointSavedMsg && (
            <div className="text-xs text-[#059669] dark:text-emerald-400">
              {serverEndpointSavedMsg}
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Display & Study Goal Preferences */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-6 shadow-2xs">
        <h2 className="text-[20px] font-bold text-stone-900 dark:text-slate-100">
          4. Tùy chỉnh Giao diện &amp; Mục tiêu học tập
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Daily XP Goal */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300">
              Mục tiêu XP mỗi ngày
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {[30, 50, 100, 150].map((xpVal) => (
                <button
                  key={xpVal}
                  type="button"
                  onClick={() => onUpdatePreferences({ dailyGoalXp: xpVal })}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors tabular-nums ${
                    progress.preferences.dailyGoalXp === xpVal
                      ? 'bg-[#059669] text-white border-[#059669]'
                      : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                  }`}
                >
                  {xpVal} XP / ngày
                </button>
              ))}
            </div>
          </div>

          {/* Hanzi Font Size */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300">
              Kích thước hiển thị Chữ Hán (Hanzi)
            </label>
            <div className="flex items-center gap-2">
              {(
                [
                  { id: 'large', label: 'Cỡ lớn (Khuyên dùng cho người mới)' },
                  { id: 'normal', label: 'Cỡ tiêu chuẩn' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePreferences({ hanziSize: opt.id })}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                    progress.preferences.hanziSize === opt.id
                      ? 'bg-[#059669] text-white border-[#059669]'
                      : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Theme Mode */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300">
              Giao diện Sáng / Tối (Theme)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ theme: 'light' })}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  progress.preferences.theme === 'light'
                    ? 'bg-[#059669] text-white border-[#059669]'
                    : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Sáng ấm (Warm Light)</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ theme: 'dark' })}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  progress.preferences.theme === 'dark'
                    ? 'bg-[#059669] text-white border-[#059669]'
                    : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Tối dịu mắt (Dark Slate)</span>
              </button>
            </div>
          </div>

          {/* Default Pinyin & Translation toggles */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-700 dark:text-slate-300">
              Hiển thị mặc định trong Hội thoại &amp; Thẻ từ:
            </div>
            <div className="flex flex-col gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={progress.preferences.showPinyinDefault}
                  onChange={(e) =>
                    onUpdatePreferences({
                      showPinyinDefault: e.target.checked,
                    })
                  }
                  className="rounded border-stone-300 text-[#059669] focus:ring-[#059669]"
                />
                <span>Luôn hiện Pinyin có dấu thanh điệu</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={progress.preferences.showTranslationDefault}
                  onChange={(e) =>
                    onUpdatePreferences({
                      showTranslationDefault: e.target.checked,
                    })
                  }
                  className="rounded border-stone-300 text-[#059669] focus:ring-[#059669]"
                />
                <span>Luôn hiện bản dịch tiếng Việt trong Hội thoại</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Export / Import JSON Progress & Versioned Migration Rollback */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-5 shadow-2xs">
        <div className="space-y-1">
          <h2 className="text-[20px] font-bold text-stone-900 dark:text-slate-100">
            5. Sao lưu, Di trú phiên bản &amp; Khôi phục Tiến độ (JSON Export / Import)
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
            Toàn bộ dữ liệu tiến độ được lưu cục bộ trên trình duyệt (localStorage schema <strong className="font-mono-num">v{CURRENT_SCHEMA_VERSION}</strong>). Khi nâng cấp từ v1 lên v2, hệ thống tự động tạo bản sao lưu an toàn tại khóa <code className="font-mono-num">{BACKUP_V1_STORAGE_KEY}</code> và giữ nguyên tiến độ các bài cũ mà không cộng khống bài mới.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Tải xuống tệp sao lưu (.json)</span>
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl cursor-pointer transition-colors">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Chọn tệp JSON từ máy...</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>

          {hasV1Backup && (
            <button
              type="button"
              onClick={handleRollbackV1}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Khôi phục bản sao lưu tự động v1</span>
            </button>
          )}
        </div>

        {/* Manual JSON Paste & Validation Box */}
        <div className="space-y-2 pt-2">
          <label
            htmlFor="import-json-textarea"
            className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-300"
          >
            Hoặc dán trực tiếp chuỗi JSON sao lưu (hỗ trợ cả v1 và v2) vào ô dưới đây để kiểm tra và khôi phục:
          </label>
          <textarea
            id="import-json-textarea"
            rows={4}
            value={importJsonText}
            onChange={(e) => setImportJsonText(e.target.value)}
            placeholder='{"version": 2, "completedLessonIds": [...], "totalXp": 50, ...}'
            className="w-full p-3 text-xs font-mono-num rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-[#059669]"
          />
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => validateAndApplyImport(importJsonText)}
              className="px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-stone-800 dark:text-slate-100 bg-stone-200/80 hover:bg-stone-300 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
            >
              Kiểm tra &amp; Nhập dữ liệu JSON
            </button>
          </div>

          {importStatus && (
            <div
              className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-start gap-2 ${
                importStatus.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800'
              }`}
            >
              {importStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{importStatus.messageVi}</span>
            </div>
          )}
        </div>
      </section>

      {/* Public Beta Information & Curriculum Scope Transparency */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[20px] font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
            <Info className="w-5 h-5 text-[#059669]" aria-hidden="true" />
            <span>6. Thông tin Phiên bản Public Beta &amp; Minh bạch Lộ trình</span>
          </h2>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-mono font-bold">
            {APP_RELEASE_VERSION} (Phase 03)
          </span>
        </div>

        <p className="text-sm sm:text-[15px] text-stone-600 dark:text-slate-300 leading-relaxed">
          Ứng dụng được xây dựng theo khung tham chiếu <strong>HSK 2.0 (6 cấp)</strong> dành cho người Việt tự học từ số 0: hoàn thiện trọn vẹn <strong>Level 0 (10 bài Pinyin)</strong> và <strong>HSK 1 (15 bài học)</strong>, hỗ trợ tùy chọn Đăng nhập Google và đồng bộ tiến độ đa thiết bị qua Google Drive <code>appDataFolder</code>. Các cấp độ HSK 2 (300 từ tích lũy) và HSK 3 (600 từ tích lũy) đang được phát triển cho giai đoạn tiếp theo.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800">
            <div className="text-stone-500 dark:text-slate-400">Từ vựng HSK 1 &amp; Thiết yếu</div>
            <div className="font-bold text-stone-900 dark:text-slate-100 tabular-nums mt-0.5">
              {OFFICIAL_HSK1_VOCABULARY.length} HSK 1 + {SUPPLEMENTARY_HSK1_VOCABULARY.length} bổ trợ + {ESSENTIAL_CHINESE_NEW_ENTRIES.length} thiết yếu
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800">
            <div className="text-stone-500 dark:text-slate-400">Bài học hoàn chỉnh</div>
            <div className="font-bold text-stone-900 dark:text-slate-100 tabular-nums mt-0.5">
              10 Pinyin + 15 HSK 1
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800">
            <div className="text-stone-500 dark:text-slate-400">Ghép câu &amp; Hội thoại</div>
            <div className="font-bold text-stone-900 dark:text-slate-100 tabular-nums mt-0.5">
              {SENTENCE_EXERCISES.length} câu · {DIALOGUES.length} hội thoại
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800">
            <div className="text-stone-500 dark:text-slate-400">Đề thực hành HSK 1</div>
            <div className="font-bold text-stone-900 dark:text-slate-100 tabular-nums mt-0.5">
              {HSK1_PRACTICE_ASSESSMENTS.length} bộ đề (6 kỹ năng)
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/60 border border-stone-200/80 dark:border-slate-800 space-y-2 text-xs text-stone-700 dark:text-slate-300">
          <div className="font-bold text-stone-900 dark:text-slate-100">
            Các giới hạn đã biết trong bản Public Beta ({APP_RELEASE_VERSION}):
          </div>
          <ul className="list-disc pl-5 space-y-1 leading-relaxed">
            <li>
              <strong>Phát âm phụ thuộc TTS của thiết bị/trình duyệt:</strong> Chất lượng giọng đọc zh-CN khác nhau giữa Windows, macOS, iOS và Android (xem mục 3 để chẩn đoán &amp; khắc phục).
            </li>
            <li>
              <strong>Phiên đồng bộ Google Drive an toàn theo bộ nhớ RAM:</strong> Token truy cập Google Drive không lưu trong localStorage nên sẽ cần cấp lại nhanh sau khi tải lại trang hoặc hết hạn (~1 giờ). Đồng bộ dùng kiểm tra phiên bản tối ưu (optimistic merge-retry) chứ không dùng khóa máy chủ nguyên tử.
            </li>
            <li>
              <strong>Đề kiểm tra thực hành:</strong> 3 bộ đề HSK 1 là tài liệu tự đánh giá nguyên bản, không phải đề thi cấp chứng chỉ HSK chính thức.
            </li>
          </ul>
        </div>

        <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/30 space-y-2 text-xs sm:text-sm">
          <div className="font-bold text-emerald-950 dark:text-emerald-200">
            Đóng góp phản hồi thử nghiệm (Public Beta Feedback)
          </div>
          <p className="text-emerald-900/90 dark:text-emerald-200/90 leading-relaxed">
            Nếu bạn phát hiện lỗi chính tả tiếng Việt, thanh điệu Pinyin, lỗi phát âm trên thiết bị di động hoặc có góp ý cải thiện trải nghiệm học HSK 1, chúng tôi rất mong nhận được phản hồi từ bạn.
          </p>
          {feedbackUrl ? (
            <a
              href={feedbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
            >
              <span>Gửi phản hồi Public Beta</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : (
            <p className="text-xs text-stone-600 dark:text-slate-400">
              Liên kết biểu mẫu phản hồi ngoài (<code>VITE_FEEDBACK_URL</code>) hiện chưa được cấu hình cho bản triển khai này.
            </p>
          )}
        </div>

        {/* Google Auth Phase 03 Diagnostics & Legal Links */}
        <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/60 border border-stone-200/80 dark:border-slate-800 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-stone-900 dark:text-slate-100 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#059669]" aria-hidden="true" />
              <span>Cấu hình Google OAuth &amp; Quyền riêng tư (Phase 03)</span>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-stone-200/80 dark:bg-slate-800 text-stone-700 dark:text-slate-300 font-semibold">
              {googleAuthReadiness.loginEnabled
                ? 'Google Identity Services: Sẵn sàng'
                : 'Chế độ Khách (Guest Mode)'}
            </span>
          </div>

          <p className="text-stone-700 dark:text-slate-300 leading-relaxed">
            {googleAuthReadiness.diagnosticMessageVi}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-stone-600 dark:text-slate-400">
            <div className="p-2.5 rounded-lg bg-white dark:bg-[#131F2E] border border-stone-200/70 dark:border-slate-800">
              <span className="font-semibold text-stone-800 dark:text-slate-200 block">
                Biến môi trường VITE_GOOGLE_CLIENT_ID
              </span>
              <span className="font-mono">
                {googleAuthReadiness.status === 'ready'
                  ? `${googleAuthReadiness.maskedClientId} (hợp lệ · sẵn sàng đăng nhập)`
                  : googleAuthReadiness.status === 'invalid_format'
                  ? 'Định dạng không hợp lệ (đã chuyển an toàn sang Chế độ Khách)'
                  : 'Chưa cấu hình (ứng dụng hoạt động bình thường ở Chế độ Khách)'}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-[#131F2E] border border-stone-200/70 dark:border-slate-800">
              <span className="font-semibold text-stone-800 dark:text-slate-200 block">
                Phạm vi OAuth tối thiểu (tách biệt 2 bước)
              </span>
              <span className="font-mono">
                Bước 1: {googleAuthReadiness.plannedInitialScopes.join(', ')} · Bước 2 (tùy chọn): drive.appdata
              </span>
            </div>
          </div>

          {googleAuthReadiness.warnings.length > 0 && (
            <div className="p-2.5 rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 space-y-1">
              {googleAuthReadiness.warnings.map((w, idx) => (
                <p key={idx} className="leading-relaxed">
                  {w}
                </p>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href="/privacy"
              onClick={(e) => {
                if (
                  onOpenLegalPage &&
                  !e.metaKey &&
                  !e.ctrlKey &&
                  !e.shiftKey &&
                  !e.altKey
                ) {
                  e.preventDefault();
                  onOpenLegalPage('privacy');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#059669] text-stone-800 dark:text-slate-200 font-semibold transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
              <span>Chính sách Quyền riêng tư (/privacy)</span>
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                if (
                  onOpenLegalPage &&
                  !e.metaKey &&
                  !e.ctrlKey &&
                  !e.shiftKey &&
                  !e.altKey
                ) {
                  e.preventDefault();
                  onOpenLegalPage('terms');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#059669] text-stone-800 dark:text-slate-200 font-semibold transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
              <span>Điều khoản sử dụng (/terms)</span>
            </a>
          </div>
        </div>
      </section>

      {/* Reset Local Progress with Explicit Confirmation */}
      <section className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-[#131F2E] p-6 space-y-4 shadow-2xs">
        <div className="space-y-1">
          <h2 className="text-[20px] font-bold text-red-700 dark:text-[#F87171]">
            7. Đặt lại tiến độ cục bộ trên thiết bị này (Reset Local Progress)
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
            Xóa toàn bộ điểm XP, chuỗi ngày học (Streak), bài học đã hoàn thành và lịch ôn tập cục bộ trên trình duyệt này. Hành động này không tự động xóa dữ liệu trên Google Drive (dùng nút Xóa dữ liệu đám mây ở mục 1 nếu bạn muốn xóa trên Drive).
          </p>
        </div>

        {!showResetConfirm ? (
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-red-800 dark:text-red-300 bg-red-50 hover:bg-red-100 dark:bg-red-950/50 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-800 rounded-xl transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Đặt lại toàn bộ dữ liệu học tập...</span>
          </button>
        ) : (
          <div className="p-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/50 space-y-3">
            <div className="text-xs sm:text-sm font-semibold text-red-950 dark:text-red-200">
              Bạn có chắc chắn muốn xóa toàn bộ tiến độ hiện tại không? Hành động này không thể hoàn tác nếu bạn chưa tải tệp sao lưu JSON.
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-red-700 hover:bg-red-800 rounded-xl transition-colors"
              >
                Xác nhận xóa & Đặt lại về 0
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-xl"
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
