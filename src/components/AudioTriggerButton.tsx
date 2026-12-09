import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Square, Snail } from 'lucide-react';
import { audioService, AudioSystemStatus } from '../services/audioService';

interface AudioTriggerButtonProps {
  text: string;
  defaultSpeed?: 'normal' | 'slow';
  showSlowOption?: boolean;
  labelVi?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const AudioTriggerButton: React.FC<AudioTriggerButtonProps> = ({
  text,
  defaultSpeed = 'normal',
  showSlowOption = true,
  labelVi,
  size = 'md',
  className = '',
}) => {
  const [status, setStatus] = useState<AudioSystemStatus>(
    audioService.getStatus()
  );
  const [activeThisButton, setActiveThisButton] = useState(false);

  useEffect(() => {
    return audioService.subscribe((newStatus) => {
      setStatus(newStatus);
      if (!newStatus.isSpeaking) {
        setActiveThisButton(false);
      }
    });
  }, []);

  const isUnavailable = !status.canPlayMandarin;

  const handlePlay = (e: React.MouseEvent, speed: 'normal' | 'slow') => {
    e.stopPropagation();
    if (activeThisButton && status.isSpeaking) {
      audioService.stop();
      setActiveThisButton(false);
      return;
    }
    setActiveThisButton(true);
    const ok = audioService.speak(text, speed, () => {
      setActiveThisButton(false);
    });
    if (!ok) {
      setActiveThisButton(false);
    }
  };

  const btnPadding =
    size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs';

  const mainTitle = isUnavailable
    ? 'Chưa sẵn sàng phát âm tiếng Trung trên thiết bị này — vào Cài đặt → Kiểm tra hệ thống phát âm để bật hoặc khắc phục.'
    : `Nghe phát âm tiếng Trung: ${text}`;

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={(e) => handlePlay(e, defaultSpeed)}
        title={mainTitle}
        aria-label={
          activeThisButton && status.isSpeaking
            ? `Dừng phát âm ${text}`
            : isUnavailable
            ? `Âm thanh chưa sẵn sàng cho ${text}`
            : `Nghe phát âm chuẩn ${text}`
        }
        className={`inline-flex items-center gap-1.5 ${btnPadding} min-h-[34px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
          activeThisButton && status.isSpeaking
            ? 'bg-emerald-700 text-white border-emerald-700'
            : isUnavailable
            ? 'bg-stone-100/80 hover:bg-stone-200/80 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-stone-500 dark:text-slate-400 border-stone-200 dark:border-slate-700'
            : 'bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-800 dark:text-slate-100 border-stone-200 dark:border-slate-700'
        }`}
      >
        {activeThisButton && status.isSpeaking ? (
          <Square
            className="w-3.5 h-3.5 fill-current shrink-0"
            aria-hidden="true"
          />
        ) : isUnavailable ? (
          <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>
          {activeThisButton && status.isSpeaking
            ? 'Dừng'
            : labelVi || (defaultSpeed === 'slow' ? 'Nghe chậm' : 'Nghe')}
        </span>
      </button>

      {showSlowOption && (
        <button
          type="button"
          onClick={(e) => handlePlay(e, 'slow')}
          title={
            isUnavailable
              ? 'Âm thanh chưa sẵn sàng trên thiết bị này — kiểm tra trong Cài đặt.'
              : 'Phát âm tốc độ chậm (~0.75x)'
          }
          aria-label={`Nghe chậm ${text}`}
          className={`inline-flex items-center gap-1 ${btnPadding} min-h-[34px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
            isUnavailable
              ? 'border-stone-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 text-stone-400 dark:text-slate-500'
              : 'border-stone-200 dark:border-slate-700 bg-white hover:bg-stone-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-stone-700 dark:text-slate-300'
          }`}
        >
          <Snail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Chậm</span>
        </button>
      )}
    </div>
  );
};
