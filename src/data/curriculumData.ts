import { Lesson, Level } from '../types/curriculum';
import {
  DIALOGUES,
  HANZI_COMPONENTS,
  REVIEW_DRILL_EXERCISES,
  SENTENCE_EXERCISES,
} from './exercisesAndDialoguesData';
import {
  HSK1_COMPLETE_LESSONS,
  HSK1_LESSON_DRILLS,
} from './hsk1LessonsData';
import { PINYIN_ITEMS } from './pinyinData';
import {
  PINYIN_FOUNDATION_LESSONS,
  PINYIN_MASTERY_EXERCISES,
} from './pinyinLessonsData';
import { ALL_VOCABULARY, HSK1_VOCABULARY } from './vocabData';

export const CURRICULUM_LEVELS: Level[] = [
  {
    id: 'pinyin-0',
    code: 'Level 0',
    titleVi: 'Nền tảng Hanyu Pinyin & Thanh điệu (10 bài)',
    subtitleVi: 'Làm chủ 21 Thanh mẫu, Vận mẫu, 4 Thanh điệu, Thanh nhẹ, Chính tả và Biến điệu thực tế',
    targetWordsCumulative: 0,
    status: 'complete',
    descriptionVi:
      'Lộ trình 10 bài học ngắn có hệ thống giúp người Việt làm chủ hoàn toàn Hanyu Pinyin: định vị khẩu hình 21 phụ âm đầu (bật hơi / không bật hơi, âm mặt lưỡi j/q/x, âm quặt lưỡi zh/ch/sh/r vs đầu lưỡi trước z/c/s), thanh mẫu rỗng (y/w & dấu cách âm \'), nguyên âm đơn/kép/mũi (-n vs -ng, ü, er), 4 thanh điệu + bán thanh 3 + thanh nhẹ, và quy tắc biến điệu thực tế (3+3, 不, 一).',
    outlineTopicsVi: [
      'Bài 1–3: Định hướng âm tiết, y/w, dấu cách âm (\'), nhóm âm môi (b, p, m, f) & đầu lưỡi giữa (d, t, n, l)',
      'Bài 4–6: Âm gốc lưỡi (g, k, h), âm mặt lưỡi (j, q, x) & phân biệt âm quặt lưỡi (zh, ch, sh, r) vs răng (z, c, s)',
      'Bài 7–8: Vận mẫu đơn (a, o, e, i, u, ü), âm cuốn lưỡi er, vận mẫu kép, rút gọn (iu, ui, un) & mũi (-n vs -ng)',
      'Bài 9–10: 4 Thanh điệu, Bán thanh 3, Thanh nhẹ, Quy tắc chính tả, Biến điệu (3+3, 不, 一) & Kiểm tra tổng hợp',
    ],
  },
  {
    id: 'hsk-1',
    code: 'HSK 1 (2.0)',
    titleVi: 'Sơ cấp HSK 1 — Chương trình hoàn chỉnh (150 từ · 15 bài)',
    subtitleVi: 'Hoàn thiện 100% 150 từ vựng chuẩn HSK 2.0 (kèm 3 từ bổ trợ), 105 bài luyện câu, 20 hội thoại & 3 bài kiểm tra',
    targetWordsCumulative: 150,
    status: 'complete',
    descriptionVi:
      'Chương trình HSK 1 (chuẩn HSK 2.0) hoàn chỉnh cho người Việt bắt đầu từ con số 0: bao phủ trọn vẹn 150 từ vựng chính thức qua 15 bài học tăng tiến, đầy đủ ngữ pháp sơ cấp, 105 bài tập sắp xếp câu, 20 hội thoại đời thực, hệ thống ôn tập SRS 6 chế độ và 3 bài kiểm tra thực hành (lưu ý: không phải đề thi chính thức của Hanban).',
    outlineTopicsVi: [
      'Bài 1–5: Chào hỏi, tự giới thiệu, gia đình (的/有/和/都), số đếm & lượng từ (个/本/些), ngày tháng & giờ giấc',
      'Bài 6–10: Lớp học (听/说/读/写), nghề nghiệp & bệnh viện, ẩm thực & nhà hàng, mua sắm & giá cả, vị trí & phương hướng',
      'Bài 11–15: Di chuyển (坐/开/怎么), thời tiết (怎么样/太...了/了), năng nguyện (会/能/想), điện thoại & giải trí, Tổng ôn toàn diện',
    ],
  },
  {
    id: 'hsk-2',
    code: 'HSK 2 (2.0)',
    titleVi: 'Sơ trung cấp HSK 2 — Mở rộng tình huống',
    subtitleVi: 'Mục tiêu khung HSK 2.0: 300 từ tích lũy (150 từ mới) — Đang phát triển',
    targetWordsCumulative: 300,
    status: 'in_development',
    descriptionVi:
      'Mở rộng giao tiếp sinh hoạt: mua sắm, hỏi đường, thời tiết, sức khỏe, so sánh hơn (比), trợ từ động thái (了, 过) và bổ ngữ kết quả.',
    outlineTopicsVi: [
      'Chủ đề 1: Thời gian chi tiết, ngày tháng & kế hoạch cuối tuần (Đang phát triển)',
      'Chủ đề 2: Mua sắm, giá cả, màu sắc & câu chữ 比 so sánh (Đang phát triển)',
      'Chủ đề 3: Phương tiện giao thông, hỏi khoảng cách 离...远/近 (Đang phát triển)',
      'Chủ đề 4: Sức khỏe, thời tiết & trợ từ hoàn thành 了 / trải nghiệm 过 (Đang phát triển)',
    ],
  },
  {
    id: 'hsk-3',
    code: 'HSK 3 (2.0)',
    titleVi: 'Trung cấp HSK 3 — Giao tiếp độc lập',
    subtitleVi: 'Mục tiêu khung HSK 2.0: 600 từ tích lũy (300 từ mới) — Đang phát triển',
    targetWordsCumulative: 600,
    status: 'in_development',
    descriptionVi:
      'Xử lý các tình huống học tập, công việc, du lịch tự túc; làm chủ câu chữ 把, câu bị động chữ 被, bổ ngữ xu hướng phức hợp và liên từ nguyên nhân - kết quả.',
    outlineTopicsVi: [
      'Chủ đề 1: Môi trường làm việc, phỏng vấn & kế hoạch học tập dài hạn (Đang phát triển)',
      'Chủ đề 2: Câu chữ 把 (Bǎ) và Bổ ngữ xu hướng kép (Đang phát triển)',
      'Chủ đề 3: Văn hóa, du lịch, đặt phòng & xử lý sự cố (Đang phát triển)',
      'Chủ đề 4: Biểu đạt quan điểm, câu bị động chữ 被 (Bèi) & cấu trúc liên từ (Đang phát triển)',
    ],
  },
];

export const CURRICULUM_LESSONS: Lesson[] = [
  ...PINYIN_FOUNDATION_LESSONS,
  ...HSK1_COMPLETE_LESSONS,
  // HSK 2 Outline placeholder lessons (clearly marked in_development)
  {
    id: 'lesson-hsk2-outline-1',
    levelId: 'hsk-2',
    order: 26,
    titleVi: 'HSK 2 · Mô-đun 1: Thời gian, Kế hoạch & Trợ từ động thái 了 / 过',
    subtitleVi: 'Đang phát triển (Giai đoạn 3) — Khung mục tiêu 300 từ tích lũy',
    status: 'in_development',
    objectivesVi: [
      'Diễn đạt trải nghiệm trong quá khứ với trợ từ 过 (guò) và hành động hoàn thành với 了 (le).',
      'Mở rộng 150 từ vựng HSK 2 theo chuẩn HSK 2.0.',
    ],
    sections: [],
    vocabIds: [],
    exerciseIds: [],
  },
  {
    id: 'lesson-hsk2-outline-2',
    levelId: 'hsk-2',
    order: 27,
    titleVi: 'HSK 2 · Mô-đun 2: Câu so sánh chữ 比 (bǐ) & Bổ ngữ kết quả',
    subtitleVi: 'Đang phát triển (Giai đoạn 3) — Khung mục tiêu 300 từ tích lũy',
    status: 'in_development',
    objectivesVi: [
      'So sánh tính chất sự vật với cấu trúc A 比 B + Tính từ.',
      'Sử dụng bổ ngữ kết quả 完, 到, 懂, 清楚 trong giao tiếp hàng ngày.',
    ],
    sections: [],
    vocabIds: [],
    exerciseIds: [],
  },
  // HSK 3 Outline placeholder lessons (clearly marked in_development)
  {
    id: 'lesson-hsk3-outline-1',
    levelId: 'hsk-3',
    order: 28,
    titleVi: 'HSK 3 · Mô-đun 1: Câu chữ 把 (bǎ) & Bổ ngữ xu hướng kép',
    subtitleVi: 'Đang phát triển (Giai đoạn 3) — Khung mục tiêu 600 từ tích lũy',
    status: 'in_development',
    objectivesVi: [
      'Diễn đạt sự tác động làm thay đổi vị trí/trạng thái sự vật với câu chữ 把.',
      'Mở rộng thêm 300 từ vựng HSK 3 (đạt mốc 600 từ tích lũy HSK 2.0).',
    ],
    sections: [],
    vocabIds: [],
    exerciseIds: [],
  },
];

export const ALL_EXERCISES = [
  ...PINYIN_MASTERY_EXERCISES,
  ...SENTENCE_EXERCISES,
  ...REVIEW_DRILL_EXERCISES,
  ...HSK1_LESSON_DRILLS,
];

/**
 * Validates static curriculum integrity at startup: checks for duplicate IDs and broken references.
 */
export function validateCurriculumIntegrity(): {
  valid: boolean;
  warnings: string[];
} {
  const warnings: string[] = [];
  const seenIds = new Set<string>();

  const registerId = (id: string, group: string) => {
    if (seenIds.has(id)) {
      warnings.push(`Trùng lặp ID [${id}] trong nhóm ${group}`);
    }
    seenIds.add(id);
  };

  CURRICULUM_LEVELS.forEach((l) => registerId(l.id, 'Level'));
  CURRICULUM_LESSONS.forEach((l) => registerId(l.id, 'Lesson'));
  ALL_VOCABULARY.forEach((v) => registerId(v.id, 'Vocabulary'));
  PINYIN_ITEMS.forEach((p) => registerId(p.id, 'PinyinItem'));
  ALL_EXERCISES.forEach((e) => registerId(e.id, 'Exercise'));
  DIALOGUES.forEach((d) => registerId(d.id, 'Dialogue'));
  HANZI_COMPONENTS.forEach((h) => registerId(h.id, 'HanziComponent'));

  const vocabSet = new Set(HSK1_VOCABULARY.map((v) => v.id));
  const exerciseSet = new Set(ALL_EXERCISES.map((e) => e.id));

  for (const lesson of CURRICULUM_LESSONS) {
    for (const vId of lesson.vocabIds) {
      if (!vocabSet.has(vId)) {
        warnings.push(`Lesson ${lesson.id} tham chiếu tới vocabId không tồn tại: ${vId}`);
      }
    }
    for (const exId of lesson.exerciseIds) {
      if (!exerciseSet.has(exId)) {
        warnings.push(`Lesson ${lesson.id} tham chiếu tới exerciseId không tồn tại: ${exId}`);
      }
    }
  }

  return {
    valid: warnings.length === 0,
    warnings,
  };
}
