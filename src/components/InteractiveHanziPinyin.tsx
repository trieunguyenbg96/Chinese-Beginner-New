import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { audioService, AudioSystemStatus } from '../services/audioService';
import {
  AlignedSentenceResult,
  AlignedSpeechToken,
  AudioSpeed,
} from '../types/curriculum';
import {
  needsLeadingSpaceInPinyin,
  toPronunciationTarget,
} from '../utils/dialogueAlignment';

export interface InteractiveHanziPinyinProps {
  alignment: AlignedSentenceResult;
  fallbackHanzi: string;
  fallbackPinyin: string;
  showPinyin: boolean;
  showIcons?: boolean;
  speed?: AudioSpeed;
  hanziClassName?: string;
  pinyinClassName?: string;
  compact?: boolean;
  resetKey?: string;
  showWordInfoBar?: boolean;
}

interface TokenRenderCluster {
  key: string;
  tokens: { token: AlignedSpeechToken; index: number }[];
  leadingSpaceInPinyin: boolean;
}

const OPENING_PUNCT = new Set(['“', '‘', '(', '"']);

/**
 * Groups opening/closing punctuation with its adjacent word so punctuation never
 * orphans onto a new line during responsive wrapping, while keeping punctuation
 * tokens strictly non-interactive and separate from clickable word buttons.
 */
function buildRenderClusters(tokens: AlignedSpeechToken[]): TokenRenderCluster[] {
  const clusters: TokenRenderCluster[] = [];
  let i = 0;

  while (i < tokens.length) {
    const startIdx = i;
    const group: { token: AlignedSpeechToken; index: number }[] = [];

    // Attach leading opening punctuation (e.g. “) to the following word
    while (
      i < tokens.length &&
      tokens[i].type === 'punctuation' &&
      OPENING_PUNCT.has(tokens[i].hanzi)
    ) {
      group.push({ token: tokens[i], index: i });
      i += 1;
    }

    // Main token (usually a word, or standalone punctuation if none follows)
    if (i < tokens.length) {
      group.push({ token: tokens[i], index: i });
      i += 1;
    }

    // Attach trailing closing punctuation (e.g. ，。？！：；、”)
    while (
      i < tokens.length &&
      tokens[i].type === 'punctuation' &&
      !OPENING_PUNCT.has(tokens[i].hanzi)
    ) {
      group.push({ token: tokens[i], index: i });
      i += 1;
    }

    clusters.push({
      key: group.map((g) => g.token.id).join('_'),
      tokens: group,
      leadingSpaceInPinyin: needsLeadingSpaceInPinyin(tokens, startIdx),
    });
  }

  return clusters;
}

export const InteractiveHanziPinyin: React.FC<InteractiveHanziPinyinProps> = ({
  alignment,
  fallbackHanzi,
  fallbackPinyin,
  showPinyin,
  showIcons = true,
  speed,
  hanziClassName = 'text-[22px] sm:text-[26px] leading-snug',
  pinyinClassName = 'text-base sm:text-lg font-semibold',
  compact = false,
  resetKey,
  showWordInfoBar = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [hoveredTokenId, setHoveredTokenId] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(
    audioService.getStatus()
  );

  useEffect(() => {
    return audioService.subscribe((nextStatus) => {
      setAudioStatus(nextStatus);
    });
  }, []);

  const alignmentScopeKey =
    alignment.tokens[0]?.id ?? `${fallbackHanzi}|${fallbackPinyin}`;

  // Reset stale selection/hover when conversation or alignment scope changes
  useEffect(() => {
    setSelectedTokenId(null);
    setHoveredTokenId(null);
  }, [resetKey, alignmentScopeKey]);

  // Clear selection when clicking/tapping outside the interactive sentence container
  useEffect(() => {
    if (!selectedTokenId) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setSelectedTokenId(null);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown, {
      passive: true,
    });
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
    };
  }, [selectedTokenId]);

  const clusters = useMemo(
    () => (alignment.aligned ? buildRenderClusters(alignment.tokens) : []),
    [alignment]
  );

  const selectedToken = useMemo(() => {
    if (!selectedTokenId || !alignment.aligned) return null;
    return (
      alignment.tokens.find(
        (tok) => tok.id === selectedTokenId && tok.type === 'word'
      ) || null
    );
  }, [alignment, selectedTokenId]);

  const handleActivateToken = (token: AlignedSpeechToken) => {
    if (token.type !== 'word') return;
    setSelectedTokenId(token.id);
    const target = toPronunciationTarget(token);
    audioService.playTarget(target, speed);
  };

  const handlePointerEnterMouseOnly = (
    e: React.PointerEvent,
    tokenId: string
  ) => {
    if (e.pointerType === 'mouse') {
      setHoveredTokenId(tokenId);
    }
  };

  const handlePointerLeaveMouseOnly = (
    e: React.PointerEvent,
    tokenId: string
  ) => {
    if (e.pointerType === 'mouse') {
      setHoveredTokenId((prev) => (prev === tokenId ? null : prev));
    }
  };

  // Safe fallback if sentence could not be reliably aligned
  if (!alignment.aligned || alignment.tokens.length === 0) {
    return (
      <div className="space-y-1.5">
        <div
          className={`font-hanzi font-bold text-stone-900 dark:text-slate-100 ${hanziClassName}`}
        >
          {fallbackHanzi}
        </div>
        {showPinyin && (
          <div
            className={`text-[#059669] dark:text-emerald-400 ${pinyinClassName}`}
          >
            {fallbackPinyin}
          </div>
        )}
      </div>
    );
  }

  const canPlayMandarin = audioStatus.canPlayMandarin;
  const isSelectedPlaying = Boolean(
    selectedToken &&
      audioStatus.isSpeaking &&
      audioStatus.activeTargetId === selectedToken.id
  );

  return (
    <div ref={containerRef} className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {/* Row 1: Interactive Chinese Hanzi */}
      <div
        className={`font-hanzi font-bold text-stone-900 dark:text-slate-100 leading-relaxed ${hanziClassName}`}
        aria-label="Câu tiếng Trung tương tác"
      >
        {clusters.map((cluster) => (
          <span key={`hz-${cluster.key}`} className="inline whitespace-nowrap">
            {cluster.tokens.map(({ token }) => {
              if (token.type === 'punctuation') {
                return (
                  <span
                    key={`hz-${token.id}`}
                    className="select-text text-stone-700 dark:text-slate-300"
                  >
                    {token.hanzi}
                  </span>
                );
              }

              const isPlaying =
                audioStatus.isSpeaking &&
                audioStatus.activeTargetId === token.id;
              const isSelected = selectedTokenId === token.id;
              const isHovered = !isSelected && hoveredTokenId === token.id;

              const tokenStateClasses = isPlaying
                ? 'bg-[#059669]/20 dark:bg-emerald-500/30 text-[#047857] dark:text-emerald-200 ring-1 ring-inset ring-[#059669] dark:ring-emerald-400 underline decoration-[#059669] dark:decoration-emerald-300 decoration-2 underline-offset-4'
                : isSelected
                ? 'bg-[#059669]/15 dark:bg-emerald-500/20 text-[#047857] dark:text-emerald-200 ring-1 ring-inset ring-[#059669]/60 dark:ring-emerald-400/60 underline decoration-[#059669] dark:decoration-emerald-400 decoration-2 underline-offset-4'
                : isHovered
                ? 'bg-[#059669]/10 dark:bg-emerald-500/15 text-[#047857] dark:text-emerald-300'
                : 'text-stone-900 dark:text-slate-100';

              return (
                <button
                  key={`hz-${token.id}`}
                  type="button"
                  onClick={() => handleActivateToken(token)}
                  onPointerEnter={(e) => handlePointerEnterMouseOnly(e, token.id)}
                  onPointerLeave={(e) => handlePointerLeaveMouseOnly(e, token.id)}
                  aria-pressed={isSelected}
                  aria-label={`Chữ Hán ${token.hanzi} (${token.pinyin})${
                    token.meaningVi ? ` — ${token.meaningVi}` : ''
                  }. Bấm để tô sáng đối chiếu và nghe phát âm.`}
                  className={`inline align-baseline rounded-md px-0.5 py-0.5 cursor-pointer touch-manipulation transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${tokenStateClasses}`}
                >
                  {token.hanzi}
                </button>
              );
            })}
          </span>
        ))}
      </div>

      {/* Row 2: Interactive Synchronized Hanyu Pinyin */}
      {showPinyin && (
        <div
          className={`leading-relaxed ${pinyinClassName}`}
          aria-label="Phiên âm Pinyin tương tác"
        >
          {clusters.map((cluster) => (
            <React.Fragment key={`py-${cluster.key}`}>
              {cluster.leadingSpaceInPinyin ? ' ' : ''}
              <span className="inline whitespace-nowrap">
                {cluster.tokens.map(({ token }) => {
                  if (token.type === 'punctuation') {
                    return (
                      <span
                        key={`py-${token.id}`}
                        className="select-text text-stone-500 dark:text-slate-400 font-normal"
                      >
                        {token.displayPinyin || token.pinyin}
                      </span>
                    );
                  }

                  const isPlaying =
                    audioStatus.isSpeaking &&
                    audioStatus.activeTargetId === token.id;
                  const isSelected = selectedTokenId === token.id;
                  const isHovered = !isSelected && hoveredTokenId === token.id;

                  const tokenStateClasses = isPlaying
                    ? 'bg-[#059669] text-white ring-1 ring-inset ring-[#047857] underline decoration-white/90 decoration-2 underline-offset-4'
                    : isSelected
                    ? 'bg-[#059669]/15 dark:bg-emerald-500/25 text-[#047857] dark:text-emerald-200 ring-1 ring-inset ring-[#059669]/70 dark:ring-emerald-400/70 underline decoration-[#059669] dark:decoration-emerald-400 decoration-2 underline-offset-4'
                    : isHovered
                    ? 'bg-[#059669]/10 dark:bg-emerald-500/15 text-[#047857] dark:text-emerald-300'
                    : canPlayMandarin
                    ? 'text-[#059669] dark:text-emerald-400'
                    : 'text-stone-700 dark:text-slate-300';

                  return (
                    <button
                      key={`py-${token.id}`}
                      type="button"
                      onClick={() => handleActivateToken(token)}
                      onPointerEnter={(e) =>
                        handlePointerEnterMouseOnly(e, token.id)
                      }
                      onPointerLeave={(e) =>
                        handlePointerLeaveMouseOnly(e, token.id)
                      }
                      aria-pressed={isSelected}
                      aria-label={`Pinyin ${token.displayPinyin || token.pinyin} — chữ Hán ${token.hanzi}${
                        token.meaningVi ? `, nghĩa: ${token.meaningVi}` : ''
                      }. Bấm để tô sáng đối chiếu và nghe phát âm.`}
                      className={`inline-flex items-center gap-0.5 align-baseline rounded-md px-1 py-0.5 cursor-pointer touch-manipulation transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 ${tokenStateClasses}`}
                    >
                      <span>{token.displayPinyin || token.pinyin}</span>
                      {showIcons &&
                        (canPlayMandarin ? (
                          <Volume2
                            className={`shrink-0 ${
                              compact ? 'w-3 h-3' : 'w-3.5 h-3.5'
                            } ${
                              isPlaying
                                ? 'animate-pulse text-white opacity-100'
                                : isSelected
                                ? 'opacity-100'
                                : 'opacity-65'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <VolumeX
                            className={`shrink-0 opacity-60 ${
                              compact ? 'w-3 h-3' : 'w-3.5 h-3.5'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                    </button>
                  );
                })}
              </span>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Optional Compact Contextual Word Info Bar (non-obstructive inline strip) */}
      {showWordInfoBar &&
        selectedToken &&
        (selectedToken.meaningVi || selectedToken.spokenPinyin) && (
          <div
            role="status"
            aria-live="polite"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/80 dark:bg-emerald-950/40 ${
              compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-stone-800 dark:text-slate-100">
              <span className="font-hanzi font-bold text-base sm:text-lg text-[#047857] dark:text-emerald-300 leading-none">
                {selectedToken.hanzi}
              </span>
              <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                {selectedToken.pinyin}
              </span>
              {selectedToken.spokenPinyin &&
                selectedToken.spokenPinyin !== selectedToken.pinyin && (
                  <span className="text-[11px] sm:text-xs font-medium text-red-700 dark:text-[#F87171]">
                    (biến điệu: {selectedToken.spokenPinyin})
                  </span>
                )}
              {selectedToken.meaningVi && (
                <span className="text-stone-700 dark:text-slate-300">
                  — {selectedToken.meaningVi}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleActivateToken(selectedToken)}
                disabled={!canPlayMandarin}
                aria-label={`Nghe lại từ ${selectedToken.hanzi}`}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                  canPlayMandarin
                    ? isSelectedPlaying
                      ? 'bg-[#059669] text-white'
                      : 'bg-white dark:bg-slate-900 text-[#059669] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer'
                    : 'bg-stone-100 dark:bg-slate-800 text-stone-400 dark:text-slate-500 cursor-not-allowed'
                }`}
              >
                {canPlayMandarin ? (
                  <Volume2
                    className={`w-3.5 h-3.5 ${
                      isSelectedPlaying ? 'animate-pulse' : ''
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{canPlayMandarin ? 'Nghe lại' : 'Chưa có giọng đọc'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTokenId(null)}
                aria-label="Đóng thông tin từ đang chọn"
                className="p-1 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-emerald-100/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-emerald-900/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
    </div>
  );
};
