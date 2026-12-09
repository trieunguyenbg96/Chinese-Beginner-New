import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { PronunciationTarget } from '../types/curriculum';
import { audioService, AudioSystemStatus } from '../services/audioService';

export interface InteractivePinyinProps {
  target: PronunciationTarget;
  speed?: 'normal' | 'slow';
  showIcon?: boolean;
  compact?: boolean;
  showFallbackBadge?: boolean;
  showHanzi?: boolean;
  disabled?: boolean;
  stopPropagation?: boolean;
  className?: string;
}

export const InteractivePinyin: React.FC<InteractivePinyinProps> = ({
  target,
  speed,
  showIcon = true,
  compact = false,
  showFallbackBadge = false,
  showHanzi = false,
  disabled = false,
  stopPropagation = true,
  className = '',
}) => {
  const [audioStatus, setAudioStatus] = useState<AudioSystemStatus>(() =>
    audioService.getStatus()
  );

  useEffect(() => {
    return audioService.subscribe(setAudioStatus);
  }, []);

  const isActive =
    audioStatus.isSpeaking && audioStatus.activeTargetId === target.id;
  const isTargetMissingAudio =
    Boolean(target.unavailableReasonVi) &&
    !target.audioAsset &&
    !target.hanzi;
  const isDeviceAudioUnavailable =
    !target.audioAsset && !audioStatus.canPlayMandarin;
  const isUnavailable = isTargetMissingAudio || isDeviceAudioUnavailable;

  const effectiveSpeed = speed || audioStatus.defaultSpeed || 'normal';

  const getTooltipVi = (): string => {
    if (isTargetMissingAudio) {
      return (
        target.unavailableReasonVi || 'Chưa có âm thanh riêng cho âm này.'
      );
    }
    if (isDeviceAudioUnavailable) {
      return 'Âm thanh chưa sẵn sàng trên thiết bị này — vào Cài đặt → Kiểm tra hệ thống phát âm để bật hoặc khắc phục.';
    }
    if (target.audioAsset) {
      return `Phát âm chuẩn đã thu âm: ${target.displayText}${
        target.hanzi ? ` (${target.hanzi})` : ''
      }`;
    }
    if (target.isSampleFallback) {
      return (
        target.fallbackLabelVi ||
        `Nghe âm tiết minh họa: ${target.hanzi} (${
          target.spokenPinyin || target.pinyin
        })`
      );
    }
    const hanziLabel = target.hanzi ? ` (${target.hanzi})` : '';
    const meaningLabel = target.meaningVi ? ` — ${target.meaningVi}` : '';
    return `Bấm để nghe phát âm: ${target.displayText}${hanziLabel}${meaningLabel}`;
  };

  const handleActivate = (e: React.SyntheticEvent) => {
    if (stopPropagation) {
      e.stopPropagation();
    }
    if (disabled) return;
    audioService.playTarget(target, effectiveSpeed);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleActivate(e);
    }
  };

  return (
    <span
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={getTooltipVi()}
      aria-pressed={isActive}
      aria-disabled={disabled}
      title={getTooltipVi()}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      className={`group/pinyin inline-flex items-center gap-1 rounded-md transition-all select-none touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
        compact ? 'px-1 py-0.5 text-inherit' : 'px-1.5 py-0.5'
      } ${
        disabled
          ? 'cursor-not-allowed opacity-60'
          : isTargetMissingAudio
          ? 'cursor-help text-stone-500 dark:text-slate-400 decoration-dotted underline underline-offset-4'
          : isDeviceAudioUnavailable
          ? 'cursor-pointer text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800/70 decoration-dotted underline underline-offset-4'
          : isActive
          ? 'cursor-pointer bg-[#059669]/15 dark:bg-emerald-500/25 text-[#047857] dark:text-emerald-300 ring-1 ring-[#059669]/40 font-semibold'
          : 'cursor-pointer text-[#059669] dark:text-emerald-400 hover:bg-[#059669]/10 dark:hover:bg-emerald-500/15 hover:underline underline-offset-4 decoration-[#059669]/50'
      } ${className}`}
    >
      {showHanzi && target.hanzi && (
        <span className="font-semibold text-stone-900 dark:text-slate-100 mr-0.5">
          {target.hanzi}
        </span>
      )}
      <span className="font-mono tracking-tight">{target.displayText}</span>
      {showIcon && (
        <span
          className={`inline-flex items-center justify-center transition-opacity ${
            isActive
              ? 'opacity-100 text-[#059669] dark:text-emerald-300 animate-pulse'
              : compact
              ? 'opacity-65 group-hover/pinyin:opacity-100'
              : 'opacity-80 group-hover/pinyin:opacity-100'
          }`}
          aria-hidden="true"
        >
          {isUnavailable ? (
            <VolumeX className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          ) : (
            <Volume2 className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          )}
        </span>
      )}
      {showFallbackBadge && target.isSampleFallback && (
        <span className="ml-0.5 text-[10px] font-sans font-medium px-1.5 py-0.2 rounded bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
          {target.fallbackLabelVi || `Mẫu: ${target.hanzi}`}
        </span>
      )}
    </span>
  );
};
