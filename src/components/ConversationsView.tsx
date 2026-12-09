import React, { useEffect, useState } from 'react';
import {
  Play,
  Square,
  Eye,
  EyeOff,
  CheckCircle2,
  HelpCircle,
  MessageCircle,
  VolumeX,
} from 'lucide-react';
import { DIALOGUES } from '../data/exercisesAndDialoguesData';
import { audioService, AudioSystemStatus } from '../services/audioService';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import {
  getDialogueTurnSegments,
  getRolePlayPromptSegments,
} from '../utils/pinyinTargetMapper';
import { UserProgress } from '../types/curriculum';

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
      if (!st.isSpeaking) {
        setActiveSequentialTurnIdx(null);
      }
    });
  }, []);

  const currentDialogue =
    DIALOGUES.find((d) => d.id === selectedDialogueId) || DIALOGUES[0];

  const handlePlayAllSequential = () => {
    if (activeSequentialTurnIdx !== null) {
      audioService.stop();
      setActiveSequentialTurnIdx(null);
      return;
    }
    const texts = currentDialogue.turns.map((t) => t.hanzi);
    audioService.speakSequence(
      texts,
      progress.preferences.audioSpeed,
      (idx) => {
        setActiveSequentialTurnIdx(idx);
      }
    );
  };

  const hanziSizeClass =
    progress.preferences.hanziSize === 'large'
      ? 'text-[26px] sm:text-[30px] leading-snug'
      : 'text-[22px] sm:text-[26px] leading-snug';

  return (
    <div className="space-y-8">
      {/* Header & Dialogue Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
            Hội thoại giao tiếp thực tế
          </h1>
          <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300">
            Nghe từng câu hoặc phát tuần tự toàn bộ cuộc trò chuyện, bật/tắt Pinyin & dịch nghĩa để luyện phản xạ nghe hiểu.
          </p>
        </div>

        {/* Dialogue selector tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-stone-200/70 dark:bg-slate-800 rounded-xl shrink-0">
          {DIALOGUES.map((dlg, idx) => (
            <button
              key={dlg.id}
              type="button"
              onClick={() => {
                audioService.stop();
                setActiveSequentialTurnIdx(null);
                setSelectedDialogueId(dlg.id);
              }}
              className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                currentDialogue.id === dlg.id
                  ? 'bg-white dark:bg-[#131F2E] text-[#059669] dark:text-emerald-400 shadow-xs'
                  : 'text-stone-700 dark:text-slate-300 hover:text-stone-900'
              }`}
            >
              Tình huống {idx + 1}
            </button>
          ))}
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
            {/* Sequential Play Button */}
            {audioStatus.canPlayMandarin ? (
              <button
                type="button"
                onClick={handlePlayAllSequential}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap"
              >
                {activeSequentialTurnIdx !== null ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Dừng phát hội thoại</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Nghe tuần tự cả bài</span>
                  </>
                )}
              </button>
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
            const turnSegments = getDialogueTurnSegments(turn);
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
                  <div className="space-y-2 max-w-3xl">
                    <div className="text-xs sm:text-sm font-semibold text-stone-500 dark:text-slate-400">
                      Lượt {idx + 1} · {turn.speakerVi}
                    </div>
                    <div
                      className={`font-hanzi font-bold text-stone-900 dark:text-slate-100 ${hanziSizeClass}`}
                    >
                      {turn.hanzi}
                    </div>
                    {showPinyin && (
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1 text-base sm:text-lg font-semibold">
                          {turnSegments.map((seg) => (
                            <InteractivePinyin
                              key={seg.id}
                              target={seg}
                              speed={progress.preferences.audioSpeed}
                              showIcon={showIcons}
                              compact={true}
                              className="text-base sm:text-lg font-semibold"
                            />
                          ))}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-slate-400">
                          Gợi ý: Bấm vào từng từ Pinyin màu xanh ngọc ở trên để nghe phát âm và xem nghĩa của riêng từ đó.
                        </div>
                        {turn.contextualPinyin &&
                          turn.contextualPinyin !== turn.pinyin && (
                            <div className="text-xs sm:text-sm text-red-700 dark:text-[#F87171]">
                              Pinyin từ điển: {turn.pinyin} → Phát âm biến điệu thực tế:{' '}
                              {turn.contextualPinyin}
                            </div>
                          )}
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
              const rpSegments = getRolePlayPromptSegments(rp);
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
                      <div className="space-y-1">
                        <div className="font-hanzi text-xl font-bold text-stone-900 dark:text-slate-100">
                          {rp.suggestedHanzi}
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          {rpSegments.map((seg) => (
                            <InteractivePinyin
                              key={seg.id}
                              target={seg}
                              speed={progress.preferences.audioSpeed}
                              showIcon={
                                progress.preferences.showPronunciationIcons !==
                                false
                              }
                              compact={true}
                              className="text-xs font-semibold"
                            />
                          ))}
                        </div>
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
