/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { AssessmentsView } from './components/AssessmentsView';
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
import { validateCurriculumIntegrity } from './data/curriculumData';
import { audioService, AudioSystemStatus } from './services/audioService';
import {
  awardIdempotentActivityXp,
  createDefaultUserProgress,
  loadUserProgress,
  markLessonCompleted,
  recordItemReview,
  saveUserProgress,
} from './services/storageService';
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

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() =>
    loadUserProgress()
  );
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [activeLegalPage, setActiveLegalPage] = useState<LegalPageRoute>(() =>
    typeof window !== 'undefined'
      ? resolveLegalRouteFromPathname(window.location.pathname)
      : null
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [mobileMoreMenuOpen, setMobileMoreMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(() =>
    audioService.getStatus()
  );
  const [audioNoticeDismissed, setAudioNoticeDismissed] = useState(false);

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

  // Persist user progress whenever it changes
  useEffect(() => {
    saveUserProgress(progress);
  }, [progress]);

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
    audioService.setBrowserManagedConfirmed(
      Boolean(progress.preferences.browserManagedTtsConfirmed)
    );
    audioService.setServerTtsEndpoint(
      progress.preferences.serverTtsEndpoint ?? null
    );
  }, [
    progress.preferences.preferredVoiceURI,
    progress.preferences.audioSpeed,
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

  const handleCompleteLesson = (lessonId: string, vocabIds: string[]) => {
    setProgress((prev) => {
      const { updated } = markLessonCompleted(
        prev,
        lessonId,
        vocabIds,
        getLocalCalendarDate()
      );
      return updated;
    });
  };

  const handleAwardActivityXp = (activityId: string, xpAmount: number) => {
    setProgress((prev) => {
      const { updated } = awardIdempotentActivityXp(
        prev,
        activityId,
        xpAmount,
        getLocalCalendarDate()
      );
      return updated;
    });
  };

  const handleToggleFavoriteVocab = (vocabId: string) => {
    setProgress((prev) => {
      const exists = prev.favoriteVocabIds.includes(vocabId);
      const nextFavs = exists
        ? prev.favoriteVocabIds.filter((id) => id !== vocabId)
        : [...prev.favoriteVocabIds, vocabId];
      return {
        ...prev,
        favoriteVocabIds: nextFavs,
      };
    });
  };

  const handleAddVocabToReviewQueue = (vocabId: string) => {
    const nowIso = getLocalCalendarDate();
    setProgress((prev) => {
      if (prev.reviewStates[vocabId]) return prev;
      return {
        ...prev,
        reviewStates: {
          ...prev.reviewStates,
          [vocabId]: createInitialReviewState(vocabId, 'vocab', nowIso),
        },
      };
    });
  };

  const handleSeedStarterReviewSet = (vocabIds: string[]) => {
    const nowIso = getLocalCalendarDate();
    setProgress((prev) => {
      const nextStates = { ...prev.reviewStates };
      for (const id of vocabIds) {
        nextStates[id] = {
          ...(nextStates[id] || createInitialReviewState(id, 'vocab', nowIso)),
          dueDateIso: nowIso,
        };
      }
      return {
        ...prev,
        reviewStates: nextStates,
      };
    });
  };

  const handleRateReviewItem = (
    itemId: string,
    itemType: 'vocab' | 'exercise',
    rating: ReviewRating
  ) => {
    setProgress((prev) => {
      const { updated } = recordItemReview(
        prev,
        itemId,
        itemType,
        rating,
        getLocalCalendarDate()
      );
      return updated;
    });
  };

  const handleUpdatePreferences = (nextPrefs: Partial<UserPreferences>) => {
    setProgress((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        ...nextPrefs,
      },
    }));
  };

  const handleImportProgress = (imported: UserProgress) => {
    setProgress(imported);
  };

  const handleSaveAssessmentRecord = (record: AssessmentRecord) => {
    const today = getLocalCalendarDate();
    setProgress((prev) => {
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
    });
  };

  const handleResetProgress = () => {
    audioService.stop();
    const fresh = createDefaultUserProgress();
    setProgress(fresh);
    setSelectedLessonId(null);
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

        {/* 3. Sidebar Footer (Pinned Inside Viewport Bottom): Real Streak, Today XP & Quick Theme Switch */}
        <div
          className={`shrink-0 border-t border-stone-200 dark:border-slate-800 space-y-2.5 ${
            isSidebarCollapsed ? 'px-3 py-3' : 'px-5 py-3.5'
          }`}
        >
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
            className="w-full flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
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

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-stone-600 dark:text-slate-300 tabular-nums hidden sm:inline">
              {todayXp}/{progress.preferences.dailyGoalXp} XP · {streakDays} ngày
            </span>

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
                  onToggleFavorite={handleToggleFavoriteVocab}
                  onAddToReviewQueue={handleAddVocabToReviewQueue}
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
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-stone-200/80 dark:border-slate-800/80 text-xs text-stone-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>
            Chinese Beginner <span className="font-mono text-[11px] opacity-80">v1.0.0-beta</span> · Tiếng Trung giản thể &amp; Hanyu Pinyin cho người Việt mới bắt đầu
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
    </div>
  );
}
