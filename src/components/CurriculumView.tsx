import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Lock,
  ArrowLeft,
  Check,
  AlertCircle,
  VolumeX,
} from 'lucide-react';
import {
  ALL_EXERCISES,
  CURRICULUM_LESSONS,
  CURRICULUM_LEVELS,
} from '../data/curriculumData';
import { HSK1_VOCABULARY } from '../data/vocabData';
import { audioService, AudioSystemStatus } from '../services/audioService';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import {
  getLessonExampleTargets,
  getVocabPronunciationTarget,
} from '../utils/pinyinTargetMapper';
import {
  Lesson,
  LevelId,
  UserProgress,
} from '../types/curriculum';
import { isSentenceAnswerValid } from '../utils/pinyinUtils';

interface CurriculumViewProps {
  progress: UserProgress;
  selectedLessonId: string | null;
  onSelectLesson: (lessonId: string | null) => void;
  onCompleteLesson: (lessonId: string, vocabIds: string[]) => void;
}

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  progress,
  selectedLessonId,
  onSelectLesson,
  onCompleteLesson,
}) => {
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<LevelId | 'all'>('all');
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [practiceTokenAnswers, setPracticeTokenAnswers] = useState<Record<string, number[]>>({});
  const [practiceChecked, setPracticeChecked] = useState<Record<string, boolean>>({});
  const [completionFeedback, setCompletionFeedback] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(
    audioService.getStatus()
  );

  useEffect(() => {
    return audioService.subscribe(setAudioStatus);
  }, []);

  useEffect(() => {
    setPracticeAnswers({});
    setPracticeTokenAnswers({});
    setPracticeChecked({});
    setCompletionFeedback(null);
  }, [selectedLessonId]);

  const activeLesson: Lesson | undefined = selectedLessonId
    ? CURRICULUM_LESSONS.find((l) => l.id === selectedLessonId)
    : undefined;

  useEffect(() => {
    if (!activeLesson || activeLesson.status !== 'available') return;
    const hints: { id?: string; hanzi: string; audioAsset?: string }[] = [];
    for (const v of HSK1_VOCABULARY) {
      if (activeLesson.vocabIds.includes(v.id)) {
        hints.push({ id: `voc-${v.id}`, hanzi: v.hanzi, audioAsset: v.audioAsset });
      }
    }
    for (const sec of activeLesson.sections) {
      for (const ex of sec.examples || []) {
        if (hints.length >= 12) break;
        hints.push({ hanzi: ex.hanzi });
      }
      if (hints.length >= 12) break;
    }
    audioService.preloadTargets(hints);
  }, [activeLesson]);

  const hanziSizeClass =
    progress.preferences.hanziSize === 'large'
      ? 'text-2xl sm:text-3xl'
      : 'text-xl sm:text-2xl';

  if (activeLesson && activeLesson.status === 'available') {
    const isCompleted = progress.completedLessonIds.includes(activeLesson.id);
    const lessonVocab = HSK1_VOCABULARY.filter((v) =>
      activeLesson.vocabIds.includes(v.id)
    );
    const lessonExercises = ALL_EXERCISES.filter((e) =>
      activeLesson.exerciseIds.includes(e.id)
    );

    const handleMarkComplete = () => {
      onCompleteLesson(activeLesson.id, activeLesson.vocabIds);
      setCompletionFeedback(
        isCompleted
          ? 'Bài học này đã được hoàn thành trước đó (XP chỉ cộng 1 lần duy nhất).'
          : 'Chúc mừng! Bạn đã hoàn thành bài học (+25 XP) và mở khóa từ vựng vào lịch ôn tập SRS.'
      );
    };

    return (
      <div className="space-y-8">
        {/* Back button and header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setCompletionFeedback(null);
              onSelectLesson(null);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-slate-300 bg-white hover:bg-stone-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-stone-200 dark:border-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Quay lại danh sách Lộ trình</span>
          </button>

          <div className="text-xs text-stone-500 dark:text-slate-400">
            <span>Bài {activeLesson.order}</span>
            <span aria-hidden="true"> · </span>
            <span>
              {isCompleted ? 'Trạng thái: Đã hoàn thành' : 'Trạng thái: Đang học'}
            </span>
          </div>
        </div>

        {/* Lesson Title & Objectives */}
        <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-stone-900 dark:text-slate-100">
              {activeLesson.titleVi}
            </h1>
            <p className="text-sm text-stone-600 dark:text-slate-300">
              {activeLesson.subtitleVi}
            </p>
          </div>

          <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2">
            <h2 className="text-xs font-semibold text-stone-700 dark:text-slate-300">
              Mục tiêu bài học:
            </h2>
            <ul className="space-y-1.5 text-sm text-stone-600 dark:text-slate-300">
              {activeLesson.objectivesVi.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">·</span>
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Lesson Content Sections */}
        <section className="space-y-6">
          {activeLesson.sections.map((sec, sIdx) => (
            <div
              key={sIdx}
              className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <h2 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
                {sec.headingVi}
              </h2>
              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-300 leading-relaxed">
                {sec.bodyVi}
              </p>

              {sec.examples && sec.examples.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {sec.examples.map((ex, eIdx) => {
                    const exTargets = getLessonExampleTargets(
                      activeLesson.id,
                      sIdx,
                      eIdx,
                      ex
                    );
                    const showIcons =
                      progress.preferences.showPronunciationIcons !== false;
                    return (
                      <div
                        key={eIdx}
                        className="rounded-lg border border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/50 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1.5">
                            <div
                              className={`font-hanzi font-semibold text-stone-900 dark:text-slate-100 ${hanziSizeClass}`}
                            >
                              {ex.hanzi}
                            </div>

                            {exTargets.length > 1 ? (
                              <div className="space-y-1">
                                <div className="text-xs text-stone-500 dark:text-slate-400">
                                  Bấm vào từng mục Pinyin để nghe riêng:
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {exTargets.map((t) => (
                                    <InteractivePinyin
                                      key={t.id}
                                      target={t}
                                      speed={progress.preferences.audioSpeed}
                                      showIcon={showIcons}
                                      showHanzi={true}
                                      className="text-xs sm:text-sm font-semibold bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700"
                                    />
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div className="text-sm font-medium flex flex-wrap items-center gap-1.5">
                                <span className="text-stone-600 dark:text-slate-400 text-xs">
                                  Pinyin:
                                </span>
                                <InteractivePinyin
                                  target={exTargets[0]}
                                  speed={progress.preferences.audioSpeed}
                                  showIcon={showIcons}
                                  className="text-sm font-semibold"
                                />
                              </div>
                            )}

                            {ex.contextualPinyin && (
                              <div className="text-xs text-red-700 dark:text-red-400 font-medium">
                                Phát âm thực tế (biến điệu):{' '}
                                {ex.contextualPinyin}
                              </div>
                            )}
                          </div>
                          <AudioTriggerButton
                            text={
                              exTargets[0]?.hanzi ||
                              ex.hanzi.split('/')[0].trim()
                            }
                            defaultSpeed={progress.preferences.audioSpeed}
                            labelVi={ex.audioTypeLabelVi || 'Nghe từ mẫu'}
                            size="sm"
                          />
                        </div>
                        <div className="text-sm text-stone-700 dark:text-slate-200">
                          Nghĩa:{' '}
                          <span className="font-medium">{ex.meaningVi}</span>
                        </div>
                        {ex.noteVi && (
                          <div className="text-xs text-stone-500 dark:text-slate-400">
                            Ghi chú: {ex.noteVi}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </section>

        {/* Key Vocabulary in this Lesson */}
        {lessonVocab.length > 0 && (
          <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
              Từ vựng trọng tâm trong bài ({lessonVocab.length} từ)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {lessonVocab.map((v) => (
                <div
                  key={v.id}
                  className="rounded-lg border border-stone-200 dark:border-slate-800 p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div
                        className={`font-hanzi font-bold text-stone-900 dark:text-slate-100 ${hanziSizeClass}`}
                      >
                        {v.hanzi}
                      </div>
                      <div>
                        <InteractivePinyin
                          target={getVocabPronunciationTarget(v)}
                          speed={progress.preferences.audioSpeed}
                          showIcon={
                            progress.preferences.showPronunciationIcons !==
                            false
                          }
                          className="text-sm font-semibold"
                        />
                      </div>
                      {v.spokenPinyin && v.spokenPinyin !== v.pinyin && (
                        <div className="text-[11px] font-medium text-red-700 dark:text-red-400">
                          Đọc biến điệu: {v.spokenPinyin}
                        </div>
                      )}
                    </div>
                    <AudioTriggerButton
                      text={v.hanzi}
                      defaultSpeed={progress.preferences.audioSpeed}
                      showSlowOption={false}
                      labelVi="Nghe từ mẫu"
                      size="sm"
                    />
                  </div>
                  <div className="text-sm font-medium text-stone-800 dark:text-slate-200">
                    {v.meaningVi}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-slate-400">
                    {v.partOfSpeech} · {v.topic}
                    {v.isOfficialHsk1 === false && (
                      <span className="text-amber-700 dark:text-amber-400 font-medium">
                        {' '}· Từ bổ trợ
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Common Vietnamese Learner Mistakes & Summary */}
        {((activeLesson.commonMistakesVi && activeLesson.commonMistakesVi.length > 0) ||
          activeLesson.summaryVi) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeLesson.commonMistakesVi && activeLesson.commonMistakesVi.length > 0 && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/50 dark:bg-amber-950/30 p-5 space-y-2.5">
                <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                  Lỗi sai thường gặp của người Việt
                </h2>
                <ul className="space-y-1.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200/90 leading-relaxed">
                  {activeLesson.commonMistakesVi.map((mistake, mIdx) => (
                    <li key={mIdx} className="flex items-start gap-2">
                      <span className="font-bold">!</span>
                      <span>{mistake}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {activeLesson.summaryVi && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/30 p-5 space-y-2.5">
                <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                  Tóm tắt & Tiêu chí hoàn thành
                </h2>
                <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-200/90 leading-relaxed">
                  {activeLesson.summaryVi}
                </p>
                {activeLesson.completionCriteriaVi && (
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/60">
                    <strong>Mục tiêu đạt:</strong> {activeLesson.completionCriteriaVi}
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {/* Quick Practice Exercises (All 5-6 exercises rendered without truncation) */}
        {lessonExercises.length > 0 && (
          <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
                Bài tập vận dụng & kiểm tra ({lessonExercises.length} câu)
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Hoàn thành các bài tập nhận diện thanh mẫu, vận mẫu, thanh điệu, cặp âm tối thiểu và cấu trúc câu trước khi đánh dấu hoàn thành bài học.
              </p>
            </div>

            <div className="space-y-6">
              {lessonExercises.map((ex, idx) => {
                const isChecked = Boolean(practiceChecked[ex.id]);
                const requiresAudio = ex.type === 'listening_meaning';
                const audioGradingBlocked =
                  requiresAudio && !audioStatus.canPlayMandarin;

                if (ex.type === 'sentence_order' && ex.tokens) {
                  const selectedIndices = practiceTokenAnswers[ex.id] || [];
                  const selectedIndexSet = new Set(selectedIndices);
                  const selectedWords = selectedIndices.map((i) => ex.tokens![i]);
                  const shuffledIndices = [
                    ...ex.tokens.map((_, i) => i).filter((i) => i % 2 === 1),
                    ...ex.tokens.map((_, i) => i).filter((i) => i % 2 === 0).reverse(),
                  ];
                  const isCorrect =
                    isChecked &&
                    isSentenceAnswerValid(selectedWords, ex.acceptedAnswers);

                  return (
                    <div
                      key={ex.id}
                      className="rounded-lg border border-stone-200 dark:border-slate-800 p-4 space-y-3"
                    >
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                        Câu {idx + 1}: {ex.promptVi}
                      </div>

                      {/* Selected tokens area */}
                      <div className="min-h-12 p-3 rounded-lg bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
                        {selectedIndices.length === 0 ? (
                          <span className="text-xs text-stone-400 dark:text-slate-500">
                            Chạm vào các thẻ từ bên dưới để ghép câu...
                          </span>
                        ) : (
                          selectedIndices.map((origIdx, posIdx) => (
                            <button
                              key={`${origIdx}-${posIdx}`}
                              type="button"
                              onClick={() => {
                                const copy = [...selectedIndices];
                                copy.splice(posIdx, 1);
                                setPracticeTokenAnswers({
                                  ...practiceTokenAnswers,
                                  [ex.id]: copy,
                                });
                                setPracticeChecked({
                                  ...practiceChecked,
                                  [ex.id]: false,
                                });
                              }}
                              className="px-3 py-1.5 text-base font-hanzi font-medium bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors"
                            >
                              {ex.tokens![origIdx]}
                            </button>
                          ))
                        )}
                      </div>

                      {/* Shuffled Token Pool (consumes used tokens cleanly) */}
                      <div className="flex flex-wrap items-center gap-2">
                        {shuffledIndices
                          .filter((origIdx) => !selectedIndexSet.has(origIdx))
                          .map((origIdx) => (
                            <button
                              key={origIdx}
                              type="button"
                              onClick={() => {
                                setPracticeTokenAnswers({
                                  ...practiceTokenAnswers,
                                  [ex.id]: [...selectedIndices, origIdx],
                                });
                                setPracticeChecked({
                                  ...practiceChecked,
                                  [ex.id]: false,
                                });
                              }}
                              className="px-3 py-1.5 text-base font-hanzi font-medium bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-900 dark:text-slate-100 rounded-lg border border-stone-200 dark:border-slate-700 transition-colors"
                            >
                              {ex.tokens![origIdx]}
                            </button>
                          ))}
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setPracticeChecked({
                              ...practiceChecked,
                              [ex.id]: true,
                            })
                          }
                          disabled={selectedIndices.length === 0}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-lg transition-colors"
                        >
                          Kiểm tra
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPracticeTokenAnswers({
                              ...practiceTokenAnswers,
                              [ex.id]: [],
                            });
                            setPracticeChecked({
                              ...practiceChecked,
                              [ex.id]: false,
                            });
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-stone-600 dark:text-slate-300 hover:text-stone-900"
                        >
                          Làm lại
                        </button>
                      </div>

                      {isChecked && (
                        <div
                          className={`p-3 rounded-lg text-xs space-y-1 ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800'
                          }`}
                        >
                          <div className="font-semibold">
                            {isCorrect
                              ? 'Chính xác!'
                              : `Chưa đúng. Đáp án hợp lệ: ${ex.acceptedAnswers.join(' hoặc ')}`}
                          </div>
                          <div>{ex.explanationVi}</div>
                        </div>
                      )}
                    </div>
                  );
                }

                // Multiple choice drill
                const selectedOpt = practiceAnswers[ex.id] || '';
                const isMcCorrect =
                  isChecked && ex.acceptedAnswers.includes(selectedOpt);

                return (
                  <div
                    key={ex.id}
                    className="rounded-lg border border-stone-200 dark:border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                        Câu {idx + 1}: {ex.promptVi}
                      </div>
                      {ex.audioText && (
                        <AudioTriggerButton
                          text={ex.audioText}
                          defaultSpeed={progress.preferences.audioSpeed}
                          labelVi="Nghe từ mẫu"
                          size="sm"
                        />
                      )}
                    </div>

                    {audioGradingBlocked ? (
                      <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                        <VolumeX className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          Câu hỏi nghe này tạm thời tắt chấm điểm vì thiết bị chưa có giọng đọc zh-CN. Văn bản gốc: {ex.hanziContext} ({ex.pinyinContext}).
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-2">
                          {ex.options?.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setPracticeAnswers({
                                  ...practiceAnswers,
                                  [ex.id]: opt,
                                });
                                setPracticeChecked({
                                  ...practiceChecked,
                                  [ex.id]: true,
                                });
                              }}
                              className={`w-full text-left px-3.5 py-2.5 text-xs sm:text-sm rounded-lg border transition-colors ${
                                selectedOpt === opt
                                  ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/50 text-stone-900 dark:text-slate-100 font-medium'
                                  : 'border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/60 text-stone-700 dark:text-slate-300'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>

                        {isChecked && (
                          <div
                            className={`p-3 rounded-lg text-xs space-y-1 ${
                              isMcCorrect
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                                : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800'
                            }`}
                          >
                            <div className="font-semibold">
                              {isMcCorrect ? 'Chính xác!' : 'Chưa chính xác.'}
                            </div>
                            <div>{ex.explanationVi}</div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Completion Action Footer */}
        <section className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-stone-900 dark:text-slate-100">
              Xác nhận hoàn thành bài học
            </h3>
            <p className="text-xs text-stone-600 dark:text-slate-300">
              Nhận 25 XP (chỉ cộng 1 lần duy nhất cho mỗi bài) và thêm từ vựng của bài vào bộ ôn tập SRS.
            </p>
            {completionFeedback && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 pt-1">
                {completionFeedback}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleMarkComplete}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>
              {isCompleted
                ? 'Đã hoàn thành (Ghi nhận lại)'
                : 'Đánh dấu Hoàn thành (+25 XP)'}
            </span>
          </button>
        </section>
      </div>
    );
  }

  // Curriculum Overview & Lesson List
  const filteredLevels =
    selectedLevelFilter === 'all'
      ? CURRICULUM_LEVELS
      : CURRICULUM_LEVELS.filter((l) => l.id === selectedLevelFilter);

  return (
    <div className="space-y-8">
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
            Lộ trình học của bạn
          </h1>
          <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
            Từ 10 bài nền tảng Hanyu Pinyin đến HSK 1, HSK 2 và HSK 3. Bạn có thể tự do chọn học bất kỳ bài nào đã mở.
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1.5 bg-stone-200/70 dark:bg-slate-800 rounded-xl shrink-0">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'pinyin-0', label: 'Nền tảng Pinyin (10 bài)' },
              { id: 'hsk-1', label: 'HSK 1 (15 bài · 150 từ)' },
              { id: 'hsk-2', label: 'HSK 2' },
              { id: 'hsk-3', label: 'HSK 3' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedLevelFilter(tab.id)}
              className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                selectedLevelFilter === tab.id
                  ? 'bg-white dark:bg-[#131F2E] text-stone-900 dark:text-slate-100 shadow-xs'
                  : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Levels and Lessons */}
      <div className="space-y-8">
        {filteredLevels.map((level) => {
          const lessonsForLevel = CURRICULUM_LESSONS.filter(
            (les) => les.levelId === level.id
          );

          return (
            <section
              key={level.id}
              className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-6 shadow-2xs"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-4 border-b border-stone-100 dark:border-slate-800">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                    <span className="font-semibold text-[#059669] dark:text-emerald-400">{level.code}</span>
                    <span aria-hidden="true"> · </span>
                    <span>
                      {level.status === 'complete'
                        ? 'Hoàn thiện 100%'
                        : level.status === 'starter'
                        ? 'Đã mở bài học'
                        : 'Đang phát triển'}
                    </span>
                  </div>
                  <h2 className="text-[20px] sm:text-[24px] font-bold text-stone-900 dark:text-slate-100">
                    {level.titleVi}
                  </h2>
                  <p className="text-[15px] text-stone-600 dark:text-slate-300 leading-relaxed">
                    {level.descriptionVi}
                  </p>
                </div>

                <div className="text-xs sm:text-sm font-semibold text-stone-600 dark:text-slate-400 shrink-0">
                  {level.targetWordsCumulative > 0
                    ? `Mục tiêu khung: ${level.targetWordsCumulative} từ tích lũy`
                    : '10 bài học ngữ âm cốt lõi'}
                </div>
              </div>

              {/* Outline topics */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                  Đề cương trọng tâm của cấp độ:
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-stone-600 dark:text-slate-300">
                  {level.outlineTopicsVi.map((topic, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">·</span>
                      <span>{topic}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lesson cards */}
              <div className="space-y-3">
                {lessonsForLevel.map((lesson) => {
                  const isDone = progress.completedLessonIds.includes(lesson.id);
                  const isAvailable = lesson.status === 'available';

                  return (
                    <div
                      key={lesson.id}
                      className={`rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-colors ${
                        isAvailable
                          ? 'border-stone-200 dark:border-slate-800 bg-stone-50/50 dark:bg-slate-800/40 hover:border-emerald-700/40'
                          : 'border-stone-200/70 dark:border-slate-800/70 bg-stone-100/50 dark:bg-slate-900/40 opacity-80'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="pt-0.5 shrink-0">
                          {!isAvailable ? (
                            <Lock
                              className="w-5 h-5 text-stone-400 dark:text-slate-500"
                              aria-hidden="true"
                            />
                          ) : isDone ? (
                            <CheckCircle2
                              className="w-5 h-5 text-emerald-700 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="w-5 h-5 text-stone-400 dark:text-slate-500"
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="text-xs text-stone-500 dark:text-slate-400">
                            <span>Bài {lesson.order}</span>
                            <span aria-hidden="true"> · </span>
                            <span>
                              {!isAvailable
                                ? 'Đang phát triển'
                                : isDone
                                ? 'Đã hoàn thành'
                                : 'Sẵn sàng học'}
                            </span>
                            {isAvailable && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span>{lesson.vocabIds.length} từ vựng</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                            {lesson.titleVi}
                          </h3>
                          <p className="text-xs text-stone-600 dark:text-slate-300">
                            {lesson.subtitleVi}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isAvailable ? (
                          <button
                            type="button"
                            onClick={() => onSelectLesson(lesson.id)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                          >
                            {isDone ? 'Ôn lại bài học' : 'Vào học ngay'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            title="Nội dung thuộc Giai đoạn 3 (Đang phát triển)"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-stone-500 dark:text-slate-400 bg-stone-200/70 dark:bg-slate-800 rounded-lg cursor-not-allowed whitespace-nowrap"
                          >
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Đang phát triển</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
