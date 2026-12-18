import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Star,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  Check,
  CheckCircle2,
  Puzzle,
  Layers,
  MessageCircle,
} from 'lucide-react';
import {
  ALL_VOCABULARY,
  ESSENTIAL_CHINESE_CATEGORIES,
  ESSENTIAL_CHINESE_NEW_ENTRIES,
  ESSENTIAL_CHINESE_VOCABULARY,
  ESSENTIAL_CHINESE_VOCAB_ID_SET,
  OFFICIAL_HSK1_VOCABULARY,
  OFFICIAL_HSK1_VOCAB_ID_SET,
  SUPPLEMENTARY_HSK1_VOCABULARY,
  SUPPLEMENTARY_HSK1_VOCAB_ID_SET,
} from '../data/vocabData';
import { HSK1_COMPLETE_LESSONS } from '../data/hsk1LessonsData';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractiveHanziPinyin } from './InteractiveHanziPinyin';
import { InteractivePinyin } from './InteractivePinyin';
import { audioService } from '../services/audioService';
import {
  getVocabExampleAlignment,
  getVocabHeadwordAlignment,
} from '../utils/dialogueAlignment';
import {
  getVocabPronunciationTarget,
  getWordFormationTargets,
} from '../utils/pinyinTargetMapper';
import {
  EssentialCategoryId,
  UserProgress,
  VocabularyItem,
} from '../types/curriculum';
import { matchesSearchQuery } from '../utils/pinyinUtils';
import {
  countVocabProgressByCategory,
  getLocalCalendarDate,
  getVocabDetailedStatus,
  isReviewDue,
} from '../utils/srsScheduler';

const VOCAB_PAGE_SIZE = 24;

export type VocabularyScopeFilter =
  | 'all'
  | 'official'
  | 'essential'
  | 'supplementary';

interface VocabularyViewProps {
  progress: UserProgress;
  initialScopeFilter?: VocabularyScopeFilter;
  scopeRequestNonce?: number;
  onToggleFavorite: (vocabId: string) => void;
  onAddToReviewQueue: (vocabId: string) => void;
  onMarkAsLearned?: (vocabId: string) => void;
}

export const VocabularyView: React.FC<VocabularyViewProps> = ({
  progress,
  initialScopeFilter = 'all',
  scopeRequestNonce = 0,
  onToggleFavorite,
  onAddToReviewQueue,
  onMarkAsLearned,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedLesson, setSelectedLesson] = useState<string>('all');
  const [scopeFilter, setScopeFilter] =
    useState<VocabularyScopeFilter>(initialScopeFilter);
  const [selectedEssentialCategory, setSelectedEssentialCategory] = useState<
    EssentialCategoryId | 'all'
  >('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'unseen' | 'learning' | 'scheduled' | 'mastered' | 'favorites' | 'word_formation'
  >('all');
  const [viewMode, setViewMode] = useState<'grid' | 'flashcard'>('grid');
  const [currentPage, setCurrentPage] = useState(0);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // Sync external navigation requests (e.g., Dashboard -> "Khám phá ngay" Essential Chinese)
  useEffect(() => {
    if (scopeRequestNonce > 0) {
      setScopeFilter(initialScopeFilter);
      setSelectedEssentialCategory('all');
      setSelectedTopic('all');
      setSelectedLesson('all');
      setCurrentPage(0);
      setFlashcardIndex(0);
      setIsCardFlipped(false);
    }
  }, [initialScopeFilter, scopeRequestNonce]);

  const todayIso = getLocalCalendarDate();
  const {
    officialLearnedCount,
    officialMasteredCount,
    supplementaryLearnedCount,
    essentialLearnedCount,
    essentialMasteredCount,
  } = countVocabProgressByCategory(
    progress.reviewStates,
    OFFICIAL_HSK1_VOCAB_ID_SET,
    SUPPLEMENTARY_HSK1_VOCAB_ID_SET,
    ESSENTIAL_CHINESE_VOCAB_ID_SET
  );

  const essentialCategoryCounts = useMemo(() => {
    const counts = {} as Record<EssentialCategoryId, number>;
    for (const cat of ESSENTIAL_CHINESE_CATEGORIES) {
      counts[cat.id] = ESSENTIAL_CHINESE_VOCABULARY.filter((item) =>
        item.essentialCategories?.includes(cat.id)
      ).length;
    }
    return counts;
  }, []);

  const activeScopePool = useMemo(() => {
    if (scopeFilter === 'official') return OFFICIAL_HSK1_VOCABULARY;
    if (scopeFilter === 'essential') return ESSENTIAL_CHINESE_VOCABULARY;
    if (scopeFilter === 'supplementary') return SUPPLEMENTARY_HSK1_VOCABULARY;
    return ALL_VOCABULARY;
  }, [scopeFilter]);

  const topics = useMemo(() => {
    const set = new Set<string>();
    activeScopePool.forEach((v) => set.add(v.topic));
    return Array.from(set);
  }, [activeScopePool]);

  const filteredVocab = useMemo(() => {
    return ALL_VOCABULARY.filter((item) => {
      if (!matchesSearchQuery(searchQuery, item)) return false;

      if (scopeFilter === 'official' && item.isOfficialHsk1 !== true) {
        return false;
      }
      if (scopeFilter === 'essential' && !item.isEssentialChinese) {
        return false;
      }
      if (
        scopeFilter === 'supplementary' &&
        !SUPPLEMENTARY_HSK1_VOCAB_ID_SET.has(item.id)
      ) {
        return false;
      }

      if (
        scopeFilter === 'essential' &&
        selectedEssentialCategory !== 'all' &&
        !item.essentialCategories?.includes(selectedEssentialCategory)
      ) {
        return false;
      }

      if (selectedTopic !== 'all' && item.topic !== selectedTopic) return false;
      if (selectedLesson !== 'all' && item.lessonId !== selectedLesson) {
        return false;
      }

      const detailedStatus = getVocabDetailedStatus(
        progress.reviewStates[item.id],
        todayIso
      );
      if (
        statusFilter === 'favorites' &&
        !progress.favoriteVocabIds.includes(item.id)
      ) {
        return false;
      }
      if (statusFilter === 'unseen' && detailedStatus !== 'unseen') return false;
      if (statusFilter === 'learning' && detailedStatus !== 'learning') return false;
      if (statusFilter === 'scheduled' && detailedStatus !== 'scheduled') return false;
      if (statusFilter === 'mastered' && detailedStatus !== 'mastered') return false;
      if (statusFilter === 'word_formation' && !item.wordFormation) return false;
      return true;
    });
  }, [
    searchQuery,
    selectedTopic,
    selectedLesson,
    scopeFilter,
    selectedEssentialCategory,
    statusFilter,
    progress.reviewStates,
    progress.favoriteVocabIds,
    todayIso,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredVocab.length / VOCAB_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages - 1);
  const paginatedVocab = useMemo(() => {
    const start = safePage * VOCAB_PAGE_SIZE;
    return filteredVocab.slice(start, start + VOCAB_PAGE_SIZE);
  }, [filteredVocab, safePage]);

  // Intelligent context-scoped preloading (current + next 3 flashcards, or visible page items)
  useEffect(() => {
    if (viewMode === 'flashcard') {
      const slice = filteredVocab.slice(flashcardIndex, flashcardIndex + 4);
      audioService.preloadTargets(
        slice.map((v) => ({ id: `voc-${v.id}`, hanzi: v.hanzi, audioAsset: v.audioAsset }))
      );
      return;
    }
    audioService.preloadTargets(
      paginatedVocab
        .slice(0, 12)
        .map((v) => ({ id: `voc-${v.id}`, hanzi: v.hanzi, audioAsset: v.audioAsset }))
    );
  }, [viewMode, flashcardIndex, filteredVocab, paginatedVocab]);

  const wordFormationItems = useMemo(
    () => ALL_VOCABULARY.filter((v) => Boolean(v.wordFormation)),
    []
  );

  const hanziSizeClass =
    progress.preferences.hanziSize === 'large'
      ? 'text-3xl sm:text-4xl'
      : 'text-2xl sm:text-3xl';

  const getReviewStatusText = (item: VocabularyItem): string => {
    const st = progress.reviewStates[item.id];
    const detailed = getVocabDetailedStatus(st, todayIso);
    if (detailed === 'unseen' || !st) return 'Chưa học';
    if (detailed === 'mastered') {
      return `Đã thành thạo (${st.repetitions} lần · Hẹn ${st.dueDateIso})`;
    }
    if (detailed === 'scheduled') {
      return `Đã lên lịch ôn (${st.repetitions} lần · Hẹn ${st.dueDateIso})`;
    }
    if (isReviewDue(st, todayIso)) {
      return `Đang học · Đến hạn ôn hôm nay (${st.dueDateIso})`;
    }
    return `Đang học (${st.repetitions} lần)`;
  };

  const currentFlashcard =
    filteredVocab.length > 0
      ? filteredVocab[Math.min(flashcardIndex, filteredVocab.length - 1)]
      : null;

  const showIcons = progress.preferences.showPronunciationIcons !== false;
  const audioSpeed = progress.preferences.audioSpeed;

  const triggerOptionalAutoplay = (vocab: VocabularyItem | null) => {
    if (vocab && progress.preferences.autoplayNewVocab) {
      audioService.playTarget(getVocabPronunciationTarget(vocab), audioSpeed);
    }
  };

  const handleScopeChange = (nextScope: VocabularyScopeFilter) => {
    setScopeFilter(nextScope);
    setSelectedEssentialCategory('all');
    setSelectedTopic('all');
    if (nextScope === 'essential' || nextScope === 'supplementary') {
      setSelectedLesson('all');
    }
    setCurrentPage(0);
    setFlashcardIndex(0);
    setIsCardFlipped(false);
  };

  const getClassificationLabel = (item: VocabularyItem): {
    text: string;
    className: string;
  } => {
    if (item.isEssentialChinese && item.isOfficialHsk1 === true) {
      return {
        text: 'HSK 1 Chính thức · Giao tiếp thiết yếu',
        className: 'text-[#059669] dark:text-emerald-400 font-semibold',
      };
    }
    if (item.vocabularyCategory === 'essential_chinese') {
      return {
        text: 'Giao tiếp thiết yếu',
        className: 'text-teal-700 dark:text-teal-400 font-semibold',
      };
    }
    if (item.isOfficialHsk1 === false) {
      return {
        text: 'Bổ trợ HSK 1',
        className: 'text-amber-700 dark:text-amber-400 font-semibold',
      };
    }
    return {
      text: 'HSK 1 Chính thức',
      className: 'text-stone-600 dark:text-slate-300 font-medium',
    };
  };

  return (
    <div className="space-y-7">
      {/* Header & Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
            Từ vựng HSK 1 &amp; Giao tiếp thiết yếu ({ALL_VOCABULARY.length} mục)
          </h1>
          <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
            Tra cứu nhanh bằng chữ Hán, Pinyin có/không dấu (wanan, haojiu) hoặc tiếng Việt có/không dấu (chuc ngu ngon). Bấm vào chữ Hán hoặc Pinyin để tô sáng đối chiếu và nghe phát âm.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1.5 bg-stone-200/70 dark:bg-slate-800 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-[#131F2E] text-stone-900 dark:text-slate-100 shadow-xs'
                : 'text-stone-600 dark:text-slate-400 hover:text-stone-900'
            }`}
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
            <span>Danh sách từ vựng</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('flashcard');
              setFlashcardIndex(0);
              setIsCardFlipped(false);
              triggerOptionalAutoplay(filteredVocab[0] || null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              viewMode === 'flashcard'
                ? 'bg-white dark:bg-[#131F2E] text-stone-900 dark:text-slate-100 shadow-xs'
                : 'text-stone-600 dark:text-slate-400 hover:text-stone-900'
            }`}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Lật thẻ Flashcard</span>
          </button>
        </div>
      </div>

      {/* Scope Tabs + Search and Filters Bar */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-5 space-y-4 shadow-2xs">
        {/* Primary Scope Tabs */}
        <div
          role="tablist"
          aria-label="Phân loại bộ từ vựng"
          className="flex flex-wrap items-center gap-2 border-b border-stone-200/80 dark:border-slate-800 pb-3.5"
        >
          {(
            [
              {
                id: 'all' as const,
                label: 'Tất cả',
                count: ALL_VOCABULARY.length,
              },
              {
                id: 'official' as const,
                label: 'HSK 1 chính thức',
                count: OFFICIAL_HSK1_VOCABULARY.length,
              },
              {
                id: 'essential' as const,
                label: 'Giao tiếp thiết yếu',
                count: ESSENTIAL_CHINESE_VOCABULARY.length,
              },
              {
                id: 'supplementary' as const,
                label: 'Bổ trợ HSK 1',
                count: SUPPLEMENTARY_HSK1_VOCABULARY.length,
              },
            ]
          ).map((tab) => {
            const active = scopeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleScopeChange(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#059669] text-white border-[#059669] shadow-2xs'
                    : 'bg-[#F8F7F2] dark:bg-slate-900 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-[#059669] hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {tab.id === 'essential' && (
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums text-[11px] font-bold ${
                    active
                      ? 'text-emerald-100'
                      : 'text-stone-500 dark:text-slate-400'
                  }`}
                >
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Essential Chinese Contextual Header & 7-Topic Filter Strip */}
        {scopeFilter === 'essential' && (
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-sm sm:text-base font-bold text-stone-900 dark:text-slate-100">
                  Tiếng Trung giao tiếp thiết yếu{' '}
                  <span className="font-medium text-xs sm:text-sm text-[#059669] dark:text-emerald-400">
                    · Beyond HSK — Learn Chinese for Real Life
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                  Gồm {ESSENTIAL_CHINESE_NEW_ENTRIES.length} từ &amp; cụm từ mới không trùng lặp cộng thêm 8 câu nền tảng liên kết từ HSK 1 (tổng {ESSENTIAL_CHINESE_VOCABULARY.length} mục). Học độc lập, không ảnh hưởng mốc 150 từ HSK 1 chính thức.
                </p>
              </div>
              <div className="text-xs font-semibold text-stone-700 dark:text-slate-200 shrink-0 tabular-nums">
                Đã học: {essentialLearnedCount}/{ESSENTIAL_CHINESE_VOCABULARY.length} · Thành thạo:{' '}
                <span className="text-[#059669] dark:text-emerald-400">
                  {essentialMasteredCount}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2" aria-label="7 chủ đề Tiếng Trung giao tiếp thiết yếu">
              <button
                type="button"
                onClick={() => {
                  setSelectedEssentialCategory('all');
                  setSelectedTopic('all');
                  setCurrentPage(0);
                  setFlashcardIndex(0);
                }}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold border transition-colors ${
                  selectedEssentialCategory === 'all'
                    ? 'bg-stone-900 dark:bg-emerald-600 text-white border-stone-900 dark:border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-[#059669]'
                }`}
              >
                Tất cả 7 chủ đề ({ESSENTIAL_CHINESE_VOCABULARY.length})
              </button>
              {ESSENTIAL_CHINESE_CATEGORIES.map((cat) => {
                const isSelected = selectedEssentialCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedEssentialCategory(cat.id);
                      setSelectedTopic('all');
                      setCurrentPage(0);
                      setFlashcardIndex(0);
                    }}
                    title={cat.descriptionVi}
                    className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-[#059669] text-white border-[#059669]'
                        : 'bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-[#059669]'
                    }`}
                  >
                    {cat.titleVi} ({essentialCategoryCounts[cat.id]})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <label htmlFor="vocab-search-input" className="sr-only">
              Tìm kiếm từ vựng bằng chữ Hán, Pinyin hoặc tiếng Việt
            </label>
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="vocab-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
                setFlashcardIndex(0);
              }}
              placeholder="Tìm chữ Hán (晚安), Pinyin (wanan) hoặc tiếng Việt (chuc ngu ngon)..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] text-sm rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900 text-stone-900 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:border-[#059669]"
            />
          </div>

          {/* Lesson Filter (applicable to All / HSK 1 official) */}
          <div className="md:col-span-2">
            <label htmlFor="vocab-lesson-select" className="sr-only">
              Lọc theo bài học HSK 1
            </label>
            <select
              id="vocab-lesson-select"
              value={selectedLesson}
              disabled={scopeFilter === 'essential' || scopeFilter === 'supplementary'}
              onChange={(e) => {
                setSelectedLesson(e.target.value);
                setCurrentPage(0);
                setFlashcardIndex(0);
              }}
              className="w-full px-3 py-2.5 min-h-[44px] text-xs sm:text-sm rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-[#059669] disabled:opacity-50"
            >
              <option value="all">
                {scopeFilter === 'essential'
                  ? 'Không giới hạn bài HSK'
                  : 'Tất cả bài HSK 1 (1–14)'}
              </option>
              {HSK1_COMPLETE_LESSONS.slice(0, 14).map((les, idx) => (
                <option key={les.id} value={les.id}>
                  Bài {idx + 1} ({les.vocabIds.length} từ)
                </option>
              ))}
            </select>
          </div>

          {/* Topic Dropdown */}
          <div className="md:col-span-3">
            <label htmlFor="vocab-topic-select" className="sr-only">
              Lọc theo chủ đề
            </label>
            <select
              id="vocab-topic-select"
              value={selectedTopic}
              onChange={(e) => {
                setSelectedTopic(e.target.value);
                setSelectedEssentialCategory('all');
                setCurrentPage(0);
                setFlashcardIndex(0);
              }}
              className="w-full px-3 py-2.5 min-h-[44px] text-xs sm:text-sm rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-[#059669]"
            >
              <option value="all">Tất cả chủ đề ({topics.length})</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* 4-State Status Filter */}
          <div className="md:col-span-2">
            <label htmlFor="vocab-status-select" className="sr-only">
              Lọc theo trạng thái
            </label>
            <select
              id="vocab-status-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setCurrentPage(0);
                setFlashcardIndex(0);
              }}
              className="w-full px-3 py-2.5 min-h-[44px] text-xs sm:text-sm rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-[#059669]"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="unseen">Chưa học</option>
              <option value="learning">Đang học (đến hạn)</option>
              <option value="scheduled">Đã lên lịch ôn</option>
              <option value="mastered">Đã thành thạo</option>
              <option value="word_formation">Có ghép từ ({wordFormationItems.length})</option>
              <option value="favorites">Yêu thích ({progress.favoriteVocabIds.length})</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-stone-500 dark:text-slate-400">
          <span>
            Hiển thị{' '}
            <strong className="text-stone-900 dark:text-slate-100 tabular-nums">
              {filteredVocab.length}
            </strong>{' '}
            / {ALL_VOCABULARY.length} mục · HSK 1 chính thức:{' '}
            <strong className="text-stone-900 dark:text-slate-100 tabular-nums">
              {officialLearnedCount}/{OFFICIAL_HSK1_VOCABULARY.length}
            </strong>{' '}
            (Thành thạo:{' '}
            <strong className="text-[#059669] dark:text-emerald-400 tabular-nums">
              {officialMasteredCount}
            </strong>
            ) · Giao tiếp thiết yếu:{' '}
            <strong className="text-stone-900 dark:text-slate-100 tabular-nums">
              {essentialLearnedCount}/{ESSENTIAL_CHINESE_VOCABULARY.length}
            </strong>
            {supplementaryLearnedCount > 0
              ? ` · Bổ trợ: ${supplementaryLearnedCount}/${SUPPLEMENTARY_HSK1_VOCABULARY.length}`
              : ''}
          </span>
          {(searchQuery ||
            selectedTopic !== 'all' ||
            selectedLesson !== 'all' ||
            selectedEssentialCategory !== 'all' ||
            scopeFilter !== 'all' ||
            statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTopic('all');
                setSelectedLesson('all');
                setSelectedEssentialCategory('all');
                setScopeFilter('all');
                setStatusFilter('all');
                setCurrentPage(0);
                setFlashcardIndex(0);
              }}
              className="text-[#059669] dark:text-emerald-400 font-semibold hover:underline"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          )}
        </div>
      </section>

      {/* Interactive Flashcard Deck Mode (Hanzi 56-80px, Pinyin 20-28px) */}
      {viewMode === 'flashcard' && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 space-y-6 shadow-2xs">
          {currentFlashcard ? (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex items-center justify-between text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                <span>
                  Thẻ{' '}
                  <strong className="tabular-nums text-stone-900 dark:text-slate-100">
                    {flashcardIndex + 1}
                  </strong>{' '}
                  / {filteredVocab.length} · {currentFlashcard.topic}
                </span>
                <span>{getReviewStatusText(currentFlashcard)}</span>
              </div>

              {/* Flashcard Surface */}
              <div
                onClick={() => setIsCardFlipped(!isCardFlipped)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsCardFlipped(!isCardFlipped);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Nhấn để lật thẻ từ vựng"
                className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900/80 p-8 sm:p-10 min-h-80 flex flex-col justify-between cursor-pointer select-none transition-colors hover:border-[#059669]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                    {currentFlashcard.partOfSpeech} · Nhấn vào nền thẻ hoặc phím Space để lật
                  </span>
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-2"
                  >
                    <AudioTriggerButton
                      text={currentFlashcard.hanzi}
                      defaultSpeed={audioSpeed}
                      size="md"
                    />
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(currentFlashcard.id)}
                      aria-label="Đánh dấu yêu thích"
                      className={`p-2.5 rounded-xl border transition-colors ${
                        progress.favoriteVocabIds.includes(currentFlashcard.id)
                          ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 text-amber-600'
                          : 'bg-white dark:bg-[#131F2E] border-stone-200 dark:border-slate-700 text-stone-400 hover:text-stone-700'
                      }`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          progress.favoriteVocabIds.includes(
                            currentFlashcard.id
                          )
                            ? 'fill-current'
                            : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="my-8 text-center space-y-4">
                  <div>
                    <span
                      role="button"
                      tabIndex={0}
                      title={`Bấm để nghe phát âm: ${currentFlashcard.hanzi} (${currentFlashcard.pinyin})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        audioService.playTarget(
                          getVocabPronunciationTarget(currentFlashcard),
                          audioSpeed
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          audioService.playTarget(
                            getVocabPronunciationTarget(currentFlashcard),
                            audioSpeed
                          );
                        }
                      }}
                      className="inline-block text-[56px] sm:text-[72px] font-hanzi font-bold text-stone-900 dark:text-slate-100 leading-none hover:text-[#059669] dark:hover:text-emerald-400 transition-colors"
                    >
                      {currentFlashcard.hanzi}
                    </span>
                  </div>

                  {(isCardFlipped ||
                    progress.preferences.showPinyinDefault) && (
                    <div>
                      <InteractivePinyin
                        target={getVocabPronunciationTarget(currentFlashcard)}
                        speed={audioSpeed}
                        showIcon={showIcons}
                        stopPropagation={true}
                        className="text-[22px] sm:text-[26px] font-bold"
                      />
                    </div>
                  )}

                  {isCardFlipped ? (
                    <div className="pt-4 border-t border-stone-200/80 dark:border-slate-800 space-y-3 text-left max-w-lg mx-auto">
                      <div className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100 text-center">
                        {currentFlashcard.meaningVi}
                      </div>
                      {(() => {
                        const wfTargets =
                          getWordFormationTargets(currentFlashcard);
                        if (!wfTargets || !currentFlashcard.wordFormation) {
                          return null;
                        }
                        return (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs space-y-1.5"
                          >
                            <div className="font-semibold text-stone-900 dark:text-slate-100 flex flex-wrap items-center gap-1.5">
                              <span>Cấu tạo từ:</span>
                              {wfTargets.components.map((partTarget, pIdx) => (
                                <React.Fragment key={partTarget.id}>
                                  {pIdx > 0 && <span>+</span>}
                                  <span className="inline-flex items-center gap-1">
                                    <span className="font-hanzi font-bold text-sm">
                                      {partTarget.hanzi}
                                    </span>
                                    <InteractivePinyin
                                      target={partTarget}
                                      speed={audioSpeed}
                                      showIcon={showIcons}
                                      compact={true}
                                      stopPropagation={true}
                                    />
                                    <span className="text-stone-500 dark:text-slate-400">
                                      ({partTarget.meaningVi})
                                    </span>
                                  </span>
                                </React.Fragment>
                              ))}
                              <span>→</span>
                              <span className="inline-flex items-center gap-1">
                                <span className="font-hanzi font-bold text-sm">
                                  {wfTargets.compound.hanzi}
                                </span>
                                <InteractivePinyin
                                  target={wfTargets.compound}
                                  speed={audioSpeed}
                                  showIcon={showIcons}
                                  compact={true}
                                  stopPropagation={true}
                                />
                              </span>
                            </div>
                            <div className="text-stone-600 dark:text-slate-300">
                              {currentFlashcard.wordFormation.explanationVi}
                            </div>
                          </div>
                        );
                      })()}
                      {currentFlashcard.examples.map((ex, idx) => (
                        <div
                          key={idx}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs text-stone-600 dark:text-slate-300 space-y-1 pt-1.5 border-t border-stone-200/60 dark:border-slate-800/80"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <InteractiveHanziPinyin
                                alignment={getVocabExampleAlignment(
                                  currentFlashcard.id,
                                  idx,
                                  ex
                                )}
                                fallbackHanzi={ex.hanzi}
                                fallbackPinyin={ex.pinyin}
                                showPinyin={true}
                                showIcons={showIcons}
                                speed={audioSpeed}
                                compact={true}
                                hanziClassName="text-sm sm:text-base font-semibold"
                                pinyinClassName="text-xs font-semibold"
                                resetKey={`${currentFlashcard.id}-fc-ex-${idx}`}
                              />
                            </div>
                            <AudioTriggerButton
                              text={ex.hanzi}
                              defaultSpeed={audioSpeed}
                              showSlowOption={true}
                              size="sm"
                            />
                          </div>
                          <div>— {ex.meaningVi}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-stone-500 dark:text-slate-400 pt-2">
                      Chạm vào nền thẻ để xem nghĩa tiếng Việt, ví dụ &amp; phân tích cấu tạo từ (bấm vào chữ Hán hoặc Pinyin để nghe âm thanh mà không làm lật thẻ)
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
                  <span>{getClassificationLabel(currentFlashcard).text}</span>
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-3"
                  >
                    {!progress.reviewStates[currentFlashcard.id] &&
                      onMarkAsLearned && (
                        <button
                          type="button"
                          onClick={() => onMarkAsLearned(currentFlashcard.id)}
                          className="inline-flex items-center gap-1 font-semibold text-[#059669] dark:text-emerald-400 hover:underline"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Đánh dấu đã học</span>
                        </button>
                      )}
                    <span>
                      {isCardFlipped
                        ? 'Mặt sau (Giải nghĩa)'
                        : 'Mặt trước (Chữ Hán)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Flashcard Navigation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx =
                      flashcardIndex > 0
                        ? flashcardIndex - 1
                        : filteredVocab.length - 1;
                    setFlashcardIndex(nextIdx);
                    setIsCardFlipped(false);
                    triggerOptionalAutoplay(filteredVocab[nextIdx] || null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Thẻ trước</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCardFlipped(!isCardFlipped)}
                  className="px-4 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 rounded-lg transition-colors whitespace-nowrap"
                >
                  {isCardFlipped ? 'Ẩn nghĩa' : 'Lật xem nghĩa & ví dụ'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextIdx =
                      flashcardIndex < filteredVocab.length - 1
                        ? flashcardIndex + 1
                        : 0;
                    setFlashcardIndex(nextIdx);
                    setIsCardFlipped(false);
                    triggerOptionalAutoplay(filteredVocab[nextIdx] || null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Thẻ tiếp theo</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-sm text-stone-500 dark:text-slate-400">
              Không tìm thấy từ vựng nào khớp với bộ lọc hiện tại.
            </div>
          )}
        </section>
      )}

      {/* Paginated Grid List View (24 cards per page) */}
      {viewMode === 'grid' && (
        <section className="space-y-4">
          {filteredVocab.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-stone-500 dark:text-slate-400">
              Không tìm thấy từ vựng nào khớp với từ khóa "{searchQuery}". Hãy thử tìm bằng chữ Hán, Pinyin không dấu hoặc tiếng Việt.
            </div>
          ) : (
            <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedVocab.map((item) => {
                const isFav = progress.favoriteVocabIds.includes(item.id);
                const inReview = Boolean(progress.reviewStates[item.id]);
                const wfTargets = getWordFormationTargets(item);
                const classification = getClassificationLabel(item);
                const headAlignment = getVocabHeadwordAlignment(item);
                const hasMultiWordHead =
                  headAlignment.aligned &&
                  headAlignment.tokens.filter((t) => t.type === 'word').length >
                    1;

                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      {/* Top Metadata Line (Zero-pill discipline: unboxed text with separators) */}
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
                        <div className="min-w-0">
                          <span className={classification.className}>
                            {classification.text}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.topic}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.partOfSpeech}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          aria-label={`Yêu thích ${item.hanzi}`}
                          className={`inline-flex items-center gap-1 text-xs font-medium transition-colors shrink-0 ${
                            isFav
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-stone-400 hover:text-stone-700 dark:hover:text-slate-200'
                          }`}
                        >
                          <Star
                            className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                          <span>{isFav ? 'Đã lưu' : 'Lưu'}</span>
                        </button>
                      </div>

                      {/* Hanzi, Pinyin (Bidirectional Interactive Highlighting), Meaning & Audio */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <InteractiveHanziPinyin
                            alignment={headAlignment}
                            fallbackHanzi={item.hanzi}
                            fallbackPinyin={item.pinyin}
                            showPinyin={true}
                            showIcons={showIcons}
                            speed={audioSpeed}
                            compact={true}
                            hanziClassName={hanziSizeClass}
                            pinyinClassName="text-base sm:text-lg font-semibold"
                            showWordInfoBar={hasMultiWordHead}
                            resetKey={`voc-head-${item.id}`}
                          />
                          {item.spokenPinyin && item.spokenPinyin !== item.pinyin && (
                            <div className="text-xs font-medium text-red-700 dark:text-red-400">
                              Phát âm thực tế (biến điệu): {item.spokenPinyin}
                            </div>
                          )}
                          <div className="text-base font-semibold text-stone-800 dark:text-slate-200">
                            {item.meaningVi}
                          </div>
                          {item.usageNoteVi && (
                            <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed pt-0.5">
                              Ghi chú: {item.usageNoteVi}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0">
                          <AudioTriggerButton
                            text={item.hanzi}
                            defaultSpeed={audioSpeed}
                            showSlowOption={true}
                            size="sm"
                          />
                        </div>
                      </div>

                      {/* Word Formation Note if available (each morpheme + compound independently clickable!) */}
                      {item.wordFormation && wfTargets && (
                        <div className="rounded-lg bg-stone-50 dark:bg-slate-800/60 border border-stone-200/80 dark:border-slate-700/80 p-3.5 space-y-1.5 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-stone-900 dark:text-slate-100">
                            <Puzzle
                              className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Cấu tạo từ ghép:</span>
                            {wfTargets.components.map((partTarget, pIdx) => (
                              <React.Fragment key={partTarget.id}>
                                {pIdx > 0 && <span>+</span>}
                                <span className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-stone-200/80 dark:border-slate-700">
                                  <span className="font-hanzi font-bold text-sm">
                                    {partTarget.hanzi}
                                  </span>
                                  <InteractivePinyin
                                    target={partTarget}
                                    speed={audioSpeed}
                                    showIcon={showIcons}
                                    compact={true}
                                  />
                                  <span className="text-stone-500 dark:text-slate-400 font-normal">
                                    ({partTarget.meaningVi})
                                  </span>
                                </span>
                              </React.Fragment>
                            ))}
                            <span>→</span>
                            <span className="inline-flex items-center gap-1 bg-emerald-50/70 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-200/70 dark:border-emerald-800/60">
                              <span className="font-hanzi font-bold text-sm">
                                {wfTargets.compound.hanzi}
                              </span>
                              <InteractivePinyin
                                target={wfTargets.compound}
                                speed={audioSpeed}
                                showIcon={showIcons}
                                compact={true}
                              />
                            </span>
                          </div>
                          <p className="text-stone-600 dark:text-slate-300 leading-relaxed">
                            {item.wordFormation.explanationVi}
                          </p>
                        </div>
                      )}

                      {/* Examples with Hanzi–Pinyin Bidirectional Highlighting + Normal/Slow Audio */}
                      {item.examples.map((ex, idx) => (
                        <div
                          key={idx}
                          className="pt-2.5 border-t border-stone-100 dark:border-slate-800 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1 text-xs min-w-0 flex-1">
                            <InteractiveHanziPinyin
                              alignment={getVocabExampleAlignment(
                                item.id,
                                idx,
                                ex
                              )}
                              fallbackHanzi={ex.hanzi}
                              fallbackPinyin={ex.pinyin}
                              showPinyin={true}
                              showIcons={showIcons}
                              speed={audioSpeed}
                              compact={true}
                              hanziClassName="text-sm sm:text-[15px] font-medium"
                              pinyinClassName="text-xs font-medium"
                              showWordInfoBar={true}
                              resetKey={`voc-ex-${item.id}-${idx}`}
                            />
                            {ex.spokenPinyin && ex.spokenPinyin !== ex.pinyin && (
                              <div className="text-[11px] font-medium text-red-700 dark:text-red-400">
                                Đọc thực tế: {ex.spokenPinyin}
                              </div>
                            )}
                            <div className="text-stone-600 dark:text-slate-300">
                              {ex.meaningVi}
                            </div>
                          </div>
                          <div className="shrink-0">
                            <AudioTriggerButton
                              text={ex.hanzi}
                              defaultSpeed={audioSpeed}
                              showSlowOption={true}
                              size="sm"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Footer: Review Status, Mark as Learned & Add to SRS button */}
                    <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-stone-500 dark:text-slate-400">
                        {getReviewStatusText(item)}
                      </span>
                      {inReview ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Trong bộ Ôn tập</span>
                        </span>
                      ) : (
                        <div className="flex items-center gap-3">
                          {onMarkAsLearned && (
                            <button
                              type="button"
                              onClick={() => onMarkAsLearned(item.id)}
                              className="inline-flex items-center gap-1 font-semibold text-stone-700 dark:text-slate-200 hover:text-[#059669] dark:hover:text-emerald-400 transition-colors whitespace-nowrap"
                            >
                              <CheckCircle2
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Đánh dấu đã học</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onAddToReviewQueue(item.id)}
                            className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
                          >
                            <PlusCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Thêm vào SRS</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                <span>
                  Trang <strong className="text-stone-900 dark:text-slate-100 tabular-nums">{safePage + 1}</strong> / {totalPages} · Đang xem{' '}
                  <strong className="tabular-nums">{safePage * VOCAB_PAGE_SIZE + 1}</strong>–
                  <strong className="tabular-nums">{Math.min((safePage + 1) * VOCAB_PAGE_SIZE, filteredVocab.length)}</strong> / {filteredVocab.length} từ
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 disabled:opacity-40 hover:bg-stone-100"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Trang trước</span>
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages - 1}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-900 disabled:opacity-40 hover:bg-stone-100"
                  >
                    <span>Trang sau</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
            </>
          )}
        </section>
      )}

      {/* Word Formation Linguistic Guide Panel */}
      <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
            Nguyên lý Cấu tạo Từ ghép tiếng Trung (Word Formation)
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
            Khoảng 70% từ vựng tiếng Trung hiện đại là từ song âm tiết (2 chữ Hán ghép lại). Hiểu nghĩa của từng hình vị (morpheme) giúp bạn nhớ từ nhanh gấp nhiều lần, nhưng{' '}
            <strong className="text-stone-900 dark:text-slate-100">
              lưu ý quan trọng: không phải từ ghép nào cũng có thể dịch nghĩa đen từng chữ!
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg border border-stone-200 dark:border-slate-800 p-4 space-y-2">
            <div className="font-semibold text-stone-900 dark:text-slate-100">
              1. Ghép nghĩa trực tiếp (Minh bạch)
            </div>
            <div className="flex flex-wrap items-center gap-1 font-semibold">
              <InteractivePinyin
                target={{
                  id: 'wf-guide-1-a',
                  displayText: 'xué',
                  pinyin: 'xué',
                  hanzi: '学',
                  meaningVi: 'học',
                  audioType: 'syllable',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
              <span>+</span>
              <InteractivePinyin
                target={{
                  id: 'wf-guide-1-b',
                  displayText: 'shēng',
                  pinyin: 'shēng',
                  hanzi: '生',
                  meaningVi: 'trò/người',
                  audioType: 'syllable',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
              <span>→</span>
              <InteractivePinyin
                target={{
                  id: 'wf-guide-1-c',
                  displayText: 'xuésheng',
                  pinyin: 'xuésheng',
                  hanzi: '学生',
                  meaningVi: 'học sinh',
                  audioType: 'word',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
            </div>
            <p className="text-stone-600 dark:text-slate-300">
              Tương tự: 汉 (Hàn - Hán) + 语 (yǔ - ngôn ngữ) → 汉语 (Hànyǔ - tiếng Trung); 米 (mǐ - gạo) + 饭 (fàn - cơm nấu) → 米饭 (mǐfàn - cơm).
            </p>
          </div>

          <div className="rounded-lg border border-stone-200 dark:border-slate-800 p-4 space-y-2">
            <div className="font-semibold text-stone-900 dark:text-slate-100">
              2. Từ ghép ẩn dụ / Hiện đại (Không dịch nghĩa đen)
            </div>
            <div className="flex flex-wrap items-center gap-1 font-semibold">
              <InteractivePinyin
                target={{
                  id: 'wf-guide-2-a',
                  displayText: 'diàn',
                  pinyin: 'diàn',
                  hanzi: '电',
                  meaningVi: 'điện',
                  audioType: 'syllable',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
              <span>+</span>
              <InteractivePinyin
                target={{
                  id: 'wf-guide-2-b',
                  displayText: 'nǎo',
                  pinyin: 'nǎo',
                  hanzi: '脑',
                  meaningVi: 'não',
                  audioType: 'syllable',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
              <span>→</span>
              <InteractivePinyin
                target={{
                  id: 'wf-guide-2-c',
                  displayText: 'diànnǎo',
                  pinyin: 'diànnǎo',
                  hanzi: '电脑',
                  meaningVi: 'máy vi tính',
                  audioType: 'word',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
            </div>
            <p className="text-stone-600 dark:text-slate-300">
              Không thể hiểu máy móc từng chữ rời rạc là "bộ não điện" mà phải học nghĩa chỉnh thể của từ là "máy vi tính".
            </p>
          </div>

          <div className="rounded-lg border border-stone-200 dark:border-slate-800 p-4 space-y-2">
            <div className="font-semibold text-stone-900 dark:text-slate-100">
              3. Tiền tố / Hậu tố ngữ pháp hóa
            </div>
            <div className="flex flex-wrap items-center gap-1 font-semibold">
              <InteractivePinyin
                target={{
                  id: 'wf-guide-3-a',
                  displayText: 'lǎo',
                  pinyin: 'lǎo',
                  hanzi: '老',
                  meaningVi: 'tiền tố kính trọng',
                  audioType: 'syllable',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
              <span>+</span>
              <InteractivePinyin
                target={{
                  id: 'wf-guide-3-b',
                  displayText: 'shī',
                  pinyin: 'shī',
                  hanzi: '师',
                  meaningVi: 'thầy',
                  audioType: 'syllable',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
              <span>→</span>
              <InteractivePinyin
                target={{
                  id: 'wf-guide-3-c',
                  displayText: 'lǎoshī',
                  pinyin: 'lǎoshī',
                  hanzi: '老师',
                  meaningVi: 'giáo viên',
                  audioType: 'word',
                }}
                speed={audioSpeed}
                showIcon={showIcons}
                showHanzi={true}
                compact={true}
              />
            </div>
            <p className="text-stone-600 dark:text-slate-300">
              Chữ 老 trong 老师 là tiền tố kính trọng nghề nghiệp, hoàn toàn không có nghĩa là "già tuổi".
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

