/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Home,
  Map,
  Compass,
  BookOpen,
  RotateCcw,
  Layers,
  MessageSquare,
  Grid,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  Flame,
  PanelLeftClose,
  PanelLeftOpen,
  VolumeX,
  ClipboardCheck,
  User,
} from 'lucide-react';
import { AccountSidebarCard, UserAvatar } from './components/AccountSidebarCard';
import { AssessmentsView } from './components/AssessmentsView';
import {
  DriveConsentModal,
  LoginModal,
  MigrationConfirmModal,
} from './components/AuthAccountModal';
import { ConversationsView } from './components/ConversationsView';
import { CurriculumView } from './components/CurriculumView';
import { DashboardView } from './components/DashboardView';
import { HanziExplorerView } from './components/HanziExplorerView';
import {
  PrivacyPolicyView,
  TermsOfServiceView,
} from './components/LegalPagesView';
import { PinyinLabView } from './components/PinyinLabView';
import { ReviewView } from './components/ReviewView';
import { SentenceBuilderView } from './components/SentenceBuilderView';
import { SettingsView } from './components/SettingsView';
import { VocabularyView } from './components/VocabularyView';
import { evaluateGoogleAuthReadiness } from './config/googleAuthConfig';
import { validateCurriculumIntegrity } from './data/curriculumData';
import {
  createDefaultAccountSyncMeta,
  loadAccountSyncMeta,
  loadLocalRecoverySnapshots,
  loadProgressForNamespace,
  saveAccountSyncMeta,
  saveProgressForNamespace,
} from './services/accountStorageService';
import { audioService, AudioSystemStatus } from './services/audioService';
import { cloudSyncService, CloudSyncError } from './services/cloudSyncService';
import {
  authorizeGoogleDriveAppData,
  clearInMemoryDriveToken,
  disconnectGoogleDriveSession,
  GoogleAuthError,
  hasInMemoryDriveToken,
  restoreApplicationSession,
  restoreSavedGoogleProfileSession,
  signInWithGoogleIdentity,
  signOutGoogleSession,
} from './services/googleAuthService';
import {
  awardIdempotentActivityXp,
  createDefaultUserProgress,
  markLessonCompleted,
  recordItemReview,
} from './services/storageService';
import {
  AccountSyncMeta,
  APP_RELEASE_VERSION,
  AuthBackendMode,
  AuthSessionTrust,
  CloudSyncStatusCode,
  GoogleAccountProfile,
  LocalRecoverySnapshot,
  MigrationDecision,
  MigrationPlan,
} from './types/authSync';
import {
  AssessmentRecord,
  NavigationTab,
  ReviewRating,
  UserPreferences,
  UserProgress,
} from './types/curriculum';
import {
  calculateStreakDays,
  createInitialReviewState,
  getLocalCalendarDate,
  isReviewDue,
} from './utils/srsScheduler';

interface NavItemConfig {
  id: NavigationTab;
  labelVi: string;
  icon: React.FC<{ className?: string }>;
  isPrimaryFive: boolean;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', labelVi: 'Trang chủ', icon: Home, isPrimaryFive: true },
  { id: 'curriculum', labelVi: 'Lộ trình', icon: Map, isPrimaryFive: true },
  { id: 'pinyin', labelVi: 'Pinyin', icon: Compass, isPrimaryFive: true },
  { id: 'vocabulary', labelVi: 'Từ vựng', icon: BookOpen, isPrimaryFive: true },
  { id: 'review', labelVi: 'Ôn tập', icon: RotateCcw, isPrimaryFive: true },
  { id: 'sentences', labelVi: 'Ghép câu', icon: Layers, isPrimaryFive: false },
  {
    id: 'conversations',
    labelVi: 'Hội thoại',
    icon: MessageSquare,
    isPrimaryFive: false,
  },
  {
    id: 'assessments',
    labelVi: 'Kiểm tra HSK 1',
    icon: ClipboardCheck,
    isPrimaryFive: false,
  },
  { id: 'hanzi', labelVi: 'Bộ thủ Hán tự', icon: Grid, isPrimaryFive: false },
  { id: 'settings', labelVi: 'Cài đặt', icon: Settings, isPrimaryFive: false },
];

type LegalPageRoute = 'privacy' | 'terms' | null;

function resolveLegalRouteFromPathname(pathname: string): LegalPageRoute {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  if (normalized === '/privacy') return 'privacy';
  if (normalized === '/terms') return 'terms';
  return null;
}

function safeUpdateBrowserPath(targetPath: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  } catch {
    // Ignore history API errors in restricted preview/sandbox environments
  }
}

const SYNC_DEBOUNCE_MS = 2500;

function deriveSyncStatus(
  account: GoogleAccountProfile | null,
  meta: AccountSyncMeta,
  hasValidDriveAuth?: boolean
): CloudSyncStatusCode {
  if (!account || !meta.driveEnabled) {
    return 'disabled';
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'offline';
  }
  const tokenReady =
    typeof hasValidDriveAuth === 'boolean'
      ? hasValidDriveAuth
      : hasInMemoryDriveToken(account.sub);
  if (!tokenReady) {
    return 'reauth_required';
  }
  if (meta.dirty || !meta.lastSyncedAt) {
    return 'pending';
  }
  return 'synced';
}

export default function App() {
  const googleAuthReadiness = evaluateGoogleAuthReadiness();

  const [activeAccount, setActiveAccount] = useState<GoogleAccountProfile | null>(
    () => restoreSavedGoogleProfileSession()
  );
  // Strictly separate cached display profile from verified authentication!
  const [sessionTrust, setSessionTrust] = useState<AuthSessionTrust>(() =>
    restoreSavedGoogleProfileSession() ? 'cached_unverified' : 'none'
  );
  const [backendMode, setBackendMode] = useState<AuthBackendMode>('unknown');
  const [driveRevoked, setDriveRevoked] = useState(false);

  const [progress, setProgress] = useState<UserProgress>(() =>
    loadProgressForNamespace(restoreSavedGoogleProfileSession()?.sub ?? null)
  );
  const [syncMeta, setSyncMeta] = useState<AccountSyncMeta>(() => {
    const restored = restoreSavedGoogleProfileSession();
    return restored
      ? loadAccountSyncMeta(restored.sub)
      : createDefaultAccountSyncMeta();
  });
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatusCode>(() => {
    const cached = restoreSavedGoogleProfileSession();
    if (cached || googleAuthReadiness.loginEnabled) {
      return 'restoring_session';
    }
    return 'disabled';
  });
  const [syncFeedbackVi, setSyncFeedbackVi] = useState<string | null>(null);
  const [recoverySnapshots, setRecoverySnapshots] = useState<
    LocalRecoverySnapshot[]
  >(() => loadLocalRecoverySnapshots(restoreSavedGoogleProfileSession()?.sub ?? null));

  // Auth & Cloud Sync modal state
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [driveConsentOpen, setDriveConsentOpen] = useState(false);
  const [migrationPlan, setMigrationPlan] = useState<MigrationPlan | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authErrorVi, setAuthErrorVi] = useState<string | null>(null);
  const [driveConsentErrorVi, setDriveConsentErrorVi] = useState<string | null>(
    null
  );
  const [migrationErrorVi, setMigrationErrorVi] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [activeLegalPage, setActiveLegalPage] = useState<LegalPageRoute>(() =>
    typeof window !== 'undefined'
      ? resolveLegalRouteFromPathname(window.location.pathname)
      : null
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [vocabScopeRequest, setVocabScopeRequest] = useState<{
    scope: 'all' | 'official' | 'essential' | 'supplementary';
    nonce: number;
  }>({ scope: 'all', nonce: 0 });
  const [mobileMoreMenuOpen, setMobileMoreMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(() =>
    audioService.getStatus()
  );
  const [audioNoticeDismissed, setAudioNoticeDismissed] = useState(false);

  // Refs to keep debounced sync & window event listeners fresh without stale closures
  const activeAccountRef = useRef<GoogleAccountProfile | null>(activeAccount);
  const progressRef = useRef<UserProgress>(progress);
  const syncMetaRef = useRef<AccountSyncMeta>(syncMeta);
  const backendModeRef = useRef<AuthBackendMode>(backendMode);
  const debounceTimerRef = useRef<number | null>(null);

  activeAccountRef.current = activeAccount;
  progressRef.current = progress;
  syncMetaRef.current = syncMeta;
  backendModeRef.current = backendMode;

  const cancelPendingDebouncedSync = useCallback(() => {
    if (debounceTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const refreshRecoverySnapshots = useCallback((accountSub: string | null) => {
    setRecoverySnapshots(loadLocalRecoverySnapshots(accountSub));
  }, []);

  const runCloudSync = useCallback(
    async (options?: { forceUpload?: boolean; reason?: string }) => {
      const account = activeAccountRef.current;
      const meta = syncMetaRef.current;
      const currentProgress = progressRef.current;

      if (!account || !meta.driveEnabled) {
        setSyncStatus('disabled');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncStatus('offline');
        return;
      }

      // In client-only GIS mode, never pretend we can silently refresh a wiped RAM token
      if (
        !hasInMemoryDriveToken(account.sub) &&
        backendModeRef.current !== 'server_session'
      ) {
        setSyncStatus('reauth_required');
        return;
      }

      setSyncStatus('syncing');
      setSyncFeedbackVi(null);

      const res = await cloudSyncService.syncAccountProgress(
        account.sub,
        currentProgress,
        options
      );

      // Guard against account switches while sync was in-flight
      if (activeAccountRef.current?.sub !== account.sub) {
        return;
      }

      syncMetaRef.current = res.meta;
      setSyncMeta(res.meta);
      setSyncStatus(res.status);
      setDriveRevoked(Boolean(res.driveRevoked));
      refreshRecoverySnapshots(account.sub);

      if (res.ok && res.progress) {
        progressRef.current = res.progress;
        setProgress(res.progress);
        if (res.hadConflict) {
          setSyncFeedbackVi(
            'Đã gộp tiến độ từ nhiều thiết bị và lưu bản sao lưu khôi phục cục bộ cho thẻ SRS xung đột.'
          );
        }
      } else if (!res.ok && res.messageVi) {
        setSyncFeedbackVi(res.messageVi);
      }
    },
    [refreshRecoverySnapshots]
  );

  const scheduleDebouncedSync = useCallback(
    (reason: string) => {
      if (typeof window === 'undefined') return;
      cancelPendingDebouncedSync();
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void runCloudSync({ reason });
      }, SYNC_DEBOUNCE_MS);
    },
    [cancelPendingDebouncedSync, runCloudSync]
  );

  /**
   * 9-Step StrictMode-safe Startup & Reload Restoration Sequence:
   * 1. Restore & validate authenticated session (GET /api/auth/session) without opening popups.
   * 2. Identify active Google account (`sub`) cleanly.
   * 3. Load account-specific persisted sync preference (`AccountSyncMeta`).
   * 4. Check whether Drive authorization was restored securely (server HttpOnly refresh) or needs manual reconnect.
   * 5. Retrieve cloud progress BEFORE uploading anything; never overwrite cloud with empty local state.
   * 6. Update UI strictly from actual Drive outcomes (never fake "Đã đồng bộ" or reset to "Bật đồng bộ").
   */
  useEffect(() => {
    let cancelled = false;

    const restoreOnMount = async () => {
      setSyncStatus('restoring_session');
      const restored = await restoreApplicationSession();
      if (cancelled) return;

      backendModeRef.current = restored.backendMode;
      setBackendMode(restored.backendMode);
      setSessionTrust(restored.sessionTrust);
      setDriveRevoked(restored.driveRevoked);

      if (!restored.account) {
        const guestProgress = loadProgressForNamespace(null);
        const defaultMeta = createDefaultAccountSyncMeta();
        activeAccountRef.current = null;
        progressRef.current = guestProgress;
        syncMetaRef.current = defaultMeta;
        setActiveAccount(null);
        setProgress(guestProgress);
        setSyncMeta(defaultMeta);
        setSyncStatus('disabled');
        refreshRecoverySnapshots(null);
        return;
      }

      const account = restored.account;
      const acctProgress = loadProgressForNamespace(account.sub);
      const acctMeta = loadAccountSyncMeta(account.sub);

      activeAccountRef.current = account;
      progressRef.current = acctProgress;
      syncMetaRef.current = acctMeta;

      setActiveAccount(account);
      setProgress(acctProgress);
      setSyncMeta(acctMeta);
      refreshRecoverySnapshots(account.sub);

      if (!acctMeta.driveEnabled) {
        setSyncStatus('disabled');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncStatus('offline');
        return;
      }

      if (!restored.driveAuthorized) {
        if (restored.driveRevoked) {
          setSyncStatus('reauth_required');
          setSyncFeedbackVi(
            'Quyền truy cập Google Drive đã bị thu hồi từ tài khoản Google. Vui lòng bấm "Kết nối lại Google Drive" để tiếp tục đồng bộ.'
          );
          return;
        }
        if (restored.transientError) {
          setSyncStatus('error');
          setSyncFeedbackVi(
            'Không thể khôi phục kết nối Google Drive do lỗi mạng tạm thời. Tiến độ cục bộ vẫn được giữ nguyên.'
          );
          return;
        }
        // Drive sync preference IS enabled, but no RAM token exists (e.g. client_gis_only F5 reload).
        // Never open an automatic popup and NEVER reset UI to "Bật đồng bộ".
        setSyncStatus('reauth_required');
        return;
      }

      // Server-backed session silently restored a valid short-lived Drive access token!
      setSyncStatus('connecting_drive');
      try {
        if (!acctMeta.migrationCompleted) {
          const plan = await cloudSyncService.inspectMigrationPlan(
            account.sub,
            acctProgress
          );
          if (cancelled || activeAccountRef.current?.sub !== account.sub) return;

          if (plan.scenario === 'restore_cloud_to_empty_local') {
            setSyncStatus('syncing');
            const res = await cloudSyncService.executeMigrationDecision(
              account.sub,
              plan,
              'use_cloud'
            );
            if (cancelled || activeAccountRef.current?.sub !== account.sub) return;
            if (res.progress) {
              progressRef.current = res.progress;
              setProgress(res.progress);
            }
            syncMetaRef.current = res.meta;
            setSyncMeta(res.meta);
            setSyncStatus(res.status);
            refreshRecoverySnapshots(account.sub);
          } else if (plan.scenario === 'both_empty') {
            setSyncStatus('syncing');
            const res = await cloudSyncService.executeMigrationDecision(
              account.sub,
              plan,
              'upload_local'
            );
            if (cancelled || activeAccountRef.current?.sub !== account.sub) return;
            if (res.progress) {
              progressRef.current = res.progress;
              setProgress(res.progress);
            }
            syncMetaRef.current = res.meta;
            setSyncMeta(res.meta);
            setSyncStatus(res.status);
            refreshRecoverySnapshots(account.sub);
          } else {
            // Both non-empty or local non-empty with empty cloud -> ask user explicitly!
            setMigrationPlan(plan);
            setSyncStatus('pending');
          }
          return;
        }

        await runCloudSync({ reason: 'startup_restore' });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof CloudSyncError) {
          if (err.code === 'OFFLINE') {
            setSyncStatus('offline');
          } else if (
            err.code === 'TOKEN_EXPIRED' ||
            err.code === 'PERMISSION_DENIED'
          ) {
            setDriveRevoked(
              Boolean(err.revoked || err.code === 'PERMISSION_DENIED')
            );
            setSyncStatus('reauth_required');
          } else {
            setSyncStatus('error');
          }
          setSyncFeedbackVi(err.messageVi);
        } else {
          setSyncStatus('error');
          setSyncFeedbackVi(
            'Không thể hoàn tất khôi phục đồng bộ Google Drive lúc này. Dữ liệu cục bộ vẫn an toàn.'
          );
        }
      }
    };

    void restoreOnMount();
    return () => {
      cancelled = true;
    };
  }, [refreshRecoverySnapshots, runCloudSync]);

  /**
   * Local-first progress mutation pipeline:
   * 1) Updates UI state and writes immediately to the active namespace (Guest OR Google sub).
   * 2) If signed in with Drive enabled, persists `dirty = true` and schedules a debounced sync.
   */
  const commitProgressMutation = useCallback(
    (updater: (prev: UserProgress) => UserProgress, reason: string) => {
      const prev = progressRef.current;
      const next = updater(prev);
      if (next === prev) return;

      progressRef.current = next;
      setProgress(next);

      const account = activeAccountRef.current;
      saveProgressForNamespace(account?.sub ?? null, next);

      if (account && syncMetaRef.current.driveEnabled) {
        const nextMeta: AccountSyncMeta = {
          ...syncMetaRef.current,
          dirty: true,
          pendingReason: reason,
        };
        syncMetaRef.current = nextMeta;
        setSyncMeta(nextMeta);
        saveAccountSyncMeta(account.sub, nextMeta);

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setSyncStatus('offline');
        } else if (
          !hasInMemoryDriveToken(account.sub) &&
          backendModeRef.current !== 'server_session'
        ) {
          setSyncStatus('reauth_required');
        } else {
          setSyncStatus('pending');
          scheduleDebouncedSync(reason);
        }
      }
    },
    [scheduleDebouncedSync]
  );

  // Clean up pending debounce timer on unmount
  useEffect(() => {
    return () => cancelPendingDebouncedSync();
  }, [cancelPendingDebouncedSync]);

  // Multi-device foreground & network reconnect sync triggers
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const account = activeAccountRef.current;
      const meta = syncMetaRef.current;
      if (!account || !meta.driveEnabled) return;
      if (navigator.onLine === false) {
        setSyncStatus('offline');
        return;
      }
      if (
        hasInMemoryDriveToken(account.sub) ||
        backendModeRef.current === 'server_session'
      ) {
        void runCloudSync({ reason: 'tab_visible' });
      } else {
        setSyncStatus('reauth_required');
      }
    };

    const handleOnline = () => {
      const account = activeAccountRef.current;
      const meta = syncMetaRef.current;
      if (!account || !meta.driveEnabled) return;
      if (
        hasInMemoryDriveToken(account.sub) ||
        backendModeRef.current === 'server_session'
      ) {
        void runCloudSync({ reason: 'network_online' });
      } else {
        setSyncStatus('reauth_required');
      }
    };

    const handleOffline = () => {
      const account = activeAccountRef.current;
      const meta = syncMetaRef.current;
      if (!account || !meta.driveEnabled) return;
      cancelPendingDebouncedSync();
      setSyncStatus('offline');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [cancelPendingDebouncedSync, runCloudSync]);

  // Sync /privacy and /terms with browser back/forward navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      setActiveLegalPage(resolveLegalRouteFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Subscribe to audio system status
  useEffect(() => {
    return audioService.subscribe(setAudioStatus);
  }, []);

  // Validate curriculum IDs and references at startup
  useEffect(() => {
    const integrity = validateCurriculumIntegrity();
    if (!integrity.valid) {
      console.warn('Curriculum validation warnings:', integrity.warnings);
    }
  }, []);

  // Sync light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (progress.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [progress.preferences.theme]);

  // Sync preferred Mandarin voice, playback speed, browser-managed flag, and optional server TTS endpoint with audioService
  useEffect(() => {
    audioService.setPreferredVoice(
      progress.preferences.preferredVoiceURI ?? null
    );
    audioService.setPlaybackRate(progress.preferences.audioSpeed);
    audioService.setAudioMode(progress.preferences.audioMode ?? 'auto');
    audioService.setBrowserManagedConfirmed(
      Boolean(progress.preferences.browserManagedTtsConfirmed)
    );
    audioService.setServerTtsEndpoint(
      progress.preferences.serverTtsEndpoint ?? null
    );
  }, [
    progress.preferences.preferredVoiceURI,
    progress.preferences.audioSpeed,
    progress.preferences.audioMode,
    progress.preferences.browserManagedTtsConfirmed,
    progress.preferences.serverTtsEndpoint,
  ]);

  const todayIso = getLocalCalendarDate();
  const dueReviewsCount = Object.values(progress.reviewStates).filter((st) =>
    isReviewDue(st, todayIso)
  ).length;
  const streakDays = calculateStreakDays(progress.xpByDate, todayIso);
  const todayXp = progress.xpByDate[todayIso] || 0;

  const handleNavigate = (tab: NavigationTab) => {
    audioService.stop();
    if (activeLegalPage !== null) {
      setActiveLegalPage(null);
      safeUpdateBrowserPath('/');
    }
    setActiveTab(tab);
    setMobileMoreMenuOpen(false);
    if (tab !== 'curriculum') {
      setSelectedLessonId(null);
    }
  };

  const handleOpenLegalPage = (page: 'privacy' | 'terms') => {
    audioService.stop();
    setActiveLegalPage(page);
    setMobileMoreMenuOpen(false);
    safeUpdateBrowserPath(`/${page}`);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenAudioDiagnostics = () => {
    audioService.stop();
    if (activeLegalPage !== null) {
      setActiveLegalPage(null);
      safeUpdateBrowserPath('/');
    }
    setActiveTab('settings');
    setMobileMoreMenuOpen(false);
    setSelectedLessonId(null);
    window.setTimeout(() => {
      document
        .getElementById('audio-diagnostics-panel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleOpenLesson = (lessonId: string) => {
    audioService.stop();
    if (activeLegalPage !== null) {
      setActiveLegalPage(null);
      safeUpdateBrowserPath('/');
    }
    setSelectedLessonId(lessonId);
    setActiveTab('curriculum');
    setMobileMoreMenuOpen(false);
  };

  const handleExploreEssentialChinese = () => {
    audioService.stop();
    if (activeLegalPage !== null) {
      setActiveLegalPage(null);
      safeUpdateBrowserPath('/');
    }
    setVocabScopeRequest((prev) => ({
      scope: 'essential',
      nonce: prev.nonce + 1,
    }));
    setActiveTab('vocabulary');
    setMobileMoreMenuOpen(false);
    setSelectedLessonId(null);
  };

  const handleCompleteLesson = (lessonId: string, vocabIds: string[]) => {
    commitProgressMutation(
      (prev) =>
        markLessonCompleted(prev, lessonId, vocabIds, getLocalCalendarDate())
          .updated,
      'lesson_complete'
    );
  };

  const handleAwardActivityXp = (activityId: string, xpAmount: number) => {
    commitProgressMutation(
      (prev) =>
        awardIdempotentActivityXp(
          prev,
          activityId,
          xpAmount,
          getLocalCalendarDate()
        ).updated,
      'activity_xp'
    );
  };

  const handleToggleFavoriteVocab = (vocabId: string) => {
    const nowIso = new Date().toISOString();
    commitProgressMutation((prev) => {
      const exists = prev.favoriteVocabIds.includes(vocabId);
      const nextFavs = exists
        ? prev.favoriteVocabIds.filter((id) => id !== vocabId)
        : [...prev.favoriteVocabIds, vocabId];

      const nextUpdatedAt = { ...(prev.favoriteUpdatedAt || {}) };
      const nextRemovedAt = { ...(prev.favoriteRemovedAt || {}) };

      if (exists) {
        nextRemovedAt[vocabId] = nowIso;
      } else {
        nextUpdatedAt[vocabId] = nowIso;
      }

      return {
        ...prev,
        favoriteVocabIds: nextFavs,
        favoriteUpdatedAt: nextUpdatedAt,
        favoriteRemovedAt: nextRemovedAt,
      };
    }, 'favorite_toggle');
  };

  const handleAddVocabToReviewQueue = (vocabId: string) => {
    const today = getLocalCalendarDate();
    const nowIso = new Date().toISOString();
    commitProgressMutation((prev) => {
      if (prev.reviewStates[vocabId]) return prev;
      return {
        ...prev,
        reviewStates: {
          ...prev.reviewStates,
          [vocabId]: {
            ...createInitialReviewState(vocabId, 'vocab', today),
            revision: 1,
            historyCount: 0,
            updatedAt: nowIso,
          },
        },
      };
    }, 'review_queue_add');
  };

  const handleMarkVocabLearned = (vocabId: string) => {
    commitProgressMutation(
      (prev) =>
        recordItemReview(prev, vocabId, 'vocab', 'good', getLocalCalendarDate())
          .updated,
      'vocab_mark_learned'
    );
  };

  const handleSeedStarterReviewSet = (vocabIds: string[]) => {
    const today = getLocalCalendarDate();
    const nowIso = new Date().toISOString();
    commitProgressMutation((prev) => {
      const nextStates = { ...prev.reviewStates };
      for (const id of vocabIds) {
        const existing = nextStates[id];
        nextStates[id] = {
          ...(existing || createInitialReviewState(id, 'vocab', today)),
          dueDateIso: today,
          revision: (existing?.revision ?? 0) + 1,
          updatedAt: nowIso,
        };
      }
      return {
        ...prev,
        reviewStates: nextStates,
      };
    }, 'review_seed');
  };

  const handleRateReviewItem = (
    itemId: string,
    itemType: 'vocab' | 'exercise',
    rating: ReviewRating
  ) => {
    commitProgressMutation(
      (prev) =>
        recordItemReview(prev, itemId, itemType, rating, getLocalCalendarDate())
          .updated,
      'srs_review'
    );
  };

  const handleUpdatePreferences = (nextPrefs: Partial<UserPreferences>) => {
    const nowIso = new Date().toISOString();
    commitProgressMutation(
      (prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          ...nextPrefs,
        },
        preferencesUpdatedAt: nowIso,
      }),
      'preferences'
    );
  };

  const handleImportProgress = (imported: UserProgress) => {
    commitProgressMutation(() => imported, 'json_import');
  };

  const handleSaveAssessmentRecord = (record: AssessmentRecord) => {
    const today = getLocalCalendarDate();
    commitProgressMutation((prev) => {
      const xpToAward = record.passed ? 40 : 20;
      const activityKey = record.passed
        ? `assessment_pass:${record.assessmentId}`
        : `assessment_attempt:${record.assessmentId}`;
      const { updated } = awardIdempotentActivityXp(
        prev,
        activityKey,
        xpToAward,
        today
      );
      return {
        ...updated,
        assessmentRecords: {
          ...(updated.assessmentRecords || {}),
          [record.assessmentId]: record,
        },
      };
    }, 'assessment_complete');
  };

  const handleResetProgress = () => {
    audioService.stop();
    cancelPendingDebouncedSync();
    const fresh = createDefaultUserProgress();
    progressRef.current = fresh;
    setProgress(fresh);
    saveProgressForNamespace(activeAccountRef.current?.sub ?? null, fresh);
    setSelectedLessonId(null);
    setSyncFeedbackVi(
      'Đã đặt lại dữ liệu học tập cục bộ trên thiết bị này. Bản sao lưu trên Google Drive (nếu có) không bị xóa tự động.'
    );
  };

  // --- Phase 03: Google Authentication & Google Drive Sync Handlers ---

  const handleOpenLoginModal = () => {
    setAuthErrorVi(null);
    setLoginModalOpen(true);
  };

  const handleSignInWithGoogle = async () => {
    setAuthBusy(true);
    setAuthErrorVi(null);
    try {
      const signInRes = await signInWithGoogleIdentity();
      const { profile } = signInRes;
      cancelPendingDebouncedSync();

      // Switch strictly to this Google account's isolated namespace
      // (without writing an empty default to localStorage so Guest migration can be offered explicitly)
      const acctProgress = loadProgressForNamespace(profile.sub);
      const acctMeta = loadAccountSyncMeta(profile.sub);

      activeAccountRef.current = profile;
      progressRef.current = acctProgress;
      syncMetaRef.current = acctMeta;
      backendModeRef.current = signInRes.backendMode;

      setActiveAccount(profile);
      setSessionTrust(signInRes.sessionTrust);
      setBackendMode(signInRes.backendMode);
      setDriveRevoked(false);
      setProgress(acctProgress);
      setSyncMeta(acctMeta);
      setSyncStatus(
        deriveSyncStatus(profile, acctMeta, signInRes.driveAuthorized)
      );
      setSyncFeedbackVi(null);
      refreshRecoverySnapshots(profile.sub);
      setLoginModalOpen(false);

      // Step 2 (Separated incremental authorization): ask user before Drive scope
      if (!acctMeta.driveEnabled) {
        if (signInRes.driveAuthorized) {
          // Server session already returned Drive scope -> persist preference & check migration cleanly
          const nowIso = new Date().toISOString();
          const enabledMeta: AccountSyncMeta = {
            ...acctMeta,
            driveEnabled: true,
            driveAuthorizedAt: nowIso,
            lastAuthErrorCode: null,
          };
          syncMetaRef.current = enabledMeta;
          setSyncMeta(enabledMeta);
          saveAccountSyncMeta(profile.sub, enabledMeta);
          setSyncStatus('connecting_drive');
          if (!enabledMeta.migrationCompleted) {
            const plan = await cloudSyncService.inspectMigrationPlan(
              profile.sub,
              acctProgress
            );
            if (plan.scenario === 'both_empty') {
              const res = await cloudSyncService.executeMigrationDecision(
                profile.sub,
                plan,
                'upload_local'
              );
              if (res.progress) {
                progressRef.current = res.progress;
                setProgress(res.progress);
              }
              syncMetaRef.current = res.meta;
              setSyncMeta(res.meta);
              setSyncStatus(res.status);
            } else {
              setMigrationPlan(plan);
              setSyncStatus('pending');
            }
          } else {
            await runCloudSync({ reason: 'sign_in_restore' });
          }
        } else {
          setDriveConsentErrorVi(null);
          setDriveConsentOpen(true);
        }
      } else if (signInRes.driveAuthorized) {
        await runCloudSync({ reason: 'sign_in_restore' });
      } else {
        setSyncStatus('reauth_required');
        setSyncFeedbackVi(
          'Đã đăng nhập Google. Bấm "Kết nối lại Google Drive" để tiếp tục đồng bộ dữ liệu đám mây.'
        );
      }
    } catch (err) {
      if (err instanceof GoogleAuthError) {
        setAuthErrorVi(err.messageVi);
      } else {
        setAuthErrorVi('Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const authorizeDriveAndProceed = async (
    account: GoogleAccountProfile,
    fromPreConsentModal: boolean
  ) => {
    setAuthBusy(true);
    setDriveConsentErrorVi(null);
    setMigrationErrorVi(null);
    setSyncFeedbackVi(null);
    setSyncStatus('connecting_drive');

    try {
      const currentMetaBeforeAuth = loadAccountSyncMeta(account.sub);
      const authResult = await authorizeGoogleDriveAppData(account, {
        isReconnect: currentMetaBeforeAuth.driveEnabled,
        forceConsent: false,
      });

      backendModeRef.current = authResult.backendMode;
      setBackendMode(authResult.backendMode);
      setSessionTrust(authResult.sessionTrust);
      setDriveRevoked(false);
      setDriveConsentOpen(false);

      // CRITICAL FIX: Persist `driveEnabled: true` IMMEDIATELY after Drive OAuth consent succeeds
      // so F5 / reload NEVER resets the user back to "Bật đồng bộ"!
      const nowIso = new Date().toISOString();
      const persistedEnabledMeta: AccountSyncMeta = {
        ...currentMetaBeforeAuth,
        driveEnabled: true,
        driveAuthorizedAt: nowIso,
        lastAuthErrorCode: null,
      };
      syncMetaRef.current = persistedEnabledMeta;
      setSyncMeta(persistedEnabledMeta);
      saveAccountSyncMeta(account.sub, persistedEnabledMeta);

      if (!persistedEnabledMeta.migrationCompleted) {
        setSyncStatus('connecting_drive');
        const plan = await cloudSyncService.inspectMigrationPlan(
          account.sub,
          progressRef.current
        );

        if (plan.scenario === 'both_empty') {
          setSyncStatus('syncing');
          const res = await cloudSyncService.executeMigrationDecision(
            account.sub,
            plan,
            'upload_local'
          );
          if (res.progress) {
            progressRef.current = res.progress;
            setProgress(res.progress);
          }
          syncMetaRef.current = res.meta;
          setSyncMeta(res.meta);
          setSyncStatus(res.status);
          refreshRecoverySnapshots(account.sub);
          setSyncFeedbackVi('Đã bật đồng bộ Google Drive thành công.');
        } else if (plan.scenario === 'restore_cloud_to_empty_local') {
          setSyncStatus('syncing');
          const res = await cloudSyncService.executeMigrationDecision(
            account.sub,
            plan,
            'use_cloud'
          );
          if (res.progress) {
            progressRef.current = res.progress;
            setProgress(res.progress);
          }
          syncMetaRef.current = res.meta;
          setSyncMeta(res.meta);
          setSyncStatus(res.status);
          refreshRecoverySnapshots(account.sub);
          setSyncFeedbackVi(
            'Đã kết nối Google Drive và khôi phục tiến độ học từ đám mây.'
          );
        } else {
          setMigrationPlan(plan);
          setSyncStatus('pending');
        }
      } else {
        await runCloudSync({ reason: 'drive_reauth' });
      }
    } catch (err) {
      const msg =
        err instanceof GoogleAuthError || err instanceof CloudSyncError
          ? err.messageVi
          : 'Không thể kết nối Google Drive lúc này. Bạn vẫn có thể tiếp tục học cục bộ bình thường.';

      if (fromPreConsentModal) {
        setDriveConsentErrorVi(msg);
        setSyncStatus(deriveSyncStatus(account, syncMetaRef.current));
      } else {
        setSyncFeedbackVi(msg);
        setSyncStatus(deriveSyncStatus(account, syncMetaRef.current));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEnableOrReauthDrive = () => {
    const account = activeAccountRef.current;
    if (!account) {
      handleOpenLoginModal();
      return;
    }
    if (!syncMetaRef.current.driveEnabled) {
      setDriveConsentErrorVi(null);
      setDriveConsentOpen(true);
      return;
    }
    void authorizeDriveAndProceed(account, false);
  };

  const handleConfirmDriveConsent = () => {
    const account = activeAccountRef.current;
    if (!account) return;
    void authorizeDriveAndProceed(account, true);
  };

  const handleDeferDriveConsent = () => {
    setDriveConsentOpen(false);
    setDriveConsentErrorVi(null);
    setSyncStatus('disabled');
    setSyncFeedbackVi(
      'Bạn đã chọn bật đồng bộ Google Drive sau. Tiến độ vẫn được lưu cục bộ trên thiết bị này.'
    );
  };

  const handleSelectMigrationDecision = async (decision: MigrationDecision) => {
    const account = activeAccountRef.current;
    if (!account || !migrationPlan) return;

    setAuthBusy(true);
    setMigrationErrorVi(null);
    setSyncStatus('syncing');

    try {
      const res = await cloudSyncService.executeMigrationDecision(
        account.sub,
        migrationPlan,
        decision
      );
      if (res.progress) {
        progressRef.current = res.progress;
        setProgress(res.progress);
      }
      syncMetaRef.current = res.meta;
      setSyncMeta(res.meta);
      setSyncStatus(res.status);
      refreshRecoverySnapshots(account.sub);
      setMigrationPlan(null);
      setSyncFeedbackVi(
        res.hadConflict
          ? 'Đã hoàn tất gộp và đồng bộ lên Google Drive (kèm bản sao lưu cục bộ cho thẻ SRS xung đột).'
          : 'Đã hoàn tất đồng bộ tiến độ với Google Drive.'
      );
    } catch (err) {
      const msg =
        err instanceof CloudSyncError
          ? err.messageVi
          : 'Không thể hoàn tất đồng bộ dữ liệu. Dữ liệu cục bộ của bạn vẫn an toàn.';
      setMigrationErrorVi(msg);
      setSyncStatus(
        err instanceof CloudSyncError &&
          (err.code === 'TOKEN_EXPIRED' || err.code === 'PERMISSION_DENIED')
          ? 'reauth_required'
          : 'error'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCancelMigration = () => {
    setMigrationPlan(null);
    setMigrationErrorVi(null);
    setSyncStatus(deriveSyncStatus(activeAccountRef.current, syncMetaRef.current));
    setSyncFeedbackVi(
      'Đã tạm hoãn bước gộp dữ liệu ban đầu. Dữ liệu cục bộ của bạn vẫn an toàn.'
    );
  };

  const handleSyncNow = () => {
    const account = activeAccountRef.current;
    if (!account) {
      handleOpenLoginModal();
      return;
    }
    if (!syncMetaRef.current.driveEnabled) {
      setDriveConsentErrorVi(null);
      setDriveConsentOpen(true);
      return;
    }
    if (
      !hasInMemoryDriveToken(account.sub) &&
      backendModeRef.current !== 'server_session'
    ) {
      void authorizeDriveAndProceed(account, false);
      return;
    }
    cancelPendingDebouncedSync();
    void runCloudSync({ reason: 'manual_sync' });
  };

  const handleDisconnectDrive = () => {
    const account = activeAccountRef.current;
    if (!account) return;
    cancelPendingDebouncedSync();
    void disconnectGoogleDriveSession();

    const nextMeta: AccountSyncMeta = {
      ...syncMetaRef.current,
      driveEnabled: false,
      dirty: false,
      pendingReason: null,
      lastAuthErrorCode: null,
    };
    syncMetaRef.current = nextMeta;
    setSyncMeta(nextMeta);
    saveAccountSyncMeta(account.sub, nextMeta);
    setDriveRevoked(false);
    setSyncStatus('disabled');
    setSyncFeedbackVi(
      'Đã tắt đồng bộ Google Drive. Tiến độ học tập cục bộ trên thiết bị này vẫn được giữ nguyên.'
    );
  };

  const handleSignOut = () => {
    audioService.stop();
    cancelPendingDebouncedSync();
    void signOutGoogleSession();

    const guestProgress = loadProgressForNamespace(null);
    const defaultMeta = createDefaultAccountSyncMeta();

    activeAccountRef.current = null;
    progressRef.current = guestProgress;
    syncMetaRef.current = defaultMeta;

    setActiveAccount(null);
    setSessionTrust('none');
    setDriveRevoked(false);
    setProgress(guestProgress);
    setSyncMeta(defaultMeta);
    setSyncStatus('disabled');
    setSyncFeedbackVi(null);
    setDriveConsentOpen(false);
    setMigrationPlan(null);
    setSelectedLessonId(null);
    refreshRecoverySnapshots(null);
  };

  const handleDeleteCloudData = async () => {
    const account = activeAccountRef.current;
    if (!account) return;

    setAuthBusy(true);
    setSyncFeedbackVi(null);
    try {
      if (
        !hasInMemoryDriveToken(account.sub) &&
        backendModeRef.current !== 'server_session'
      ) {
        await authorizeGoogleDriveAppData(account, {
          isReconnect: true,
          forceConsent: false,
        });
      }
      cancelPendingDebouncedSync();
      const res = await cloudSyncService.deleteAllCloudProgress(account.sub);
      clearInMemoryDriveToken({ revokeRemote: false });

      syncMetaRef.current = res.meta;
      setSyncMeta(res.meta);
      setDriveRevoked(false);
      setSyncStatus('disabled');
      setSyncFeedbackVi(
        res.deletedCount > 0
          ? 'Đã xóa dữ liệu tiến độ trên Google Drive và tắt đồng bộ. Dữ liệu học tập cục bộ của bạn vẫn được giữ nguyên.'
          : 'Không tìm thấy tệp tiến độ trên Google Drive; đã tắt đồng bộ cho tài khoản này.'
      );
    } catch (err) {
      const msg =
        err instanceof GoogleAuthError || err instanceof CloudSyncError
          ? err.messageVi
          : 'Không thể xóa dữ liệu đám mây lúc này. Vui lòng thử lại.';
      setSyncFeedbackVi(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRestoreRecoverySnapshot = (snapshot: LocalRecoverySnapshot) => {
    commitProgressMutation(() => snapshot.progress, 'recovery_restore');
    setSyncFeedbackVi(
      `Đã khôi phục thành công bản sao lưu "${snapshot.labelVi}" (${snapshot.progress.completedLessonIds.length} bài, ${snapshot.progress.totalXp} XP).`
    );
  };

  const primaryFiveNav = NAV_ITEMS.filter((item) => item.isPrimaryFive);
  const secondaryNav = NAV_ITEMS.filter((item) => !item.isPrimaryFive);

  return (
    <div className="min-h-screen bg-[#F8F7F2] dark:bg-[#090F1C] text-stone-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Unified Sticky Collapsible Desktop Sidebar Navigation */}
      <aside
        aria-label="Điều hướng chính trên máy tính"
        className={`cb-desktop-sidebar hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:self-start overflow-x-hidden border-r border-stone-200 dark:border-slate-800/80 bg-white dark:bg-[#131F2E] transition-[width] duration-200 ${
          isSidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        {/* 1. Sidebar Header (Pinned at Top) */}
        <div
          className={`shrink-0 flex items-center ${
            isSidebarCollapsed
              ? 'flex-col gap-2.5 px-3 pt-3.5 pb-3'
              : 'justify-between gap-2 px-5 pt-4 pb-3'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            title="Chinese Beginner — Trang chủ"
            className="text-left flex items-center gap-2.5 min-w-0 focus:outline-none"
          >
            <span className="w-10 h-10 rounded-xl bg-[#059669] text-white font-hanzi font-bold text-xl flex items-center justify-center shrink-0 shadow-2xs">
              汉
            </span>
            {!isSidebarCollapsed && (
              <div className="min-w-0">
                <span className="block text-[17px] leading-tight font-bold tracking-tight text-stone-900 dark:text-slate-100 whitespace-nowrap">
                  Chinese Beginner
                </span>
                <span className="block text-[11px] text-stone-500 dark:text-slate-400 truncate">
                  Tự tin tiếng Trung từ số 0
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            aria-label={
              isSidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'
            }
            title={
              isSidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'
            }
            className="p-2 rounded-xl text-stone-500 hover:text-stone-900 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* 2. Sidebar Navigation (Flexible, Independently Scrollable When Needed) */}
        <div
          className={`cb-sidebar-nav flex-1 min-h-0 overflow-y-auto overflow-x-hidden space-y-3 py-2 ${
            isSidebarCollapsed ? 'px-3' : 'px-4'
          }`}
        >
          {/* Primary 5 Modules */}
          <nav className="space-y-1" aria-label="Học tập chính">
            {!isSidebarCollapsed && (
              <div className="px-2.5 pb-0.5 text-[11px] font-semibold text-stone-400 dark:text-slate-500">
                Học tập chính
              </div>
            )}
            {primaryFiveNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  title={item.labelVi}
                  className={`cb-sidebar-nav-btn w-full flex items-center min-h-[40px] rounded-xl transition-colors whitespace-nowrap ${
                    isSidebarCollapsed
                      ? 'justify-center px-2 py-2 relative'
                      : 'justify-between px-3 py-2 text-[14.5px]'
                  } ${
                    isActive
                      ? 'bg-[#059669] text-white font-semibold shadow-2xs'
                      : 'text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    {!isSidebarCollapsed && (
                      <span className="truncate">{item.labelVi}</span>
                    )}
                  </span>
                  {item.id === 'review' && dueReviewsCount > 0 && (
                    <span
                      className={`text-xs font-mono-num font-bold shrink-0 ${
                        isSidebarCollapsed
                          ? 'absolute top-1 right-1'
                          : ''
                      } ${
                        isActive
                          ? 'text-emerald-100'
                          : 'text-red-700 dark:text-[#F87171]'
                      }`}
                    >
                      {dueReviewsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Additional Practice Modules */}
          <nav
            className="space-y-1 pt-2.5 border-t border-stone-100 dark:border-slate-800"
            aria-label="Luyện tập & Công cụ"
          >
            {!isSidebarCollapsed && (
              <div className="px-2.5 pb-0.5 text-[11px] font-semibold text-stone-400 dark:text-slate-500">
                Luyện tập &amp; Công cụ
              </div>
            )}
            {secondaryNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  title={item.labelVi}
                  className={`cb-sidebar-nav-btn w-full flex items-center min-h-[40px] rounded-xl transition-colors whitespace-nowrap ${
                    isSidebarCollapsed
                      ? 'justify-center px-2 py-2'
                      : 'gap-3 px-3 py-2 text-[14.5px]'
                  } ${
                    isActive
                      ? 'bg-[#059669] text-white font-semibold shadow-2xs'
                      : 'text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 font-medium'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  {!isSidebarCollapsed && (
                    <span className="truncate">{item.labelVi}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* 3. Sidebar Footer (Pinned Inside Viewport Bottom): Account Card, Real Streak, Today XP & Quick Theme Switch */}
        <div
          className={`shrink-0 border-t border-stone-200 dark:border-slate-800 space-y-2.5 ${
            isSidebarCollapsed ? 'px-3 py-3' : 'px-4 py-3'
          }`}
        >
          <AccountSidebarCard
            collapsed={isSidebarCollapsed}
            account={activeAccount}
            loginEnabled={googleAuthReadiness.loginEnabled}
            syncStatus={syncStatus}
            lastSyncedAt={syncMeta.lastSyncedAt}
            driveEnabled={syncMeta.driveEnabled}
            sessionTrust={sessionTrust}
            onOpenLogin={handleOpenLoginModal}
            onEnableOrReauthDrive={handleEnableOrReauthDrive}
            onSyncNow={handleSyncNow}
            onSignOut={handleSignOut}
          />

          {!isSidebarCollapsed ? (
            <div className="px-1 space-y-1 text-xs text-stone-600 dark:text-slate-400 tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                  <span>Chuỗi học:</span>
                </span>
                <strong className="text-stone-900 dark:text-slate-100">
                  {streakDays} ngày
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Mục tiêu hôm nay:</span>
                <strong className="text-[#059669] dark:text-emerald-400">
                  {todayXp} / {progress.preferences.dailyGoalXp} XP
                </strong>
              </div>
            </div>
          ) : (
            <div
              className="flex flex-col items-center gap-1 text-xs font-bold text-stone-700 dark:text-slate-300 tabular-nums"
              title={`Chuỗi học: ${streakDays} ngày · Hôm nay: ${todayXp}/${progress.preferences.dailyGoalXp} XP`}
            >
              <Flame className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>{streakDays}d</span>
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              handleUpdatePreferences({
                theme:
                  progress.preferences.theme === 'dark' ? 'light' : 'dark',
              })
            }
            title={
              progress.preferences.theme === 'dark'
                ? 'Chuyển sang giao diện Sáng'
                : 'Chuyển sang giao diện Tối'
            }
            className="w-full flex items-center justify-center gap-2 px-3 py-2 min-h-[38px] text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
          >
            {progress.preferences.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!isSidebarCollapsed && <span>Giao diện Sáng</span>}
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!isSidebarCollapsed && <span>Giao diện Tối</span>}
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area (Fluid responsive up to 1440px) */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Bar for Mobile & Tablet */}
        <header className="lg:hidden flex items-center justify-between gap-4 px-4 py-3 border-b border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E]">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left focus:outline-none shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#059669] text-white font-hanzi font-bold text-lg flex items-center justify-center">
              汉
            </span>
            <span className="text-base font-bold tracking-tight text-stone-900 dark:text-slate-100 whitespace-nowrap">
              Chinese Beginner
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs font-semibold text-stone-600 dark:text-slate-300 tabular-nums hidden sm:inline mr-1">
              {todayXp}/{progress.preferences.dailyGoalXp} XP · {streakDays} ngày
            </span>

            {activeAccount ? (
              <button
                type="button"
                onClick={() => handleNavigate('settings')}
                aria-label="Quản lý tài khoản Google và đồng bộ"
                title={`${activeAccount.name} (${activeAccount.email})`}
                className="p-1 min-h-[40px] min-w-[40px] rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <UserAvatar account={activeAccount} sizeClass="w-7 h-7" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenLoginModal}
                aria-label="Đăng nhập với Google"
                title="Đăng nhập với Google"
                className="p-2.5 min-h-[40px] min-w-[40px] rounded-xl text-[#059669] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 flex items-center justify-center"
              >
                <User className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                handleUpdatePreferences({
                  theme:
                    progress.preferences.theme === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label="Đổi giao diện Sáng/Tối"
              className="p-2.5 min-h-[40px] min-w-[40px] rounded-xl text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              {progress.preferences.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMoreMenuOpen(!mobileMoreMenuOpen)}
              aria-expanded={mobileMoreMenuOpen}
              aria-label="Mở menu các phần luyện tập khác"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-stone-800 dark:text-slate-100 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 rounded-xl whitespace-nowrap"
            >
              {mobileMoreMenuOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
              <span>Luyện tập khác</span>
            </button>
          </div>
        </header>

        {/* Mobile/Tablet Dropdown Drawer for Secondary Modules */}
        {mobileMoreMenuOpen && (
          <div className="lg:hidden border-b border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] px-4 py-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
              Chọn kỹ năng luyện tập & cài đặt:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {secondaryNav.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#059669] text-white border-[#059669]'
                        : 'bg-[#F8F7F2] dark:bg-slate-800 text-stone-800 dark:text-slate-200 border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.labelVi}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Single Global Audio Compatibility Notice (replaces per-card warnings) */}
        {audioStatus.supported &&
          !audioStatus.canPlayMandarin &&
          audioStatus.voiceInitStatus !== 'initializing' &&
          !audioNoticeDismissed &&
          activeTab !== 'settings' && (
            <div
              role="status"
              className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4"
            >
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
                  <VolumeX className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                  <div className="space-y-0.5">
                    <p className="font-semibold">
                      Trình duyệt chưa hiển thị giọng đọc tiếng Phổ thông (Mandarin)
                    </p>
                    <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                      Trên một số thiết bị Android hoặc trình duyệt di động, danh sách giọng TTS có thể bị ẩn hoặc khởi tạo chậm. Bạn có thể kiểm tra và bật phát âm thử ngay trong Cài đặt.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenAudioDiagnostics}
                    className="px-3.5 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap"
                  >
                    Kiểm tra &amp; Khắc phục phát âm →
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioNoticeDismissed(true)}
                    aria-label="Đóng thông báo âm thanh"
                    className="p-2 min-h-[38px] min-w-[38px] text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-xl transition-colors inline-flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* Active Module Viewport (Fluid max-w-[1440px]) */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeLegalPage === 'privacy' ? (
            <PrivacyPolicyView
              onNavigate={handleNavigate}
              onNavigateLegal={handleOpenLegalPage}
            />
          ) : activeLegalPage === 'terms' ? (
            <TermsOfServiceView
              onNavigate={handleNavigate}
              onNavigateLegal={handleOpenLegalPage}
            />
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  progress={progress}
                  onNavigate={handleNavigate}
                  onOpenLesson={handleOpenLesson}
                  onExploreEssentialChinese={handleExploreEssentialChinese}
                />
              )}

              {activeTab === 'curriculum' && (
                <CurriculumView
                  progress={progress}
                  selectedLessonId={selectedLessonId}
                  onSelectLesson={setSelectedLessonId}
                  onCompleteLesson={handleCompleteLesson}
                />
              )}

              {activeTab === 'pinyin' && (
                <PinyinLabView
                  progress={progress}
                  onAwardActivityXp={handleAwardActivityXp}
                />
              )}

              {activeTab === 'vocabulary' && (
                <VocabularyView
                  progress={progress}
                  initialScopeFilter={vocabScopeRequest.scope}
                  scopeRequestNonce={vocabScopeRequest.nonce}
                  onToggleFavorite={handleToggleFavoriteVocab}
                  onAddToReviewQueue={handleAddVocabToReviewQueue}
                  onMarkAsLearned={handleMarkVocabLearned}
                />
              )}

              {activeTab === 'sentences' && (
                <SentenceBuilderView
                  progress={progress}
                  onAwardActivityXp={handleAwardActivityXp}
                />
              )}

              {activeTab === 'conversations' && (
                <ConversationsView
                  progress={progress}
                  onAwardActivityXp={handleAwardActivityXp}
                  onOpenAudioDiagnostics={handleOpenAudioDiagnostics}
                />
              )}

              {activeTab === 'assessments' && (
                <AssessmentsView
                  progress={progress}
                  onSaveAssessmentRecord={handleSaveAssessmentRecord}
                  onAddToReviewQueue={handleAddVocabToReviewQueue}
                  onOpenLesson={handleOpenLesson}
                  onNavigate={handleNavigate}
                  onOpenAudioDiagnostics={handleOpenAudioDiagnostics}
                />
              )}

              {activeTab === 'hanzi' && <HanziExplorerView progress={progress} />}

              {activeTab === 'review' && (
                <ReviewView
                  progress={progress}
                  onRateReviewItem={handleRateReviewItem}
                  onSeedStarterReviewSet={handleSeedStarterReviewSet}
                  onAwardActivityXp={handleAwardActivityXp}
                  onOpenAudioDiagnostics={handleOpenAudioDiagnostics}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  progress={progress}
                  onUpdatePreferences={handleUpdatePreferences}
                  onImportProgress={handleImportProgress}
                  onResetProgress={handleResetProgress}
                  onOpenLegalPage={handleOpenLegalPage}
                  activeAccount={activeAccount}
                  sessionTrust={sessionTrust}
                  backendMode={backendMode}
                  driveRevoked={driveRevoked}
                  syncMeta={syncMeta}
                  syncStatus={syncStatus}
                  syncFeedbackVi={syncFeedbackVi}
                  recoverySnapshots={recoverySnapshots}
                  isCloudActionBusy={authBusy}
                  onOpenLoginModal={handleOpenLoginModal}
                  onEnableOrReauthDrive={handleEnableOrReauthDrive}
                  onSyncNow={handleSyncNow}
                  onDisconnectDrive={handleDisconnectDrive}
                  onSignOut={handleSignOut}
                  onDeleteCloudData={handleDeleteCloudData}
                  onRestoreRecoverySnapshot={handleRestoreRecoverySnapshot}
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-stone-200/80 dark:border-slate-800/80 text-xs text-stone-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>
            Chinese Beginner <span className="font-mono text-[11px] opacity-80">{APP_RELEASE_VERSION}</span> · Tiếng Trung giản thể &amp; Hanyu Pinyin cho người Việt mới bắt đầu
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href="/privacy"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  handleOpenLegalPage('privacy');
                }
              }}
              className="hover:text-[#059669] dark:hover:text-emerald-400 transition-colors"
            >
              Chính sách Quyền riêng tư
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  handleOpenLegalPage('terms');
                }
              }}
              className="hover:text-[#059669] dark:hover:text-emerald-400 transition-colors"
            >
              Điều khoản sử dụng
            </a>
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className="text-left sm:text-right hover:text-[#059669] dark:hover:text-emerald-400 transition-colors"
            >
              Cài đặt dữ liệu →
            </button>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar (5 core items: Trang chủ, Lộ trình, Pinyin, Từ vựng, Ôn tập) */}
      <nav
        aria-label="Điều hướng chính trên di động"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-stone-200 dark:border-slate-800 bg-white/95 dark:bg-[#131F2E]/95 backdrop-blur-xs grid grid-cols-5"
      >
        {primaryFiveNav.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center py-2.5 px-1 min-h-[52px] text-[11px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'text-[#059669] dark:text-emerald-400 font-bold'
                  : 'text-stone-600 dark:text-slate-400 hover:text-stone-900'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" aria-hidden="true" />
                {item.id === 'review' && dueReviewsCount > 0 && (
                  <span className="absolute -top-1.5 -right-3 text-[10px] font-bold text-red-700 dark:text-[#F87171] tabular-nums">
                    {dueReviewsCount}
                  </span>
                )}
              </div>
              <span className="mt-0.5 truncate max-w-full">{item.labelVi}</span>
            </button>
          );
        })}
      </nav>

      {/* Phase 03: Google Login, Incremental Drive Consent & Migration Confirmation Modals */}
      <LoginModal
        open={loginModalOpen}
        readiness={googleAuthReadiness}
        isLoading={authBusy}
        errorVi={authErrorVi}
        onSignInWithGoogle={() => void handleSignInWithGoogle()}
        onContinueAsGuest={() => {
          setLoginModalOpen(false);
          setAuthErrorVi(null);
        }}
        onOpenLegalPage={handleOpenLegalPage}
      />

      <DriveConsentModal
        open={driveConsentOpen}
        isAuthorizing={authBusy}
        errorVi={driveConsentErrorVi}
        accountEmail={activeAccount?.email}
        onAllowSync={handleConfirmDriveConsent}
        onDefer={handleDeferDriveConsent}
      />

      <MigrationConfirmModal
        plan={migrationPlan}
        accountEmail={activeAccount?.email}
        isBusy={authBusy}
        errorVi={migrationErrorVi}
        onSelectDecision={(decision) =>
          void handleSelectMigrationDecision(decision)
        }
        onCancel={handleCancelMigration}
      />
    </div>
  );
}
