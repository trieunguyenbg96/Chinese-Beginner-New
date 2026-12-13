import { VocabularyItem } from '../types/curriculum';
import { stripPinyinTones } from '../utils/pinyinUtils';
import { HSK1_VOCAB_EXPANSION } from './hsk1VocabExpansion';
import {
  ESSENTIAL_CHINESE_CATEGORIES,
  ESSENTIAL_CHINESE_NEW_VOCABULARY,
  EXISTING_ESSENTIAL_LINK_MAP,
} from './essentialChineseData';

/**
 * Official Legacy HSK 2.0 (Hanban / Confucius Institute 2012 Revision) Level 1 Vocabulary Reference List.
 * Exactly 150 unique Simplified Chinese entries in alphabetical Pinyin order (爱 -> 坐).
 */
export const OFFICIAL_HSK1_HANZI_LIST: readonly string[] = [
  '爱', '八', '爸爸', '杯子', '北京', '本', '不客气', '不', '菜', '茶',
  '吃', '出租车', '打电话', '大', '的', '点', '电脑', '电视', '电影', '东西',
  '都', '读', '对不起', '多', '多少', '儿子', '二', '饭店', '飞机', '分钟',
  '高兴', '个', '工作', '狗', '汉语', '好', '号', '喝', '和', '很',
  '后面', '回', '会', '几', '家', '叫', '今天', '九', '开', '看',
  '看见', '块', '来', '老师', '了', '冷', '里', '六', '妈妈', '吗',
  '买', '猫', '没关系', '没有', '米饭', '名字', '明天', '哪', '哪儿', '那',
  '呢', '能', '你', '年', '女儿', '朋友', '漂亮', '苹果', '七', '前面',
  '钱', '请', '去', '热', '人', '认识', '三', '商店', '上', '上午',
  '少', '谁', '什么', '十', '时候', '是', '书', '水', '水果', '睡觉',
  '说', '四', '岁', '他', '她', '太', '天气', '听', '同学', '喂',
  '我', '我们', '五', '喜欢', '下', '下午', '下雨', '先生', '现在', '想',
  '小', '小姐', '些', '写', '谢谢', '星期', '学生', '学习', '学校', '一',
  '一点儿', '医生', '医院', '衣服', '椅子', '有', '月', '再见', '在', '怎么',
  '怎么样', '这', '中国', '中午', '住', '桌子', '字', '昨天', '做', '坐',
] as const;

/**
 * Original 34 starter entries preserved with their exact stable IDs (`voc-hsk1-01`..`voc-hsk1-34`)
 * to maintain 100% compatibility with existing user LocalStorage progress, SRS states, and favorites.
 *
 * Audit classification against Hanban 2012 HSK 2.0 Level 1 (150 words):
 * - 31 entries are official HSK 1 entries (`isOfficialHsk1: true`).
 * - 3 entries are useful supplementary expressions outside the official 150-word list (`isOfficialHsk1: false`):
 *   - `voc-hsk1-01` 你好 (compound greeting of official 你 + 好)
 *   - `voc-hsk1-26` 电话 (standalone noun; official HSK 1 lists 打电话)
 *   - `voc-hsk1-30` 每天 (HSK 2 time expression used in starter examples/exercises)
 */
const STARTER_HSK1_VOCABULARY: VocabularyItem[] = [
  {
    id: 'voc-hsk1-01',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    isOfficialHsk1: false,
    topic: 'Chào hỏi & Giao tiếp',
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    spokenPinyin: 'ní hǎo',
    meaningVi: 'Xin chào',
    partOfSpeech: 'Cụm từ chào hỏi (Bổ trợ)',
    examples: [
      {
        hanzi: '你好！很高兴认识你。',
        pinyin: 'Nǐ hǎo! Hěn gāoxìng rènshi nǐ.',
        meaningVi: 'Xin chào! Rất vui được làm quen với bạn.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '你', pinyin: 'nǐ', meaningVi: 'bạn, anh, chị' },
        { morpheme: '好', pinyin: 'hǎo', meaningVi: 'tốt, khỏe' },
      ],
      explanationVi: 'Ghép trực tiếp "bạn" + "tốt/khỏe" thành lời chào phổ biến nhất trong ngày. Lưu ý biến điệu phát âm là "ní hǎo".',
      isLiteral: true,
    },
    usageNoteVi: 'Cụm từ giao tiếp bổ trợ thiết yếu ghép từ 2 từ chính thức HSK 1 là 你 và 好 (không tính riêng vào chỉ số 150 từ chính thức).',
  },
  {
    id: 'voc-hsk1-02',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    isOfficialHsk1: true,
    topic: 'Chào hỏi & Giao tiếp',
    hanzi: '谢谢',
    pinyin: 'xièxie',
    meaningVi: 'Cảm ơn',
    partOfSpeech: 'Động từ / Thán từ',
    examples: [
      {
        hanzi: '谢谢你！',
        pinyin: 'Xièxie nǐ!',
        meaningVi: 'Cảm ơn bạn!',
      },
    ],
  },
  {
    id: 'voc-hsk1-03',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    isOfficialHsk1: true,
    topic: 'Chào hỏi & Giao tiếp',
    hanzi: '不客气',
    pinyin: 'bù kèqi',
    spokenPinyin: 'bú kèqi',
    meaningVi: 'Đừng khách sáo, không có gì',
    partOfSpeech: 'Cụm từ cố định',
    examples: [
      {
        hanzi: 'A: 谢谢你！ B: 不客气。',
        pinyin: 'A: Xièxie nǐ! B: Bú kèqi.',
        meaningVi: 'A: Cảm ơn bạn! B: Không có gì.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '不', pinyin: 'bù', meaningVi: 'không, đừng' },
        { morpheme: '客', pinyin: 'kè', meaningVi: 'khách' },
        { morpheme: '气', pinyin: 'qì', meaningVi: 'khí, thái độ' },
      ],
      explanationVi: '客气 (khách khí/khách sáo). Pinyin từ điển là bù kèqi; khi đứng trước 客 (kè - Thanh 4), chữ 不 biến điệu đọc thành Thanh 2: bú kèqi.',
      isLiteral: false,
    },
  },
  {
    id: 'voc-hsk1-04',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    isOfficialHsk1: true,
    topic: 'Chào hỏi & Giao tiếp',
    hanzi: '对不起',
    pinyin: 'duìbuqǐ',
    meaningVi: 'Xin lỗi',
    partOfSpeech: 'Động từ / Thán từ',
    examples: [
      {
        hanzi: '对不起，我来晚了。',
        pinyin: 'Duìbuqǐ, wǒ lái wǎn le.',
        meaningVi: 'Xin lỗi, tôi đến muộn rồi.',
      },
    ],
  },
  {
    id: 'voc-hsk1-05',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    isOfficialHsk1: true,
    topic: 'Chào hỏi & Giao tiếp',
    hanzi: '没关系',
    pinyin: 'méi guānxi',
    meaningVi: 'Không sao đâu',
    partOfSpeech: 'Cụm từ cố định',
    examples: [
      {
        hanzi: 'A: 对不起！ B: 没关系。',
        pinyin: 'A: Duìbuqǐ! B: Méi guānxi.',
        meaningVi: 'A: Xin lỗi! B: Không sao đâu.',
      },
    ],
  },
  {
    id: 'voc-hsk1-06',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    isOfficialHsk1: true,
    topic: 'Chào hỏi & Giao tiếp',
    hanzi: '再见',
    pinyin: 'zàijiàn',
    meaningVi: 'Tạm biệt, hẹn gặp lại',
    partOfSpeech: 'Động từ / Thán từ',
    examples: [
      {
        hanzi: '老师，明天见，再见！',
        pinyin: 'Lǎoshī, míngtiān jiàn, zàijiàn!',
        meaningVi: 'Thưa thầy/cô, ngày mai gặp, tạm biệt!',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '再', pinyin: 'zài', meaningVi: 'lại, lần nữa' },
        { morpheme: '见', pinyin: 'jiàn', meaningVi: 'gặp, nhìn thấy' },
      ],
      explanationVi: 'Tái kiến — "Hẹn gặp lại lần nữa".',
      isLiteral: true,
    },
  },
  {
    id: 'voc-hsk1-07',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-2',
    isOfficialHsk1: true,
    topic: 'Đại từ & Con người',
    hanzi: '我',
    pinyin: 'wǒ',
    meaningVi: 'Tôi, mình',
    partOfSpeech: 'Đại từ nhân xưng',
    examples: [
      {
        hanzi: '我是越南人。',
        pinyin: 'Wǒ shì Yuènánrén.',
        meaningVi: 'Tôi là người Việt Nam.',
      },
    ],
  },
  {
    id: 'voc-hsk1-08',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-2',
    isOfficialHsk1: true,
    topic: 'Đại từ & Con người',
    hanzi: '你',
    pinyin: 'nǐ',
    meaningVi: 'Bạn, anh, chị',
    partOfSpeech: 'Đại từ nhân xưng',
    examples: [
      {
        hanzi: '你叫什么名字？',
        pinyin: 'Nǐ jiào shénme míngzi?',
        meaningVi: 'Bạn tên là gì?',
      },
    ],
  },
  {
    id: 'voc-hsk1-09',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-2',
    isOfficialHsk1: true,
    topic: 'Đại từ & Con người',
    hanzi: '他',
    pinyin: 'tā',
    meaningVi: 'Anh ấy, ông ấy',
    partOfSpeech: 'Đại từ nhân xưng',
    examples: [
      {
        hanzi: '他是我的汉语老师。',
        pinyin: 'Tā shì wǒ de Hànyǔ lǎoshī.',
        meaningVi: 'Anh ấy là giáo viên tiếng Trung của tôi.',
      },
    ],
  },
  {
    id: 'voc-hsk1-10',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-2',
    isOfficialHsk1: true,
    topic: 'Đại từ & Con người',
    hanzi: '她',
    pinyin: 'tā',
    meaningVi: 'Cô ấy, bà ấy',
    partOfSpeech: 'Đại từ nhân xưng',
    examples: [
      {
        hanzi: '她是我的好朋友。',
        pinyin: 'Tā shì wǒ de hǎo péngyou.',
        meaningVi: 'Cô ấy là bạn tốt của tôi.',
      },
    ],
  },
  {
    id: 'voc-hsk1-11',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-2',
    isOfficialHsk1: true,
    topic: 'Đại từ & Con người',
    hanzi: '我们',
    pinyin: 'wǒmen',
    meaningVi: 'Chúng tôi, chúng ta',
    partOfSpeech: 'Đại từ nhân xưng',
    examples: [
      {
        hanzi: '我们学习汉语。',
        pinyin: 'Wǒmen xuéxí Hànyǔ.',
        meaningVi: 'Chúng tôi học tiếng Trung.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '我', pinyin: 'wǒ', meaningVi: 'tôi' },
        { morpheme: '们', pinyin: 'men', meaningVi: 'hậu tố chỉ số nhiều cho người' },
      ],
      explanationVi: 'Thêm hậu tố 们 (men - thanh nhẹ) sau đại từ nhân xưng để tạo ngôi số nhiều (我们, 你们, 他们).',
      isLiteral: true,
    },
  },
  {
    id: 'voc-hsk1-12',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-6',
    isOfficialHsk1: true,
    topic: 'Đại từ & Con người',
    hanzi: '学生',
    pinyin: 'xuésheng',
    meaningVi: 'Học sinh, sinh viên',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '我是中国学生。',
        pinyin: 'Wǒ shì Zhōngguó xuésheng.',
        meaningVi: 'Tôi là học sinh Trung Quốc.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '学', pinyin: 'xué', meaningVi: 'học' },
        { morpheme: '生', pinyin: 'shēng', meaningVi: 'người, trò (hậu tố chỉ người theo nghề/việc)' },
      ],
      explanationVi: '学 (học) + 生 (sinh) → 学生 (học sinh, sinh viên). Khi đứng trong từ hai âm tiết, 生 thường đọc thanh nhẹ (xuésheng).',
      isLiteral: true,
    },
  },
  {
    id: 'voc-hsk1-13',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-6',
    isOfficialHsk1: true,
    topic: 'Đại từ & Con người',
    hanzi: '老师',
    pinyin: 'lǎoshī',
    meaningVi: 'Giáo viên, thầy/cô giáo',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '王老师在学校。',
        pinyin: 'Wáng lǎoshī zài xuéxiào.',
        meaningVi: 'Thầy/Cô Vương đang ở trường.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '老', pinyin: 'lǎo', meaningVi: 'tiền tố kính trọng / giàu kinh nghiệm' },
        { morpheme: '师', pinyin: 'shī', meaningVi: 'thầy dạy (sư)' },
      ],
      explanationVi: 'Không được dịch máy móc là "thầy giáo già"! Tiền tố 老 (lǎo) ở đây mang sắc thái tôn trọng nghề dạy học, dùng cho cả giáo viên trẻ.',
      isLiteral: false,
    },
  },
  {
    id: 'voc-hsk1-14',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-3',
    isOfficialHsk1: true,
    topic: 'Đại từ & Con người',
    hanzi: '朋友',
    pinyin: 'péngyou',
    meaningVi: 'Bạn bè, người bạn',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '我有一个中国朋友。',
        pinyin: 'Wǒ yǒu yí gè Zhōngguó péngyou.',
        meaningVi: 'Tôi có một người bạn Trung Quốc.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '朋', pinyin: 'péng', meaningVi: 'bạn đồng môn (bằng)' },
        { morpheme: '友', pinyin: 'yǒu', meaningVi: 'bạn thân hữu (hữu)' },
      ],
      explanationVi: 'Từ ghép đẳng lập 朋 + 友 (bằng hữu) kết hợp hai hình vị cùng trường nghĩa "bạn bè".',
      isLiteral: true,
    },
  },
  {
    id: 'voc-hsk1-15',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-3',
    isOfficialHsk1: true,
    topic: 'Gia đình & Đời sống',
    hanzi: '家',
    pinyin: 'jiā',
    meaningVi: 'Nhà, gia đình',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '我家有四个人。',
        pinyin: 'Wǒ jiā yǒu sì gè rén.',
        meaningVi: 'Nhà tôi có bốn người.',
      },
    ],
  },
  {
    id: 'voc-hsk1-16',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-2',
    isOfficialHsk1: true,
    topic: 'Địa điểm & Quốc gia',
    hanzi: '中国',
    pinyin: 'Zhōngguó',
    meaningVi: 'Trung Quốc',
    partOfSpeech: 'Danh từ riêng',
    examples: [
      {
        hanzi: '我想去中国学习汉语。',
        pinyin: 'Wǒ xiǎng qù Zhōngguó xuéxí Hànyǔ.',
        meaningVi: 'Tôi muốn đi Trung Quốc học tiếng Trung.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '中', pinyin: 'zhōng', meaningVi: 'ở giữa, trung tâm' },
        { morpheme: '国', pinyin: 'guó', meaningVi: 'quốc gia, đất nước' },
      ],
      explanationVi: 'Trung Quốc. Hình vị 国 (quốc) xuất hiện trong nhiều tên nước như 美国 (Mỹ), 英国 (Anh), 法国 (Pháp).',
      isLiteral: true,
    },
  },
  {
    id: 'voc-hsk1-17',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-6',
    isOfficialHsk1: true,
    topic: 'Học tập & Ngôn ngữ',
    hanzi: '汉语',
    pinyin: 'Hànyǔ',
    meaningVi: 'Tiếng Trung (tiếng Hán)',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '我喜欢学习汉语。',
        pinyin: 'Wǒ xǐhuan xuéxí Hànyǔ.',
        meaningVi: 'Tôi thích học tiếng Trung.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '汉', pinyin: 'Hàn', meaningVi: 'dân tộc Hán' },
        { morpheme: '语', pinyin: 'yǔ', meaningVi: 'ngôn ngữ, tiếng nói' },
      ],
      explanationVi: '汉 (Hán) + 语 (ngữ) → 汉语 (ngôn ngữ Hán / tiếng Trung).',
      isLiteral: true,
    },
  },
  {
    id: 'voc-hsk1-18',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-6',
    isOfficialHsk1: true,
    topic: 'Học tập & Ngôn ngữ',
    hanzi: '学习',
    pinyin: 'xuéxí',
    meaningVi: 'Học, học tập',
    partOfSpeech: 'Động từ',
    examples: [
      {
        hanzi: '你在学习什么？',
        pinyin: 'Nǐ zài xuéxí shénme?',
        meaningVi: 'Bạn đang học gì vậy?',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '学', pinyin: 'xué', meaningVi: 'học hỏi kiến thức mới' },
        { morpheme: '习', pinyin: 'xí', meaningVi: 'ôn tập, thực hành (tập)' },
      ],
      explanationVi: 'Học và ôn luyện/thực hành kết hợp thành từ hai âm tiết "học tập".',
      isLiteral: true,
    },
  },
  {
    id: 'voc-hsk1-19',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-6',
    isOfficialHsk1: true,
    topic: 'Học tập & Ngôn ngữ',
    hanzi: '书',
    pinyin: 'shū',
    meaningVi: 'Sách',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '这是一本汉语书。',
        pinyin: 'Zhè shì yì běn Hànyǔ shū.',
        meaningVi: 'Đây là một quyển sách tiếng Trung.',
      },
    ],
  },
  {
    id: 'voc-hsk1-20',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-6',
    isOfficialHsk1: true,
    topic: 'Học tập & Ngôn ngữ',
    hanzi: '看',
    pinyin: 'kàn',
    meaningVi: 'Xem, nhìn, đọc (sách)',
    partOfSpeech: 'Động từ',
    examples: [
      {
        hanzi: '我喜欢看书。',
        pinyin: 'Wǒ xǐhuan kàn shū.',
        meaningVi: 'Tôi thích đọc sách.',
      },
    ],
  },
  {
    id: 'voc-hsk1-21',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-8',
    isOfficialHsk1: true,
    topic: 'Ăn uống & Sinh hoạt',
    hanzi: '吃',
    pinyin: 'chī',
    meaningVi: 'Ăn',
    partOfSpeech: 'Động từ',
    examples: [
      {
        hanzi: '你想吃什么？',
        pinyin: 'Nǐ xiǎng chī shénme?',
        meaningVi: 'Bạn muốn ăn gì?',
      },
    ],
  },
  {
    id: 'voc-hsk1-22',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-8',
    isOfficialHsk1: true,
    topic: 'Ăn uống & Sinh hoạt',
    hanzi: '喝',
    pinyin: 'hē',
    meaningVi: 'Uống',
    partOfSpeech: 'Động từ',
    examples: [
      {
        hanzi: '请喝茶。',
        pinyin: 'Qǐng hē chá.',
        meaningVi: 'Mời uống trà.',
      },
    ],
  },
  {
    id: 'voc-hsk1-23',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-8',
    isOfficialHsk1: true,
    topic: 'Ăn uống & Sinh hoạt',
    hanzi: '茶',
    pinyin: 'chá',
    meaningVi: 'Trà',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '我爸爸喜欢喝中国茶。',
        pinyin: 'Wǒ bàba xǐhuan hē Zhōngguó chá.',
        meaningVi: 'Bố tôi thích uống trà Trung Quốc.',
      },
    ],
  },
  {
    id: 'voc-hsk1-24',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-8',
    isOfficialHsk1: true,
    topic: 'Ăn uống & Sinh hoạt',
    hanzi: '水',
    pinyin: 'shuǐ',
    meaningVi: 'Nước',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '我想喝一点儿水。',
        pinyin: 'Wǒ xiǎng hē yìdiǎnr shuǐ.',
        meaningVi: 'Tôi muốn uống một chút nước.',
      },
    ],
  },
  {
    id: 'voc-hsk1-25',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-8',
    isOfficialHsk1: true,
    topic: 'Ăn uống & Sinh hoạt',
    hanzi: '米饭',
    pinyin: 'mǐfàn',
    meaningVi: 'Cơm',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '中午我吃米饭。',
        pinyin: 'Zhōngwǔ wǒ chī mǐfàn.',
        meaningVi: 'Buổi trưa tôi ăn cơm.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '米', pinyin: 'mǐ', meaningVi: 'hạt gạo (mễ)' },
        { morpheme: '饭', pinyin: 'fàn', meaningVi: 'cơm nấu chín, bữa ăn (phạn)' },
      ],
      explanationVi: '米 (gạo) + 饭 (cơm/đồ ăn nấu chín) → 米饭 (cơm trắng nấu từ gạo).',
      isLiteral: true,
    },
  },
  {
    id: 'voc-hsk1-26',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-7',
    isOfficialHsk1: false,
    topic: 'Đời sống & Công nghệ',
    hanzi: '电话',
    pinyin: 'diànhuà',
    meaningVi: 'Điện thoại',
    partOfSpeech: 'Danh từ (Bổ trợ)',
    examples: [
      {
        hanzi: '我妈妈在打电话。',
        pinyin: 'Wǒ māma zài dǎ diànhuà.',
        meaningVi: 'Mẹ tôi đang gọi điện thoại.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '电', pinyin: 'diàn', meaningVi: 'điện, tia chớp' },
        { morpheme: '话', pinyin: 'huà', meaningVi: 'lời nói, thoại' },
      ],
      explanationVi: '电 (điện) + 话 (lời nói) → 电话 (thiết bị truyền lời nói bằng điện = điện thoại). Từ ghép hiện đại không nên hiểu rời rạc từng chữ.',
      isLiteral: false,
    },
    usageNoteVi: 'Danh từ bổ trợ hữu ích (trong bảng HSK 1 chính thức, mục chính thức là cụm động từ 打电话 dǎ diànhuà).',
  },
  {
    id: 'voc-hsk1-27',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-7',
    isOfficialHsk1: true,
    topic: 'Đời sống & Công nghệ',
    hanzi: '电脑',
    pinyin: 'diànnǎo',
    meaningVi: 'Máy vi tính',
    partOfSpeech: 'Danh từ',
    examples: [
      {
        hanzi: '桌子上有一个电脑。',
        pinyin: 'Zhuōzi shàng yǒu yí gè diànnǎo.',
        meaningVi: 'Trên bàn có một chiếc máy tính.',
      },
    ],
    wordFormation: {
      components: [
        { morpheme: '电', pinyin: 'diàn', meaningVi: 'điện' },
        { morpheme: '脑', pinyin: 'nǎo', meaningVi: 'bộ não' },
      ],
      explanationVi: 'Nghĩa đen từng chữ là "bộ não chạy bằng điện", nhưng nghĩa từ vựng hoàn chỉnh là "máy vi tính". Ví dụ điển hình cho thấy từ ghép tiếng Trung không thể luôn dịch từng chữ theo nghĩa đen!',
      isLiteral: false,
    },
  },
  {
    id: 'voc-hsk1-28',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-5',
    isOfficialHsk1: true,
    topic: 'Thời gian & Lịch trình',
    hanzi: '今天',
    pinyin: 'jīntiān',
    meaningVi: 'Hôm nay',
    partOfSpeech: 'Danh từ chỉ thời gian',
    examples: [
      {
        hanzi: '今天天气很好。',
        pinyin: 'Jīntiān tiānqì hěn hǎo.',
        meaningVi: 'Thời tiết hôm nay rất đẹp.',
      },
    ],
  },
  {
    id: 'voc-hsk1-29',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-5',
    isOfficialHsk1: true,
    topic: 'Thời gian & Lịch trình',
    hanzi: '明天',
    pinyin: 'míngtiān',
    meaningVi: 'Ngày mai',
    partOfSpeech: 'Danh từ chỉ thời gian',
    examples: [
      {
        hanzi: '明天我去学校。',
        pinyin: 'Míngtiān wǒ qù xuéxiào.',
        meaningVi: 'Ngày mai tôi đi đến trường.',
      },
    ],
  },
  {
    id: 'voc-hsk1-30',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-5',
    isOfficialHsk1: false,
    topic: 'Thời gian & Lịch trình',
    hanzi: '每天',
    pinyin: 'měitiān',
    meaningVi: 'Mỗi ngày, hằng ngày',
    partOfSpeech: 'Đại từ thời gian (Bổ trợ · HSK 2)',
    examples: [
      {
        hanzi: '我每天都喝茶。',
        pinyin: 'Wǒ měitiān dōu hē chá.',
        meaningVi: 'Mỗi ngày tôi đều uống trà.',
      },
    ],
    usageNoteVi: 'Từ bổ trợ thuộc khung HSK 2 (được giữ nguyên ID từ bản khởi đầu để bảo toàn tiến độ ôn tập của người học, không tính vào mốc 150 từ HSK 1 chính thức).',
  },
  {
    id: 'voc-hsk1-31',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    isOfficialHsk1: true,
    topic: 'Ngữ pháp & Động từ cốt lõi',
    hanzi: '是',
    pinyin: 'shì',
    meaningVi: 'Là (động từ hệ từ)',
    partOfSpeech: 'Động từ',
    examples: [
      {
        hanzi: '我是学生。',
        pinyin: 'Wǒ shì xuésheng.',
        meaningVi: 'Tôi là học sinh.',
      },
    ],
  },
  {
    id: 'voc-hsk1-32',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    isOfficialHsk1: true,
    topic: 'Ngữ pháp & Động từ cốt lõi',
    hanzi: '不',
    pinyin: 'bù',
    meaningVi: 'Không (phó từ phủ định)',
    partOfSpeech: 'Phó từ',
    examples: [
      {
        hanzi: '我不是老师，我是学生。',
        pinyin: 'Wǒ bú shì lǎoshī, wǒ shì xuésheng.',
        meaningVi: 'Tôi không phải là giáo viên, tôi là học sinh.',
      },
    ],
    usageNoteVi: 'Pinyin từ điển là bù (Thanh 4). Khi đứng trước âm tiết Thanh 4 (như 是, 去, 客气), phát âm biến điệu thành Thanh 2 (bú).',
  },
  {
    id: 'voc-hsk1-33',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-11',
    isOfficialHsk1: true,
    topic: 'Di chuyển & Giao thông',
    hanzi: '去',
    pinyin: 'qù',
    meaningVi: 'Đi, đi đến',
    partOfSpeech: 'Động từ',
    examples: [
      {
        hanzi: '明天我去北京。',
        pinyin: 'Míngtiān wǒ qù Běijīng.',
        meaningVi: 'Ngày mai tôi đi Bắc Kinh.',
      },
    ],
  },
  {
    id: 'voc-hsk1-34',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-13',
    isOfficialHsk1: true,
    topic: 'Sở thích & Ý định',
    hanzi: '喜欢',
    pinyin: 'xǐhuan',
    meaningVi: 'Thích',
    partOfSpeech: 'Động từ tâm lý',
    examples: [
      {
        hanzi: '我喜欢喝中国茶。',
        pinyin: 'Wǒ xǐhuan hē Zhōngguó chá.',
        meaningVi: 'Tôi thích uống trà Trung Quốc.',
      },
    ],
  },
];

const RAW_COMBINED_HSK1_VOCABULARY: VocabularyItem[] = [
  ...STARTER_HSK1_VOCABULARY,
  ...HSK1_VOCAB_EXPANSION,
];

/**
 * Complete HSK 1 vocabulary dataset (153 total entries — preserved intact with exact stable IDs):
 * - Exactly 150 unique official HSK 2.0 (Hanban 2012) Level 1 entries (`isOfficialHsk1 === true`)
 * - 3 preserved supplementary beginner expressions (`isOfficialHsk1 === false`)
 * - Selected everyday entries also link to Essential Chinese categories via `essentialCategories`
 *   WITHOUT creating duplicate IDs or altering HSK 1 official counts.
 */
export const HSK1_VOCABULARY: VocabularyItem[] = RAW_COMBINED_HSK1_VOCABULARY.map(
  (item) => {
    const linkedEssentialCats = EXISTING_ESSENTIAL_LINK_MAP[item.id];
    return {
      ...item,
      pinyinSearchable: item.pinyinSearchable || stripPinyinTones(item.pinyin),
      vocabularyCategory:
        item.isOfficialHsk1 === true ? 'hsk1_official' : 'supplementary',
      ...(linkedEssentialCats
        ? {
            isEssentialChinese: true,
            essentialCategories: linkedEssentialCats,
          }
        : {}),
    };
  }
);

export const OFFICIAL_HSK1_VOCABULARY: VocabularyItem[] =
  HSK1_VOCABULARY.filter((item) => item.isOfficialHsk1 === true);

export const SUPPLEMENTARY_HSK1_VOCABULARY: VocabularyItem[] =
  HSK1_VOCABULARY.filter((item) => item.isOfficialHsk1 === false);

export const OFFICIAL_HSK1_VOCAB_ID_SET = new Set<string>(
  OFFICIAL_HSK1_VOCABULARY.map((item) => item.id)
);

export const SUPPLEMENTARY_HSK1_VOCAB_ID_SET = new Set<string>(
  SUPPLEMENTARY_HSK1_VOCABULARY.map((item) => item.id)
);

/**
 * Normalized 105 brand-new Essential Chinese everyday communication entries (`voc-ess-001` .. `voc-ess-105`).
 */
export const ESSENTIAL_CHINESE_NEW_ENTRIES: VocabularyItem[] =
  ESSENTIAL_CHINESE_NEW_VOCABULARY.map((item) => ({
    ...item,
    isOfficialHsk1: false,
    vocabularyCategory: 'essential_chinese',
    isEssentialChinese: true,
    pinyinSearchable: item.pinyinSearchable || stripPinyinTones(item.pinyin),
  }));

/**
 * Full unified vocabulary catalog across Chinese Beginner (258 unique entries):
 * - 150 Official HSK 1
 * - 3 Supplementary HSK 1
 * - 105 New Essential Chinese everyday communication words & phrases
 */
export const ALL_VOCABULARY: VocabularyItem[] = [
  ...HSK1_VOCABULARY,
  ...ESSENTIAL_CHINESE_NEW_ENTRIES,
];

/**
 * Complete Essential Chinese view (113 entries: 105 brand-new + 8 linked existing everyday phrases).
 * Every entry has a single stable ID; linked HSK 1 entries retain their original `voc-hsk1-*` IDs.
 */
export const ESSENTIAL_CHINESE_VOCABULARY: VocabularyItem[] = ALL_VOCABULARY.filter(
  (item) => item.isEssentialChinese === true
);

export const ESSENTIAL_CHINESE_VOCAB_ID_SET = new Set<string>(
  ESSENTIAL_CHINESE_VOCABULARY.map((item) => item.id)
);

export const ESSENTIAL_CHINESE_NEW_VOCAB_ID_SET = new Set<string>(
  ESSENTIAL_CHINESE_NEW_ENTRIES.map((item) => item.id)
);

export { ESSENTIAL_CHINESE_CATEGORIES, EXISTING_ESSENTIAL_LINK_MAP };
