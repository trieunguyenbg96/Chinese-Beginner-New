import React, { useState } from 'react';
import {
  Info,
  CheckCircle2,
  HelpCircle,
  Volume2,
  ArrowLeftRight,
} from 'lucide-react';
import { PINYIN_ITEMS, VALID_SYLLABLE_COMBOS } from '../data/pinyinData';
import { AudioTriggerButton } from './AudioTriggerButton';
import { InteractivePinyin } from './InteractivePinyin';
import { audioService } from '../services/audioService';
import {
  PinyinItem,
  PronunciationTarget,
  UserProgress,
} from '../types/curriculum';

interface PinyinLabViewProps {
  progress: UserProgress;
  onAwardActivityXp: (activityId: string, xp: number) => void;
}

type PinyinLabSubTab =
  | 'initials'
  | 'zero_initial'
  | 'finals'
  | 'tones'
  | 'sandhi'
  | 'spelling'
  | 'minimal_pair'
  | 'matrix'
  | 'drill';

interface ToneDrillQuestion {
  id: string;
  hanzi: string;
  lexicalPinyin: string;
  contextualPinyin: string;
  questionVi: string;
  options: string[];
  correctAnswer: string;
  explanationVi: string;
  promptTargets: PronunciationTarget[];
}

const TONE_DRILL_QUESTIONS: ToneDrillQuestion[] = [
  {
    id: 'td-1',
    hanzi: '你好',
    lexicalPinyin: 'nǐ hǎo',
    contextualPinyin: 'ní hǎo',
    questionVi:
      'Khi phát âm tự nhiên từ "你好", thanh điệu của hai âm tiết biến đổi như thế nào?',
    options: [
      'Thanh 2 + Thanh 3 (ní hǎo) do quy tắc hai Thanh 3 đi liền trong cùng nhịp',
      'Thanh 3 + Thanh 3 đầy đủ (nǐ hǎo)',
      'Thanh 4 + Thanh 3 (nì hǎo)',
      'Thanh 1 + Thanh 3 (nī hǎo)',
    ],
    correctAnswer:
      'Thanh 2 + Thanh 3 (ní hǎo) do quy tắc hai Thanh 3 đi liền trong cùng nhịp',
    explanationVi:
      'Pinyin từ điển (lexical) viết "nǐ hǎo", nhưng phát âm trong ngữ cảnh (contextual) bắt buộc đổi âm tiết đầu thành Thanh 2: "ní hǎo".',
    promptTargets: [
      {
        id: 'td-1-t1',
        displayText: 'nǐ hǎo',
        pinyin: 'nǐ hǎo',
        spokenPinyin: 'ní hǎo',
        hanzi: '你好',
        meaningVi: 'Xin chào',
        audioType: 'phrase',
      },
    ],
  },
  {
    id: 'td-2',
    hanzi: '不是',
    lexicalPinyin: 'bù shì',
    contextualPinyin: 'bú shì',
    questionVi:
      'Chữ 不 (bù) trong "不是" (không phải) mang thanh mấy khi nói?',
    options: [
      'Đổi thành Thanh 2 (bú shì) vì đứng trước âm tiết Thanh 4',
      'Giữ nguyên Thanh 4 (bù shì)',
      'Đổi thành Thanh 1 (bū shì)',
      'Đổi thành Thanh nhẹ (bu shì)',
    ],
    correctAnswer: 'Đổi thành Thanh 2 (bú shì) vì đứng trước âm tiết Thanh 4',
    explanationVi:
      'Chữ 不 (bù) đứng trước một âm tiết Thanh 4 (như 是 shì, 客 kè, 去 qù) sẽ biến điệu sang Thanh 2 (bú).',
    promptTargets: [
      {
        id: 'td-2-t1',
        displayText: 'bù shì',
        pinyin: 'bù shì',
        spokenPinyin: 'bú shì',
        hanzi: '不是',
        meaningVi: 'Không phải',
        audioType: 'phrase',
      },
    ],
  },
  {
    id: 'td-3',
    hanzi: '一个',
    lexicalPinyin: 'yī gè',
    contextualPinyin: 'yí gè',
    questionVi:
      'Chữ 一 (yī) khi ghép với lượng từ 个 (gè - Thanh 4) được phát âm là gì?',
    options: [
      'Đổi sang Thanh 2: yí gè',
      'Đổi sang Thanh 4: yì gè',
      'Giữ nguyên Thanh 1: yī gè',
      'Đọc thành Thanh 3: yǐ gè',
    ],
    correctAnswer: 'Đổi sang Thanh 2: yí gè',
    explanationVi:
      'Chữ 一 (yī) đứng trước âm tiết Thanh 4 đổi thành Thanh 2 (yí gè). Khi đứng trước Thanh 1, 2, 3 nó đổi thành Thanh 4 (yì tiān, yì běn).',
    promptTargets: [
      {
        id: 'td-3-t1',
        displayText: 'yī gè',
        pinyin: 'yī gè',
        spokenPinyin: 'yí gè',
        hanzi: '一个',
        meaningVi: 'Một cái',
        audioType: 'phrase',
      },
    ],
  },
  {
    id: 'td-4',
    hanzi: '第一',
    lexicalPinyin: 'dì-yī',
    contextualPinyin: 'dì-yī (giữ nguyên Thanh 1)',
    questionVi:
      'Trong số thứ tự "第一" (thứ nhất), chữ 一 được phát âm như thế nào?',
    options: [
      'Giữ nguyên Thanh 1 (yī) vì là số thứ tự / đứng cuối từ',
      'Đổi sang Thanh 2 (yí)',
      'Đổi sang Thanh 4 (yì)',
      'Đổi sang Thanh nhẹ (yi)',
    ],
    correctAnswer: 'Giữ nguyên Thanh 1 (yī) vì là số thứ tự / đứng cuối từ',
    explanationVi:
      'Ngoại lệ quan trọng của 一: Khi đếm số (一, 二, 三), đọc chữ số hoặc trong số thứ tự (第一 dì-yī), chữ 一 luôn giữ nguyên Thanh 1.',
    promptTargets: [
      {
        id: 'td-4-t1',
        displayText: 'dì-yī',
        pinyin: 'dì-yī',
        hanzi: '第一',
        meaningVi: 'Thứ nhất',
        audioType: 'word',
      },
    ],
  },
  {
    id: 'td-5',
    hanzi: '去 / 学习',
    lexicalPinyin: 'qù / xuéxí',
    contextualPinyin: 'qù [tɕʰy] / xuéxí [ɕyɛ]',
    questionVi:
      'Chữ cái "u" đứng sau j, q, x, y (như trong 去 qù, 学 xué) được phát âm theo nguyên âm nào?',
    options: [
      'Nguyên âm tròn môi ü [y] (giữ lưỡi chữ i và chu tròn môi)',
      'Nguyên âm u [u] giống trong từ "bù"',
      'Nguyên âm ư tiếng Việt',
      'Nguyên âm o tròn môi',
    ],
    correctAnswer:
      'Nguyên âm tròn môi ü [y] (giữ lưỡi chữ i và chu tròn môi)',
    explanationVi:
      'Quy tắc chính tả Hanyu Pinyin lược bỏ hai dấu chấm trên ü khi đi sau j, q, x, y, nhưng phát âm vẫn là nguyên âm tròn môi ü.',
    promptTargets: [
      {
        id: 'td-5-t1',
        displayText: 'qù',
        pinyin: 'qù',
        hanzi: '去',
        meaningVi: 'Đi',
        audioType: 'word',
      },
      {
        id: 'td-5-t2',
        displayText: 'xuéxí',
        pinyin: 'xuéxí',
        hanzi: '学习',
        meaningVi: 'Học tập',
        audioType: 'word',
      },
    ],
  },
  {
    id: 'td-6',
    hanzi: '老师',
    lexicalPinyin: 'lǎoshī',
    contextualPinyin: 'lǎo [21] + shī [55] (Bán thanh 3)',
    questionVi:
      'Khi âm tiết Thanh 3 đứng trước Thanh 1, 2 hoặc 4 (như chữ 老 lǎo trong 老师 lǎoshī), nó được phát âm thực tế như thế nào?',
    options: [
      'Đọc Bán thanh 3 (Half-third tone 21): chỉ hạ giọng trầm xuống rồi chuyển ngay sang âm sau, không vút lên',
      'Đổi thành Thanh 2 (láoshī)',
      'Ngân dài hết đường nét 214 rồi mới đọc chữ sau',
      'Đọc thành Thanh 4 (làoshī)',
    ],
    correctAnswer:
      'Đọc Bán thanh 3 (Half-third tone 21): chỉ hạ giọng trầm xuống rồi chuyển ngay sang âm sau, không vút lên',
    explanationVi:
      'Trong giao tiếp tự nhiên, Thanh 3 đứng trước Thanh 1, 2, 4 đều đọc là Bán thanh 3 (cao độ 21) để câu nói trôi chảy, không bị gằn giọng.',
    promptTargets: [
      {
        id: 'td-6-t1',
        displayText: 'lǎoshī',
        pinyin: 'lǎoshī',
        hanzi: '老师',
        meaningVi: 'Giáo viên',
        audioType: 'word',
      },
    ],
  },
  {
    id: 'td-7',
    hanzi: '十 / 四',
    lexicalPinyin: 'shí / sì',
    contextualPinyin: 'shí [ʂʐ̩] (quặt lưỡi) / sì [sz̩] (thẳng lưỡi)',
    questionVi:
      'Sự khác biệt khẩu hình cốt lõi giữa cặp âm tối thiểu 十 (shí - số 10) và 四 (sì - số 4) là gì?',
    options: [
      '"sh" trong 十 phải cong/quặt đầu lưỡi lên ngạc cứng; "s" trong 四 giữ lưỡi thẳng sát răng cửa',
      'Cả hai đều đọc giống chữ "x" tiếng Việt, chỉ khác thanh điệu',
      '"sh" bật hơi mạnh còn "s" không bật hơi',
      '"sh" là âm mũi còn "s" là âm môi',
    ],
    correctAnswer:
      '"sh" trong 十 phải cong/quặt đầu lưỡi lên ngạc cứng; "s" trong 四 giữ lưỡi thẳng sát răng cửa',
    explanationVi:
      'Đây là cặp âm tối thiểu quan trọng bậc nhất: nhóm zh, ch, sh, r luôn quặt đầu lưỡi lên; nhóm z, c, s luôn để đầu lưỡi thẳng ở răng cửa.',
    promptTargets: [
      {
        id: 'td-7-t1',
        displayText: 'shí',
        pinyin: 'shí',
        hanzi: '十',
        meaningVi: 'Số 10',
        audioType: 'word',
      },
      {
        id: 'td-7-t2',
        displayText: 'sì',
        pinyin: 'sì',
        hanzi: '四',
        meaningVi: 'Số 4',
        audioType: 'word',
      },
    ],
  },
];

export const PinyinLabView: React.FC<PinyinLabViewProps> = ({
  progress,
  onAwardActivityXp,
}) => {
  const [subTab, setSubTab] = useState<PinyinLabSubTab>('initials');
  const [selectedItem, setSelectedItem] = useState<PinyinItem>(PINYIN_ITEMS[0]);
  const [drillSelections, setDrillSelections] = useState<
    Record<string, string>
  >({});
  const [selectedMatrixToneByCombo, setSelectedMatrixToneByCombo] = useState<
    Record<string, string>
  >({});

  const showIcons = progress.preferences.showPronunciationIcons !== false;
  const audioSpeed = progress.preferences.audioSpeed;

  const filterItemsByCategory = (cat: PinyinItem['category']) =>
    PINYIN_ITEMS.filter((item) => item.category === cat);

  const handleSelectSubTab = (next: PinyinLabSubTab) => {
    setSubTab(next);
    const catMap: Partial<Record<PinyinLabSubTab, PinyinItem['category']>> = {
      initials: 'initial',
      zero_initial: 'zero_initial',
      finals: 'final',
      tones: 'tone',
      sandhi: 'sandhi',
      spelling: 'spelling_rule',
      minimal_pair: 'minimal_pair',
    };
    const targetCat = catMap[next];
    if (targetCat) {
      const list = filterItemsByCategory(targetCat);
      if (list.length > 0) {
        setSelectedItem(list[0]);
      }
    }
  };

  const currentItems =
    subTab === 'initials'
      ? filterItemsByCategory('initial')
      : subTab === 'zero_initial'
      ? filterItemsByCategory('zero_initial')
      : subTab === 'finals'
      ? filterItemsByCategory('final')
      : subTab === 'tones'
      ? filterItemsByCategory('tone')
      : subTab === 'sandhi'
      ? filterItemsByCategory('sandhi')
      : subTab === 'spelling'
      ? filterItemsByCategory('spelling_rule')
      : subTab === 'minimal_pair'
      ? filterItemsByCategory('minimal_pair')
      : [];

  React.useEffect(() => {
    if (currentItems.length === 0) return;
    audioService.preloadTargets(
      currentItems.slice(0, 12).map((item) => ({
        id: `py-${item.id}-audio`,
        hanzi: item.audioText || item.sampleSyllableHanzi || item.exampleHanzi,
      }))
    );
  }, [subTab]);

  return (
    <div className="space-y-8">
      {/* Header & Linguistic Honesty Banner */}
      <div className="space-y-3">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-stone-900 dark:text-slate-100 leading-tight">
          Phòng luyện ngữ âm Hanyu Pinyin toàn diện
        </h1>
        <p className="text-[15px] sm:text-base text-stone-600 dark:text-slate-300 leading-relaxed max-w-4xl">
          Bấm trực tiếp vào bất kỳ{' '}
          <strong className="text-[#059669] dark:text-emerald-400">
            Thanh mẫu, Vận mẫu đơn/kép/mũi, Âm tiết, Từ mẫu, Biến điệu hay Cặp âm tối thiểu
          </strong>{' '}
          nào màu xanh ngọc để nghe phát âm tức thì.
          <span className="font-semibold text-stone-800 dark:text-slate-200">
            {' '}
            Lưu ý học thuật:{' '}
          </span>
          Các thanh mẫu và vận mẫu đơn lẻ được phát qua{' '}
          <strong className="text-stone-900 dark:text-slate-100">
            âm tiết minh họa sư phạm chuẩn (Nghe âm tiết minh họa)
          </strong>{' '}
          bằng giọng đọc tiếng Trung (zh-CN), tuyệt đối không dùng giọng tiếng Việt/Anh đọc chữ cái Latinh.
        </p>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-stone-200/70 dark:bg-slate-800/90 rounded-2xl">
        {(
          [
            { id: 'initials', label: '1. 21 Thanh mẫu' },
            { id: 'zero_initial', label: '2. Thanh mẫu rỗng & y/w' },
            { id: 'finals', label: '3. Vận mẫu & er' },
            { id: 'tones', label: '4. Thanh điệu & Bán thanh 3' },
            { id: 'sandhi', label: '5. Biến điệu (3+3, 不, 一)' },
            { id: 'spelling', label: '6. Chính tả & Dấu (\')' },
            { id: 'minimal_pair', label: '7. Cặp âm tối thiểu' },
            { id: 'matrix', label: '8. Bảng ghép âm tiết hợp lệ' },
            { id: 'drill', label: '9. Bài tập nhận diện' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleSelectSubTab(tab.id)}
            className={`px-3 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white dark:bg-[#131F2E] text-[#059669] dark:text-emerald-400 shadow-xs'
                : 'text-stone-700 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Two-Zone Sandbox Layout for Pinyin Items */}
      {currentItems.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Zone: Interactive Grid of Symbols (7 cols) */}
          <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold text-stone-900 dark:text-slate-100">
                Chọn mục hoặc bấm trực tiếp vào từng âm/từ mẫu để nghe
              </h2>
              <span className="text-xs sm:text-sm text-stone-500 dark:text-slate-400 tabular-nums">
                {currentItems.length} mục
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentItems.map((item) => {
                const isSelected = selectedItem.id === item.id;
                const primaryPhonemeTarget: PronunciationTarget | null =
                  item.subTargets && item.subTargets.length === 1
                    ? item.subTargets[0]
                    : item.sampleSyllableHanzi
                    ? {
                        id: `${item.id}-main-sample`,
                        displayText: item.symbol,
                        pinyin: item.sampleSyllablePinyin || item.symbol,
                        hanzi: item.sampleSyllableHanzi,
                        meaningVi: item.meaningVi,
                        audioType:
                          item.category === 'initial' ? 'initial' : 'final',
                        isSampleFallback: true,
                        fallbackLabelVi: `Nghe âm tiết minh họa (${item.sampleSyllableHanzi} ${item.sampleSyllablePinyin})`,
                      }
                    : null;

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedItem(item);
                      if (primaryPhonemeTarget) {
                        audioService.playTarget(
                          primaryPhonemeTarget,
                          audioSpeed
                        );
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedItem(item);
                      }
                    }}
                    className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 cursor-pointer ${
                      isSelected
                        ? 'border-[#059669] bg-emerald-50/70 dark:bg-emerald-950/50 dark:border-emerald-500'
                        : 'border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="text-xs text-stone-500 dark:text-slate-400 flex items-center justify-between gap-2">
                        <span className="truncate">
                          {item.groupVi} · IPA {item.ipa}
                        </span>
                        {item.sampleSyllableHanzi && (
                          <span className="shrink-0 text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                            Mẫu: {item.sampleSyllableHanzi}{' '}
                            {item.sampleSyllablePinyin}
                          </span>
                        )}
                      </div>

                      {/* Symbol or Split Sub-Targets */}
                      {item.subTargets && item.subTargets.length > 1 ? (
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-stone-900 dark:text-slate-100">
                            {item.symbol}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {item.subTargets.map((sub) => (
                              <span
                                key={sub.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedItem(item);
                                }}
                              >
                                <InteractivePinyin
                                  target={sub}
                                  speed={audioSpeed}
                                  showIcon={showIcons}
                                  className="text-xs sm:text-sm font-bold bg-white/90 dark:bg-slate-900/80 border border-emerald-200/80 dark:border-emerald-800/60 px-2 py-0.5"
                                />
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : primaryPhonemeTarget ? (
                        <div className="flex items-center gap-2">
                          <InteractivePinyin
                            target={{
                              ...primaryPhonemeTarget,
                              displayText: item.symbol,
                            }}
                            speed={audioSpeed}
                            showIcon={showIcons}
                            className="text-xl sm:text-2xl font-bold"
                          />
                        </div>
                      ) : (
                        <div className="text-lg sm:text-xl font-bold text-stone-900 dark:text-slate-100">
                          {item.symbol}
                        </div>
                      )}

                      {/* Individually Interactive Example Words on every Card */}
                      {item.exampleTargets && item.exampleTargets.length > 0 ? (
                        <div className="pt-1 space-y-1">
                          <div className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
                            Từ mẫu (bấm từng từ để nghe):
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.exampleTargets.map((exTarget) => (
                              <span
                                key={exTarget.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedItem(item);
                                }}
                              >
                                <InteractivePinyin
                                  target={exTarget}
                                  speed={audioSpeed}
                                  showIcon={showIcons}
                                  showHanzi={true}
                                  compact={true}
                                  className="text-xs sm:text-sm bg-stone-100/80 dark:bg-slate-800/80 border border-stone-200/70 dark:border-slate-700/70"
                                />
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                          Từ mẫu:{' '}
                          <span className="font-hanzi font-semibold text-base">
                            {item.exampleHanzi}
                          </span>{' '}
                          <span className="font-semibold text-[#059669] dark:text-emerald-400">
                            ({item.examplePinyin})
                          </span>{' '}
                          — {item.meaningVi}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Zone: Detailed Articulation Deck (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-5 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-stone-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="text-xs text-stone-500 dark:text-slate-400">
                  {selectedItem.groupVi} · Ký hiệu quốc tế IPA:{' '}
                  {selectedItem.ipa}
                </div>
                <h3 className="text-2xl sm:text-[26px] font-bold text-[#059669] dark:text-emerald-400">
                  {selectedItem.symbol}
                </h3>
              </div>
              <AudioTriggerButton
                text={
                  selectedItem.sampleSyllableHanzi || selectedItem.audioText
                }
                defaultSpeed={audioSpeed}
                labelVi={
                  selectedItem.sampleSyllableHanzi
                    ? `Nghe âm tiết minh họa (${selectedItem.sampleSyllableHanzi} ${selectedItem.sampleSyllablePinyin})`
                    : `Nghe từ mẫu (${selectedItem.audioText})`
                }
              />
            </div>

            {/* Individual Interactive Sub-Targets (Initials, Split Finals, Tone Contours) */}
            {selectedItem.subTargets && selectedItem.subTargets.length > 0 && (
              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/25 p-4 space-y-2.5">
                <div className="text-xs font-semibold text-emerald-950 dark:text-emerald-200 flex items-center justify-between">
                  <span>
                    {selectedItem.category === 'initial'
                      ? 'Nghe âm tiết minh họa của Thanh mẫu:'
                      : selectedItem.category === 'final'
                      ? 'Bấm vào từng Vận mẫu riêng biệt để nghe:'
                      : 'Bấm vào từng Âm tiết / Thanh điệu để nghe:'}
                  </span>
                  <span className="text-[11px] font-normal text-emerald-800 dark:text-emerald-300">
                    Giọng chuẩn zh-CN
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedItem.subTargets.map((sub) => (
                    <div
                      key={sub.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-1.5 shadow-2xs"
                    >
                      <InteractivePinyin
                        target={sub}
                        speed={audioSpeed}
                        showIcon={showIcons}
                        showFallbackBadge={true}
                        className="text-sm font-bold"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Minimal Pair Comparison Deck (Section 7.7) */}
            {selectedItem.minimalPairs &&
              selectedItem.minimalPairs.length > 0 && (
                <div className="rounded-xl border border-stone-200 dark:border-slate-700 bg-[#F8F7F2] dark:bg-slate-900/70 p-4 space-y-3">
                  <div className="text-xs font-semibold text-stone-900 dark:text-slate-100">
                    Luyện nghe phân biệt từng vế & Nghe so sánh liên tiếp:
                  </div>
                  <div className="space-y-2.5">
                    {selectedItem.minimalPairs.map((pair) => (
                      <div
                        key={pair.id}
                        className="rounded-lg bg-white dark:bg-[#131F2E] border border-stone-200 dark:border-slate-800 p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-stone-600 dark:text-slate-300">
                            {pair.labelVi}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              audioService.playMinimalPairComparison(
                                pair.first,
                                pair.second,
                                audioSpeed
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#059669] hover:bg-[#047857] text-white transition-colors cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            <span>Nghe so sánh</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <InteractivePinyin
                              target={pair.first}
                              speed={audioSpeed}
                              showIcon={showIcons}
                              showHanzi={true}
                              className="text-sm font-bold bg-stone-100 dark:bg-slate-800 px-2 py-1"
                            />
                            <span className="text-xs text-stone-500 dark:text-slate-400">
                              ({pair.first.meaningVi})
                            </span>
                          </div>
                          <span className="text-xs font-bold text-stone-400">
                            vs
                          </span>
                          <div className="flex items-center gap-1.5">
                            <InteractivePinyin
                              target={pair.second}
                              speed={audioSpeed}
                              showIcon={showIcons}
                              showHanzi={true}
                              className="text-sm font-bold bg-stone-100 dark:bg-slate-800 px-2 py-1"
                            />
                            <span className="text-xs text-stone-500 dark:text-slate-400">
                              ({pair.second.meaningVi})
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Individually Clickable Example Words & Lexical vs Contextual Pinyin Distinction */}
            <div className="rounded-xl bg-[#F8F7F2] dark:bg-slate-900/70 border border-stone-200 dark:border-slate-700 p-4 space-y-3">
              <div className="text-xs font-semibold text-stone-600 dark:text-slate-300">
                Các từ mẫu minh họa (bấm vào từng từ để nghe phát âm riêng):
              </div>

              {selectedItem.exampleTargets &&
              selectedItem.exampleTargets.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedItem.exampleTargets.map((exTarget) => (
                    <div
                      key={exTarget.id}
                      className="rounded-lg bg-white dark:bg-[#131F2E] border border-stone-200/80 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-hanzi font-bold text-stone-900 dark:text-slate-100">
                            {exTarget.hanzi}
                          </span>
                          <InteractivePinyin
                            target={exTarget}
                            speed={audioSpeed}
                            showIcon={showIcons}
                            className="text-sm font-bold"
                          />
                        </div>
                        {exTarget.meaningVi && (
                          <div className="text-xs text-stone-600 dark:text-slate-400">
                            {exTarget.meaningVi}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          audioService.playTarget(exTarget, 'slow')
                        }
                        title={`Nghe chậm 0.75x: ${exTarget.hanzi} (${exTarget.displayText})`}
                        className="px-2 py-1 text-[11px] font-semibold rounded border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                      >
                        0.75x
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-baseline gap-3.5">
                  <span className="text-3xl font-hanzi font-bold text-stone-900 dark:text-slate-100">
                    {selectedItem.exampleHanzi}
                  </span>
                  <span className="text-xl font-bold text-[#059669] dark:text-emerald-400">
                    {selectedItem.examplePinyin}
                  </span>
                </div>
              )}

              {(selectedItem.lexicalPinyin ||
                selectedItem.contextualPinyin) && (
                <div className="pt-2 mt-2 border-t border-stone-200 dark:border-slate-700 space-y-1 text-xs">
                  <div className="text-stone-700 dark:text-slate-300">
                    Pinyin gốc từ điển (Lexical Pinyin):{' '}
                    <span className="font-mono-num font-semibold">
                      {selectedItem.lexicalPinyin}
                    </span>
                  </div>
                  <div className="text-red-700 dark:text-red-400">
                    Phát âm thực tế trong ngữ cảnh (Contextual Pronunciation):{' '}
                    <span className="font-mono-num font-semibold">
                      {selectedItem.contextualPinyin}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Articulation Guide */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-stone-900 dark:text-slate-100">
                Hướng dẫn khẩu hình, luồng hơi & vị trí đặt lưỡi:
              </h4>
              <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
                {selectedItem.articulationVi}
              </p>
            </div>

            {/* Caution / Vietnamese Contrast */}
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-300">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Lỗi người Việt thường gặp & Cách khắc phục</span>
              </div>
              <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                {selectedItem.cautionVi}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SubTab 8: Valid Syllable Combinations Matrix (Legal Syllables Only + Tone Variants) */}
      {subTab === 'matrix' && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-4 shadow-2xs">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
              Bảng ghép Âm tiết hợp lệ & Luyện Thanh điệu thực tế (Validated Legal Syllable Matrix)
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
              Hệ thống âm vị tiếng Trung tuân theo quy tắc kết hợp nghiêm ngặt (không ghép tích Đề-các tùy tiện). Bấm vào âm tiết hoặc chọn từng{' '}
              <strong className="text-[#059669] dark:text-emerald-400">
                biến thể thanh điệu có thực trong tiếng Trung chuẩn
              </strong>{' '}
              ở cột bên phải để nghe phát âm chính xác:
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-slate-800 text-xs text-stone-500 dark:text-slate-400">
                  <th className="py-3 px-3 font-semibold">Thanh mẫu</th>
                  <th className="py-3 px-3 font-semibold">Vận mẫu gốc</th>
                  <th className="py-3 px-3 font-semibold">Âm tiết & Từ mẫu</th>
                  <th className="py-3 px-3 font-semibold">
                    Chọn & Nghe các thanh điệu hợp lệ
                  </th>
                  <th className="py-3 px-3 font-semibold">
                    Quy tắc kết hợp chính tả
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                {VALID_SYLLABLE_COMBOS.map((combo, idx) => {
                  const defaultTarget: PronunciationTarget = {
                    id: `matrix-default-${idx}`,
                    displayText: `${combo.writtenPinyin} (${combo.pinyinTone1})`,
                    pinyin: combo.writtenPinyin,
                    hanzi: combo.hanzi,
                    meaningVi: combo.meaningVi,
                    audioType: 'syllable',
                  };
                  const activeVariantId =
                    selectedMatrixToneByCombo[combo.writtenPinyin];
                  const activeVariant =
                    combo.toneVariants?.find((v) => v.id === activeVariantId) ||
                    combo.toneVariants?.[0];

                  return (
                    <tr
                      key={idx}
                      className="hover:bg-stone-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-3 font-mono-num font-semibold text-stone-900 dark:text-slate-100">
                        {combo.initial}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-stone-700 dark:text-slate-300">
                        {combo.final}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="font-hanzi text-xl font-bold text-stone-900 dark:text-slate-100">
                            {activeVariant ? activeVariant.hanzi : combo.hanzi}
                          </span>
                          <InteractivePinyin
                            target={activeVariant || defaultTarget}
                            speed={audioSpeed}
                            showIcon={showIcons}
                            className="font-bold text-sm"
                          />
                          <span className="text-xs text-stone-500 dark:text-slate-400">
                            —{' '}
                            {activeVariant
                              ? activeVariant.meaningVi
                              : combo.meaningVi}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {combo.toneVariants && combo.toneVariants.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {combo.toneVariants.map((variant) => {
                              const isChosen =
                                (activeVariant?.id || '') === variant.id;
                              return (
                                <button
                                  key={variant.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedMatrixToneByCombo((prev) => ({
                                      ...prev,
                                      [combo.writtenPinyin]: variant.id,
                                    }));
                                    audioService.playTarget(
                                      variant,
                                      audioSpeed
                                    );
                                  }}
                                  title={`Nghe ${variant.displayText} (${variant.hanzi} — ${variant.meaningVi})`}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                                    isChosen
                                      ? 'border-[#059669] bg-emerald-50 dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-300'
                                      : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-300 hover:border-[#059669]'
                                  }`}
                                >
                                  <span className="font-mono">
                                    {variant.displayText}
                                  </span>
                                  <span className="font-hanzi text-stone-500 dark:text-slate-400">
                                    {variant.hanzi}
                                  </span>
                                  <Volume2 className="w-3 h-3 text-[#059669] dark:text-emerald-400" />
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <InteractivePinyin
                            target={defaultTarget}
                            speed={audioSpeed}
                            showIcon={showIcons}
                          />
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-stone-500 dark:text-slate-400 max-w-xs">
                        {combo.spellingNoteVi || 'Ghép trực tiếp'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SubTab 9: Tone, Sandhi & Minimal Pair Recognition Drill */}
      {subTab === 'drill' && (
        <section className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-[#131F2E] p-6 space-y-6 shadow-2xs">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
              Bài tập Nhận diện Thanh điệu, Biến điệu, Chính tả & Cặp âm tối thiểu
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300">
              Chọn đáp án đúng cho từng câu hỏi để kiểm tra khả năng phân biệt Pinyin từ điển, phát âm thực tế và khẩu hình chuẩn (+10 XP cho mỗi câu đúng lần đầu).
            </p>
          </div>

          <div className="space-y-5">
            {TONE_DRILL_QUESTIONS.map((q, idx) => {
              const chosen = drillSelections[q.id];
              const isCorrect = chosen === q.correctAnswer;

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-stone-200 dark:border-slate-800 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs text-stone-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                        <span>Câu hỏi {idx + 1} · Pinyin từ điển:</span>
                        {q.promptTargets.map((pt) => (
                          <InteractivePinyin
                            key={pt.id}
                            target={pt}
                            speed={audioSpeed}
                            showIcon={showIcons}
                            showHanzi={true}
                            compact={true}
                            className="font-semibold"
                          />
                        ))}
                      </div>
                      <h3 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                        <span className="font-hanzi text-xl mr-2">
                          {q.hanzi}
                        </span>
                        {q.questionVi}
                      </h3>
                    </div>
                    <AudioTriggerButton
                      text={q.hanzi.split('/')[0].trim()}
                      defaultSpeed={audioSpeed}
                      labelVi="Nghe từ mẫu"
                      size="sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setDrillSelections({
                            ...drillSelections,
                            [q.id]: opt,
                          });
                          if (opt === q.correctAnswer) {
                            onAwardActivityXp(`pinyin_drill:${q.id}`, 10);
                          }
                        }}
                        className={`text-left px-4 py-3 text-xs sm:text-sm rounded-lg border transition-colors ${
                          chosen === opt
                            ? opt === q.correctAnswer
                              ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-200 font-semibold'
                              : 'border-red-700 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-200 font-semibold'
                            : 'border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/50 text-stone-700 dark:text-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {chosen && (
                    <div
                      className={`p-3.5 rounded-lg text-xs flex items-start gap-2.5 ${
                        isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <HelpCircle
                          className="w-4 h-4 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div className="space-y-1">
                        <div className="font-semibold">
                          {isCorrect
                            ? 'Chính xác! Phát âm ngữ cảnh: ' +
                              q.contextualPinyin
                            : 'Chưa đúng. Hãy xem lại giải thích ngữ âm:'}
                        </div>
                        <div>{q.explanationVi}</div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
