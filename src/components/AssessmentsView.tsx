import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  VolumeX,
  PlusCircle,
  BookOpen,
  ArrowLeft,
  Award,
} from 'lucide-react';
import {
  HSK1_PRACTICE_ASSESSMENTS,
  PRACTICE_ASSESSMENT_DISCLAIMER_VI,
} from '../data/assessmentsData';
import { CURRICULUM_LESSONS } from '../data/curriculumData';
import { HSK1_VOCABULARY } from '../data/vocabData';
import { audioService, AudioSystemStatus } from '../services/audioService';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import {
  AssessmentQuestion,
  AssessmentQuestionCategory,
  AssessmentRecord,
  NavigationTab,
  PracticeAssessment,
  UserProgress,
} from '../types/curriculum';
import { isSentenceAnswerValid } from '../utils/pinyinUtils';
import { getLocalCalendarDate } from '../utils/srsScheduler';

interface AssessmentsViewProps {
  progress: UserProgress;
  onSaveAssessmentRecord: (record: AssessmentRecord) => void;
  onAddToReviewQueue: (vocabId: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onNavigate: (tab: NavigationTab) => void;
  onOpenAudioDiagnostics?: () => void;
}

interface TokenInstance {
  uid: string;
  text: string;
}

const CATEGORY_META: Record<
  AssessmentQuestionCategory,
  { labelVi: string; shortVi: string }
> = {
  listening: { labelVi: 'Nghe hiểu', shortVi: 'Nghe' },
  vocabulary: { labelVi: 'Từ vựng HSK 1', shortVi: 'Từ vựng' },
  pinyin: { labelVi: 'Pinyin & Thanh điệu', shortVi: 'Pinyin' },
  reading: { labelVi: 'Đọc hiểu ngắn', shortVi: 'Đọc hiểu' },
  grammar: { labelVi: 'Ngữ pháp cơ bản', shortVi: 'Ngữ pháp' },
  sentence_construction: { labelVi: 'Sắp xếp câu', shortVi: 'Xếp câu' },
};

function createShuffledTokens(
  tokens: string[],
  questionId: string
): TokenInstance[] {
  const list = tokens.map((text, idx) => ({
    uid: `${questionId}-tok-${idx}`,
    text,
  }));
  if (list.length <= 1) return list;
  const seed = questionId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (seed + i * 5) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isQuestionCorrect(
  question: AssessmentQuestion,
  choiceAnswer: string | undefined,
  sentenceTokens: string[] | undefined
): boolean {
  if (question.category === 'sentence_construction') {
    if (!sentenceTokens || sentenceTokens.length === 0) return false;
    return isSentenceAnswerValid(sentenceTokens, question.acceptedAnswers);
  }
  if (!choiceAnswer) return false;
  return question.acceptedAnswers.includes(choiceAnswer);
}

export const AssessmentsView: React.FC<AssessmentsViewProps> = ({
  progress,
  onSaveAssessmentRecord,
  onAddToReviewQueue,
  onOpenLesson,
  onNavigate,
  onOpenAudioDiagnostics,
}) => {
  const [activeAssessmentId, setActiveAssessmentId] = useState<string | null>(
    null
  );
  const [choiceAnswers, setChoiceAnswers] = useState<Record<string, string>>(
    {}
  );
  const [sentenceTokenSelections, setSentenceTokenSelections] = useState<
    Record<string, string[]>
  >({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(() =>
    audioService.getStatus()
  );

  useEffect(() => {
    return audioService.subscribe(setAudioStatus);
  }, []);

  const activeAssessment: PracticeAssessment | null = useMemo(() => {
    if (!activeAssessmentId) return null;
    return (
      HSK1_PRACTICE_ASSESSMENTS.find((a) => a.id === activeAssessmentId) || null
    );
  }, [activeAssessmentId]);

  const shuffledTokensByQuestion = useMemo(() => {
    const map: Record<string, TokenInstance[]> = {};
    if (!activeAssessment) return map;
    for (const q of activeAssessment.questions) {
      if (q.category === 'sentence_construction' && q.tokens) {
        map[q.id] = createShuffledTokens(q.tokens, q.id);
      }
    }
    return map;
  }, [activeAssessment]);

  const startAssessment = (assessmentId: string) => {
    audioService.stop();
    setActiveAssessmentId(assessmentId);
    setChoiceAnswers({});
    setSentenceTokenSelections({});
    setIsSubmitted(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getSelectedTokensText = (qId: string): string[] => {
    const uids = sentenceTokenSelections[qId] || [];
    const pool = shuffledTokensByQuestion[qId] || [];
    return uids
      .map((uid) => pool.find((t) => t.uid === uid)?.text)
      .filter((t): t is string => Boolean(t));
  };

  const answeredCount = useMemo(() => {
    if (!activeAssessment) return 0;
    return activeAssessment.questions.filter((q) => {
      if (q.category === 'sentence_construction') {
        return (sentenceTokenSelections[q.id]?.length || 0) > 0;
      }
      return Boolean(choiceAnswers[q.id]);
    }).length;
  }, [activeAssessment, choiceAnswers, sentenceTokenSelections]);

  const evaluation = useMemo(() => {
    if (!activeAssessment || !isSubmitted) return null;
    let correctCount = 0;
    const categoryStats: Record<
      AssessmentQuestionCategory,
      { correct: number; total: number }
    > = {
      listening: { correct: 0, total: 0 },
      vocabulary: { correct: 0, total: 0 },
      pinyin: { correct: 0, total: 0 },
      reading: { correct: 0, total: 0 },
      grammar: { correct: 0, total: 0 },
      sentence_construction: { correct: 0, total: 0 },
    };
    const weakVocabIdSet = new Set<string>();
    const recommendedLessonIdSet = new Set<string>();
    const perQuestionResult: Record<string, boolean> = {};

    for (const q of activeAssessment.questions) {
      const ok = isQuestionCorrect(
        q,
        choiceAnswers[q.id],
        getSelectedTokensText(q.id)
      );
      perQuestionResult[q.id] = ok;
      categoryStats[q.category].total += 1;
      if (ok) {
        correctCount += 1;
        categoryStats[q.category].correct += 1;
      } else {
        q.relatedVocabIds.forEach((vid) => weakVocabIdSet.add(vid));
        if (q.recommendedLessonId) {
          recommendedLessonIdSet.add(q.recommendedLessonId);
        }
      }
    }

    const total = activeAssessment.questions.length;
    const scorePercent = Math.round((correctCount / Math.max(1, total)) * 100);
    const passed = scorePercent >= activeAssessment.passScorePercent;

    return {
      correctCount,
      total,
      scorePercent,
      passed,
      categoryStats,
      perQuestionResult,
      weakVocabIds: Array.from(weakVocabIdSet),
      recommendedLessonIds: Array.from(recommendedLessonIdSet),
    };
  }, [activeAssessment, isSubmitted, choiceAnswers, sentenceTokenSelections]);

  const handleSubmitAssessment = () => {
    if (!activeAssessment) return;
    audioService.stop();

    let correctCount = 0;
    const weakVocabIds = new Set<string>();
    for (const q of activeAssessment.questions) {
      const ok = isQuestionCorrect(
        q,
        choiceAnswers[q.id],
        getSelectedTokensText(q.id)
      );
      if (ok) {
        correctCount += 1;
      } else {
        q.relatedVocabIds.forEach((vid) => weakVocabIds.add(vid));
      }
    }

    const total = activeAssessment.questions.length;
    const scorePercent = Math.round((correctCount / Math.max(1, total)) * 100);
    const passed = scorePercent >= activeAssessment.passScorePercent;
    const prevRecord = progress.assessmentRecords?.[activeAssessment.id];

    const record: AssessmentRecord = {
      assessmentId: activeAssessment.id,
      attempts: (prevRecord?.attempts || 0) + 1,
      bestScorePercent: Math.max(
        prevRecord?.bestScorePercent || 0,
        scorePercent
      ),
      lastScorePercent: scorePercent,
      passed: Boolean(prevRecord?.passed || passed),
      lastCompletedIso: getLocalCalendarDate(),
      weakVocabIds: Array.from(weakVocabIds),
    };

    onSaveAssessmentRecord(record);
    setIsSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showIcons = progress.preferences.showPronunciationIcons !== false;
  const audioSpeed = progress.preferences.audioSpeed;

  // ===================== OVERVIEW SCREEN =====================
  if (!activeAssessment) {
    const records = progress.assessmentRecords || {};
    const passedCount = HSK1_PRACTICE_ASSESSMENTS.filter(
      (a) => records[a.id]?.passed
    ).length;

    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
              Kiểm tra thực hành HSK 1
            </h1>
            <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
              3 bộ đề nguyên bản kiểm tra đủ 6 kỹ năng (Nghe hiểu, Từ vựng, Pinyin, Đọc hiểu, Ngữ pháp và Xếp câu) theo chuẩn 150 từ HSK 2.0.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 shrink-0 tabular-nums">
            <Award className="w-4 h-4 text-[#059669] dark:text-emerald-400" />
            <span>
              Đã đạt: {passedCount} / {HSK1_PRACTICE_ASSESSMENTS.length} đề
            </span>
          </div>
        </div>

        {/* Non-official Exam Disclaimer */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/80 dark:bg-amber-950/40 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950 dark:text-amber-200 leading-relaxed">
          <AlertTriangle
            className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
          <p>{PRACTICE_ASSESSMENT_DISCLAIMER_VI}</p>
        </div>

        {/* 3 Assessment Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {HSK1_PRACTICE_ASSESSMENTS.map((assessment) => {
            const rec = records[assessment.id];
            return (
              <div
                key={assessment.id}
                className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 flex flex-col justify-between gap-5 shadow-2xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#059669] dark:text-emerald-400 inline-flex items-center gap-1.5">
                      <ClipboardCheck className="w-4 h-4" />
                      <span>
                        {assessment.questions.length} câu · ~{assessment.estimatedMinutes} phút
                      </span>
                    </span>
                    {rec ? (
                      <span
                        className={`px-2 py-0.5 rounded font-semibold tabular-nums ${
                          rec.passed
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {rec.passed ? 'Đạt' : 'Chưa đạt'} · Cao nhất {rec.bestScorePercent}%
                      </span>
                    ) : (
                      <span className="text-stone-400 dark:text-slate-500">
                        Chưa làm
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
                      {assessment.titleVi}
                    </h2>
                    <p className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                      {assessment.subtitleVi}
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                    {assessment.descriptionVi}
                  </p>

                  <div className="text-[11px] text-stone-500 dark:text-slate-400 pt-1">
                    Mức đạt yêu cầu: ≥ {assessment.passScorePercent}%
                    {rec && (
                      <>
                        {' '}
                        · Số lần làm: {rec.attempts} · Gần nhất:{' '}
                        {rec.lastCompletedIso}
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startAssessment(assessment.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{rec ? 'Làm lại đề này' : 'Bắt đầu làm bài'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ===================== ACTIVE ASSESSMENT RUNNER / RESULTS =====================
  const weakVocabItems = evaluation
    ? HSK1_VOCABULARY.filter((v) => evaluation.weakVocabIds.includes(v.id))
    : [];
  const recommendedLessons = evaluation
    ? CURRICULUM_LESSONS.filter((l) =>
        evaluation.recommendedLessonIds.includes(l.id)
      )
    : [];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            audioService.stop();
            setActiveAssessmentId(null);
            setIsSubmitted(false);
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách 3 đề kiểm tra</span>
        </button>

        <span className="text-xs font-semibold text-stone-500 dark:text-slate-400 tabular-nums">
          Đã trả lời: {answeredCount} / {activeAssessment.questions.length} câu
        </span>
      </div>

      {/* Assessment Title & Disclaimer */}
      <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-2 shadow-2xs">
        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100">
          {activeAssessment.titleVi}
        </h1>
        <p className="text-sm text-stone-600 dark:text-slate-300">
          {activeAssessment.subtitleVi}
        </p>
        <p className="text-xs text-amber-800 dark:text-amber-300 pt-1">
          {activeAssessment.disclaimerVi}
        </p>
      </div>

      {/* Audio Warning if Listening Unavailable */}
      {!audioStatus.canPlayMandarin && !isSubmitted && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/80 dark:bg-amber-950/40 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs sm:text-sm text-amber-950 dark:text-amber-200">
          <div className="flex items-start gap-2.5">
            <VolumeX className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
            <span>
              Trình duyệt hiện chưa bật giọng đọc tiếng Trung (zh-CN). Phần câu hỏi Nghe hiểu sẽ hiển thị kèm chữ Hán dự phòng minh bạch để bạn vẫn hoàn thành được bài kiểm tra.
            </span>
          </div>
          {onOpenAudioDiagnostics && (
            <button
              type="button"
              onClick={onOpenAudioDiagnostics}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg whitespace-nowrap shrink-0"
            >
              Kiểm tra âm thanh →
            </button>
          )}
        </div>
      )}

      {/* Results Summary Card */}
      {isSubmitted && evaluation && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-stone-100 dark:border-slate-800">
            <div className="space-y-1">
              <div
                className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                  evaluation.passed
                    ? 'text-[#059669] dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {evaluation.passed ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
                <span>
                  {evaluation.passed
                    ? `ĐẠT YÊU CẦU (≥ ${activeAssessment.passScorePercent}%)`
                    : `CHƯA ĐẠT (Cần ≥ ${activeAssessment.passScorePercent}%)`}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-100 tabular-nums">
                Điểm số: {evaluation.correctCount} / {evaluation.total} (
                {evaluation.scorePercent}%)
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startAssessment(activeAssessment.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Làm lại đề này</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('review')}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 rounded-xl"
              >
                Sang Ôn tập SRS →
              </button>
            </div>
          </div>

          {/* 6-Skill Breakdown */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-600 dark:text-slate-300">
              Kết quả chi tiết theo 6 kỹ năng:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(
                Object.keys(CATEGORY_META) as AssessmentQuestionCategory[]
              ).map((cat) => {
                const stat = evaluation.categoryStats[cat];
                if (stat.total === 0) return null;
                const pct = Math.round((stat.correct / stat.total) * 100);
                return (
                  <div
                    key={cat}
                    className="p-3 rounded-xl border border-stone-200 dark:border-slate-800 bg-[#F8F7F2] dark:bg-slate-900/60 space-y-1"
                  >
                    <div className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                      {CATEGORY_META[cat].labelVi}
                    </div>
                    <div className="text-base font-bold text-stone-900 dark:text-slate-100 tabular-nums">
                      {stat.correct}/{stat.total} ({pct}%)
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Weak Vocabulary + 1-click Add to SRS */}
          {weakVocabItems.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs sm:text-sm font-bold text-stone-900 dark:text-slate-100">
                  Từ vựng cần củng cố từ các câu sai ({weakVocabItems.length} từ):
                </div>
                <button
                  type="button"
                  onClick={() => {
                    weakVocabItems.forEach((v) => onAddToReviewQueue(v.id));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Thêm tất cả vào Ôn tập SRS</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {weakVocabItems.map((v) => {
                  const inSrs = Boolean(progress.reviewStates[v.id]);
                  return (
                    <div
                      key={v.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/70 text-xs"
                    >
                      <span className="font-hanzi text-base font-bold text-stone-900 dark:text-slate-100">
                        {v.hanzi}
                      </span>
                      <span className="text-stone-600 dark:text-slate-300">
                        ({v.pinyin}) — {v.meaningVi}
                      </span>
                      {!inSrs ? (
                        <button
                          type="button"
                          onClick={() => onAddToReviewQueue(v.id)}
                          className="text-[#059669] dark:text-emerald-400 font-semibold hover:underline"
                        >
                          + SRS
                        </button>
                      ) : (
                        <span className="text-stone-400">Đã trong SRS</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recommended Lessons */}
          {recommendedLessons.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-stone-100 dark:border-slate-800">
              <div className="text-xs sm:text-sm font-bold text-stone-900 dark:text-slate-100">
                Bài học đề xuất xem lại:
              </div>
              <div className="flex flex-wrap gap-2">
                {recommendedLessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#059669] text-stone-800 dark:text-slate-200"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#059669]" />
                    <span>{lesson.titleVi}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Question List */}
      <div className="space-y-4">
        {activeAssessment.questions.map((q, idx) => {
          const isSentence = q.category === 'sentence_construction';
          const chosenChoice = choiceAnswers[q.id];
          const selectedUids = sentenceTokenSelections[q.id] || [];
          const tokenPool = shuffledTokensByQuestion[q.id] || [];
          const selectedTokensObjs = selectedUids
            .map((uid) => tokenPool.find((t) => t.uid === uid))
            .filter((t): t is TokenInstance => Boolean(t));
          const qResult = evaluation?.perQuestionResult[q.id];

          return (
            <div
              key={q.id}
              className={`rounded-2xl border p-5 sm:p-6 space-y-4 bg-white dark:bg-[#131F2E] shadow-2xs ${
                isSubmitted
                  ? qResult
                    ? 'border-emerald-300 dark:border-emerald-800'
                    : 'border-red-300 dark:border-red-800'
                  : 'border-stone-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#059669] dark:text-emerald-400">
                  <span>
                    Câu {idx + 1} / {activeAssessment.questions.length}
                  </span>
                  <span>·</span>
                  <span>{CATEGORY_META[q.category].labelVi}</span>
                </div>

                {isSubmitted && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      qResult
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {qResult ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Đúng</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>Sai</span>
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="text-sm sm:text-base font-semibold text-stone-900 dark:text-slate-100">
                {q.promptVi}
              </div>

              {/* Listening Audio / Context */}
              {q.category === 'listening' && q.audioText && (
                <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800">
                  <AudioTriggerButton
                    text={q.audioText}
                    defaultSpeed={audioSpeed}
                    labelVi="Nghe câu hỏi"
                  />
                  {(!audioStatus.canPlayMandarin || isSubmitted) && (
                    <div className="text-sm font-hanzi font-semibold text-stone-800 dark:text-slate-200">
                      {!audioStatus.canPlayMandarin && !isSubmitted && (
                        <span className="text-xs font-sans font-normal text-amber-700 dark:text-amber-400 mr-2">
                          (Chữ Hán dự phòng do thiết bị thiếu giọng zh-CN):
                        </span>
                      )}
                      {q.hanziContext}
                    </div>
                  )}
                </div>
              )}

              {/* Non-listening Hanzi/Pinyin Context */}
              {q.category !== 'listening' && q.hanziContext && (
                <div className="p-4 rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200/80 dark:border-slate-800 space-y-1">
                  <div className="text-xl sm:text-2xl font-hanzi font-bold text-stone-900 dark:text-slate-100">
                    {q.hanziContext}
                  </div>
                  {q.pinyinContext && q.category !== 'pinyin' && (
                    <div className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                      {q.pinyinContext}
                    </div>
                  )}
                </div>
              )}

              {/* Multiple Choice Options */}
              {!isSentence && q.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt) => {
                    const isSelected = chosenChoice === opt;
                    const isCorrectOpt = q.acceptedAnswers.includes(opt);

                    let btnClass =
                      'border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800/60 text-stone-800 dark:text-slate-200';
                    if (isSubmitted) {
                      if (isCorrectOpt) {
                        btnClass =
                          'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 font-semibold';
                      } else if (isSelected && !isCorrectOpt) {
                        btnClass =
                          'border-red-600 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-100 font-semibold';
                      }
                    } else if (isSelected) {
                      btnClass =
                        'border-[#059669] bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 font-semibold';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() =>
                          setChoiceAnswers((prev) => ({ ...prev, [q.id]: opt }))
                        }
                        className={`p-3.5 rounded-xl border text-left text-xs sm:text-sm transition-colors ${btnClass}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Sentence Construction Builder */}
              {isSentence && (
                <div className="space-y-3">
                  <div className="min-h-12 p-3 rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900/70 flex flex-wrap items-center gap-2">
                    {selectedTokensObjs.length === 0 ? (
                      <span className="text-xs text-stone-400">
                        Chạm vào các từ bên dưới để xếp thành câu...
                      </span>
                    ) : (
                      selectedTokensObjs.map((tok) => (
                        <button
                          key={tok.uid}
                          type="button"
                          disabled={isSubmitted}
                          onClick={() =>
                            setSentenceTokenSelections((prev) => ({
                              ...prev,
                              [q.id]: (prev[q.id] || []).filter(
                                (id) => id !== tok.uid
                              ),
                            }))
                          }
                          className="px-3 py-1.5 text-base font-hanzi font-semibold bg-[#059669] text-white rounded-lg disabled:opacity-80"
                        >
                          {tok.text}
                        </button>
                      ))
                    )}
                  </div>

                  {!isSubmitted && (
                    <div className="flex flex-wrap items-center gap-2">
                      {tokenPool.map((tok) => {
                        const used = selectedUids.includes(tok.uid);
                        return (
                          <button
                            key={tok.uid}
                            type="button"
                            disabled={used}
                            onClick={() =>
                              setSentenceTokenSelections((prev) => ({
                                ...prev,
                                [q.id]: [...(prev[q.id] || []), tok.uid],
                              }))
                            }
                            className={`px-3 py-1.5 text-base font-hanzi font-semibold rounded-lg border transition-colors ${
                              used
                                ? 'bg-stone-100 dark:bg-slate-800/40 text-stone-300 dark:text-slate-600 border-stone-200/60 dark:border-slate-800 cursor-not-allowed'
                                : 'bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-900 dark:text-slate-100 border-stone-200 dark:border-slate-700'
                            }`}
                          >
                            {tok.text}
                          </button>
                        );
                      })}
                      {selectedUids.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSentenceTokenSelections((prev) => ({
                              ...prev,
                              [q.id]: [],
                            }))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:text-stone-800 dark:text-slate-400"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Post-Submit Explanation */}
              {isSubmitted && (
                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-800/80 border border-stone-200/80 dark:border-slate-700 text-xs space-y-1.5">
                  <div className="font-semibold text-stone-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
                    <span>Đáp án chuẩn: {q.acceptedAnswers.join(' / ')}</span>
                    {q.pinyinContext && q.hanziContext && (
                      <InteractivePinyin
                        target={{
                          id: `assess-ans-${q.id}`,
                          displayText: q.pinyinContext,
                          pinyin: q.pinyinContext,
                          hanzi: q.hanziContext,
                          audioType: 'sentence',
                        }}
                        speed={audioSpeed}
                        showIcon={showIcons}
                        compact={true}
                        className="font-semibold"
                      />
                    )}
                  </div>
                  <div className="text-stone-600 dark:text-slate-300 leading-relaxed">
                    {q.explanationVi}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Action Bar */}
      {!isSubmitted && (
        <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
          <div className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
            Bạn đã trả lời{' '}
            <strong className="text-stone-900 dark:text-slate-100 tabular-nums">
              {answeredCount} / {activeAssessment.questions.length}
            </strong>{' '}
            câu hỏi. Bạn có thể nộp bài bất cứ lúc nào để xem điểm và phân tích lỗi sai.
          </div>
          <button
            type="button"
            onClick={handleSubmitAssessment}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
          >
            Nộp bài &amp; Chấm điểm
          </button>
        </div>
      )}
    </div>
  );
};
