import React, { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  VolumeX,
  PlusCircle,
  Calendar,
} from 'lucide-react';
import {
  REVIEW_DRILL_EXERCISES,
  SENTENCE_EXERCISES,
} from '../data/exercisesAndDialoguesData';
import { HSK1_VOCABULARY } from '../data/vocabData';
import { audioService, AudioSystemStatus } from '../services/audioService';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import {
  getVocabExampleTarget,
  getVocabPronunciationTarget,
} from '../utils/pinyinTargetMapper';
import {
  ReviewRating,
  UserProgress,
  VocabularyItem,
} from '../types/curriculum';
import { isSentenceAnswerValid } from '../utils/pinyinUtils';
import {
  getLocalCalendarDate,
  getRatingIntervalPreviewVi,
  isReviewDue,
} from '../utils/srsScheduler';

interface ReviewViewProps {
  progress: UserProgress;
  onRateReviewItem: (
    itemId: string,
    itemType: 'vocab' | 'exercise',
    rating: ReviewRating
  ) => void;
  onSeedStarterReviewSet: (vocabIds: string[]) => void;
  onAwardActivityXp: (activityId: string, xp: number) => void;
  onOpenAudioDiagnostics?: () => void;
}

type ReviewSubTab =
  | 'srs_flashcards'
  | 'meaning_match'
  | 'pinyin_recognition'
  | 'listening'
  | 'sentence_order';

export const ReviewView: React.FC<ReviewViewProps> = ({
  progress,
  onRateReviewItem,
  onSeedStarterReviewSet,
  onAwardActivityXp,
  onOpenAudioDiagnostics,
}) => {
  const [subTab, setSubTab] = useState<ReviewSubTab>('srs_flashcards');
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(
    audioService.getStatus()
  );

  // Quiz state for Meaning Matching & Pinyin Recognition
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<string | null>(
    null
  );

  // Sentence order drill state inside Review
  const [sentenceDrillIdx, setSentenceDrillIdx] = useState(0);
  const [sentenceTokensSelected, setSentenceTokensSelected] = useState<
    string[]
  >([]);
  const [sentenceChecked, setSentenceChecked] = useState<
    'idle' | 'correct' | 'incorrect'
  >('idle');

  useEffect(() => {
    return audioService.subscribe(setAudioStatus);
  }, []);

  const todayIso = getLocalCalendarDate();

  // Due vocabulary items in SRS queue
  const dueVocabItems: VocabularyItem[] = useMemo(() => {
    const dueIds = Object.values(progress.reviewStates)
      .filter((st) => st.itemType === 'vocab' && isReviewDue(st, todayIso))
      .map((st) => st.itemId);

    return HSK1_VOCABULARY.filter((v) => dueIds.includes(v.id));
  }, [progress.reviewStates, todayIso]);

  const allScheduledCount = Object.keys(progress.reviewStates).length;
  const currentDueItem = dueVocabItems.length > 0 ? dueVocabItems[0] : null;

  // Deterministic 4 options for Meaning Match or Pinyin Recognition
  const currentQuizVocab =
    HSK1_VOCABULARY[quizIndex % HSK1_VOCABULARY.length];

  const meaningOptions = useMemo(() => {
    const correct = currentQuizVocab.meaningVi;
    const distractors = HSK1_VOCABULARY.filter(
      (v) => v.id !== currentQuizVocab.id
    )
      .slice(quizIndex % 5, (quizIndex % 5) + 3)
      .map((v) => v.meaningVi);
    const list = [correct, ...distractors];
    // Deterministic rotation based on quizIndex
    const shift = quizIndex % list.length;
    return [...list.slice(shift), ...list.slice(0, shift)];
  }, [currentQuizVocab, quizIndex]);

  const pinyinOptions = useMemo(() => {
    const correct = currentQuizVocab.pinyin;
    const distractors = HSK1_VOCABULARY.filter(
      (v) => v.id !== currentQuizVocab.id && v.pinyin !== correct
    )
      .slice(quizIndex % 6, (quizIndex % 6) + 3)
      .map((v) => v.pinyin);
    const list = [correct, ...distractors];
    const shift = (quizIndex + 1) % list.length;
    return [...list.slice(shift), ...list.slice(0, shift)];
  }, [currentQuizVocab, quizIndex]);

  const listeningExercises = useMemo(
    () =>
      REVIEW_DRILL_EXERCISES.filter((e) => e.type === 'listening_meaning'),
    []
  );

  const currentSentenceDrill =
    SENTENCE_EXERCISES[sentenceDrillIdx % SENTENCE_EXERCISES.length];

  const handleRateCurrentSrs = (rating: ReviewRating) => {
    if (!currentDueItem) return;
    onRateReviewItem(currentDueItem.id, 'vocab', rating);
    setIsAnswerRevealed(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
            Ôn tập từ vựng & Kỹ năng
          </h1>
          <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
            Lịch ôn tập tự động theo ngày thực tế ({todayIso}) giúp bạn nhớ lâu hơn với 4 mức độ ghi nhớ.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-600 dark:text-slate-300 shrink-0 tabular-nums">
          <Calendar className="w-4 h-4 text-[#059669] dark:text-emerald-400" />
          <span>
            Cần ôn hôm nay: <strong>{dueVocabItems.length}</strong> / Đã lên lịch: {allScheduledCount}
          </span>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-stone-200/70 dark:bg-slate-800 rounded-2xl">
        {(
          [
            {
              id: 'srs_flashcards',
              label: `1. Thẻ nhớ cần ôn (${dueVocabItems.length})`,
            },
            { id: 'meaning_match', label: '2. Chọn nghĩa tiếng Việt' },
            { id: 'pinyin_recognition', label: '3. Nhận diện Pinyin & Thanh điệu' },
            { id: 'listening', label: '4. Luyện nghe hiểu' },
            { id: 'sentence_order', label: '5. Ôn sắp xếp câu' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSubTab(tab.id);
              setSelectedQuizAnswer(null);
            }}
            className={`px-3.5 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white dark:bg-[#131F2E] text-[#059669] dark:text-emerald-400 shadow-xs'
                : 'text-stone-700 dark:text-slate-300 hover:text-stone-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SubTab 1: Spaced Repetition Queue (Again / Hard / Good / Easy) */}
      {subTab === 'srs_flashcards' && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 shadow-2xs">
          {currentDueItem ? (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex items-center justify-between text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                <span>
                  Còn lại hôm nay:{' '}
                  <strong className="text-stone-900 dark:text-slate-100 tabular-nums">
                    {dueVocabItems.length}
                  </strong>{' '}
                  từ
                </span>
                <span>
                  Chủ đề: {currentDueItem.topic} · Lần ôn:{' '}
                  {progress.reviewStates[currentDueItem.id]?.repetitions || 0}
                </span>
              </div>

              {/* SRS Card */}
              <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900/80 p-8 sm:p-10 text-center space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                    {currentDueItem.partOfSpeech}
                  </span>
                  <AudioTriggerButton
                    text={currentDueItem.hanzi}
                    defaultSpeed={progress.preferences.audioSpeed}
                    size="md"
                  />
                </div>

                <div className="py-4 space-y-4">
                  <div className="text-[56px] sm:text-[72px] font-hanzi font-bold text-stone-900 dark:text-slate-100 leading-none">
                    {currentDueItem.hanzi}
                  </div>
                  {isAnswerRevealed && (
                    <div className="space-y-2.5 pt-2">
                      <div>
                        <InteractivePinyin
                          target={getVocabPronunciationTarget(currentDueItem)}
                          speed={progress.preferences.audioSpeed}
                          showIcon={
                            progress.preferences.showPronunciationIcons !==
                            false
                          }
                          className="text-[22px] sm:text-[26px] font-bold"
                        />
                      </div>
                      <div className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100">
                        {currentDueItem.meaningVi}
                      </div>
                      {currentDueItem.examples[0] && (
                        <div className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 pt-2 flex flex-wrap items-center justify-center gap-1.5">
                          <span>Ví dụ:</span>
                          <span className="font-hanzi text-base font-semibold">
                            {currentDueItem.examples[0].hanzi}
                          </span>
                          <InteractivePinyin
                            target={getVocabExampleTarget(
                              currentDueItem.id,
                              0,
                              currentDueItem.examples[0]
                            )}
                            speed={progress.preferences.audioSpeed}
                            showIcon={
                              progress.preferences.showPronunciationIcons !==
                              false
                            }
                            compact={true}
                            className="font-semibold"
                          />
                          <span>— {currentDueItem.examples[0].meaningVi}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {!isAnswerRevealed ? (
                  <button
                    type="button"
                    onClick={() => setIsAnswerRevealed(true)}
                    className="px-6 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                  >
                    Hiện đáp án để tự đánh giá
                  </button>
                ) : (
                  <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-slate-700">
                    <div className="text-xs text-stone-500 dark:text-slate-400">
                      Chọn mức độ ghi nhớ của bạn để lên lịch ôn tiếp theo:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(
                        [
                          {
                            rating: 'again',
                            label: 'Again (Quên)',
                            colorClass:
                              'border-red-300 dark:border-red-800 bg-red-50 hover:bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200',
                          },
                          {
                            rating: 'hard',
                            label: 'Hard (Khó)',
                            colorClass:
                              'border-amber-300 dark:border-amber-800 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200',
                          },
                          {
                            rating: 'good',
                            label: 'Good (Nhớ tốt)',
                            colorClass:
                              'border-emerald-300 dark:border-emerald-800 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200',
                          },
                          {
                            rating: 'easy',
                            label: 'Easy (Rất dễ)',
                            colorClass:
                              'border-sky-300 dark:border-sky-800 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200',
                          },
                        ] as const
                      ).map((btn) => {
                        const preview = getRatingIntervalPreviewVi(
                          progress.reviewStates[currentDueItem.id],
                          btn.rating
                        );
                        return (
                          <button
                            key={btn.rating}
                            type="button"
                            onClick={() => handleRateCurrentSrs(btn.rating)}
                            className={`p-3 rounded-lg border text-center transition-colors ${btn.colorClass}`}
                          >
                            <div className="text-xs font-bold">{btn.label}</div>
                            <div className="text-[11px] opacity-80 tabular-nums">
                              Lịch hẹn: {preview}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="max-w-xl mx-auto text-center py-8 space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
                  {allScheduledCount === 0
                    ? 'Hàng đợi ôn tập SRS của bạn đang trống'
                    : 'Tuyệt vời! Bạn đã hoàn thành toàn bộ thẻ SRS đến hạn hôm nay'}
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                  {allScheduledCount === 0
                    ? 'Bạn có thể hoàn thành bài học trong mục Lộ trình hoặc nhấn nút dưới đây để thêm ngay 10 từ vựng HSK 1 khởi đầu vào lịch ôn tập SRS hôm nay.'
                    : `Hiện có ${allScheduledCount} từ vựng trong lịch SRS sẽ đến hạn vào các ngày tiếp theo. Bạn vẫn có thể thêm từ mới hoặc luyện các bài tập kỹ năng ở các tab bên cạnh.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const unscheduled = HSK1_VOCABULARY.filter(
                    (v) => !progress.reviewStates[v.id]
                  )
                    .slice(0, 10)
                    .map((v) => v.id);
                  const targetIds =
                    unscheduled.length > 0
                      ? unscheduled
                      : HSK1_VOCABULARY.slice(0, 8).map((v) => v.id);
                  onSeedStarterReviewSet(targetIds);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                <span>
                  {allScheduledCount === 0
                    ? 'Thêm 10 từ HSK 1 khởi đầu vào lịch ôn hôm nay'
                    : 'Đưa thêm đợt từ vựng HSK 1 vào ôn tập hôm nay'}
                </span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* SubTab 2 & 3: Meaning Match & Pinyin Recognition */}
      {(subTab === 'meaning_match' || subTab === 'pinyin_recognition') && (
        <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center justify-between text-xs text-stone-500 dark:text-slate-400">
              <span>
                Câu hỏi {(quizIndex % HSK1_VOCABULARY.length) + 1} /{' '}
                {HSK1_VOCABULARY.length}
              </span>
              <span>Chủ đề: {currentQuizVocab.topic}</span>
            </div>

            <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/40 p-6 text-center space-y-3">
              <div className="text-xs text-stone-500 dark:text-slate-400">
                {subTab === 'meaning_match'
                  ? 'Chọn nghĩa tiếng Việt đúng cho từ sau:'
                  : 'Chọn phiên âm Hanyu Pinyin & Thanh điệu đúng cho chữ Hán sau:'}
              </div>
              <div className="text-5xl font-hanzi font-bold text-stone-900 dark:text-slate-100">
                {currentQuizVocab.hanzi}
              </div>
              {subTab === 'meaning_match' && (
                <div>
                  <InteractivePinyin
                    target={getVocabPronunciationTarget(currentQuizVocab)}
                    speed={progress.preferences.audioSpeed}
                    showIcon={
                      progress.preferences.showPronunciationIcons !== false
                    }
                    className="text-base font-semibold"
                  />
                </div>
              )}
              {subTab === 'pinyin_recognition' && (
                <div className="text-sm text-stone-600 dark:text-slate-300">
                  Nghĩa: {currentQuizVocab.meaningVi}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(subTab === 'meaning_match' ? meaningOptions : pinyinOptions).map(
                (opt) => {
                  const correctTarget =
                    subTab === 'meaning_match'
                      ? currentQuizVocab.meaningVi
                      : currentQuizVocab.pinyin;
                  const isChosen = selectedQuizAnswer === opt;
                  const isCorrect = opt === correctTarget;

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setSelectedQuizAnswer(opt);
                        if (isCorrect) {
                          onAwardActivityXp(
                            `review_quiz:${subTab}:${currentQuizVocab.id}`,
                            10
                          );
                        }
                      }}
                      className={`p-4 rounded-xl border text-left text-sm font-medium transition-colors ${
                        isChosen
                          ? isCorrect
                            ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 font-bold'
                            : 'border-red-700 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-100 font-bold'
                          : 'border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50 text-stone-800 dark:text-slate-200'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                }
              )}
            </div>

            {selectedQuizAnswer && (
              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-stone-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-stone-800 dark:text-slate-200">
                    Đáp án chuẩn: {currentQuizVocab.hanzi}
                  </span>
                  <InteractivePinyin
                    target={getVocabPronunciationTarget(currentQuizVocab)}
                    speed={progress.preferences.audioSpeed}
                    showIcon={
                      progress.preferences.showPronunciationIcons !== false
                    }
                    compact={true}
                    className="text-xs font-semibold"
                  />
                  <span className="text-xs font-semibold text-stone-800 dark:text-slate-200">
                    — {currentQuizVocab.meaningVi}
                  </span>
                  <AudioTriggerButton
                    text={currentQuizVocab.hanzi}
                    defaultSpeed={progress.preferences.audioSpeed}
                    showSlowOption={false}
                    size="sm"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedQuizAnswer(null);
                    setQuizIndex((prev) => prev + 1);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  Câu tiếp theo →
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SubTab 4: Listening Comprehension (with Honest Audio Fallback) */}
      {subTab === 'listening' && (
        <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          {!audioStatus.canPlayMandarin ? (
            <div className="max-w-xl mx-auto rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/40 p-6 text-center space-y-3">
              <VolumeX className="w-8 h-8 text-amber-800 dark:text-amber-400 mx-auto" />
              <h2 className="text-base font-bold text-amber-950 dark:text-amber-200">
                Bài tập Nghe hiểu tạm thời chưa sẵn sàng trên thiết bị này
              </h2>
              <p className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-300 leading-relaxed">
                Trình duyệt chưa hiển thị giọng đọc tiếng Phổ thông (zh-CN / cmn-CN). Theo nguyên tắc minh bạch học thuật, ứng dụng không tự ý thay thế bằng giọng tiếng Việt, tiếng Anh hay tiếng Quảng Đông. Bạn vẫn có thể học bình thường ở các phần Ghép nghĩa, Nhận diện Pinyin và Trật tự câu.
              </p>
              {onOpenAudioDiagnostics && (
                <button
                  type="button"
                  onClick={onOpenAudioDiagnostics}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  Kiểm tra hệ thống phát âm &amp; Khắc phục →
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
                  Nghe câu tiếng Trung và chọn nghĩa đúng
                </h2>
                <p className="text-xs text-stone-600 dark:text-slate-300">
                  Nhấn nút "Nghe câu" (hoặc "Chậm") để nghe giọng đọc zh-CN, sau đó chọn đáp án tiếng Việt tương ứng.
                </p>
              </div>

              {listeningExercises.map((ex, idx) => {
                const chosen =
                  selectedQuizAnswer?.startsWith(`${ex.id}:`)
                    ? selectedQuizAnswer.replace(`${ex.id}:`, '')
                    : null;
                const isCorrect =
                  chosen !== null && ex.acceptedAnswers.includes(chosen);

                return (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-stone-200 dark:border-slate-800 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                        Bài nghe {idx + 1}: {ex.promptVi}
                      </div>
                      {ex.audioText && (
                        <AudioTriggerButton
                          text={ex.audioText}
                          defaultSpeed={progress.preferences.audioSpeed}
                          labelVi="Nghe câu tiếng Trung"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ex.options?.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSelectedQuizAnswer(`${ex.id}:${opt}`);
                            if (ex.acceptedAnswers.includes(opt)) {
                              onAwardActivityXp(
                                `review_listening:${ex.id}`,
                                10
                              );
                            }
                          }}
                          className={`text-left p-3.5 rounded-lg border text-xs sm:text-sm transition-colors ${
                            chosen === opt
                              ? ex.acceptedAnswers.includes(opt)
                                ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 font-semibold'
                                : 'border-red-700 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-100 font-semibold'
                              : 'border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50 text-stone-700 dark:text-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    {chosen && (
                      <div className="p-3 rounded-lg bg-stone-50 dark:bg-slate-800 text-xs space-y-1">
                        <div className="font-semibold text-stone-900 dark:text-slate-100 flex flex-wrap items-center gap-1.5">
                          <span>
                            {isCorrect ? 'Chính xác! (+10 XP)' : 'Chưa đúng.'}{' '}
                            Câu gốc:
                          </span>
                          <span className="font-hanzi text-base">
                            {ex.hanziContext}
                          </span>
                          {ex.pinyinContext && ex.hanziContext && (
                            <InteractivePinyin
                              target={{
                                id: `rev-listen-ans-${ex.id}`,
                                displayText: ex.pinyinContext,
                                pinyin: ex.pinyinContext,
                                hanzi: ex.hanziContext,
                                audioType: 'sentence',
                              }}
                              speed={progress.preferences.audioSpeed}
                              showIcon={
                                progress.preferences.showPronunciationIcons !==
                                false
                              }
                              compact={true}
                              className="font-semibold"
                            />
                          )}
                        </div>
                        <div className="text-stone-600 dark:text-slate-300">
                          {ex.explanationVi}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SubTab 5: Sentence Ordering Review */}
      {subTab === 'sentence_order' && (
        <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-xs text-stone-500 dark:text-slate-400">
                Ôn nhanh trật tự câu {(sentenceDrillIdx % SENTENCE_EXERCISES.length) + 1} /{' '}
                {SENTENCE_EXERCISES.length}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                {currentSentenceDrill.promptVi}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setSentenceDrillIdx((prev) => prev + 1);
                setSentenceTokensSelected([]);
                setSentenceChecked('idle');
              }}
              className="px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 rounded-lg whitespace-nowrap"
            >
              Đổi câu khác →
            </button>
          </div>

          {/* Constructed area */}
          <div className="min-h-14 p-3.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/50 flex flex-wrap items-center gap-2">
            {sentenceTokensSelected.length === 0 ? (
              <span className="text-xs text-stone-400">
                Chạm vào các từ bên dưới để xếp thành câu...
              </span>
            ) : (
              sentenceTokensSelected.map((t, idx) => (
                <button
                  key={`${t}-${idx}`}
                  type="button"
                  onClick={() => {
                    const next = [...sentenceTokensSelected];
                    next.splice(idx, 1);
                    setSentenceTokensSelected(next);
                    setSentenceChecked('idle');
                  }}
                  className="px-3 py-1.5 text-base font-hanzi font-semibold bg-emerald-700 text-white rounded-lg"
                >
                  {t}
                </button>
              ))
            )}
          </div>

          {/* Token buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {currentSentenceDrill.tokens?.map((tok, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSentenceTokensSelected([...sentenceTokensSelected, tok]);
                  setSentenceChecked('idle');
                }}
                className="px-3.5 py-1.5 text-base font-hanzi font-semibold bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-900 dark:text-slate-100 rounded-lg border border-stone-200 dark:border-slate-700"
              >
                {tok}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const ok = isSentenceAnswerValid(
                  sentenceTokensSelected,
                  currentSentenceDrill.acceptedAnswers
                );
                setSentenceChecked(ok ? 'correct' : 'incorrect');
                if (ok) {
                  onAwardActivityXp(
                    `review_sentence:${currentSentenceDrill.id}`,
                    10
                  );
                }
              }}
              disabled={sentenceTokensSelected.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-lg"
            >
              Kiểm tra câu
            </button>
            <button
              type="button"
              onClick={() => {
                setSentenceTokensSelected([]);
                setSentenceChecked('idle');
              }}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-stone-600 dark:text-slate-300"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa chọn</span>
            </button>
          </div>

          {sentenceChecked !== 'idle' && (
            <div
              className={`p-3.5 rounded-lg text-xs space-y-1 ${
                sentenceChecked === 'correct'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800'
              }`}
            >
              <div className="font-semibold flex items-center gap-1.5">
                {sentenceChecked === 'correct' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Chính xác! (+10 XP)</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4" />
                    <span>
                      Chưa đúng. Các đáp án được chấp nhận:{' '}
                      {currentSentenceDrill.acceptedAnswers.join(' / ')}
                    </span>
                  </>
                )}
              </div>
              <div>{currentSentenceDrill.explanationVi}</div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
