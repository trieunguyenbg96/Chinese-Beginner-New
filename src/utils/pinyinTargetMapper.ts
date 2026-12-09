import {
  DialogueTurn,
  HanziComponentItem,
  LessonExample,
  PronunciationTarget,
  RolePlayPrompt,
  VocabExample,
  VocabularyItem,
} from '../types/curriculum';
import { HSK1_VOCABULARY } from '../data/vocabData';

export interface LexiconEntry {
  hanzi: string;
  pinyin: string;
  spokenPinyin?: string;
  meaningVi: string;
}

/**
 * Verified lexicon of all words, morphemes, phrases, and sentence tokens in Chinese Beginner.
 * Used for deterministic, non-regex-guessing mapping of pronunciation targets.
 */
export const CURRICULUM_LEXICON: Record<string, LexiconEntry> = {
  // Official HSK 1 Vocabulary & Supplementary Phrases
  我: { hanzi: '我', pinyin: 'wǒ', meaningVi: 'Tôi, mình' },
  你: { hanzi: '你', pinyin: 'nǐ', meaningVi: 'Bạn, anh, chị' },
  他: { hanzi: '他', pinyin: 'tā', meaningVi: 'Anh ấy, ông ấy' },
  她: { hanzi: '她', pinyin: 'tā', meaningVi: 'Cô ấy, bà ấy' },
  我们: { hanzi: '我们', pinyin: 'wǒmen', meaningVi: 'Chúng tôi, chúng ta' },
  你们: { hanzi: '你们', pinyin: 'nǐmen', meaningVi: 'Các bạn' },
  他们: { hanzi: '他们', pinyin: 'tāmen', meaningVi: 'Họ, bọn họ' },
  好: { hanzi: '好', pinyin: 'hǎo', meaningVi: 'Tốt, khỏe' },
  你好: {
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    spokenPinyin: 'ní hǎo',
    meaningVi: 'Xin chào',
  },
  是: { hanzi: '是', pinyin: 'shì', meaningVi: 'Là, đúng' },
  不: { hanzi: '不', pinyin: 'bù', meaningVi: 'Không' },
  不是: {
    hanzi: '不是',
    pinyin: 'bù shì',
    spokenPinyin: 'bú shì',
    meaningVi: 'Không phải',
  },
  不去: {
    hanzi: '不去',
    pinyin: 'bù qù',
    spokenPinyin: 'bú qù',
    meaningVi: 'Không đi',
  },
  不吃: { hanzi: '不吃', pinyin: 'bù chī', meaningVi: 'Không ăn' },
  不喝: { hanzi: '不喝', pinyin: 'bù hē', meaningVi: 'Không uống' },
  不来: { hanzi: '不来', pinyin: 'bù lái', meaningVi: 'Không đến' },
  不好: { hanzi: '不好', pinyin: 'bù hǎo', meaningVi: 'Không tốt' },
  不客气: {
    hanzi: '不客气',
    pinyin: 'bù kèqi',
    spokenPinyin: 'bú kèqi',
    meaningVi: 'Đừng khách sáo',
  },
  老师: { hanzi: '老师', pinyin: 'lǎoshī', meaningVi: 'Giáo viên, thầy cô' },
  学生: {
    hanzi: '学生',
    pinyin: 'xuésheng',
    meaningVi: 'Học sinh, sinh viên',
  },
  吗: { hanzi: '吗', pinyin: 'ma', meaningVi: 'Trợ từ nghi vấn (phải không?)' },
  呢: { hanzi: '呢', pinyin: 'ne', meaningVi: 'Trợ từ nghi vấn (còn... thì sao?)' },
  吧: { hanzi: '吧', pinyin: 'ba', meaningVi: 'Trợ từ ngữ khí (nhé, đi)' },
  的: { hanzi: '的', pinyin: 'de', meaningVi: 'Của (trợ từ sở hữu)' },
  我的: { hanzi: '我的', pinyin: 'wǒ de', meaningVi: 'Của tôi' },
  谢谢: { hanzi: '谢谢', pinyin: 'xièxie', meaningVi: 'Cảm ơn' },
  谢谢你: { hanzi: '谢谢你', pinyin: 'xièxie nǐ', meaningVi: 'Cảm ơn bạn' },
  再见: { hanzi: '再见', pinyin: 'zàijiàn', meaningVi: 'Tạm biệt' },
  请: { hanzi: '请', pinyin: 'qǐng', meaningVi: 'Xin, mời' },
  问: { hanzi: '问', pinyin: 'wèn', meaningVi: 'Hỏi' },
  请问: { hanzi: '请问', pinyin: 'qǐngwèn', meaningVi: 'Xin hỏi' },
  对不起: { hanzi: '对不起', pinyin: 'duìbuqǐ', meaningVi: 'Xin lỗi' },
  没关系: { hanzi: '没关系', pinyin: 'méi guānxi', meaningVi: 'Không sao đâu' },
  中国: { hanzi: '中国', pinyin: 'Zhōngguó', meaningVi: 'Trung Quốc' },
  美国: { hanzi: '美国', pinyin: 'Měiguó', meaningVi: 'Nước Mỹ' },
  汉语: { hanzi: '汉语', pinyin: 'Hànyǔ', meaningVi: 'Tiếng Trung (tiếng Hán)' },
  学习: { hanzi: '学习', pinyin: 'xuéxí', meaningVi: 'Học, học tập' },
  喜欢: { hanzi: '喜欢', pinyin: 'xǐhuan', meaningVi: 'Thích' },
  想: { hanzi: '想', pinyin: 'xiǎng', meaningVi: 'Muốn, nhớ, nghĩ' },
  吃: { hanzi: '吃', pinyin: 'chī', meaningVi: 'Ăn' },
  喝: { hanzi: '喝', pinyin: 'hē', meaningVi: 'Uống' },
  茶: { hanzi: '茶', pinyin: 'chá', meaningVi: 'Trà' },
  中国茶: {
    hanzi: '中国茶',
    pinyin: 'Zhōngguó chá',
    meaningVi: 'Trà Trung Quốc',
  },
  水: { hanzi: '水', pinyin: 'shuǐ', meaningVi: 'Nước' },
  米饭: { hanzi: '米饭', pinyin: 'mǐfàn', meaningVi: 'Cơm' },
  看: { hanzi: '看', pinyin: 'kàn', meaningVi: 'Nhìn, xem, đọc' },
  书: { hanzi: '书', pinyin: 'shū', meaningVi: 'Sách' },
  看书: { hanzi: '看书', pinyin: 'kàn shū', meaningVi: 'Đọc sách' },
  去: { hanzi: '去', pinyin: 'qù', meaningVi: 'Đi' },
  来: { hanzi: '来', pinyin: 'lái', meaningVi: 'Đến' },
  学校: { hanzi: '学校', pinyin: 'xuéxiào', meaningVi: 'Trường học' },
  家: { hanzi: '家', pinyin: 'jiā', meaningVi: 'Nhà, gia đình' },
  在: { hanzi: '在', pinyin: 'zài', meaningVi: 'Ở, đang' },
  在家: { hanzi: '在家', pinyin: 'zài jiā', meaningVi: 'Ở nhà' },
  工作: { hanzi: '工作', pinyin: 'gōngzuò', meaningVi: 'Làm việc, công việc' },
  今天: { hanzi: '今天', pinyin: 'jīntiān', meaningVi: 'Hôm nay' },
  明天: { hanzi: '明天', pinyin: 'míngtiān', meaningVi: 'Ngày mai' },
  昨天: { hanzi: '昨天', pinyin: 'zuótiān', meaningVi: 'Hôm qua' },
  每天: { hanzi: '每天', pinyin: 'měitiān', meaningVi: 'Mỗi ngày' },
  现在: { hanzi: '现在', pinyin: 'xiànzài', meaningVi: 'Bây giờ, hiện tại' },
  中午: { hanzi: '中午', pinyin: 'zhōngwǔ', meaningVi: 'Buổi trưa' },
  朋友: { hanzi: '朋友', pinyin: 'péngyou', meaningVi: 'Bạn bè' },
  爸爸: { hanzi: '爸爸', pinyin: 'bàba', meaningVi: 'Bố, ba' },
  妈妈: { hanzi: '妈妈', pinyin: 'māma', meaningVi: 'Mẹ, má' },
  儿子: { hanzi: '儿子', pinyin: 'érzi', meaningVi: 'Con trai' },
  女儿: { hanzi: '女儿', pinyin: "nǚ'ér", meaningVi: 'Con gái' },
  什么: { hanzi: '什么', pinyin: 'shénme', meaningVi: 'Cái gì, gì' },
  谁: { hanzi: '谁', pinyin: 'shéi', meaningVi: 'Ai' },
  哪儿: { hanzi: '哪儿', pinyin: 'nǎr', meaningVi: 'Ở đâu' },
  很: { hanzi: '很', pinyin: 'hěn', meaningVi: 'Rất' },
  很好: {
    hanzi: '很好',
    pinyin: 'hěn hǎo',
    spokenPinyin: 'hén hǎo',
    meaningVi: 'Rất khỏe, rất tốt',
  },
  很冷: {
    hanzi: '很冷',
    pinyin: 'hěn lěng',
    spokenPinyin: 'hén lěng',
    meaningVi: 'Rất lạnh',
  },
  高兴: { hanzi: '高兴', pinyin: 'gāoxìng', meaningVi: 'Vui vẻ, phấn khởi' },
  认识: { hanzi: '认识', pinyin: 'rènshi', meaningVi: 'Quen biết, làm quen' },
  也: { hanzi: '也', pinyin: 'yě', meaningVi: 'Cũng' },
  都: { hanzi: '都', pinyin: 'dōu', meaningVi: 'Đều' },
  和: { hanzi: '和', pinyin: 'hé', meaningVi: 'Và, với' },
  还是: { hanzi: '还是', pinyin: 'háishi', meaningVi: 'Hay là' },
  一起: {
    hanzi: '一起',
    pinyin: 'yīqǐ',
    spokenPinyin: 'yìqǐ',
    meaningVi: 'Cùng nhau',
  },
  喂: { hanzi: '喂', pinyin: 'wèi', meaningVi: 'Alo' },
  下个星期: {
    hanzi: '下个星期',
    pinyin: 'xià gè xīngqī',
    meaningVi: 'Tuần sau',
  },
  见: { hanzi: '见', pinyin: 'jiàn', meaningVi: 'Gặp, thấy' },
  水果: {
    hanzi: '水果',
    pinyin: 'shuǐguǒ',
    spokenPinyin: 'shuíguǒ',
    meaningVi: 'Hoa quả, trái cây',
  },
  杯子: { hanzi: '杯子', pinyin: 'bēizi', meaningVi: 'Cái cốc, cái ly' },
  饭店: { hanzi: '饭店', pinyin: 'fàndiàn', meaningVi: 'Nhà hàng, khách sạn' },
  飞机: { hanzi: '飞机', pinyin: 'fēijī', meaningVi: 'Máy bay' },
  出租车: { hanzi: '出租车', pinyin: 'chūzūchē', meaningVi: 'Xe taxi' },
  电脑: { hanzi: '电脑', pinyin: 'diànnǎo', meaningVi: 'Máy tính' },
  电视: { hanzi: '电视', pinyin: 'diànshì', meaningVi: 'Ti vi' },
  电影: { hanzi: '电影', pinyin: 'diànyǐng', meaningVi: 'Phim điện ảnh' },
  天气: { hanzi: '天气', pinyin: 'tiānqì', meaningVi: 'Thời tiết' },
  一点儿: {
    hanzi: '一点儿',
    pinyin: 'yīdiǎnr',
    spokenPinyin: 'yìdiǎnr',
    meaningVi: 'Một chút',
  },
  一: { hanzi: '一', pinyin: 'yī', meaningVi: 'Số 1' },
  二: { hanzi: '二', pinyin: 'èr', meaningVi: 'Số 2' },
  三: { hanzi: '三', pinyin: 'sān', meaningVi: 'Số 3' },
  四: { hanzi: '四', pinyin: 'sì', meaningVi: 'Số 4' },
  五: { hanzi: '五', pinyin: 'wǔ', meaningVi: 'Số 5' },
  六: { hanzi: '六', pinyin: 'liù', meaningVi: 'Số 6' },
  七: { hanzi: '七', pinyin: 'qī', meaningVi: 'Số 7' },
  八: { hanzi: '八', pinyin: 'bā', meaningVi: 'Số 8' },
  九: { hanzi: '九', pinyin: 'jiǔ', meaningVi: 'Số 9' },
  十: { hanzi: '十', pinyin: 'shí', meaningVi: 'Số 10' },
};

// Seed vocabulary items automatically into CURRICULUM_LEXICON
for (const item of HSK1_VOCABULARY) {
  if (!CURRICULUM_LEXICON[item.hanzi]) {
    CURRICULUM_LEXICON[item.hanzi] = {
      hanzi: item.hanzi,
      pinyin: item.pinyin,
      meaningVi: item.meaningVi,
    };
  }
  if (item.wordFormation) {
    for (const part of item.wordFormation.components) {
      if (!CURRICULUM_LEXICON[part.morpheme]) {
        CURRICULUM_LEXICON[part.morpheme] = {
          hanzi: part.morpheme,
          pinyin: part.pinyin,
          meaningVi: part.meaningVi,
        };
      }
    }
  }
}

export function getVocabPronunciationTarget(
  vocab: VocabularyItem
): PronunciationTarget {
  return {
    id: `vocab-target-${vocab.id}`,
    displayText: vocab.pinyin,
    pinyin: vocab.pinyin,
    hanzi: vocab.hanzi,
    meaningVi: vocab.meaningVi,
    audioType: 'word',
    audioAsset: vocab.audioAsset,
  };
}

export function getWordFormationTargets(vocab: VocabularyItem): {
  components: PronunciationTarget[];
  compound: PronunciationTarget;
} | null {
  if (!vocab.wordFormation) return null;
  const components: PronunciationTarget[] = vocab.wordFormation.components.map(
    (part, idx) => ({
      id: `wf-part-${vocab.id}-${idx}`,
      displayText: part.pinyin,
      pinyin: part.pinyin,
      hanzi: part.morpheme,
      meaningVi: part.meaningVi,
      audioType: 'syllable',
    })
  );
  const compound: PronunciationTarget = {
    id: `wf-compound-${vocab.id}`,
    displayText: vocab.pinyin,
    pinyin: vocab.pinyin,
    hanzi: vocab.hanzi,
    meaningVi: vocab.meaningVi,
    audioType: 'word',
    audioAsset: vocab.audioAsset,
  };
  return { components, compound };
}

/**
 * Maps a Sentence Builder Hanzi token (e.g. '我', '每天', '学习', '汉语') to its individual PronunciationTarget.
 * Returns null for punctuation ('。', '？', '！', '，').
 */
export function getSentenceTokenTarget(
  exerciseId: string,
  tokenIndex: number,
  hanziToken: string
): PronunciationTarget | null {
  const clean = hanziToken.trim();
  if (!clean || /^[。？！，、,.?!]+$/.test(clean)) {
    return null;
  }
  const entry = CURRICULUM_LEXICON[clean];
  return {
    id: `sent-tok-${exerciseId}-${tokenIndex}-${clean}`,
    displayText: entry ? entry.spokenPinyin || entry.pinyin : clean,
    pinyin: entry ? entry.pinyin : clean,
    spokenPinyin: entry?.spokenPinyin,
    hanzi: clean,
    meaningVi: entry?.meaningVi,
    audioType: 'word',
  };
}

/**
 * Explicit word/phrase segmentation for all Dialogue Turns in ConversationsView.
 */
const DIALOGUE_TURN_SEGMENTS: Record<
  string,
  { hanzi: string; displayText: string; pinyin: string; spokenPinyin?: string; meaningVi: string }[]
> = {
  't-1-1': [
    { hanzi: '你好', displayText: 'Ní hǎo!', pinyin: 'nǐ hǎo', spokenPinyin: 'ní hǎo', meaningVi: 'Xin chào' },
    { hanzi: '我', displayText: 'Wǒ', pinyin: 'wǒ', meaningVi: 'Tôi' },
    { hanzi: '是', displayText: 'shì', pinyin: 'shì', meaningVi: 'là' },
    { hanzi: '学生', displayText: 'xuésheng.', pinyin: 'xuésheng', meaningVi: 'học sinh' },
    { hanzi: '请问', displayText: 'Qǐngwèn,', pinyin: 'qǐngwèn', meaningVi: 'Xin hỏi' },
    { hanzi: '你', displayText: 'nǐ', pinyin: 'nǐ', meaningVi: 'bạn' },
    { hanzi: '是', displayText: 'shì', pinyin: 'shì', meaningVi: 'là' },
    { hanzi: '老师', displayText: 'lǎoshī', pinyin: 'lǎoshī', meaningVi: 'giáo viên' },
    { hanzi: '吗', displayText: 'ma?', pinyin: 'ma', meaningVi: 'phải không?' },
  ],
  't-1-2': [
    { hanzi: '你好', displayText: 'Ní hǎo!', pinyin: 'nǐ hǎo', spokenPinyin: 'ní hǎo', meaningVi: 'Xin chào' },
    { hanzi: '我', displayText: 'Wǒ', pinyin: 'wǒ', meaningVi: 'Mình' },
    { hanzi: '不是', displayText: 'bú shì', pinyin: 'bù shì', spokenPinyin: 'bú shì', meaningVi: 'không phải là' },
    { hanzi: '老师', displayText: 'lǎoshī,', pinyin: 'lǎoshī', meaningVi: 'giáo viên' },
    { hanzi: '我', displayText: 'wǒ', pinyin: 'wǒ', meaningVi: 'mình' },
    { hanzi: '也', displayText: 'yě', pinyin: 'yě', meaningVi: 'cũng' },
    { hanzi: '是', displayText: 'shì', pinyin: 'shì', meaningVi: 'là' },
    { hanzi: '学生', displayText: 'xuésheng.', pinyin: 'xuésheng', meaningVi: 'sinh viên' },
  ],
  't-1-3': [
    { hanzi: '你', displayText: 'Nǐ', pinyin: 'nǐ', meaningVi: 'Bạn' },
    { hanzi: '每天', displayText: 'měitiān', pinyin: 'měitiān', meaningVi: 'mỗi ngày' },
    { hanzi: '学习', displayText: 'xuéxí', pinyin: 'xuéxí', meaningVi: 'học' },
    { hanzi: '什么', displayText: 'shénme?', pinyin: 'shénme', meaningVi: 'cái gì?' },
  ],
  't-1-4': [
    { hanzi: '我', displayText: 'Wǒ', pinyin: 'wǒ', meaningVi: 'Mình' },
    { hanzi: '每天', displayText: 'měitiān', pinyin: 'měitiān', meaningVi: 'mỗi ngày' },
    { hanzi: '学习', displayText: 'xuéxí', pinyin: 'xuéxí', meaningVi: 'học' },
    { hanzi: '汉语', displayText: 'Hànyǔ', pinyin: 'Hànyǔ', meaningVi: 'tiếng Trung' },
    { hanzi: '和', displayText: 'hé', pinyin: 'hé', meaningVi: 'và' },
    { hanzi: '看书', displayText: 'kàn shū.', pinyin: 'kàn shū', meaningVi: 'đọc sách' },
    { hanzi: '认识', displayText: 'Rènshi', pinyin: 'rènshi', meaningVi: 'Làm quen' },
    { hanzi: '你', displayText: 'nǐ', pinyin: 'nǐ', meaningVi: 'bạn' },
    { hanzi: '很', displayText: 'hěn', pinyin: 'hěn', meaningVi: 'rất' },
    { hanzi: '高兴', displayText: 'gāoxìng!', pinyin: 'gāoxìng', meaningVi: 'vui!' },
  ],
  't-2-1': [
    { hanzi: '你', displayText: 'Nǐ', pinyin: 'nǐ', meaningVi: 'Bạn' },
    { hanzi: '想', displayText: 'xiǎng', pinyin: 'xiǎng', meaningVi: 'muốn' },
    { hanzi: '喝', displayText: 'hē', pinyin: 'hē', meaningVi: 'uống' },
    { hanzi: '水', displayText: 'shuǐ', pinyin: 'shuǐ', meaningVi: 'nước' },
    { hanzi: '还是', displayText: 'háishi', pinyin: 'háishi', meaningVi: 'hay là' },
    { hanzi: '喝', displayText: 'hē', pinyin: 'hē', meaningVi: 'uống' },
    { hanzi: '茶', displayText: 'chá?', pinyin: 'chá', meaningVi: 'trà?' },
  ],
  't-2-2': [
    { hanzi: '我', displayText: 'Wǒ', pinyin: 'wǒ', meaningVi: 'Mình' },
    { hanzi: '喜欢', displayText: 'xǐhuan', pinyin: 'xǐhuan', meaningVi: 'thích' },
    { hanzi: '喝', displayText: 'hē', pinyin: 'hē', meaningVi: 'uống' },
    { hanzi: '中国', displayText: 'Zhōngguó', pinyin: 'Zhōngguó', meaningVi: 'Trung Quốc' },
    { hanzi: '茶', displayText: 'chá,', pinyin: 'chá', meaningVi: 'trà' },
    { hanzi: '谢谢', displayText: 'xièxie', pinyin: 'xièxie', meaningVi: 'cảm ơn' },
    { hanzi: '你', displayText: 'nǐ!', pinyin: 'nǐ', meaningVi: 'bạn!' },
  ],
  't-2-3': [
    { hanzi: '不客气', displayText: 'Bú kèqi.', pinyin: 'bù kèqi', spokenPinyin: 'bú kèqi', meaningVi: 'Đừng khách sáo' },
    { hanzi: '今天', displayText: 'Jīntiān', pinyin: 'jīntiān', meaningVi: 'Hôm nay' },
    { hanzi: '中午', displayText: 'zhōngwǔ', pinyin: 'zhōngwǔ', meaningVi: 'buổi trưa' },
    { hanzi: '你', displayText: 'nǐ', pinyin: 'nǐ', meaningVi: 'bạn' },
    { hanzi: '想', displayText: 'xiǎng', pinyin: 'xiǎng', meaningVi: 'muốn' },
    { hanzi: '吃', displayText: 'chī', pinyin: 'chī', meaningVi: 'ăn' },
    { hanzi: '什么', displayText: 'shénme?', pinyin: 'shénme', meaningVi: 'gì?' },
  ],
  't-2-4': [
    { hanzi: '我', displayText: 'Wǒ', pinyin: 'wǒ', meaningVi: 'Mình' },
    { hanzi: '想', displayText: 'xiǎng', pinyin: 'xiǎng', meaningVi: 'muốn' },
    { hanzi: '吃', displayText: 'chī', pinyin: 'chī', meaningVi: 'ăn' },
    { hanzi: '米饭', displayText: 'mǐfàn.', pinyin: 'mǐfàn', meaningVi: 'cơm' },
    { hanzi: '我们', displayText: 'Wǒmen', pinyin: 'wǒmen', meaningVi: 'Chúng ta' },
    { hanzi: '一起', displayText: 'yìqǐ', pinyin: 'yīqǐ', spokenPinyin: 'yìqǐ', meaningVi: 'cùng nhau' },
    { hanzi: '去', displayText: 'qù', pinyin: 'qù', meaningVi: 'đi' },
    { hanzi: '吧', displayText: 'ba!', pinyin: 'ba', meaningVi: 'nhé!' },
  ],
  't-3-1': [
    { hanzi: '喂', displayText: 'Wèi,', pinyin: 'wèi', meaningVi: 'Alo' },
    { hanzi: '你好', displayText: 'ní hǎo!', pinyin: 'nǐ hǎo', spokenPinyin: 'ní hǎo', meaningVi: 'xin chào!' },
    { hanzi: '明天', displayText: 'Míngtiān', pinyin: 'míngtiān', meaningVi: 'Ngày mai' },
    { hanzi: '你', displayText: 'nǐ', pinyin: 'nǐ', meaningVi: 'bạn' },
    { hanzi: '去', displayText: 'qù', pinyin: 'qù', meaningVi: 'đi' },
    { hanzi: '学校', displayText: 'xuéxiào', pinyin: 'xuéxiào', meaningVi: 'trường học' },
    { hanzi: '吗', displayText: 'ma?', pinyin: 'ma', meaningVi: 'không?' },
  ],
  't-3-2': [
    { hanzi: '明天', displayText: 'Míngtiān', pinyin: 'míngtiān', meaningVi: 'Ngày mai' },
    { hanzi: '我', displayText: 'wǒ', pinyin: 'wǒ', meaningVi: 'mình' },
    { hanzi: '去', displayText: 'qù', pinyin: 'qù', meaningVi: 'đi' },
    { hanzi: '学校', displayText: 'xuéxiào', pinyin: 'xuéxiào', meaningVi: 'trường học' },
    { hanzi: '看书', displayText: 'kàn shū.', pinyin: 'kàn shū', meaningVi: 'đọc sách' },
    { hanzi: '你', displayText: 'Nǐ', pinyin: 'nǐ', meaningVi: 'Còn bạn' },
    { hanzi: '呢', displayText: 'ne?', pinyin: 'ne', meaningVi: 'thì sao?' },
  ],
  't-3-3': [
    { hanzi: '对不起', displayText: 'Duìbuqǐ,', pinyin: 'duìbuqǐ', meaningVi: 'Xin lỗi' },
    { hanzi: '明天', displayText: 'míngtiān', pinyin: 'míngtiān', meaningVi: 'ngày mai' },
    { hanzi: '我', displayText: 'wǒ', pinyin: 'wǒ', meaningVi: 'mình' },
    { hanzi: '在家', displayText: 'zài jiā', pinyin: 'zài jiā', meaningVi: 'ở nhà' },
    { hanzi: '工作', displayText: 'gōngzuò,', pinyin: 'gōngzuò', meaningVi: 'làm việc' },
    { hanzi: '不去', displayText: 'bú qù', pinyin: 'bù qù', spokenPinyin: 'bú qù', meaningVi: 'không đi' },
    { hanzi: '学校', displayText: 'xuéxiào.', pinyin: 'xuéxiào', meaningVi: 'trường học' },
  ],
  't-3-4': [
    { hanzi: '没关系', displayText: 'Méi guānxi!', pinyin: 'méi guānxi', meaningVi: 'Không sao đâu!' },
    { hanzi: '我们', displayText: 'Wǒmen', pinyin: 'wǒmen', meaningVi: 'Chúng ta' },
    { hanzi: '下个星期', displayText: 'xià gè xīngqī', pinyin: 'xià gè xīngqī', meaningVi: 'tuần sau' },
    { hanzi: '见', displayText: 'jiàn,', pinyin: 'jiàn', meaningVi: 'gặp' },
    { hanzi: '再见', displayText: 'zàijiàn!', pinyin: 'zàijiàn', meaningVi: 'tạm biệt!' },
  ],
};

export function getDialogueTurnSegments(
  turn: DialogueTurn
): PronunciationTarget[] {
  if (turn.segments && turn.segments.length > 0) {
    return turn.segments;
  }
  const explicit = DIALOGUE_TURN_SEGMENTS[turn.id];
  if (explicit) {
    return explicit.map((seg, idx) => ({
      id: `dlg-seg-${turn.id}-${idx}`,
      displayText: seg.displayText,
      pinyin: seg.pinyin,
      spokenPinyin: seg.spokenPinyin,
      hanzi: seg.hanzi,
      meaningVi: seg.meaningVi,
      audioType: 'word',
    }));
  }
  return [
    {
      id: `dlg-turn-full-${turn.id}`,
      displayText: turn.contextualPinyin || turn.pinyin,
      pinyin: turn.pinyin,
      spokenPinyin: turn.contextualPinyin,
      hanzi: turn.hanzi,
      meaningVi: turn.meaningVi,
      audioType: 'sentence',
    },
  ];
}

const ROLEPLAY_SEGMENTS: Record<
  string,
  { hanzi: string; displayText: string; pinyin: string; spokenPinyin?: string; meaningVi: string }[]
> = {
  'rp-1-1': [
    { hanzi: '你好', displayText: 'Ní hǎo!', pinyin: 'nǐ hǎo', spokenPinyin: 'ní hǎo', meaningVi: 'Xin chào' },
    { hanzi: '我', displayText: 'Wǒ', pinyin: 'wǒ', meaningVi: 'Tôi' },
    { hanzi: '不是', displayText: 'bú shì', pinyin: 'bù shì', spokenPinyin: 'bú shì', meaningVi: 'không phải là' },
    { hanzi: '老师', displayText: 'lǎoshī,', pinyin: 'lǎoshī', meaningVi: 'giáo viên' },
    { hanzi: '我', displayText: 'wǒ', pinyin: 'wǒ', meaningVi: 'tôi' },
    { hanzi: '是', displayText: 'shì', pinyin: 'shì', meaningVi: 'là' },
    { hanzi: '学生', displayText: 'xuésheng.', pinyin: 'xuésheng', meaningVi: 'học sinh' },
  ],
  'rp-2-1': [
    { hanzi: '谢谢', displayText: 'Xièxie!', pinyin: 'xièxie', meaningVi: 'Cảm ơn!' },
    { hanzi: '我', displayText: 'Wǒ', pinyin: 'wǒ', meaningVi: 'Tôi' },
    { hanzi: '喜欢', displayText: 'xǐhuan', pinyin: 'xǐhuan', meaningVi: 'thích' },
    { hanzi: '喝', displayText: 'hē', pinyin: 'hē', meaningVi: 'uống' },
    { hanzi: '中国', displayText: 'Zhōngguó', pinyin: 'Zhōngguó', meaningVi: 'Trung Quốc' },
    { hanzi: '茶', displayText: 'chá.', pinyin: 'chá', meaningVi: 'trà' },
  ],
  'rp-3-1': [
    { hanzi: '没关系', displayText: 'Méi guānxi!', pinyin: 'méi guānxi', meaningVi: 'Không sao đâu!' },
    { hanzi: '再见', displayText: 'Zàijiàn!', pinyin: 'zàijiàn', meaningVi: 'Tạm biệt!' },
  ],
};

export function getRolePlayPromptSegments(
  prompt: RolePlayPrompt
): PronunciationTarget[] {
  if (prompt.segments && prompt.segments.length > 0) {
    return prompt.segments;
  }
  const explicit = ROLEPLAY_SEGMENTS[prompt.id];
  if (explicit) {
    return explicit.map((seg, idx) => ({
      id: `rp-seg-${prompt.id}-${idx}`,
      displayText: seg.displayText,
      pinyin: seg.pinyin,
      spokenPinyin: seg.spokenPinyin,
      hanzi: seg.hanzi,
      meaningVi: seg.meaningVi,
      audioType: 'word',
    }));
  }
  return [
    {
      id: `rp-full-${prompt.id}`,
      displayText: prompt.suggestedPinyin,
      pinyin: prompt.suggestedPinyin,
      hanzi: prompt.suggestedHanzi,
      meaningVi: prompt.targetVi,
      audioType: 'sentence',
    },
  ];
}

/**
 * Splits a LessonExample or VocabExample into 1 or more interactive PronunciationTargets.
 * Handles multi-example lesson rows separated by " / " or " vs " (e.g., "爸 / 怕" -> "bà / pà")
 * so every single Pinyin item on a lesson card is individually playable with its exact Hanzi!
 */
export function getLessonExampleTargets(
  lessonId: string,
  sectionIdx: number,
  exIdx: number,
  ex: LessonExample
): PronunciationTarget[] {
  if (ex.targets && ex.targets.length > 0) {
    return ex.targets;
  }

  // Check if hanzi and pinyin are multi-item separated by " / "
  const hanziSlashParts = ex.hanzi
    .split(/\s*\/\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  const pinyinSource = ex.contextualPinyin || ex.pinyin;
  const pinyinSlashParts = pinyinSource
    .split(/\s*\/\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  const meaningSlashParts = ex.meaningVi
    .split(/\s*\/\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (
    hanziSlashParts.length > 1 &&
    hanziSlashParts.length === pinyinSlashParts.length
  ) {
    return hanziSlashParts.map((hPart, i) => {
      // Strip any inline parenthetical Latin annotation from hanzi for pure zh-CN TTS
      const cleanHanzi = hPart.replace(/\([^)]*\)/g, '').trim() || hPart;
      return {
        id: `les-ex-${lessonId}-s${sectionIdx}-e${exIdx}-p${i}`,
        displayText: pinyinSlashParts[i],
        pinyin: pinyinSlashParts[i],
        hanzi: cleanHanzi,
        meaningVi: meaningSlashParts[i] || ex.meaningVi,
        audioType: 'word',
      };
    });
  }

  // Check if separated by " vs " or " · "
  const hanziVsParts = ex.hanzi
    .split(/\s*(?:vs|·)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  const pinyinVsParts = pinyinSource
    .split(/\s*(?:vs|·)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (
    hanziVsParts.length > 1 &&
    hanziVsParts.length === pinyinVsParts.length
  ) {
    return hanziVsParts.map((hPart, i) => {
      const cleanHanzi = hPart.replace(/\([^)]*\)/g, '').trim() || hPart;
      return {
        id: `les-ex-${lessonId}-s${sectionIdx}-e${exIdx}-v${i}`,
        displayText: pinyinVsParts[i],
        pinyin: pinyinVsParts[i],
        hanzi: cleanHanzi,
        meaningVi: ex.meaningVi,
        audioType: 'word',
      };
    });
  }

  const cleanHanzi = ex.hanzi.replace(/\([^)]*\)/g, '').trim() || ex.hanzi;
  return [
    {
      id: `les-ex-${lessonId}-s${sectionIdx}-e${exIdx}`,
      displayText: ex.contextualPinyin || ex.pinyin,
      pinyin: ex.pinyin,
      spokenPinyin: ex.contextualPinyin,
      hanzi: cleanHanzi,
      meaningVi: ex.meaningVi,
      audioType: cleanHanzi.length > 3 ? 'sentence' : 'word',
    },
  ];
}

export function getVocabExampleTarget(
  vocabId: string,
  exampleIdx: number,
  example: VocabExample
): PronunciationTarget {
  return {
    id: `voc-ex-${vocabId}-${exampleIdx}`,
    displayText: example.pinyin,
    pinyin: example.pinyin,
    hanzi: example.hanzi,
    meaningVi: example.meaningVi,
    audioType: 'sentence',
  };
}

const RADICAL_SAMPLE_HANZI: Record<string, string> = {
  'rad-person': '人',
  'rad-woman': '女',
  'rad-water': '水',
  'rad-mouth': '口',
  'rad-speech': '言',
  'comp-phonetic-ma': '马',
};

export function getHanziComponentTargets(item: HanziComponentItem): {
  radicalTarget: PronunciationTarget;
  exampleTargets: PronunciationTarget[];
} {
  const cleanChar =
    RADICAL_SAMPLE_HANZI[item.id] ||
    item.character.replace(/[亻氵讠()]/g, '').trim() ||
    item.character[0];

  const radicalTarget: PronunciationTarget = {
    id: `hanzi-rad-${item.id}`,
    displayText: item.pinyin,
    pinyin: item.pinyin,
    hanzi: cleanChar,
    meaningVi: item.meaningVi,
    audioType: 'syllable',
  };

  const exampleTargets: PronunciationTarget[] = item.exampleCharacters.map(
    (ex, idx) => ({
      id: `hanzi-ex-${item.id}-${idx}`,
      displayText: ex.pinyin,
      pinyin: ex.pinyin,
      hanzi: ex.hanzi,
      meaningVi: ex.meaningVi,
      audioType: 'syllable',
    })
  );

  return { radicalTarget, exampleTargets };
}
