import {
  HSK1_VOCABULARY,
  OFFICIAL_HSK1_VOCABULARY,
} from '../data/vocabData';
import {
  AlignedSentenceResult,
  AlignedSpeechToken,
  DialogueTurn,
  PronunciationTarget,
  RolePlayPrompt,
} from '../types/curriculum';

interface WordLexiconEntry {
  hanzi: string;
  pinyin: string; // Dictionary Pinyin
  spokenPinyin?: string; // Intrinsic word-level sandhi if fixed expression (e.g. 不客气 -> bú kèqi)
  meaningVi?: string; // Only verified meanings from HSK1_VOCABULARY or existing curriculum glosses
  vocabId?: string;
}

/**
 * Validated word-level lexicon for Hanzi <-> Pinyin bidirectional alignment.
 * - Preserves dictionary Pinyin (never overwrites dictionary tones with tone sandhi).
 * - Treats official HSK 1 multi-character words & fixed expressions as single interactive units.
 * - Avoids over-gluing separate grammatical words (e.g. 他+是, 我+爸爸, 很+好吃, 椅子+上面, 下+个+星期五).
 */
const ALIGNMENT_LEXICON: Record<string, WordLexiconEntry> = {};

// 1. Seed all 150 official HSK 1 words first (highest priority, verified meanings & vocabId)
for (const item of OFFICIAL_HSK1_VOCABULARY) {
  ALIGNMENT_LEXICON[item.hanzi] = {
    hanzi: item.hanzi,
    pinyin: item.pinyin,
    spokenPinyin: item.spokenPinyin,
    meaningVi: item.meaningVi,
    vocabId: item.id,
  };
}

// 2. Seed supplementary words that are single lexical words (excluding 你好 so 你 + 好 align individually as in HSK 1 spec)
for (const item of HSK1_VOCABULARY) {
  if (item.hanzi === '你好') continue;
  if (!ALIGNMENT_LEXICON[item.hanzi]) {
    ALIGNMENT_LEXICON[item.hanzi] = {
      hanzi: item.hanzi,
      pinyin: item.pinyin,
      spokenPinyin: item.spokenPinyin,
      meaningVi: item.meaningVi,
      vocabId: item.id,
    };
  }
}

// 3. Verified lexical words, proper nouns, numbers, and dialogue terms already present in the HSK 1 dialogues
const VERIFIED_DIALOGUE_WORDS: WordLexiconEntry[] = [
  // Multi-character HSK 1 / dialogue lexical compounds
  { hanzi: '请问', pinyin: 'qǐngwèn', meaningVi: 'Xin hỏi' },
  { hanzi: '这个', pinyin: 'zhège', meaningVi: 'cái này / này' },
  { hanzi: '那个', pinyin: 'nàge', meaningVi: 'cái kia / kia' },
  { hanzi: '你们', pinyin: 'nǐmen', meaningVi: 'các bạn' },
  { hanzi: '他们', pinyin: 'tāmen', meaningVi: 'họ / các anh ấy' },
  { hanzi: '她们', pinyin: 'tāmen', meaningVi: 'các cô ấy' },
  { hanzi: '吃饭', pinyin: 'chīfàn', meaningVi: 'ăn cơm' },
  { hanzi: '看书', pinyin: 'kànshū', meaningVi: 'đọc sách' },
  { hanzi: '好吃', pinyin: 'hǎochī', meaningVi: 'ngon' },
  { hanzi: '好看', pinyin: 'hǎokàn', meaningVi: 'đẹp / dễ nhìn' },
  { hanzi: '上面', pinyin: 'shàngmian', meaningVi: 'phía trên / bên trên' },
  { hanzi: '下面', pinyin: 'xiàmian', meaningVi: 'phía dưới / bên dưới' },
  { hanzi: '还是', pinyin: 'háishi', meaningVi: 'hay là' },
  { hanzi: '一起', pinyin: 'yīqǐ', spokenPinyin: 'yìqǐ', meaningVi: 'cùng nhau' },
  { hanzi: '一些', pinyin: 'yīxiē', spokenPinyin: 'yìxiē', meaningVi: 'một ít / một vài' },
  { hanzi: '然后', pinyin: 'ránhòu', meaningVi: 'sau đó' },
  { hanzi: '而且', pinyin: 'érqiě', meaningVi: 'hơn nữa / lại còn' },
  { hanzi: '当然', pinyin: 'dāngrán', meaningVi: 'đương nhiên / tất nhiên' },
  { hanzi: '欢迎', pinyin: 'huānyíng', meaningVi: 'hoan nghênh / chào đón' },
  { hanzi: '可爱', pinyin: 'kě’ài', meaningVi: 'dễ thương' },
  { hanzi: '今年', pinyin: 'jīnnián', meaningVi: 'năm nay' },
  { hanzi: '机场', pinyin: 'jīchǎng', meaningVi: 'sân bay' },
  { hanzi: '星期一', pinyin: 'xīngqīyī', meaningVi: 'thứ Hai' },
  { hanzi: '星期二', pinyin: 'xīngqī’èr', meaningVi: 'thứ Ba' },
  { hanzi: '星期三', pinyin: 'xīngqīsān', meaningVi: 'thứ Tư' },
  { hanzi: '星期四', pinyin: 'xīngqīsì', meaningVi: 'thứ Năm' },
  { hanzi: '星期五', pinyin: 'xīngqīwǔ', meaningVi: 'thứ Sáu' },
  { hanzi: '星期六', pinyin: 'xīngqīliù', meaningVi: 'thứ Bảy' },
  { hanzi: '十一', pinyin: 'shíyī', meaningVi: 'mười một (11)' },
  { hanzi: '十二', pinyin: 'shí’èr', meaningVi: 'mười hai (12)' },
  { hanzi: '十五', pinyin: 'shíwǔ', meaningVi: 'mười lăm (15)' },
  { hanzi: '二十', pinyin: 'èrshí', meaningVi: 'hai mươi (20)' },
  { hanzi: '九十', pinyin: 'jiǔshí', meaningVi: 'chín mươi (90)' },
  { hanzi: '越南', pinyin: 'Yuènán', meaningVi: 'Việt Nam' },
  { hanzi: '李明', pinyin: 'Lǐ Míng', meaningVi: 'Lý Minh (tên riêng)' },
  // Single-character verified words & particles appearing in the dialogues
  { hanzi: '张', pinyin: 'Zhāng', meaningVi: 'họ Trương' },
  { hanzi: '王', pinyin: 'Wáng', meaningVi: 'họ Vương' },
  { hanzi: '李', pinyin: 'Lǐ', meaningVi: 'họ Lý' },
  { hanzi: '国', pinyin: 'guó', meaningVi: 'nước / quốc gia' },
  { hanzi: '号', pinyin: 'hào', meaningVi: 'ngày (dương lịch) / số' },
  { hanzi: '两', pinyin: 'liǎng', meaningVi: 'hai (dùng trước lượng từ)' },
  { hanzi: '给', pinyin: 'gěi', meaningVi: 'cho / đưa cho' },
  { hanzi: '热', pinyin: 'rè', meaningVi: 'nóng' },
  { hanzi: '近', pinyin: 'jìn', meaningVi: 'gần' },
  { hanzi: '件', pinyin: 'jiàn', meaningVi: 'chiếc / bộ (lượng từ quần áo)' },
  { hanzi: '吧', pinyin: 'ba', meaningVi: 'nhé / đi (trợ từ ngữ khí)' },
  { hanzi: '啊', pinyin: 'a', meaningVi: 'à / ồ (thán từ / trợ từ)' },
  { hanzi: '只', pinyin: 'zhǐ', meaningVi: 'chỉ' },
  { hanzi: '没', pinyin: 'méi', meaningVi: 'không / chưa' },
  { hanzi: '也', pinyin: 'yě', meaningVi: 'cũng' },
  { hanzi: '见', pinyin: 'jiàn', meaningVi: 'gặp / thấy' },
  { hanzi: '分', pinyin: 'fēn', meaningVi: 'phút' },
  { hanzi: '杯', pinyin: 'bēi', meaningVi: 'cốc / ly (lượng từ)' },
  { hanzi: '菜', pinyin: 'cài', meaningVi: 'món ăn / rau' },
  { hanzi: '书', pinyin: 'shū', meaningVi: 'sách' },
  { hanzi: '吃', pinyin: 'chī', meaningVi: 'ăn' },
  { hanzi: '喝', pinyin: 'hē', meaningVi: 'uống' },
  { hanzi: '去', pinyin: 'qù', meaningVi: 'đi' },
  { hanzi: '来', pinyin: 'lái', meaningVi: 'đến' },
  { hanzi: '回', pinyin: 'huí', meaningVi: 'về / trở về' },
  { hanzi: '家', pinyin: 'jiā', meaningVi: 'nhà / gia đình' },
  { hanzi: '猫', pinyin: 'māo', meaningVi: 'mèo' },
  { hanzi: '狗', pinyin: 'gǒu', meaningVi: 'chó' },
  { hanzi: '小', pinyin: 'xiǎo', meaningVi: 'nhỏ / bé' },
  { hanzi: '大', pinyin: 'dà', meaningVi: 'to / lớn' },
  { hanzi: '看', pinyin: 'kàn', meaningVi: 'nhìn / xem / đọc' },
];

for (const entry of VERIFIED_DIALOGUE_WORDS) {
  if (!ALIGNMENT_LEXICON[entry.hanzi]) {
    ALIGNMENT_LEXICON[entry.hanzi] = entry;
  }
}

// Punctuation mapping from Chinese full-width marks to Pinyin-line punctuation
const PUNCTUATION_MAP: Record<string, string> = {
  '，': ',',
  '。': '.',
  '？': '?',
  '！': '!',
  '、': ',',
  '：': ':',
  '；': ';',
  '“': '“',
  '”': '”',
  '‘': '‘',
  '’': '’',
  ',': ',',
  '.': '.',
  '?': '?',
  '!': '!',
  ':': ':',
  ';': ';',
  '"': '"',
  "'": "'",
};

const SENTENCE_ENDING_PUNCT = new Set(['。', '？', '！', '.', '?', '!']);
const OPENING_PUNCT = new Set(['“', '‘', '(']);
const PROPER_NOUN_FIRST_UPPER = new Set([
  'Zhōngguó',
  'Běijīng',
  'Hànyǔ',
  'Yuènán',
  'Lǐ Míng',
  'Lǐ',
  'Wáng',
  'Zhāng',
]);

function capitalizePinyinFirstLetter(pinyin: string): string {
  if (!pinyin) return pinyin;
  const first = pinyin[0];
  return first.toUpperCase() + pinyin.slice(1);
}

/**
 * Extracts the lexical tone (1, 2, 3, 4, or 5 for neutral) of the first syllable of a Pinyin string.
 */
function getFirstSyllableTone(pinyin: string): 1 | 2 | 3 | 4 | 5 {
  const firstSegment = pinyin.trim().split(/[\s'’]+/)[0] || '';
  for (const ch of firstSegment) {
    if ('āēīōūǖĀĒĪŌŪǕ'.includes(ch)) return 1;
    if ('áéíóúǘÁÉÍÓÚǗ'.includes(ch)) return 2;
    if ('ǎěǐǒǔǚǍĚǏǑǓǙ'.includes(ch)) return 3;
    if ('àèìòùǜÀÈÌÒÙǛ'.includes(ch)) return 4;
  }
  return 5;
}

function isSingleThirdToneWord(hanzi: string, pinyin: string): boolean {
  if (hanzi.length !== 1) return false;
  return getFirstSyllableTone(pinyin) === 3;
}

function replaceThirdToneWithSecond(pinyin: string): string {
  return pinyin
    .replace('ǎ', 'á')
    .replace('ě', 'é')
    .replace('ǐ', 'í')
    .replace('ǒ', 'ó')
    .replace('ǔ', 'ú')
    .replace('ǚ', 'ǘ')
    .replace('Ǎ', 'Á')
    .replace('Ě', 'É')
    .replace('Ǐ', 'Í')
    .replace('Ǒ', 'Ó')
    .replace('Ǔ', 'Ú')
    .replace('Ǚ', 'Ǘ');
}

/**
 * Applies contextual Mandarin tone sandhi metadata to `spokenPinyin` WITHOUT
 * altering the dictionary `pinyin` or `displayPinyin` fields.
 */
function annotateContextualToneSandhi(tokens: AlignedSpeechToken[]): void {
  for (let i = 0; i < tokens.length; i += 1) {
    const cur = tokens[i];
    if (cur.type !== 'word') continue;

    // Look ahead to the immediate next token (must be adjacent word, not across punctuation)
    const next = tokens[i + 1];
    if (!next || next.type !== 'word') continue;

    const nextFirstTone = getFirstSyllableTone(next.pinyin);

    // 1. 不 (bù) before a 4th-tone syllable -> bú
    if (cur.hanzi === '不' && nextFirstTone === 4) {
      cur.spokenPinyin = 'bú';
      continue;
    }

    // 2. 一 (yī) before a 4th-tone syllable -> yí; before 1st/2nd/3rd -> yì
    if (cur.hanzi === '一') {
      if (nextFirstTone === 4) {
        cur.spokenPinyin = 'yí';
      } else if (nextFirstTone === 1 || nextFirstTone === 2 || nextFirstTone === 3) {
        cur.spokenPinyin = 'yì';
      }
      continue;
    }

    // 3. Common 3rd + 3rd tone sandhi in adjacent single-char words (e.g. 你+好, 很+好, 很+好吃, 很+好看, 我+很, 小+猫? no, 小+狗 -> xiáo gǒu)
    if (
      !cur.spokenPinyin &&
      isSingleThirdToneWord(cur.hanzi, cur.pinyin) &&
      nextFirstTone === 3 &&
      (cur.hanzi === '你' ||
        cur.hanzi === '很' ||
        cur.hanzi === '小' ||
        cur.hanzi === '我')
    ) {
      // Only annotate tight prosodic pairs (你好, 很好, 很好吃, 很好看, 小狗, 我很)
      if (
        (cur.hanzi === '你' && next.hanzi === '好') ||
        (cur.hanzi === '很' &&
          (next.hanzi === '好' ||
            next.hanzi === '好吃' ||
            next.hanzi === '好看')) ||
        (cur.hanzi === '小' && next.hanzi === '狗')
      ) {
        cur.spokenPinyin = replaceThirdToneWithSecond(cur.pinyin);
      }
    }
  }
}

/**
 * Aligns a Chinese sentence into word-level Hanzi <-> Pinyin tokens plus explicit
 * non-playable punctuation tokens.
 *
 * Guarantees:
 * - Every token gets a stable occurrence-unique ID (`${scopeId}-tok-${index}`).
 * - Reconstructing `tokens.map(t => t.hanzi).join('')` strictly equals `hanziText`.
 * - If any Chinese character cannot be mapped reliably, returns `{ tokens: [], aligned: false }`
 *   so the UI falls back safely to original rendering instead of displaying wrong alignments.
 */
export function alignChineseSentence(
  scopeId: string,
  hanziText: string
): AlignedSentenceResult {
  const source = hanziText.trim();
  if (!source) {
    return {
      tokens: [],
      aligned: false,
      unresolvedReason: 'Empty sentence text.',
    };
  }

  const tokens: AlignedSpeechToken[] = [];
  let i = 0;
  let tokenIdx = 0;
  let capitalizeNextWord = true;

  while (i < source.length) {
    const ch = source[i];

    // Preserve whitespace if present without breaking round-trip
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Explicit punctuation token (non-interactive, no audioText)
    if (Object.prototype.hasOwnProperty.call(PUNCTUATION_MAP, ch)) {
      const mappedPunct = PUNCTUATION_MAP[ch];
      tokens.push({
        id: `${scopeId}-tok-${tokenIdx}`,
        hanzi: ch,
        pinyin: mappedPunct,
        displayPinyin: mappedPunct,
        type: 'punctuation',
      });
      if (SENTENCE_ENDING_PUNCT.has(ch)) {
        capitalizeNextWord = true;
      }
      tokenIdx += 1;
      i += 1;
      continue;
    }

    // Word-level longest match (up to 4 characters for HSK 1 expressions like 什么时候)
    let matched: WordLexiconEntry | null = null;
    let matchLen = 0;
    const maxLen = Math.min(4, source.length - i);
    for (let len = maxLen; len >= 1; len -= 1) {
      const candidate = source.slice(i, i + len);
      if (ALIGNMENT_LEXICON[candidate]) {
        matched = ALIGNMENT_LEXICON[candidate];
        matchLen = len;
        break;
      }
    }

    if (!matched) {
      return {
        tokens: [],
        aligned: false,
        unresolvedReason: `Unmapped Hanzi character "${ch}" at index ${i} in "${source}".`,
      };
    }

    const dictionaryPinyin = matched.pinyin;
    const displayPinyin =
      capitalizeNextWord && !PROPER_NOUN_FIRST_UPPER.has(dictionaryPinyin)
        ? capitalizePinyinFirstLetter(dictionaryPinyin)
        : dictionaryPinyin;

    tokens.push({
      id: `${scopeId}-tok-${tokenIdx}`,
      hanzi: matched.hanzi,
      pinyin: dictionaryPinyin,
      displayPinyin,
      spokenPinyin: matched.spokenPinyin,
      meaningVi: matched.meaningVi,
      audioText: matched.hanzi,
      vocabId: matched.vocabId,
      type: 'word',
    });

    capitalizeNextWord = false;
    tokenIdx += 1;
    i += matchLen;
  }

  // Contextual tone sandhi metadata (never overwrites dictionary pinyin)
  annotateContextualToneSandhi(tokens);

  // Strict round-trip validation against original Hanzi string (ignoring internal spaces)
  const reconstructed = tokens.map((t) => t.hanzi).join('');
  const normalizedOriginal = source.replace(/\s+/g, '');
  if (reconstructed !== normalizedOriginal) {
    return {
      tokens: [],
      aligned: false,
      unresolvedReason: `Round-trip mismatch: "${reconstructed}" !== "${normalizedOriginal}".`,
    };
  }

  return {
    tokens,
    aligned: true,
  };
}

/**
 * Returns validated aligned tokens for a DialogueTurn (reusing explicit turn.alignedTokens if present).
 */
export function getAlignedDialogueTurn(
  turn: DialogueTurn
): AlignedSentenceResult {
  if (turn.alignedTokens && turn.alignedTokens.length > 0) {
    return { tokens: turn.alignedTokens, aligned: true };
  }
  return alignChineseSentence(`dlg-${turn.id}`, turn.hanzi);
}

/**
 * Returns validated aligned tokens for a RolePlayPrompt.
 */
export function getAlignedRolePlayPrompt(
  prompt: RolePlayPrompt
): AlignedSentenceResult {
  if (prompt.alignedTokens && prompt.alignedTokens.length > 0) {
    return { tokens: prompt.alignedTokens, aligned: true };
  }
  return alignChineseSentence(`rp-${prompt.id}`, prompt.suggestedHanzi);
}

/**
 * Converts a word-type AlignedSpeechToken into a PronunciationTarget compatible with AudioService.
 */
export function toPronunciationTarget(
  token: AlignedSpeechToken
): PronunciationTarget {
  return {
    id: token.id,
    displayText: token.displayPinyin || token.pinyin,
    pinyin: token.pinyin,
    spokenPinyin: token.spokenPinyin,
    hanzi: token.audioText || token.hanzi,
    meaningVi: token.meaningVi,
    audioType: token.hanzi.length === 1 ? 'syllable' : 'word',
  };
}

/**
 * Helper to determine whether a space should appear before a token in the Pinyin row.
 */
export function needsLeadingSpaceInPinyin(
  tokens: AlignedSpeechToken[],
  index: number
): boolean {
  if (index === 0) return false;
  const cur = tokens[index];
  const prev = tokens[index - 1];
  if (cur.type === 'punctuation') {
    return OPENING_PUNCT.has(cur.hanzi);
  }
  if (prev.type === 'punctuation' && OPENING_PUNCT.has(prev.hanzi)) {
    return false;
  }
  return true;
}
