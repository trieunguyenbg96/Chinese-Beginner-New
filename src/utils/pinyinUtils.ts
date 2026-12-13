/**
 * Normalizes Chinese and Latin punctuation and spaces for sentence comparison
 * without discarding meaningful character or tone distinctions.
 */
export function normalizeSentenceAnswer(input: string): string {
  return input
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, '')
    .replace(/[。．.！!？?，,、；;：:“”""‘’'']/g, '');
}

/**
 * Checks whether a user-constructed sentence matches any accepted answer.
 */
export function isSentenceAnswerValid(
  userTokensOrText: string[] | string,
  acceptedAnswers: string[]
): boolean {
  const rawUser = Array.isArray(userTokensOrText)
    ? userTokensOrText.join('')
    : userTokensOrText;
  const normalizedUser = normalizeSentenceAnswer(rawUser);

  if (!normalizedUser) return false;

  return acceptedAnswers.some(
    (ans) => normalizeSentenceAnswer(ans) === normalizedUser
  );
}

/**
 * Strips tone diacritics from Hanyu Pinyin for flexible search while preserving ü/v matching.
 */
export function stripPinyinTones(pinyin: string): string {
  return pinyin
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ü/gi, 'v')
    .toLowerCase()
    .trim();
}

/**
 * Strips Vietnamese diacritics (including đ/Đ -> d) for flexible accent-insensitive search.
 */
export function stripVietnameseTones(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

function compactPinyinForSearch(pinyin: string): string {
  return stripPinyinTones(pinyin).replace(/[\s'’.,?!，。？！]+/g, '');
}

/**
 * Matches a search query against Hanzi, tone-marked Pinyin, toneless Pinyin,
 * spoken Pinyin, Vietnamese with diacritics, and Vietnamese without diacritics.
 */
export function matchesSearchQuery(
  query: string,
  item: {
    hanzi: string;
    pinyin: string;
    spokenPinyin?: string;
    meaningVi: string;
    topic?: string;
  }
): boolean {
  const q = query.normalize('NFC').trim().toLowerCase();
  if (!q) return true;

  const qToneless = stripPinyinTones(q);
  const qCompactPinyin = compactPinyinForSearch(q);
  const qViPlain = stripVietnameseTones(q);

  const hanziMatch = item.hanzi.toLowerCase().includes(q);
  const exactPinyinMatch = item.pinyin.normalize('NFC').toLowerCase().includes(q);
  const tonelessPinyin = stripPinyinTones(item.pinyin);
  const tonelessPinyinMatch =
    tonelessPinyin.includes(qToneless) ||
    (qCompactPinyin.length > 0 &&
      compactPinyinForSearch(item.pinyin).includes(qCompactPinyin));

  const spokenPinyinMatch = item.spokenPinyin
    ? item.spokenPinyin.normalize('NFC').toLowerCase().includes(q) ||
      stripPinyinTones(item.spokenPinyin).includes(qToneless) ||
      (qCompactPinyin.length > 0 &&
        compactPinyinForSearch(item.spokenPinyin).includes(qCompactPinyin))
    : false;

  const meaningMatch =
    item.meaningVi.normalize('NFC').toLowerCase().includes(q) ||
    stripVietnameseTones(item.meaningVi).includes(qViPlain);

  const topicMatch = item.topic
    ? item.topic.normalize('NFC').toLowerCase().includes(q) ||
      stripVietnameseTones(item.topic).includes(qViPlain)
    : false;

  return (
    hanziMatch ||
    exactPinyinMatch ||
    tonelessPinyinMatch ||
    spokenPinyinMatch ||
    meaningMatch ||
    topicMatch
  );
}
