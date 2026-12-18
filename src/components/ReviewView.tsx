import React, { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  VolumeX,
  PlusCircle,
  Calendar,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  REVIEW_DRILL_EXERCISES,
  SENTENCE_EXERCISES,
} from '../data/exercisesAndDialoguesData';
import { HSK1_LESSON_DRILLS } from '../data/hsk1LessonsData';
import {
  ALL_VOCABULARY,
  HSK1_VOCABULARY,
  OFFICIAL_HSK1_VOCABULARY,
} from '../data/vocabData';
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
import {
  isSentenceAnswerValid,
  stripPinyinTones,
} from '../utils/pinyinUtils';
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
  | 'tone_recognition'
  | 'listening'
  | 'sentence_order';

type CardDirection = 'hanzi_to_vi' | 'vi_to_hanzi';

interface TokenInstance {
  uid: string;
  text: string;
}

const TONE_MARK_TABLE: Record<string, [string, string, string, string]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

function applyToneToSyllable(rawSyllable: string, tone: 1 | 2 | 3 | 4): string {
  const cleaned = stripPinyinTones(rawSyllable).toLowerCase();
  // Preserve ü if present in original
  const hasUmlaut = /[üǖǘǚǜ]/.test(rawSyllable.toLowerCase());
  const base = hasUmlaut ? cleaned.replace(/v|u(?=$|e|n)/, 'ü') : cleaned;

  const toneIdx = tone - 1;
  if (base.includes('a')) {
    return base.replace('a', TONE_MARK_TABLE.a[toneIdx]);
  }
  if (base.includes('e')) {
    return base.replace('e', TONE_MARK_TABLE.e[toneIdx]);
  }
  if (base.includes('ou')) {
    return base.replace('o', TONE_MARK_TABLE.o[toneIdx]);
  }
  // Otherwise last vowel among i, u, ü, o
  const chars = [...base];
  for (let i = chars.length - 1; i >= 0; i--) {
    const ch = chars[i];
    if (TONE_MARK_TABLE[ch]) {
      chars[i] = TONE_MARK_TABLE[ch][toneIdx];
      return chars.join('');
    }
  }
  return base;
}

function buildToneOptionsForVocab(vocab: VocabularyItem, seed: number): string[] {
  const correct = vocab.pinyin.trim();
  // Split primary syllables by spaces or apostrophes (keep clean variants for 1-syllable or 2-syllable words)
  const parts = correct.split(/\s+/);
  const candidates = new Set<string>([correct]);

  if (parts.length === 1) {
    // Generate all 4 tones on the single syllable
    const syll = parts[0];
    ([1, 2, 3, 4] as const).forEach((t) => {
      const variant = applyToneToSyllable(syll, t);
      if (variant && variant !== correct) {
        candidates.add(variant);
      }
    });
  } else {
    // Vary the tone of the first or last syllable
    const firstSyll = parts[0];
    const rest = parts.slice(1).join(' ');
    ([1, 2, 3, 4] as const).forEach((t) => {
      const variant = `${applyToneToSyllable(firstSyll, t)} ${rest}`;
      if (variant !== correct) {
        candidates.add(variant);
      }
    });
  }

  // Fallback distractors from vocab if still < 4 (e.g. rare punctuation)
  let fallbackIdx = seed;
  while (candidates.size < 4 && fallbackIdx < seed + 30) {
    const pick = OFFICIAL_HSK1_VOCABULARY[fallbackIdx % OFFICIAL_HSK1_VOCABULARY.length];
    if (pick && pick.pinyin !== correct) {
      candidates.add(pick.pinyin);
    }
    fallbackIdx++;
  }

  const list = Array.from(candidates).slice(0, 4);
  const shift = seed % list.length;
  return [...list.slice(shift), ...list.slice(0, shift)];
}

function createShuffledTokens(tokens: string[], exerciseId: string): TokenInstance[] {
  const instances = tokens.map((text, idx) => ({
    uid: `${exerciseId}-tok-${idx}`,
    text,
  }));
  if (instances.length <= 1) return instances;
  const seed = exerciseId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const result = [...instances];
  for (let i = result.length - 1; i > 0; i--) {
    const j = (seed + i * 7) % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const LISTENING_PAGE_SIZE = 6;

export const ReviewView: React.FC<ReviewViewProps> = ({
  progress,
  onRateReviewItem,
  onSeedStarterReviewSet,
  onAwardActivityXp,
  onOpenAudioDiagnostics,
}) => {
  const [subTab, setSubTab] = useState<ReviewSubTab>('srs_flashcards');
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [srsDirection, setSrsDirection] = useState<CardDirection>('hanzi_to_vi');
  const [meaningDirection, setMeaningDirection] =
    useState<CardDirection>('hanzi_to_vi');
  const [sessionDeferredOrder, setSessionDeferredOrder] = useState<
    Record<string, number>
  >({});
  const [deferredCounter, setDeferredCounter] = useState(1);
  const [lastAgainNoticeVi, setLastAgainNoticeVi] = useState<string | null>(
    null
  );

  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(
    audioService.getStatus()
  );

  // Quiz state for Meaning Match, Pinyin Recognition & Tone Recognition
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<string | null>(
    null
  );
  const [useLearnedPoolOnly, setUseLearnedPoolOnly] = useState(false);

  // Per-question answer map for Listening Comprehension (fixes shared string bug)
  const [listeningAnswers, setListeningAnswers] = useState<
    Record<string, string>
  >({});
  const [listeningPage, setListeningPage] = useState(1);

  // Sentence order drill state inside Review (shuffled token instances)
  const [sentenceDrillIdx, setSentenceDrillIdx] = useState(0);
  const [selectedTokenUids, setSelectedTokenUids] = useState<string[]>([]);
  const [sentenceChecked, setSentenceChecked] = useState<
    'idle' | 'correct' | 'incorrect'
  >('idle');

  useEffect(() => {
    return audioService.subscribe(setAudioStatus);
  }, []);

  const todayIso = getLocalCalendarDate();

  // Due vocabulary items in SRS queue, sorted so cards rated 'again' move to end of session
  const dueVocabItems: VocabularyItem[] = useMemo(() => {
    const dueIds = Object.values(progress.reviewStates)
      .filter((st) => st.itemType === 'vocab' && isReviewDue(st, todayIso))
      .map((st) => st.itemId);

    const items = ALL_VOCABULARY.filter((v) => dueIds.includes(v.id));
    return [...items].sort((a, b) => {
      const orderA = sessionDeferredOrder[a.id] ?? 0;
      const orderB = sessionDeferredOrder[b.id] ?? 0;
      return orderA - orderB;
    });
  }, [progress.reviewStates, todayIso, sessionDeferredOrder]);

  const allScheduledCount = Object.keys(progress.reviewStates).length;
  const currentDueItem = dueVocabItems.length > 0 ? dueVocabItems[0] : null;

  useEffect(() => {
    if (subTab === 'srs_flashcards' && dueVocabItems.length > 0) {
      audioService.preloadTargets(
        dueVocabItems
          .slice(0, 4)
          .map((v) => ({ id: `voc-${v.id}`, hanzi: v.hanzi, audioAsset: v.audioAsset }))
      );
    }
  }, [subTab, dueVocabItems]);

  // Active quiz pool (favoring learned words if user chooses & has >= 4)
  const learnedPool = useMemo(() => {
    const ids = new Set(Object.keys(progress.reviewStates));
    return ALL_VOCABULARY.filter((v) => ids.has(v.id));
  }, [progress.reviewStates]);

  const activeQuizPool =
    useLearnedPoolOnly && learnedPool.length >= 4
      ? learnedPool
      : OFFICIAL_HSK1_VOCABULARY;

  const currentQuizVocab =
    activeQuizPool[quizIndex % activeQuizPool.length] || HSK1_VOCABULARY[0];

  // Single-syllable + clean multi-syllable pool for Tone Recognition
  const toneQuizPool = useMemo(() => {
    const base =
      useLearnedPoolOnly && learnedPool.length >= 4
        ? learnedPool
        : OFFICIAL_HSK1_VOCABULARY;
    const clean = base.filter(
      (v) => !v.pinyin.includes('/') && !v.pinyin.includes('(')
    );
    return clean.length >= 4 ? clean : OFFICIAL_HSK1_VOCABULARY;
  }, [learnedPool, useLearnedPoolOnly]);

  const currentToneVocab =
    toneQuizPool[quizIndex % toneQuizPool.length] || OFFICIAL_HSK1_VOCABULARY[0];

  const meaningOptions = useMemo(() => {
    const isHanziToVi = meaningDirection === 'hanzi_to_vi';
    const correct = isHanziToVi
      ? currentQuizVocab.meaningVi
      : currentQuizVocab.hanzi;

    const pool = OFFICIAL_HSK1_VOCABULARY.filter(
      (v) =>
        v.id !== currentQuizVocab.id &&
        (isHanziToVi
          ? v.meaningVi !== correct
          : v.hanzi !== correct)
    );
    const step = Math.max(1, Math.floor(pool.length / 4));
    const distractors: string[] = [];
    for (let i = 0; i < pool.length && distractors.length < 3; i++) {
      const candidate = pool[(quizIndex * 5 + i * step) % pool.length];
      const val = isHanziToVi ? candidate.meaningVi : candidate.hanzi;
      if (!distractors.includes(val) && val !== correct) {
        distractors.push(val);
      }
    }
    const list = [correct, ...distractors];
    const shift = quizIndex % list.length;
    return [...list.slice(shift), ...list.slice(0, shift)];
  }, [currentQuizVocab, quizIndex, meaningDirection]);

  const pinyinOptions = useMemo(() => {
    const correct = currentQuizVocab.pinyin;
    const pool = OFFICIAL_HSK1_VOCABULARY.filter(
      (v) => v.id !== currentQuizVocab.id && v.pinyin !== correct
    );
    const distractors: string[] = [];
    for (let i = 0; i < pool.length && distractors.length < 3; i++) {
      const val = pool[(quizIndex * 7 + i * 11) % pool.length].pinyin;
      if (!distractors.includes(val) && val !== correct) {
        distractors.push(val);
      }
    }
    const list = [correct, ...distractors];
    const shift = (quizIndex + 1) % list.length;
    return [...list.slice(shift), ...list.slice(0, shift)];
  }, [currentQuizVocab, quizIndex]);

  const toneOptions = useMemo(
    () => buildToneOptionsForVocab(currentToneVocab, quizIndex),
    [currentToneVocab, quizIndex]
  );

  // Expanded listening exercises: legacy drills + HSK 1 lesson listening drills
  const listeningExercises = useMemo(() => {
    const combined = [
      ...REVIEW_DRILL_EXERCISES.filter((e) => e.type === 'listening_meaning'),
      ...HSK1_LESSON_DRILLS.filter((e) => e.type === 'listening_meaning'),
    ];
    const seen = new Set<string>();
    return combined.filter((ex) => {
      if (seen.has(ex.id)) return false;
      seen.add(ex.id);
      return true;
    });
  }, []);

  const totalListeningPages = Math.max(
    1,
    Math.ceil(listeningExercises.length / LISTENING_PAGE_SIZE)
  );
  const safeListeningPage = Math.min(listeningPage, totalListeningPages);
  const paginatedListening = listeningExercises.slice(
    (safeListeningPage - 1) * LISTENING_PAGE_SIZE,
    safeListeningPage * LISTENING_PAGE_SIZE
  );

  const currentSentenceDrill =
    SENTENCE_EXERCISES[sentenceDrillIdx % SENTENCE_EXERCISES.length];

  const shuffledSentenceTokens = useMemo(
    () =>
      createShuffledTokens(
        currentSentenceDrill.tokens || [],
        currentSentenceDrill.id
      ),
    [currentSentenceDrill]
  );

  const selectedSentenceTokenObjects = useMemo(
    () =>
      selectedTokenUids
        .map((uid) => shuffledSentenceTokens.find((t) => t.uid === uid))
        .filter((t): t is TokenInstance => Boolean(t)),
    [selectedTokenUids, shuffledSentenceTokens]
  );

  const handleRateCurrentSrs = (rating: ReviewRating) => {
    if (!currentDueItem) return;
    if (rating === 'again') {
      // Push this card to the back of the session queue instead of repeating immediately in-place
      setSessionDeferredOrder((prev) => ({
        ...prev,
        [currentDueItem.id]: deferredCounter,
      }));
      setDeferredCounter((c) => c + 1);
      setLastAgainNoticeVi(
        dueVocabItems.length > 1
          ? `Đã đưa "${currentDueItem.hanzi}" xuống cuối phiên ôn hôm nay để bạn lặp lại sau các thẻ khác.`
          : `"${currentDueItem.hanzi}" là thẻ cuối cùng cần ôn hôm nay — hãy ôn lại đến khi nhớ vững nhé.`
      );
    } else {
      setLastAgainNoticeVi(null);
    }
    onRateReviewItem(currentDueItem.id, 'vocab', rating);
    setIsAnswerRevealed(false);
  };

  const showIcons = progress.preferences.showPronunciationIcons !== false;
  const audioSpeed = progress.preferences.audioSpeed;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
            Ôn tập từ vựng &amp; Kỹ năng HSK 1
          </h1>
          <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
            6 chế độ luyện tập toàn diện kết hợp lịch lặp lại ngắt quãng SRS theo ngày thực tế ({todayIso}).
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-600 dark:text-slate-300 shrink-0 tabular-nums">
          <Calendar className="w-4 h-4 text-[#059669] dark:text-emerald-400" />
          <span>
            Cần ôn hôm nay: <strong>{dueVocabItems.length}</strong> / Đã lên lịch: {allScheduledCount}
          </span>
        </div>
      </div>

      {/* 6 Mode Switch Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-stone-200/70 dark:bg-slate-800 rounded-2xl">
        {(
          [
            {
              id: 'srs_flashcards',
              label: `1. Thẻ SRS (${dueVocabItems.length})`,
            },
            { id: 'meaning_match', label: '2. Ghép nghĩa' },
            { id: 'pinyin_recognition', label: '3. Nhận diện Pinyin' },
            { id: 'tone_recognition', label: '4. Luyện thanh điệu' },
            {
              id: 'listening',
              label: `5. Nghe hiểu (${listeningExercises.length})`,
            },
            {
              id: 'sentence_order',
              label: `6. Xếp câu (${SENTENCE_EXERCISES.length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSubTab(tab.id);
              setSelectedQuizAnswer(null);
            }}
            className={`px-3 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white dark:bg-[#131F2E] text-[#059669] dark:text-emerald-400 shadow-xs'
                : 'text-stone-700 dark:text-slate-300 hover:text-stone-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SubTab 1: Spaced Repetition Queue (Hanzi->VN & VN->Hanzi + Requeue on Again) */}
      {subTab === 'srs_flashcards' && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 shadow-2xs">
          {currentDueItem ? (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                <span>
                  Còn lại hôm nay:{' '}
                  <strong className="text-stone-900 dark:text-slate-100 tabular-nums">
                    {dueVocabItems.length}
                  </strong>{' '}
                  từ · Lần ôn:{' '}
                  {progress.reviewStates[currentDueItem.id]?.repetitions || 0}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setSrsDirection((prev) =>
                      prev === 'hanzi_to_vi' ? 'vi_to_hanzi' : 'hanzi_to_vi'
                    );
                    setIsAnswerRevealed(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-200 hover:border-[#059669] transition-colors"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {srsDirection === 'hanzi_to_vi'
                      ? 'Chiều: Hán tự → Tiếng Việt'
                      : 'Chiều: Tiếng Việt → Hán tự'}
                  </span>
                </button>
              </div>

              {lastAgainNoticeVi && (
                <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200">
                  {lastAgainNoticeVi}
                </div>
              )}

              {/* SRS Card */}
              <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900/80 p-8 sm:p-10 text-center space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                    {currentDueItem.topic} · {currentDueItem.partOfSpeech}
                  </span>
                  {(srsDirection === 'hanzi_to_vi' || isAnswerRevealed) && (
                    <AudioTriggerButton
                      text={currentDueItem.hanzi}
                      defaultSpeed={audioSpeed}
                      size="md"
                    />
                  )}
                </div>

                <div className="py-4 space-y-4">
                  {srsDirection === 'hanzi_to_vi' ? (
                    <div className="text-[56px] sm:text-[72px] font-hanzi font-bold text-stone-900 dark:text-slate-100 leading-none">
                      {currentDueItem.hanzi}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="text-xs text-stone-500 dark:text-slate-400">
                        Hãy nhớ lại chữ Hán và cách phát âm cho nghĩa tiếng Việt:
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-100">
                        {currentDueItem.meaningVi}
                      </div>
                    </div>
                  )}

                  {isAnswerRevealed && (
                    <div className="space-y-2.5 pt-2 border-t border-stone-200/70 dark:border-slate-800">
                      {srsDirection === 'vi_to_hanzi' && (
                        <div className="text-[48px] sm:text-[60px] font-hanzi font-bold text-stone-900 dark:text-slate-100 leading-none pt-2">
                          {currentDueItem.hanzi}
                        </div>
                      )}
                      <div>
                        <InteractivePinyin
                          target={getVocabPronunciationTarget(currentDueItem)}
                          speed={audioSpeed}
                          showIcon={showIcons}
                          className="text-[22px] sm:text-[26px] font-bold"
                        />
                        {currentDueItem.spokenPinyin && (
                          <span className="ml-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                            (Đọc biến điệu: {currentDueItem.spokenPinyin})
                          </span>
                        )}
                      </div>
                      {srsDirection === 'hanzi_to_vi' && (
                        <div className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100">
                          {currentDueItem.meaningVi}
                        </div>
                      )}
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
                            speed={audioSpeed}
                            showIcon={showIcons}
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
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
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
                            className={`p-3 rounded-xl border text-center transition-colors ${btn.colorClass}`}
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
              <CheckCircle2 className="w-10 h-10 text-[#059669] dark:text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
                  {allScheduledCount === 0
                    ? 'Hàng đợi ôn tập SRS của bạn đang trống'
                    : 'Tuyệt vời! Bạn đã hoàn thành toàn bộ thẻ SRS đến hạn hôm nay'}
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                  {allScheduledCount === 0
                    ? 'Hoàn thành bài học trong mục Lộ trình hoặc nhấn nút dưới đây để chủ động thêm 10 từ HSK 1 khởi đầu vào lịch ôn tập SRS hôm nay.'
                    : `Hiện có ${allScheduledCount} từ vựng trong lịch SRS sẽ đến hạn vào các ngày tiếp theo. Bạn có thể chủ động nạp thêm 10 từ HSK 1 mới hoặc luyện các chế độ kỹ năng khác bên cạnh.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const unscheduled = OFFICIAL_HSK1_VOCABULARY.filter(
                    (v) => !progress.reviewStates[v.id]
                  )
                    .slice(0, 10)
                    .map((v) => v.id);
                  const targetIds =
                    unscheduled.length > 0
                      ? unscheduled
                      : OFFICIAL_HSK1_VOCABULARY.slice(0, 10).map((v) => v.id);
                  onSeedStarterReviewSet(targetIds);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                <span>
                  {allScheduledCount === 0
                    ? 'Thêm 10 từ HSK 1 khởi đầu vào lịch ôn hôm nay'
                    : 'Chủ động nạp thêm 10 từ HSK 1 mới vào ôn hôm nay'}
                </span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* SubTab 2, 3 & 4: Meaning Match, Pinyin Recognition, and Tone Recognition */}
      {(subTab === 'meaning_match' ||
        subTab === 'pinyin_recognition' ||
        subTab === 'tone_recognition') && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 space-y-6 shadow-2xs">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
              <span>
                Câu {(quizIndex % (subTab === 'tone_recognition' ? toneQuizPool.length : activeQuizPool.length)) + 1} /{' '}
                {subTab === 'tone_recognition'
                  ? toneQuizPool.length
                  : activeQuizPool.length}{' '}
                · Chủ đề:{' '}
                {subTab === 'tone_recognition'
                  ? currentToneVocab.topic
                  : currentQuizVocab.topic}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {learnedPool.length >= 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      setUseLearnedPoolOnly((prev) => !prev);
                      setQuizIndex(0);
                      setSelectedQuizAnswer(null);
                    }}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                      useLearnedPoolOnly
                        ? 'border-[#059669] bg-emerald-50 dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300'
                        : 'border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300'
                    }`}
                  >
                    {useLearnedPoolOnly
                      ? `Chỉ từ đã học (${learnedPool.length})`
                      : 'Tất cả 150 từ HSK 1'}
                  </button>
                )}

                {subTab === 'meaning_match' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMeaningDirection((prev) =>
                        prev === 'hanzi_to_vi' ? 'vi_to_hanzi' : 'hanzi_to_vi'
                      );
                      setSelectedQuizAnswer(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:border-[#059669]"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {meaningDirection === 'hanzi_to_vi'
                        ? 'Hán tự → Việt'
                        : 'Việt → Hán tự'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {(() => {
              const targetVocab =
                subTab === 'tone_recognition'
                  ? currentToneVocab
                  : currentQuizVocab;
              const options =
                subTab === 'meaning_match'
                  ? meaningOptions
                  : subTab === 'pinyin_recognition'
                  ? pinyinOptions
                  : toneOptions;
              const correctTarget =
                subTab === 'meaning_match'
                  ? meaningDirection === 'hanzi_to_vi'
                    ? targetVocab.meaningVi
                    : targetVocab.hanzi
                  : targetVocab.pinyin;

              return (
                <>
                  <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-[#F8F7F2] dark:bg-slate-900/70 p-6 text-center space-y-3">
                    <div className="text-xs text-stone-500 dark:text-slate-400">
                      {subTab === 'meaning_match'
                        ? meaningDirection === 'hanzi_to_vi'
                          ? 'Chọn nghĩa tiếng Việt đúng cho từ sau:'
                          : 'Chọn chữ Hán đúng với nghĩa tiếng Việt sau:'
                        : subTab === 'pinyin_recognition'
                        ? 'Chọn phiên âm Hanyu Pinyin đúng cho chữ Hán sau:'
                        : 'Nghe phát âm hoặc nhìn chữ Hán và chọn đúng dấu thanh điệu:'}
                    </div>

                    {subTab === 'meaning_match' &&
                    meaningDirection === 'vi_to_hanzi' ? (
                      <div className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-100 py-2">
                        {targetVocab.meaningVi}
                      </div>
                    ) : (
                      <div className="text-5xl font-hanzi font-bold text-stone-900 dark:text-slate-100">
                        {targetVocab.hanzi}
                      </div>
                    )}

                    {subTab === 'meaning_match' &&
                      meaningDirection === 'hanzi_to_vi' && (
                        <div>
                          <InteractivePinyin
                            target={getVocabPronunciationTarget(targetVocab)}
                            speed={audioSpeed}
                            showIcon={showIcons}
                            className="text-base font-semibold"
                          />
                        </div>
                      )}

                    {subTab === 'pinyin_recognition' && (
                      <div className="text-sm text-stone-600 dark:text-slate-300">
                        Nghĩa: {targetVocab.meaningVi}
                      </div>
                    )}

                    {subTab === 'tone_recognition' && (
                      <div className="flex flex-col items-center gap-2 pt-1">
                        <div className="text-sm font-mono text-stone-500 dark:text-slate-400">
                          Âm tiết gốc (chưa dấu):{' '}
                          <strong className="text-stone-800 dark:text-slate-200">
                            {stripPinyinTones(targetVocab.pinyin)}
                          </strong>{' '}
                          · Nghĩa: {targetVocab.meaningVi}
                        </div>
                        <AudioTriggerButton
                          text={targetVocab.hanzi}
                          defaultSpeed={audioSpeed}
                          labelVi="Nghe thanh điệu"
                          size="sm"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {options.map((opt) => {
                      const isChosen = selectedQuizAnswer === opt;
                      const isCorrect = opt === correctTarget;
                      const showAsHanzi =
                        subTab === 'meaning_match' &&
                        meaningDirection === 'vi_to_hanzi';

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSelectedQuizAnswer(opt);
                            if (isCorrect) {
                              onAwardActivityXp(
                                `review_quiz:${subTab}:${targetVocab.id}`,
                                10
                              );
                            }
                          }}
                          className={`p-4 rounded-xl border text-left transition-colors ${
                            showAsHanzi
                              ? 'font-hanzi text-2xl font-bold text-center'
                              : 'text-sm font-semibold'
                          } ${
                            isChosen
                              ? isCorrect
                                ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100'
                                : 'border-red-700 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-100'
                              : 'border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50 text-stone-800 dark:text-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selectedQuizAnswer && (
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-stone-100 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-stone-800 dark:text-slate-200">
                          Đáp án chuẩn: {targetVocab.hanzi}
                        </span>
                        <InteractivePinyin
                          target={getVocabPronunciationTarget(targetVocab)}
                          speed={audioSpeed}
                          showIcon={showIcons}
                          compact={true}
                          className="text-xs font-semibold"
                        />
                        <span className="text-xs font-semibold text-stone-800 dark:text-slate-200">
                          — {targetVocab.meaningVi}
                        </span>
                        <AudioTriggerButton
                          text={targetVocab.hanzi}
                          defaultSpeed={audioSpeed}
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
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors"
                      >
                        Câu tiếp theo →
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </section>
      )}

      {/* SubTab 5: Listening Comprehension (Per-question Answer Map + Pagination) */}
      {subTab === 'listening' && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 space-y-6 shadow-2xs">
          {!audioStatus.canPlayMandarin ? (
            <div className="max-w-xl mx-auto rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/40 p-6 text-center space-y-3">
              <VolumeX className="w-8 h-8 text-amber-800 dark:text-amber-400 mx-auto" />
              <h2 className="text-base font-bold text-amber-950 dark:text-amber-200">
                Bài tập Nghe hiểu tạm thời chưa sẵn sàng trên thiết bị này
              </h2>
              <p className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-300 leading-relaxed">
                Trình duyệt chưa hiển thị giọng đọc tiếng Phổ thông (zh-CN / cmn-CN). Theo nguyên tắc minh bạch học thuật, ứng dụng không tự ý thay thế bằng giọng tiếng Việt, tiếng Anh hay tiếng Quảng Đông. Bạn vẫn có thể học bình thường ở các phần Ghép nghĩa, Nhận diện Pinyin, Luyện thanh điệu và Xếp câu.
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
                    Nghe câu tiếng Trung và chọn nghĩa đúng ({listeningExercises.length} bài)
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                    Nhấn nút &ldquo;Nghe câu tiếng Trung&rdquo; (hoặc &ldquo;Chậm&rdquo;) để nghe giọng đọc zh-CN, sau đó chọn đáp án tiếng Việt tương ứng.
                  </p>
                </div>

                {totalListeningPages > 1 && (
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <button
                      type="button"
                      disabled={safeListeningPage <= 1}
                      onClick={() => setListeningPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Trước</span>
                    </button>
                    <span className="text-stone-600 dark:text-slate-300 tabular-nums">
                      Trang {safeListeningPage} / {totalListeningPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeListeningPage >= totalListeningPages}
                      onClick={() =>
                        setListeningPage((p) =>
                          Math.min(totalListeningPages, p + 1)
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 disabled:opacity-40"
                    >
                      <span>Sau</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {paginatedListening.map((ex, idx) => {
                const globalIndex =
                  (safeListeningPage - 1) * LISTENING_PAGE_SIZE + idx + 1;
                const chosen = listeningAnswers[ex.id] || null;
                const isCorrect =
                  chosen !== null && ex.acceptedAnswers.includes(chosen);

                return (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-stone-200 dark:border-slate-800 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                        Bài nghe {globalIndex}: {ex.promptVi}
                      </div>
                      {ex.audioText && (
                        <AudioTriggerButton
                          text={ex.audioText}
                          defaultSpeed={audioSpeed}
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
                            setListeningAnswers((prev) => ({
                              ...prev,
                              [ex.id]: opt,
                            }));
                            if (ex.acceptedAnswers.includes(opt)) {
                              onAwardActivityXp(
                                `review_listening:${ex.id}`,
                                10
                              );
                            }
                          }}
                          className={`text-left p-3.5 rounded-xl border text-xs sm:text-sm transition-colors ${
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
                      <div className="p-3 rounded-xl bg-stone-50 dark:bg-slate-800 text-xs space-y-1">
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
                              speed={audioSpeed}
                              showIcon={showIcons}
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

      {/* SubTab 6: Sentence Ordering Review (Shuffled, Consuming Tokens) */}
      {subTab === 'sentence_order' && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs text-stone-500 dark:text-slate-400">
                Ôn nhanh trật tự câu{' '}
                {(sentenceDrillIdx % SENTENCE_EXERCISES.length) + 1} /{' '}
                {SENTENCE_EXERCISES.length}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                {currentSentenceDrill.promptVi}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSentenceDrillIdx(
                    (prev) =>
                      (prev - 1 + SENTENCE_EXERCISES.length) %
                      SENTENCE_EXERCISES.length
                  );
                  setSelectedTokenUids([]);
                  setSentenceChecked('idle');
                }}
                className="px-3 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 rounded-xl whitespace-nowrap"
              >
                ← Câu trước
              </button>
              <button
                type="button"
                onClick={() => {
                  setSentenceDrillIdx((prev) => prev + 1);
                  setSelectedTokenUids([]);
                  setSentenceChecked('idle');
                }}
                className="px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 rounded-xl whitespace-nowrap"
              >
                Câu tiếp theo →
              </button>
            </div>
          </div>

          {/* Constructed area */}
          <div className="min-h-14 p-3.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900/70 flex flex-wrap items-center gap-2">
            {selectedSentenceTokenObjects.length === 0 ? (
              <span className="text-xs text-stone-400">
                Chạm vào các thẻ từ bên dưới để xếp thành câu hoàn chỉnh...
              </span>
            ) : (
              selectedSentenceTokenObjects.map((t) => (
                <button
                  key={t.uid}
                  type="button"
                  onClick={() => {
                    setSelectedTokenUids((prev) =>
                      prev.filter((id) => id !== t.uid)
                    );
                    setSentenceChecked('idle');
                  }}
                  className="px-3 py-1.5 text-base font-hanzi font-semibold bg-[#059669] text-white rounded-lg"
                >
                  {t.text}
                </button>
              ))
            )}
          </div>

          {/* Shuffled token pool (consumed on click) */}
          <div className="flex flex-wrap items-center gap-2">
            {shuffledSentenceTokens.map((tok) => {
              const isUsed = selectedTokenUids.includes(tok.uid);
              return (
                <button
                  key={tok.uid}
                  type="button"
                  disabled={isUsed}
                  onClick={() => {
                    if (isUsed) return;
                    setSelectedTokenUids((prev) => [...prev, tok.uid]);
                    setSentenceChecked('idle');
                  }}
                  className={`px-3.5 py-1.5 text-base font-hanzi font-semibold rounded-lg border transition-colors ${
                    isUsed
                      ? 'bg-stone-100 dark:bg-slate-800/40 text-stone-300 dark:text-slate-600 border-stone-200/60 dark:border-slate-800 cursor-not-allowed'
                      : 'bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-900 dark:text-slate-100 border-stone-200 dark:border-slate-700'
                  }`}
                >
                  {tok.text}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const chosenTexts = selectedSentenceTokenObjects.map(
                  (t) => t.text
                );
                const ok = isSentenceAnswerValid(
                  chosenTexts,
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
              disabled={selectedSentenceTokenObjects.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 disabled:opacity-40 rounded-xl"
            >
              Kiểm tra câu
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedTokenUids([]);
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
              className={`p-3.5 rounded-xl text-xs space-y-1.5 ${
                sentenceChecked === 'correct'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800'
              }`}
            >
              <div className="font-semibold flex flex-wrap items-center gap-2">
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
                {currentSentenceDrill.acceptedAnswers[0] && (
                  <AudioTriggerButton
                    text={currentSentenceDrill.acceptedAnswers[0]}
                    defaultSpeed={audioSpeed}
                    showSlowOption={false}
                    size="sm"
                  />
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
