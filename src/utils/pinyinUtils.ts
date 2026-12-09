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
 * Matches a search query against Hanzi, tone-marked Pinyin, toneless Pinyin, and Vietnamese meaning.
 */
export function matchesSearchQuery(
  query: string,
  item: { hanzi: string; pinyin: string; meaningVi: string; topic?: string }
): boolean {
  const q = query.normalize('NFC').trim().toLowerCase();
  if (!q) return true;

  const qToneless = stripPinyinTones(q);
  const qNoSpaces = qToneless.replace(/\s+/g, '');

  const hanziMatch = item.hanzi.toLowerCase().includes(q);
  const exactPinyinMatch = item.pinyin.normalize('NFC').toLowerCase().includes(q);
  const tonelessPinyin = stripPinyinTones(item.pinyin);
  const tonelessPinyinMatch =
    tonelessPinyin.includes(qToneless) ||
    tonelessPinyin.replace(/\s+/g, '').includes(qNoSpaces);
  const meaningMatch = item.meaningVi.normalize('NFC').toLowerCase().includes(q);
  const topicMatch = item.topic
    ? item.topic.normalize('NFC').toLowerCase().includes(q)
    : false;

  return (
    hanziMatch ||
    exactPinyinMatch ||
    tonelessPinyinMatch ||
    meaningMatch ||
    topicMatch
  );
}
