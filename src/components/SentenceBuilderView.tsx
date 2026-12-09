import React, { useMemo, useState } from 'react';
import {
  Undo2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Volume2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { SENTENCE_EXERCISES } from '../data/exercisesAndDialoguesData';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import { audioService } from '../services/audioService';
import { getSentenceTokenTarget } from '../utils/pinyinTargetMapper';
import { UserProgress } from '../types/curriculum';
import { isSentenceAnswerValid } from '../utils/pinyinUtils';

interface SentenceBuilderViewProps {
  progress: UserProgress;
  onAwardActivityXp: (activityId: string, xp: number) => void;
}

interface TokenInstance {
  id: string;
  text: string;
  origIdx: number;
}

export const SentenceBuilderView: React.FC<SentenceBuilderViewProps> = ({
  progress,
  onAwardActivityXp,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showTokenPinyin, setShowTokenPinyin] = useState<boolean>(
    progress.preferences.showPinyinDefault
  );
  const currentExercise = SENTENCE_EXERCISES[currentIndex];

  const showIcons = progress.preferences.showPronunciationIcons !== false;
  const audioSpeed = progress.preferences.audioSpeed;

  // Deterministic pseudo-shuffle so tokens aren't already in exact answer order
  const initialPool: TokenInstance[] = useMemo(() => {
    const raw = currentExercise.tokens || [];
    const instances = raw.map((text, idx) => ({
      id: `${currentExercise.id}-tok-${idx}`,
      text,
      origIdx: idx,
    }));
    const even = instances.filter((_, i) => i % 2 === 0).reverse();
    const odd = instances.filter((_, i) => i % 2 === 1);
    return [...odd, ...even];
  }, [currentExercise]);

  const [selectedTokens, setSelectedTokens] = useState<TokenInstance[]>([]);
  const [history, setHistory] = useState<TokenInstance[][]>([]);
  const [checkedState, setCheckedState] = useState<
    'idle' | 'correct' | 'incorrect'
  >('idle');
  const [draggedSelectedIndex, setDraggedSelectedIndex] = useState<
    number | null
  >(null);

  const availablePool = useMemo(() => {
    const selectedIds = new Set(selectedTokens.map((t) => t.id));
    return initialPool.filter((t) => !selectedIds.has(t.id));
  }, [initialPool, selectedTokens]);

  const loadExerciseAtIndex = (index: number) => {
    setCurrentIndex(index);
    setSelectedTokens([]);
    setHistory([]);
    setCheckedState('idle');
  };

  const handleSelectFromPool = (tok: TokenInstance) => {
    setHistory((prev) => [...prev, selectedTokens]);
    setSelectedTokens((prev) => [...prev, tok]);
    setCheckedState('idle');
  };

  const handleRemoveFromSelected = (tokId: string) => {
    setHistory((prev) => [...prev, selectedTokens]);
    setSelectedTokens((prev) => prev.filter((t) => t.id !== tokId));
    setCheckedState('idle');
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setSelectedTokens(previous);
    setHistory((prev) => prev.slice(0, prev.length - 1));
    setCheckedState('idle');
  };

  const handleReset = () => {
    if (selectedTokens.length === 0) return;
    setHistory((prev) => [...prev, selectedTokens]);
    setSelectedTokens([]);
    setCheckedState('idle');
  };

  const handleCheckAnswer = () => {
    const userWords = selectedTokens.map((t) => t.text);
    const valid = isSentenceAnswerValid(
      userWords,
      currentExercise.acceptedAnswers
    );
    if (valid) {
      setCheckedState('correct');
      onAwardActivityXp(`sentence_builder:${currentExercise.id}`, 15);
    } else {
      setCheckedState('incorrect');
    }
  };

  // Drag and drop reordering inside the constructed sentence area
  const handleDragStart = (index: number) => {
    setDraggedSelectedIndex(index);
  };

  const handleDropOnSelected = (targetIndex: number) => {
    if (
      draggedSelectedIndex === null ||
      draggedSelectedIndex === targetIndex
    ) {
      setDraggedSelectedIndex(null);
      return;
    }
    setHistory((prev) => [...prev, selectedTokens]);
    const updated = [...selectedTokens];
    const [moved] = updated.splice(draggedSelectedIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setSelectedTokens(updated);
    setDraggedSelectedIndex(null);
    setCheckedState('idle');
  };

  const completedCount = SENTENCE_EXERCISES.filter((ex) =>
    progress.completedActivityIds.includes(`sentence_builder:${ex.id}`)
  ).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
            Luyện ghép câu tiếng Trung
          </h1>
          <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
            Chạm vào thẻ từ để chọn/bỏ chọn, hoặc bấm vào biểu tượng loa nhỏ trên thẻ từ để nghe phát âm của riêng từ đó mà không làm di chuyển thẻ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowTokenPinyin((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-stone-700 dark:text-slate-300 bg-white dark:bg-[#131F2E] border border-stone-200 dark:border-slate-800 rounded-xl hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {showTokenPinyin ? (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {showTokenPinyin
                ? 'Ẩn Pinyin trên thẻ từ'
                : 'Hiện Pinyin trên thẻ từ'}
            </span>
          </button>

          <div className="text-xs sm:text-sm font-semibold text-stone-600 dark:text-slate-300 tabular-nums">
            Đã hoàn thành: {completedCount} / {SENTENCE_EXERCISES.length} câu
          </div>
        </div>
      </div>

      {/* Exercise Selector Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {SENTENCE_EXERCISES.map((ex, idx) => {
          const isDone = progress.completedActivityIds.includes(
            `sentence_builder:${ex.id}`
          );
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => loadExerciseAtIndex(idx)}
              className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-xl border transition-colors tabular-nums ${
                isCurrent
                  ? 'bg-[#059669] text-white border-[#059669]'
                  : isDone
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-white dark:bg-[#131F2E] text-stone-700 dark:text-slate-300 border-stone-200 dark:border-slate-800 hover:bg-stone-100'
              }`}
            >
              Câu {idx + 1} {isDone ? '✓' : ''}
            </button>
          );
        })}
      </div>

      {/* Main Interactive Sentence Builder Stage */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 space-y-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-stone-100 dark:border-slate-800">
          <div className="space-y-1">
            <div className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
              Bài tập {currentIndex + 1} / {SENTENCE_EXERCISES.length} · Mẫu câu:{' '}
              {currentExercise.grammarPatternVi}
            </div>
            <h2 className="text-[20px] sm:text-[24px] font-bold text-stone-900 dark:text-slate-100">
              {currentExercise.promptVi}
            </h2>
          </div>

          {currentExercise.audioText && (
            <AudioTriggerButton
              text={currentExercise.audioText}
              defaultSpeed={audioSpeed}
              labelVi="Nghe câu mẫu"
            />
          )}
        </div>

        {/* Constructed Sentence Drop Zone */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm text-stone-500 dark:text-slate-400">
            <span>
              Câu của bạn (chạm vào từ để bỏ chọn, kéo-thả để đổi thứ tự, bấm loa nhỏ để nghe từ):
            </span>
            <span className="font-hanzi text-lg font-bold text-stone-800 dark:text-slate-200">
              {selectedTokens.map((t) => t.text).join('')}
            </span>
          </div>

          <div
            className={`min-h-24 p-4 sm:p-5 rounded-2xl border-2 border-dashed flex flex-wrap items-center gap-3 transition-colors ${
              checkedState === 'correct'
                ? 'border-[#059669] bg-emerald-50/40 dark:bg-emerald-950/30'
                : checkedState === 'incorrect'
                ? 'border-[#F87171] bg-red-50/40 dark:bg-red-950/30'
                : 'border-stone-300 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900/60'
            }`}
          >
            {selectedTokens.length === 0 ? (
              <span className="text-sm sm:text-base text-stone-400 dark:text-slate-500">
                Chọn các thẻ từ ở khung bên dưới để ghép thành câu tiếng Trung...
              </span>
            ) : (
              selectedTokens.map((tok, idx) => {
                const tokenTarget = getSentenceTokenTarget(
                  currentExercise.id,
                  tok.origIdx,
                  tok.text
                );
                return (
                  <div
                    key={tok.id}
                    draggable
                    onDragStart={() => handleDragStart(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnSelected(idx)}
                    onClick={() => handleRemoveFromSelected(tok.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRemoveFromSelected(tok.id);
                      }
                    }}
                    title="Chạm để bỏ từ này hoặc kéo thả để đổi vị trí"
                    className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[48px] bg-[#059669] hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer select-none"
                  >
                    <GripVertical
                      className="w-4 h-4 opacity-70 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col items-center leading-tight">
                      <span className="text-xl sm:text-2xl font-hanzi font-bold">
                        {tok.text}
                      </span>
                      {showTokenPinyin && tokenTarget && (
                        <span className="text-[11px] font-mono text-emerald-100">
                          {tokenTarget.displayText}
                        </span>
                      )}
                    </div>
                    {tokenTarget && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          audioService.playTarget(tokenTarget, audioSpeed);
                        }}
                        title={`Nghe phát âm từ "${tok.text}" (${tokenTarget.displayText}) mà không bỏ chọn thẻ`}
                        aria-label={`Nghe phát âm từ ${tok.text} (${tokenTarget.displayText})`}
                        className="ml-1 p-1.5 rounded-lg bg-emerald-800/70 hover:bg-emerald-900 text-emerald-100 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Available Token Pool */}
        <div className="space-y-2">
          <div className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
            Kho thẻ từ có sẵn (chạm vào từ để đưa lên câu, hoặc bấm loa nhỏ trên thẻ để nghe thử từ):
          </div>
          <div className="min-h-16 p-4 sm:p-5 rounded-2xl bg-[#F8F7F2] dark:bg-slate-900/60 border border-stone-200 dark:border-slate-700 flex flex-wrap items-center gap-3">
            {availablePool.length === 0 ? (
              <span className="text-xs sm:text-sm text-stone-400 dark:text-slate-500">
                Đã sử dụng hết các thẻ từ. Hãy nhấn "Kiểm tra đáp án".
              </span>
            ) : (
              availablePool.map((tok) => {
                const tokenTarget = getSentenceTokenTarget(
                  currentExercise.id,
                  tok.origIdx,
                  tok.text
                );
                return (
                  <div
                    key={tok.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectFromPool(tok)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectFromPool(tok);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[48px] bg-white hover:bg-stone-50 dark:bg-[#131F2E] dark:hover:bg-slate-800 text-stone-900 dark:text-slate-100 rounded-xl border border-stone-200 dark:border-slate-700 shadow-2xs transition-colors cursor-pointer select-none"
                  >
                    <div className="flex flex-col items-center leading-tight">
                      <span className="text-xl sm:text-2xl font-hanzi font-bold">
                        {tok.text}
                      </span>
                      {showTokenPinyin && tokenTarget && (
                        <span className="text-[11px] font-mono text-[#059669] dark:text-emerald-400 font-semibold">
                          {tokenTarget.displayText}
                        </span>
                      )}
                    </div>
                    {tokenTarget && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          audioService.playTarget(tokenTarget, audioSpeed);
                        }}
                        title={`Nghe phát âm từ "${tok.text}" (${tokenTarget.displayText}) mà không chọn thẻ`}
                        aria-label={`Nghe phát âm từ ${tok.text} (${tokenTarget.displayText})`}
                        className="ml-1 p-1.5 rounded-lg bg-stone-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/60 text-[#059669] dark:text-emerald-400 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Action Controls: Check, Undo, Reset */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCheckAnswer}
              disabled={selectedTokens.length === 0}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
            >
              Kiểm tra đáp án
            </button>

            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hoàn tác (Undo)</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={selectedTokens.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Xếp lại từ đầu</span>
            </button>
          </div>

          {/* Prev / Next Exercise */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                loadExerciseAtIndex(
                  currentIndex > 0
                    ? currentIndex - 1
                    : SENTENCE_EXERCISES.length - 1
                )
              }
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 rounded-lg hover:bg-stone-50"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Câu trước</span>
            </button>
            <button
              type="button"
              onClick={() =>
                loadExerciseAtIndex(
                  currentIndex < SENTENCE_EXERCISES.length - 1
                    ? currentIndex + 1
                    : 0
                )
              }
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 rounded-lg hover:bg-stone-50"
            >
              <span>Câu tiếp</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Feedback & Grammar Explanation Panel */}
        {checkedState !== 'idle' && (
          <div
            className={`rounded-xl border p-5 space-y-3 ${
              checkedState === 'correct'
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100'
                : 'border-red-200 dark:border-red-800 bg-red-50/70 dark:bg-red-950/50 text-red-950 dark:text-red-100'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {checkedState === 'correct' ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>Chính xác! (+15 XP cho lần hoàn thành đầu tiên)</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" />
                  <span>Trật tự từ chưa đúng với ngữ pháp tiếng Trung.</span>
                </>
              )}
            </div>

            <div className="space-y-1 text-xs sm:text-sm">
              <div className="font-semibold">
                Các đáp án hợp lệ được chấp nhận ({currentExercise.acceptedAnswers.length}):
              </div>
              <ul className="space-y-1.5">
                {currentExercise.acceptedAnswers.map((ans, idx) => (
                  <li
                    key={idx}
                    className="flex flex-wrap items-center gap-2 font-hanzi text-base font-bold"
                  >
                    <span>· {ans}</span>
                    {idx === 0 && currentExercise.pinyinContext && (
                      <InteractivePinyin
                        target={{
                          id: `sent-ans-${currentExercise.id}`,
                          displayText: currentExercise.pinyinContext,
                          pinyin: currentExercise.pinyinContext,
                          hanzi: ans,
                          meaningVi: currentExercise.promptVi,
                          audioType: 'sentence',
                        }}
                        speed={audioSpeed}
                        showIcon={showIcons}
                        compact={true}
                        className="text-sm font-sans"
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-xs sm:text-sm leading-relaxed pt-1 border-t border-current/10">
              <strong>Giải thích ngữ pháp:</strong>{' '}
              {currentExercise.explanationVi}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
