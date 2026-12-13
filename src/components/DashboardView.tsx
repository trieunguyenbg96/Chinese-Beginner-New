import React from 'react';
import {
  BookOpen,
  Compass,
  Play,
  RotateCcw,
  CheckCircle2,
  MessageSquare,
  Layers,
  Award,
  Flame,
  Target,
  Sparkles,
  ArrowRight,
  Lock,
  Grid,
  ClipboardCheck,
  MessageCircle,
} from 'lucide-react';
import {
  CURRICULUM_LESSONS,
  CURRICULUM_LEVELS,
} from '../data/curriculumData';
import {
  ESSENTIAL_CHINESE_NEW_ENTRIES,
  ESSENTIAL_CHINESE_VOCABULARY,
  ESSENTIAL_CHINESE_VOCAB_ID_SET,
  OFFICIAL_HSK1_VOCAB_ID_SET,
  OFFICIAL_HSK1_VOCABULARY,
  SUPPLEMENTARY_HSK1_VOCABULARY,
  SUPPLEMENTARY_HSK1_VOCAB_ID_SET,
} from '../data/vocabData';
import { HSK1_PRACTICE_ASSESSMENTS } from '../data/assessmentsData';
import {
  NavigationTab,
  UserProgress,
} from '../types/curriculum';
import {
  calculateStreakDays,
  countVocabProgressByCategory,
  getLocalCalendarDate,
  isReviewDue,
} from '../utils/srsScheduler';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import {
  getVocabExampleTarget,
  getVocabPronunciationTarget,
} from '../utils/pinyinTargetMapper';

interface DashboardViewProps {
  progress: UserProgress;
  onNavigate: (tab: NavigationTab) => void;
  onOpenLesson: (lessonId: string) => void;
  onExploreEssentialChinese: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  progress,
  onNavigate,
  onOpenLesson,
  onExploreEssentialChinese,
}) => {
  const todayIso = getLocalCalendarDate();
  const todayXp = progress.xpByDate[todayIso] || 0;
  const dailyGoalXp = progress.preferences.dailyGoalXp;
  const rawGoalPercent = Math.round(
    (todayXp / Math.max(1, dailyGoalXp)) * 100
  );
  const goalProgressBarPercent = Math.min(100, rawGoalPercent);
  const streakDays = calculateStreakDays(progress.xpByDate, todayIso);

  const availableLessons = CURRICULUM_LESSONS.filter(
    (l) => l.status === 'available'
  );
  const completedLessonsCount = progress.completedLessonIds.filter((id) =>
    availableLessons.some((l) => l.id === id)
  ).length;
  const lessonProgressPercent = Math.round(
    (completedLessonsCount / Math.max(1, availableLessons.length)) * 100
  );

  const dueReviewsCount = Object.values(progress.reviewStates).filter((st) =>
    isReviewDue(st, todayIso)
  ).length;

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
  const essentialProgressPercent = Math.round(
    (essentialLearnedCount / Math.max(1, ESSENTIAL_CHINESE_VOCABULARY.length)) *
      100
  );

  // Determine the current or next lesson
  const nextUnfinishedLesson = availableLessons.find(
    (l) => !progress.completedLessonIds.includes(l.id)
  );
  const activeLesson =
    nextUnfinishedLesson ||
    availableLessons.find((l) => l.id === progress.lastActiveLessonId) ||
    availableLessons[0];

  const activeLevel =
    CURRICULUM_LEVELS.find((lvl) => lvl.id === activeLesson.levelId) ||
    CURRICULUM_LEVELS[0];

  const isFirstRun =
    progress.totalXp === 0 &&
    progress.completedLessonIds.length === 0 &&
    Object.keys(progress.reviewStates).length === 0;

  // Smart Recommended Next Activity
  const passedAssessmentsCount = HSK1_PRACTICE_ASSESSMENTS.filter(
    (a) => progress.assessmentRecords?.[a.id]?.passed
  ).length;

  const recommendedAction =
    dueReviewsCount >= 5
      ? {
          badge: 'Đề xuất ưu tiên hôm nay',
          title: `Ôn tập ${dueReviewsCount} thẻ SRS đến hạn`,
          description:
            'Hoàn thành thẻ ôn tập đến hạn trước khi học từ mới giúp bạn giữ trí nhớ dài hạn ổn định.',
          ctaLabel: 'Mở hàng đợi SRS →',
          onClick: () => onNavigate('review'),
        }
      : nextUnfinishedLesson
      ? {
          badge: 'Bước tiếp theo trong lộ trình',
          title: nextUnfinishedLesson.titleVi,
          description: nextUnfinishedLesson.subtitleVi,
          ctaLabel: isFirstRun ? 'Bắt đầu bài đầu tiên →' : 'Tiếp tục bài học →',
          onClick: () => onOpenLesson(nextUnfinishedLesson.id),
        }
      : {
          badge: 'Hoàn thành toàn bộ bài học HSK 1',
          title: `Kiểm tra thực hành HSK 1 (${passedAssessmentsCount}/${HSK1_PRACTICE_ASSESSMENTS.length} đề đạt)`,
          description:
            'Bạn đã hoàn thành toàn bộ 25 bài học Pinyin & HSK 1! Hãy thử sức với 3 bộ đề thực hành 6 kỹ năng.',
          ctaLabel: 'Làm bài kiểm tra HSK 1 →',
          onClick: () => onNavigate('assessments'),
        };

  // Deterministic Word of the Day from Official HSK 1 (150 words)
  const daySeed = todayIso
    .split('-')
    .reduce((acc, part) => acc + parseInt(part, 10), 0);
  const wordOfTheDay =
    OFFICIAL_HSK1_VOCABULARY[daySeed % OFFICIAL_HSK1_VOCABULARY.length] ||
    OFFICIAL_HSK1_VOCABULARY[0];

  return (
    <div className="space-y-8">
      {/* A. Welcome Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-stone-900 dark:text-slate-100 leading-tight">
            <span className="font-hanzi text-[#059669] dark:text-emerald-400 mr-2">
              你好！
            </span>
            Chào ngày mới
          </h1>
          <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
            {isFirstRun
              ? 'Mỗi ngày 15 phút học phát âm và từ vựng sẽ giúp bạn tự tin giao tiếp tiếng Trung.'
              : todayXp >= dailyGoalXp
              ? 'Tuyệt vời! Bạn đã hoàn thành mục tiêu học tập hôm nay. Hãy duy trì nhịp độ nhé!'
              : 'Mỗi bước nhỏ mỗi ngày đều đưa bạn đến gần hơn với sự tự tin khi nói tiếng Trung.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] self-start sm:self-auto shrink-0 shadow-2xs">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs text-stone-500 dark:text-slate-400">
              Chuỗi ngày học thực tế
            </div>
            <div className="text-base font-bold text-stone-900 dark:text-slate-100 tabular-nums">
              {streakDays} ngày liên tiếp
            </div>
          </div>
        </div>
      </section>

      {/* B. Continue Learning Hero + E. Word of the Day (Balanced 12-col Desktop Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Continue Learning Hero (7 cols) */}
        <section className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 flex flex-col justify-between shadow-2xs">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-3 max-w-xl">
              <div className="text-xs font-semibold text-[#059669] dark:text-emerald-400">
                {activeLevel.code} · {activeLevel.titleVi}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100 [text-wrap:balance]">
                {activeLesson.titleVi}
              </h2>
              <p className="text-[15px] text-stone-600 dark:text-slate-300 leading-relaxed">
                {activeLesson.subtitleVi}
              </p>
            </div>

            {/* Subtle Decorative Chinese Character Illustration (Scoped inside boxed emblem) */}
            <div
              aria-hidden="true"
              className="hidden sm:flex w-20 h-20 rounded-2xl bg-[#059669]/10 dark:bg-[#059669]/20 border border-[#059669]/20 items-center justify-center shrink-0 select-none"
            >
              <span className="font-hanzi text-4xl font-bold text-[#059669] dark:text-emerald-400">
                学
              </span>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-stone-100 dark:border-slate-800/80 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-stone-600 dark:text-slate-300 font-medium">
                  Tiến độ bài học hiện có
                </span>
                <span className="font-bold text-stone-900 dark:text-slate-100 tabular-nums">
                  {completedLessonsCount} / {availableLessons.length} bài ({lessonProgressPercent}%)
                </span>
              </div>
              <div
                className="w-full h-2.5 bg-stone-100 dark:bg-slate-800 rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={lessonProgressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-[#059669] transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${lessonProgressPercent / 100})` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={recommendedAction.onClick}
                className="inline-flex items-center gap-2.5 px-6 py-3 min-h-[44px] text-sm sm:text-base font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
              >
                <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span>{recommendedAction.ctaLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('review')}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] text-sm font-semibold text-stone-800 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl border border-stone-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Ôn tập SRS ({dueReviewsCount})</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('assessments')}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] text-sm font-semibold text-stone-800 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl border border-stone-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <ClipboardCheck className="w-4 h-4 shrink-0 text-[#059669] dark:text-emerald-400" aria-hidden="true" />
                <span>Kiểm tra HSK 1 ({passedAssessmentsCount}/{HSK1_PRACTICE_ASSESSMENTS.length})</span>
              </button>
            </div>
            <div className="text-xs text-stone-500 dark:text-slate-400">
              <strong className="text-stone-700 dark:text-slate-300">{recommendedAction.badge}:</strong>{' '}
              {recommendedAction.title} — {recommendedAction.description}
            </div>
          </div>
        </section>

        {/* E. Word of the Day (5 cols) */}
        <section className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 flex flex-col justify-between shadow-2xs">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] dark:text-emerald-400">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Từ vựng mỗi ngày · {wordOfTheDay.topic}</span>
              </div>
              <AudioTriggerButton
                text={wordOfTheDay.hanzi}
                defaultSpeed={progress.preferences.audioSpeed}
                size="sm"
              />
            </div>

            <div className="py-2 flex items-baseline gap-4">
              <div className="text-5xl sm:text-6xl font-hanzi font-bold text-stone-900 dark:text-slate-100 leading-none">
                {wordOfTheDay.hanzi}
              </div>
              <div className="space-y-1">
                <div>
                  <InteractivePinyin
                    target={getVocabPronunciationTarget(wordOfTheDay)}
                    speed={progress.preferences.audioSpeed}
                    showIcon={progress.preferences.showPronunciationIcons !== false}
                    className="text-xl sm:text-2xl font-semibold"
                  />
                </div>
                <div className="text-base font-bold text-stone-800 dark:text-slate-200">
                  {wordOfTheDay.meaningVi}
                </div>
              </div>
            </div>

            {wordOfTheDay.examples[0] && (
              <div className="rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 p-3.5 space-y-1">
                <div className="font-hanzi text-base sm:text-lg font-semibold text-stone-900 dark:text-slate-100">
                  {wordOfTheDay.examples[0].hanzi}
                </div>
                <div>
                  <InteractivePinyin
                    target={getVocabExampleTarget(
                      wordOfTheDay.id,
                      0,
                      wordOfTheDay.examples[0]
                    )}
                    speed={progress.preferences.audioSpeed}
                    showIcon={progress.preferences.showPronunciationIcons !== false}
                    compact={true}
                    className="text-xs sm:text-sm font-medium"
                  />
                </div>
                <div className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                  {wordOfTheDay.examples[0].meaningVi}
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-stone-500 dark:text-slate-400">
              {wordOfTheDay.partOfSpeech} · HSK 1
            </span>
            <button
              type="button"
              onClick={() => onNavigate('vocabulary')}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#059669] dark:text-emerald-400 hover:underline"
            >
              <span>Xem toàn bộ từ vựng</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* C. Learning Statistics (4-column KPI Strip) */}
      <section aria-label="Thống kê tiến độ thực tế">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Daily XP goal */}
          <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-slate-400">
              <span>Mục tiêu XP hôm nay</span>
              <Target className="w-4 h-4 text-[#059669] dark:text-emerald-400" aria-hidden="true" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-stone-900 dark:text-slate-100 tabular-nums">
                {todayXp} / {dailyGoalXp} XP
              </span>
              <span className="text-xs text-stone-500 dark:text-slate-400 tabular-nums">
                ({rawGoalPercent}%)
              </span>
            </div>
            <div
              className="w-full h-2 bg-stone-100 dark:bg-slate-800 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={goalProgressBarPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-[#059669] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${goalProgressBarPercent / 100})` }}
              />
            </div>
          </div>

          {/* 2. Learned vs Mastered vocabulary (Official 150 separate from Supplementary) */}
          <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-5 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-slate-400">
              <span>Từ vựng HSK 1 chính thức</span>
              <BookOpen className="w-4 h-4 text-[#60A5FA]" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold text-stone-900 dark:text-slate-100 tabular-nums">
              {officialLearnedCount} / {OFFICIAL_HSK1_VOCABULARY.length} từ
            </div>
            <div className="text-xs text-stone-500 dark:text-slate-400 tabular-nums">
              Thành thạo SRS: <strong className="text-[#059669] dark:text-emerald-400">{officialMasteredCount}</strong> · Bổ trợ: {supplementaryLearnedCount}/{SUPPLEMENTARY_HSK1_VOCABULARY.length}
            </div>
          </div>

          {/* 3. Completed lessons */}
          <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-5 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-slate-400">
              <span>Bài học đã hoàn thành</span>
              <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-emerald-400" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold text-stone-900 dark:text-slate-100 tabular-nums">
              {completedLessonsCount} / {availableLessons.length} bài
            </div>
            <div className="text-xs text-stone-500 dark:text-slate-400 tabular-nums">
              Tổng điểm tích lũy: {progress.totalXp} XP
            </div>
          </div>

          {/* 4. Vocabulary due for review */}
          <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-5 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-slate-400">
              <span>Từ vựng cần ôn hôm nay</span>
              <Award className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold text-stone-900 dark:text-slate-100 tabular-nums">
              {dueReviewsCount} từ
            </div>
            <div className="text-xs text-stone-500 dark:text-slate-400">
              {dueReviewsCount > 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('review')}
                  className="text-[#059669] dark:text-emerald-400 font-semibold hover:underline"
                >
                  Ôn tập ngay →
                </button>
              ) : (
                'Đã hoàn thành lịch ôn hôm nay'
              )}
            </div>
          </div>
        </div>
      </section>

      {/* D. Practice Modules ("Bạn muốn luyện tập gì?") */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] sm:text-[24px] font-bold text-stone-900 dark:text-slate-100">
            Bạn muốn luyện tập gì?
          </h2>
          <span className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
            4 kỹ năng trọng tâm
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Pinyin — 拼 */}
          <button
            type="button"
            onClick={() => onNavigate('pinyin')}
            className="group text-left rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] hover:border-[#059669] dark:hover:border-emerald-500 p-5 flex flex-col justify-between gap-4 transition-colors shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-12 h-12 rounded-xl bg-[#059669]/12 text-[#059669] dark:text-emerald-400 flex items-center justify-center font-hanzi text-2xl font-bold">
                拼
              </div>
              <Compass className="w-5 h-5 text-[#059669] dark:text-emerald-400 opacity-80 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                Luyện phát âm Pinyin
              </h3>
              <p className="text-sm text-stone-600 dark:text-slate-300">
                Thanh mẫu, vận mẫu, 4 thanh điệu và quy tắc biến điệu.
              </p>
            </div>
          </button>

          {/* 2. Vocabulary — 词 (#60A5FA) */}
          <button
            type="button"
            onClick={() => onNavigate('vocabulary')}
            className="group text-left rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] hover:border-[#60A5FA] p-5 flex flex-col justify-between gap-4 transition-colors shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-12 h-12 rounded-xl bg-[#60A5FA]/15 text-blue-600 dark:text-[#60A5FA] flex items-center justify-center font-hanzi text-2xl font-bold">
                词
              </div>
              <BookOpen className="w-5 h-5 text-blue-600 dark:text-[#60A5FA] opacity-80 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                Từ vựng & Thẻ nhớ
              </h3>
              <p className="text-sm text-stone-600 dark:text-slate-300">
                Flashcards HSK 1, nghe phát âm và hiểu cách ghép từ.
              </p>
            </div>
          </button>

          {/* 3. Sentence Builder — 句 (#FBBF24) */}
          <button
            type="button"
            onClick={() => onNavigate('sentences')}
            className="group text-left rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] hover:border-[#FBBF24] p-5 flex flex-col justify-between gap-4 transition-colors shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBBF24]"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-12 h-12 rounded-xl bg-[#FBBF24]/20 text-amber-700 dark:text-[#FBBF24] flex items-center justify-center font-hanzi text-2xl font-bold">
                句
              </div>
              <Layers className="w-5 h-5 text-amber-700 dark:text-[#FBBF24] opacity-80 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                Luyện ghép câu
              </h3>
              <p className="text-sm text-stone-600 dark:text-slate-300">
                Sắp xếp từ thành câu chuẩn ngữ pháp tiếng Trung.
              </p>
            </div>
          </button>

          {/* 4. Conversation — 说 (#C4B5FD) */}
          <button
            type="button"
            onClick={() => onNavigate('conversations')}
            className="group text-left rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] hover:border-[#C4B5FD] p-5 flex flex-col justify-between gap-4 transition-colors shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-12 h-12 rounded-xl bg-[#C4B5FD]/25 text-violet-700 dark:text-[#C4B5FD] flex items-center justify-center font-hanzi text-2xl font-bold">
                说
              </div>
              <MessageSquare className="w-5 h-5 text-violet-700 dark:text-[#C4B5FD] opacity-80 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                Hội thoại thực tế
              </h3>
              <p className="text-sm text-stone-600 dark:text-slate-300">
                Luyện nghe hiểu giao tiếp và tập phản xạ đóng vai.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* F. Learning Roadmap ("Lộ trình học của bạn") */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-[20px] sm:text-[24px] font-bold text-stone-900 dark:text-slate-100">
            Lộ trình học của bạn
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('curriculum')}
            className="self-start sm:self-auto inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#059669] dark:text-emerald-400 hover:underline"
          >
            <span>Xem chi tiết từng bài học</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {CURRICULUM_LEVELS.map((lvl, index) => {
            const levelLessons = CURRICULUM_LESSONS.filter(
              (l) => l.levelId === lvl.id && l.status === 'available'
            );
            const completedInLevel = levelLessons.filter((l) =>
              progress.completedLessonIds.includes(l.id)
            ).length;
            const isAvailable =
              lvl.status === 'complete' || lvl.status === 'starter';

            return (
              <div
                key={lvl.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 shadow-2xs ${
                  isAvailable
                    ? 'border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E]'
                    : 'border-stone-200/70 dark:border-slate-800/70 bg-stone-100/60 dark:bg-[#131F2E]/50'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-stone-500 dark:text-slate-400">
                    <span className="font-semibold text-stone-700 dark:text-slate-300">
                      Bước {index + 1} · {lvl.code}
                    </span>
                    {isAvailable ? (
                      <span className="font-semibold text-[#059669] dark:text-emerald-400 tabular-nums">
                        {completedInLevel}/{levelLessons.length} bài
                        {lvl.status === 'complete' ? ' · Đầy đủ' : ''}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-stone-500 dark:text-slate-400">
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Đang phát triển</span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
                    {lvl.titleVi}
                  </h3>

                  <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                    {lvl.targetWordsCumulative > 0
                      ? `Mục tiêu khung HSK 2.0: ${lvl.targetWordsCumulative} từ tích lũy.`
                      : 'Làm chủ hệ thống ngữ âm và 4 thanh điệu chuẩn.'}
                  </p>
                </div>

                <div className="pt-2 border-t border-stone-100 dark:border-slate-800">
                  {isAvailable ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('curriculum')}
                      className="text-xs font-semibold text-[#059669] dark:text-emerald-400 hover:underline"
                    >
                      Vào danh sách bài học →
                    </button>
                  ) : (
                    <span className="text-xs text-stone-500 dark:text-slate-400">
                      Dự kiến mở trong giai đoạn tiếp theo
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* G. Essential Chinese Everyday Expansion (Optional Supplementary Section) */}
      <section
        aria-label="Tiếng Trung giao tiếp thiết yếu"
        className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-[#131F2E] p-6 space-y-4 shadow-2xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#059669]/12 text-[#059669] dark:text-emerald-400 flex items-center justify-center font-hanzi text-2xl font-bold shrink-0">
              聊
            </div>
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#059669] dark:text-emerald-400">
                Beyond HSK — Learn Chinese for Real Life · Phần mở rộng tùy chọn
              </div>
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                Tiếng Trung giao tiếp thiết yếu
              </h3>
              <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                Học thêm những từ và cụm từ thường gặp trong cuộc sống hằng ngày, bên cạnh giáo trình HSK ({ESSENTIAL_CHINESE_NEW_ENTRIES.length} mục mới + 8 câu nền tảng qua 7 chủ đề đời thực).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExploreEssentialChinese}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Khám phá ngay</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <div className="pt-3 border-t border-stone-100 dark:border-slate-800/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-slate-300">
            <span>
              Tiến độ Giao tiếp thiết yếu (tách biệt với mốc 150 từ HSK 1 chính thức)
            </span>
            <span className="font-semibold text-stone-900 dark:text-slate-100 tabular-nums">
              Đã học {essentialLearnedCount} / {ESSENTIAL_CHINESE_VOCABULARY.length} mục ({essentialProgressPercent}%)
              {essentialMasteredCount > 0 ? ` · Thành thạo: ${essentialMasteredCount}` : ''}
            </span>
          </div>
          <div
            className="w-full h-2 bg-stone-100 dark:bg-slate-800 rounded-full overflow-hidden"
            role="progressbar"
            aria-label="Tiến độ Tiếng Trung giao tiếp thiết yếu"
            aria-valuenow={essentialProgressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-[#059669] transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${essentialProgressPercent / 100})` }}
            />
          </div>
        </div>
      </section>

      {/* H. Optional Learning Tools */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-slate-800 text-stone-800 dark:text-slate-200 flex items-center justify-center font-hanzi text-2xl font-bold shrink-0">
            字
          </div>
          <div className="space-y-1">
            <div className="text-xs font-medium text-stone-500 dark:text-slate-400">
              Công cụ bổ trợ tùy chọn · Không bắt buộc học thuộc lòng trước
            </div>
            <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
              Khám phá Bộ thủ & Cấu trúc Chữ Hán (Hanzi Explorer)
            </h3>
            <p className="text-sm text-stone-600 dark:text-slate-300">
              Tìm hiểu các bộ thủ thường gặp (亻, 女, 氵, 口, 讠) và phân biệt thành phần biểu nghĩa với thành phần gợi âm đọc.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('hanzi')}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold text-stone-800 dark:text-slate-100 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          <Grid className="w-4 h-4" aria-hidden="true" />
          <span>Khám phá Bộ thủ</span>
        </button>
      </section>
    </div>
  );
};
