import React, { useState } from 'react';
import { HANZI_COMPONENTS } from '../data/exercisesAndDialoguesData';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import { getHanziComponentTargets } from '../utils/pinyinTargetMapper';
import { UserProgress } from '../types/curriculum';

interface HanziExplorerViewProps {
  progress: UserProgress;
}

export const HanziExplorerView: React.FC<HanziExplorerViewProps> = ({
  progress,
}) => {
  const [selectedId, setSelectedId] = useState(HANZI_COMPONENTS[0].id);
  const selectedComp =
    HANZI_COMPONENTS.find((c) => c.id === selectedId) || HANZI_COMPONENTS[0];

  const showIcons = progress.preferences.showPronunciationIcons !== false;
  const audioSpeed = progress.preferences.audioSpeed;

  const { radicalTarget, exampleTargets } =
    getHanziComponentTargets(selectedComp);

  const getRoleLabelVi = (
    role: (typeof HANZI_COMPONENTS)[number]['roleType']
  ): string => {
    if (role === 'both_radical_and_semantic') {
      return 'Bộ thủ tra từ điển & Thành phần biểu nghĩa (Semantic Radical)';
    }
    if (role === 'phonetic_component') {
      return 'Thành phần biểu âm (Phonetic Component — Mượn âm đọc)';
    }
    if (role === 'dictionary_radical') {
      return 'Bộ thủ tra từ điển (Dictionary Radical)';
    }
    return 'Thành phần biểu nghĩa (Semantic Component)';
  };

  return (
    <div className="space-y-8">
      {/* Header & Optional Module Notice */}
      <div className="space-y-2">
        <div className="text-xs sm:text-sm font-semibold text-[#059669] dark:text-emerald-400">
          Công cụ bổ trợ tùy chọn · Không bắt buộc học thuộc lòng trước khi học Từ vựng &amp; Hội thoại
        </div>
        <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
          Khám phá Bộ thủ &amp; Cấu trúc Chữ Hán
        </h1>
        <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300 leading-relaxed max-w-4xl">
          Trên 80% chữ Hán hiện đại là chữ Hình thanh. Bạn không cần học thuộc toàn bộ bộ thủ mới học được HSK 1; hãy xem phần này như công cụ tra cứu nhẹ nhàng khi muốn hiểu thêm cấu trúc chữ. Bấm vào Pinyin của bất kỳ bộ thủ hay chữ mẫu nào để nghe phát âm.
        </p>
      </div>

      {/* 3-Card Legend: Dictionary Radical vs Semantic Component vs Phonetic Component */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-4 space-y-1.5">
          <div className="text-xs font-bold text-[#059669] dark:text-emerald-400">
            1. Bộ thủ tra từ điển (Dictionary Radical)
          </div>
          <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
            Thành phần được quy ước để xếp mục lục chữ Hán trong từ điển (ví dụ: 亻, 女, 氵, 口, 木, 日). Phần lớn bộ thủ cũng đồng thời gợi ý nhóm nghĩa, nhưng không phải lúc nào cũng trùng 100% với nghĩa hiện đại.
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-4 space-y-1.5">
          <div className="text-xs font-bold text-blue-700 dark:text-blue-400">
            2. Thành phần biểu nghĩa (Semantic Component)
          </div>
          <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
            Gợi ý trường nghĩa liên quan của chữ (ví dụ: 氵 liên quan đến nước/chất lỏng như 汉, 没; 讠 liên quan đến lời nói như 语, 谢, 说, 请).
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-4 space-y-1.5">
          <div className="text-xs font-bold text-amber-700 dark:text-amber-400">
            3. Thành phần biểu âm (Phonetic Component)
          </div>
          <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
            Mượn âm đọc gần giống hoặc cùng vần, KHÔNG mang nghĩa gốc của chữ đó (ví dụ: 马 mǎ trong 妈 mā và 吗 ma; 门 mén trong 们 men và 问 wèn).
          </p>
        </div>
      </div>

      {/* Two-Column Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List of Radicals & Components (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-5 space-y-3 shadow-2xs">
          <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
            Chọn bộ thủ hoặc thành phần chữ Hán ({HANZI_COMPONENTS.length} mục cốt lõi):
          </div>

          <div className="space-y-2">
            {HANZI_COMPONENTS.map((comp) => {
              const isSelected = comp.id === selectedComp.id;
              const compTargets = getHanziComponentTargets(comp);
              return (
                <div
                  key={comp.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(comp.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(comp.id);
                    }
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/50 dark:border-emerald-500'
                      : 'border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span className="text-2xl font-hanzi font-bold text-stone-900 dark:text-slate-100 w-14">
                      {comp.character}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                        {comp.meaningVi}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 flex items-center gap-1">
                        <span>Pinyin:</span>
                        <InteractivePinyin
                          target={compTargets.radicalTarget}
                          speed={audioSpeed}
                          showIcon={showIcons}
                          compact={true}
                          stopPropagation={true}
                          className="font-semibold"
                        />
                        <span>· {comp.strokes} nét</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Detail Panel (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-stone-100 dark:border-slate-800">
            <div className="space-y-1">
              <div className="text-xs font-medium text-emerald-800 dark:text-emerald-400">
                {getRoleLabelVi(selectedComp.roleType)}
              </div>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="text-4xl font-hanzi font-bold text-stone-900 dark:text-slate-100">
                  {selectedComp.character}
                </h2>
                <div className="flex items-center gap-1.5 text-lg font-semibold text-stone-700 dark:text-slate-300">
                  <span>(</span>
                  <InteractivePinyin
                    target={radicalTarget}
                    speed={audioSpeed}
                    showIcon={showIcons}
                    className="text-lg font-bold"
                  />
                  <span>· {selectedComp.strokes} nét)</span>
                </div>
              </div>
              <div className="text-base font-semibold text-stone-800 dark:text-slate-200">
                {selectedComp.meaningVi}
              </div>
            </div>

            <AudioTriggerButton
              text={radicalTarget.hanzi}
              defaultSpeed={audioSpeed}
              labelVi={`Nghe âm bộ thủ (${radicalTarget.hanzi})`}
              size="sm"
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-stone-700 dark:text-slate-300">
              Giải thích chức năng cấu tạo chữ:
            </h3>
            <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
              {selectedComp.explanationVi}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-stone-700 dark:text-slate-300">
              Các chữ Hán HSK 1 chứa thành phần này:
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedComp.exampleCharacters.map((ex, idx) => {
                const exTarget = exampleTargets[idx];
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-stone-200 dark:border-slate-800 bg-stone-50/60 dark:bg-slate-800/40 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-3xl font-hanzi font-bold text-stone-900 dark:text-slate-100">
                          {ex.hanzi}
                        </span>
                        <InteractivePinyin
                          target={exTarget}
                          speed={audioSpeed}
                          showIcon={showIcons}
                          className="text-sm font-semibold"
                        />
                      </div>
                      <AudioTriggerButton
                        text={ex.hanzi}
                        defaultSpeed={audioSpeed}
                        showSlowOption={false}
                        size="sm"
                      />
                    </div>
                    <div className="text-sm font-semibold text-stone-800 dark:text-slate-200">
                      Nghĩa: {ex.meaningVi}
                    </div>
                    <div className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                      Phân tích: {ex.breakdownVi}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
