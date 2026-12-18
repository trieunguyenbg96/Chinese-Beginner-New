import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Square,
  Eye,
  EyeOff,
  CheckCircle2,
  HelpCircle,
  MessageCircle,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Gauge,
} from 'lucide-react';
import { DIALOGUES } from '../data/exercisesAndDialoguesData';
import { HSK1_VOCABULARY } from '../data/vocabData';
import { audioService, AudioSystemStatus } from '../services/audioService';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import { InteractiveHanziPinyin } from './InteractiveHanziPinyin';
import { getVocabPronunciationTarget } from '../utils/pinyinTargetMapper';
import {
  getAlignedDialogueTurn,
  getAlignedRolePlayPrompt,
} from '../utils/dialogueAlignment';
import { AudioSpeed, UserProgress } from '../types/curriculum';

interface ConversationsViewProps {
  progress: UserProgress;
  onAwardActivityXp: (activityId: string, xp: number) => void;
  onOpenAudioDiagnostics?: () => void;
}

export const ConversationsView: React.FC<ConversationsViewProps> = ({
  progress,
  onAwardActivityXp,
  onOpenAudioDiagnostics,
}) => {
  const [selectedDialogueId, setSelectedDialogueId] = useState(DIALOGUES[0].id);
  const [showPinyin, setShowPinyin] = useState(
    progress.preferences.showPinyinDefault
  );
  const [showTranslation, setShowTranslation] = useState(
    progress.preferences.showTranslationDefault
  );
  const [activeSequentialTurnIdx, setActiveSequentialTurnIdx] = useState<
    number | null
  >(null);
  const [activeSequentialSpeed, setActiveSequentialSpeed] =
    useState<AudioSpeed>('normal');
  const isSequenceActiveRef = useRef(false);
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(
    audioService.getStatus()
  );
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(
    {}
  );
  const [revealedRolePlays, setRevealedRolePlays] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    return audioService.subscribe((st) => {
      setAudioStatus(st);
      if (!st.isSpeaking && !isSequenceActiveRef.current) {
        setActiveSequentialTurnIdx(null);
      }
    });
  }, []);

  const currentIdx = Math.max(
    0,
    DIALOGUES.findIndex((d) => d.id === selectedDialogueId)
  );
  const currentDialogue = DIALOGUES[currentIdx] || DIALOGUES[0];

  useEffect(() => {
    audioService.preloadTargets(
      currentDialogue.turns.map((turn) => ({
        id: `dlg-${currentDialogue.id}-${turn.id}`,
        hanzi: turn.hanzi,
      }))
    );
  }, [currentDialogue]);

  const referencedVocab = currentDialogue.vocabIds
    ? HSK1_VOCABULARY.filter((v) => currentDialogue.vocabIds!.includes(v.id))
    : [];

  const alignedTurnsById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getAlignedDialogueTurn>>();
    for (const turn of currentDialogue.turns) {
      map.set(turn.id, getAlignedDialogueTurn(turn));
    }
    return map;
  }, [currentDialogue]);

  const alignedRolePlaysById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getAlignedRolePlayPrompt>>();
    for (const rp of currentDialogue.rolePlayPrompts) {
      map.set(rp.id, getAlignedRolePlayPrompt(rp));
    }
    return map;
  }, [currentDialogue]);

  const handleSelectDialogue = (id: string) => {
    isSequenceActiveRef.current = false;
    audioService.stop();
    setActiveSequentialTurnIdx(null);
    setSelectedDialogueId(id);
  };

  const handlePlayAllSequential = (speed: AudioSpeed) => {
    if (activeSequentialTurnIdx !== null && activeSequentialSpeed === speed) {
      isSequenceActiveRef.current = false;
      audioService.stop();
      setActiveSequentialTurnIdx(null);
      return;
    }
    const texts = currentDialogue.turns.map((t) => t.hanzi);
    isSequenceActiveRef.current = true;
    setActiveSequentialSpeed(speed);
    audioService.speakSequence(texts, speed, (idx) => {
      if (idx === null) {
        isSequenceActiveRef.current = false;
      }
      setActiveSequentialTurnIdx(idx);
    });
  };

  const hanziSizeClass =
    progress.preferences.hanziSize === 'large'
      ? 'text-[26px] sm:text-[30px] leading-snug'
      : 'text-[22px] sm:text-[26px] leading-snug';

  return (
    <div className="space-y-8">
      {/* Header & Dialogue Selector (20 Scenarios) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
              Hội thoại giao tiếp thực tế ({DIALOGUES.length} tình huống)
            </h1>
            <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
              Nghe từng câu hoặc phát tuần tự cả đoạn hội thoại ở tốc độ thường / chậm, bật tắt Pinyin và dịch nghĩa để luyện phản xạ nghe hiểu HSK 1.
            </p>
          </div>
        </div>

        {/* Clean Scenario Selector Bar */}
        <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-4 flex flex-col sm:flex-row sm:items-center gap-3 shadow-2xs">
          <div className="flex-1">
            <label htmlFor="dialogue-select" className="sr-only">
              Chọn tình huống hội thoại HSK 1
            </label>
            <select
              id="dialogue-select"
              value={currentDialogue.id}
              onChange={(e) => handleSelectDialogue(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm font-medium rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900 text-stone-900 dark:text-slate-100 focus:outline-none focus:border-[#059669]"
            >
              {DIALOGUES.map((dlg, idx) => (
                <option key={dlg.id} value={dlg.id}>
                  {idx + 1}/{DIALOGUES.length} · {dlg.titleVi}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleSelectDialogue(
                  DIALOGUES[currentIdx > 0 ? currentIdx - 1 : DIALOGUES.length - 1].id
                )
              }
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Bài trước</span>
            </button>
            <span className="text-xs font-semibold text-stone-500 dark:text-slate-400 tabular-nums px-1">
              {currentIdx + 1} / {DIALOGUES.length}
            </span>
            <button
              type="button"
              onClick={() =>
                handleSelectDialogue(
                  DIALOGUES[currentIdx < DIALOGUES.length - 1 ? currentIdx + 1 : 0].id
                )
              }
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
            >
              <span>Bài tiếp</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Dialogue Stage */}
      <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 sm:p-8 space-y-6 shadow-2xs">
        {/* Top Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-stone-100 dark:border-slate-800">
          <div className="space-y-1">
            <h2 className="text-[20px] sm:text-[24px] font-bold text-stone-900 dark:text-slate-100">
              {currentDialogue.titleVi}
            </h2>
            <p className="text-sm sm:text-[15px] text-stone-600 dark:text-slate-300">
              Bối cảnh: {currentDialogue.situationVi}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Sequential Play Buttons (Normal + Slow) */}
            {audioStatus.canPlayMandarin ? (
              <>
                <button
                  type="button"
                  onClick={() => handlePlayAllSequential('normal')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap"
                >
                  {activeSequentialTurnIdx !== null && activeSequentialSpeed === 'normal' ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Dừng phát</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Nghe cả bài (1.0x)</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handlePlayAllSequential('slow')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl transition-colors whitespace-nowrap"
                >
                  {activeSequentialTurnIdx !== null && activeSequentialSpeed === 'slow' ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Dừng (chậm)</span>
                    </>
                  ) : (
                    <>
                      <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Nghe chậm (0.75x)</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenAudioDiagnostics}
                title="Âm thanh chưa sẵn sàng trên thiết bị này — bấm để mở Kiểm tra hệ thống phát âm"
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-stone-700 dark:text-slate-300 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl border border-stone-200 dark:border-slate-700 transition-colors"
              >
                <VolumeX className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>Kiểm tra phát âm để nghe tuần tự</span>
              </button>
            )}

            {/* Toggle Pinyin */}
            <button
              type="button"
              onClick={() => setShowPinyin(!showPinyin)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-stone-700 dark:text-slate-300 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              {showPinyin ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{showPinyin ? 'Ẩn Pinyin' : 'Hiện Pinyin'}</span>
            </button>

            {/* Toggle Vietnamese Translation */}
            <button
              type="button"
              onClick={() => setShowTranslation(!showTranslation)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-stone-700 dark:text-slate-300 bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              {showTranslation ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{showTranslation ? 'Ẩn dịch nghĩa' : 'Hiện dịch nghĩa'}</span>
            </button>
          </div>
        </div>

        {/* Speaker Turns */}
        <div className="space-y-4">
          {currentDialogue.turns.map((turn, idx) => {
            const isHighlighted = activeSequentialTurnIdx === idx;
            const turnAlignment =
              alignedTurnsById.get(turn.id) || getAlignedDialogueTurn(turn);
            const showIcons =
              progress.preferences.showPronunciationIcons !== false;
            return (
              <div
                key={turn.id}
                className={`rounded-2xl border p-5 transition-colors ${
                  isHighlighted
                    ? 'border-[#059669] bg-emerald-50/70 dark:bg-emerald-950/40'
                    : turn.speakerRole === 'A'
                    ? 'border-stone-200 dark:border-slate-800 bg-[#F8F7F2]/80 dark:bg-slate-900/60'
                    : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2 max-w-3xl flex-1 min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-stone-500 dark:text-slate-400">
                      Lượt {idx + 1} · {turn.speakerVi}
                    </div>

                    <InteractiveHanziPinyin
                      alignment={turnAlignment}
                      fallbackHanzi={turn.hanzi}
                      fallbackPinyin={turn.pinyin}
                      showPinyin={showPinyin}
                      showIcons={showIcons}
                      speed={progress.preferences.audioSpeed}
                      hanziClassName={hanziSizeClass}
                      pinyinClassName="text-base sm:text-lg font-semibold"
                      resetKey={currentDialogue.id}
                      showWordInfoBar={true}
                    />

                    <div className="text-[11px] text-stone-500 dark:text-slate-400">
                      {showPinyin
                        ? 'Gợi ý: Bấm vào chữ Hán hoặc từ Pinyin tương ứng để tô sáng đối chiếu, xem nghĩa và nghe phát âm riêng từng từ.'
                        : 'Gợi ý: Bấm vào từng cụm chữ Hán ở trên để xem đối chiếu Pinyin, nghĩa tiếng Việt và nghe phát âm riêng từng từ.'}
                    </div>

                    {showPinyin &&
                      turn.contextualPinyin &&
                      turn.contextualPinyin !== turn.pinyin && (
                        <div className="text-xs sm:text-sm text-red-700 dark:text-[#F87171]">
                          Pinyin từ điển: {turn.pinyin} → Phát âm biến điệu thực tế:{' '}
                          {turn.contextualPinyin}
                        </div>
                      )}
                    {showTranslation && (
                      <div className="text-[15px] sm:text-base text-stone-700 dark:text-slate-300">
                        {turn.meaningVi}
                      </div>
                    )}
                    {turn.grammarNoteVi && (
                      <div className="text-xs text-stone-500 dark:text-slate-400 pt-1">
                        Điểm ngữ pháp / phát âm: {turn.grammarNoteVi}
                      </div>
                    )}
                  </div>

                  <AudioTriggerButton
                    text={turn.hanzi}
                    defaultSpeed={progress.preferences.audioSpeed}
                    labelVi="Nghe cả câu"
                    size="sm"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Vocabulary & Supplementary Terms Reference */}
        {(referencedVocab.length > 0 ||
          (currentDialogue.supplementaryTerms &&
            currentDialogue.supplementaryTerms.length > 0)) && (
          <div className="pt-5 border-t border-stone-100 dark:border-slate-800 space-y-4">
            {referencedVocab.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                  Từ vựng HSK 1 xuất hiện trong hội thoại ({referencedVocab.length} từ):
                </h3>
                <div className="flex flex-wrap gap-2">
                  {referencedVocab.map((v) => (
                    <div
                      key={v.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-900/60 text-xs"
                    >
                      <span className="font-hanzi font-bold text-stone-900 dark:text-slate-100">
                        {v.hanzi}
                      </span>
                      <InteractivePinyin
                        target={getVocabPronunciationTarget(v)}
                        speed={progress.preferences.audioSpeed}
                        showIcon={progress.preferences.showPronunciationIcons !== false}
                        compact={true}
                        className="text-xs font-semibold"
                      />
                      <span className="text-stone-600 dark:text-slate-400">
                        — {v.meaningVi}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentDialogue.supplementaryTerms &&
              currentDialogue.supplementaryTerms.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    Từ giao tiếp bổ trợ (ngoài danh sách 150 từ chính thức HSK 1):
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {currentDialogue.supplementaryTerms.map((term, tIdx) => (
                      <span
                        key={tIdx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/60 dark:bg-amber-950/30 text-xs text-amber-950 dark:text-amber-200"
                      >
                        <strong className="font-hanzi">{term.hanzi}</strong>
                        <span className="font-mono">{term.pinyin}</span>
                        <span>— {term.meaningVi}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}
      </section>

      {/* Comprehension Questions & Role-Play Prompts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Comprehension Check (7 cols) */}
        <section className="lg:col-span-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
            Câu hỏi Đọc & Nghe hiểu ({currentDialogue.questions.length} câu)
          </h3>

          <div className="space-y-5">
            {currentDialogue.questions.map((q, qIdx) => {
              const selectedOptIdx = selectedAnswers[q.id];
              const isAnswered = typeof selectedOptIdx === 'number';
              const isCorrect = selectedOptIdx === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-lg border border-stone-200 dark:border-slate-800 p-4 space-y-3"
                >
                  <div className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                    Câu {qIdx + 1}: {q.questionVi}
                  </div>

                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => {
                          setSelectedAnswers({
                            ...selectedAnswers,
                            [q.id]: oIdx,
                          });
                          if (oIdx === q.correctIndex) {
                            onAwardActivityXp(
                              `dialogue_question:${q.id}`,
                              10
                            );
                          }
                        }}
                        className={`w-full text-left px-3.5 py-2.5 text-xs sm:text-sm rounded-lg border transition-colors ${
                          selectedOptIdx === oIdx
                            ? oIdx === q.correctIndex
                              ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-200 font-semibold'
                              : 'border-red-700 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-200 font-semibold'
                            : 'border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50 text-stone-700 dark:text-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {isAnswered && (
                    <div
                      className={`p-3 rounded-lg text-xs flex items-start gap-2 ${
                        isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-semibold">
                          {isCorrect ? 'Chính xác! (+10 XP) ' : 'Chưa đúng. '}
                        </span>
                        {q.explanationVi}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Role-Play Prompts (5 cols) */}
        <section className="lg:col-span-5 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageCircle
              className="w-5 h-5 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <h3 className="text-lg font-semibold text-stone-900 dark:text-slate-100">
              Thực hành Phản xạ Đóng vai (Role-Play)
            </h3>
          </div>
          <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
            Hãy tự nói to câu tiếng Trung theo tình huống gợi ý trước khi bấm mở xem đáp án mẫu và nghe đối chiếu.
          </p>

          <div className="space-y-4">
            {currentDialogue.rolePlayPrompts.map((rp) => {
              const isRevealed = Boolean(revealedRolePlays[rp.id]);
              const rpAlignment =
                alignedRolePlaysById.get(rp.id) || getAlignedRolePlayPrompt(rp);
              return (
                <div
                  key={rp.id}
                  className="rounded-lg border border-stone-200 dark:border-slate-800 bg-stone-50/60 dark:bg-slate-800/40 p-4 space-y-3"
                >
                  <div className="text-xs text-stone-500 dark:text-slate-400">
                    {rp.scenarioVi}
                  </div>
                  <div className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                    {rp.targetVi}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRevealedRolePlays({
                        ...revealedRolePlays,
                        [rp.id]: !isRevealed,
                      });
                      if (!isRevealed) {
                        onAwardActivityXp(`roleplay:${rp.id}`, 5);
                      }
                    }}
                    className="px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 rounded-lg transition-colors"
                  >
                    {isRevealed
                      ? 'Ẩn câu mẫu'
                      : 'Hiện câu mẫu & Nghe đối chiếu (+5 XP)'}
                  </button>

                  {isRevealed && (
                    <div className="pt-3 border-t border-stone-200 dark:border-slate-700 flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <InteractiveHanziPinyin
                          alignment={rpAlignment}
                          fallbackHanzi={rp.suggestedHanzi}
                          fallbackPinyin={rp.suggestedPinyin}
                          showPinyin={true}
                          showIcons={
                            progress.preferences.showPronunciationIcons !==
                            false
                          }
                          speed={progress.preferences.audioSpeed}
                          hanziClassName="text-xl leading-snug"
                          pinyinClassName="text-xs sm:text-sm font-semibold"
                          compact={true}
                          resetKey={currentDialogue.id}
                          showWordInfoBar={true}
                        />
                      </div>
                      <AudioTriggerButton
                        text={rp.suggestedHanzi}
                        defaultSpeed={progress.preferences.audioSpeed}
                        size="sm"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
