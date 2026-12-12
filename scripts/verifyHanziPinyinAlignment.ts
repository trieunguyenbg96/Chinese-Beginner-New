import { DIALOGUES } from '../src/data/exercisesAndDialoguesData';
import {
  alignChineseSentence,
  getAlignedDialogueTurn,
  getAlignedRolePlayPrompt,
  needsLeadingSpaceInPinyin,
  toPronunciationTarget,
} from '../src/utils/dialogueAlignment';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

const HANZI_REGEX = /[\u4e00-\u9fff]/;

function runVerification(): void {
  let totalTurns = 0;
  let totalRolePlays = 0;
  let totalWordMappings = 0;
  let totalTurnWordMappings = 0;
  let totalRolePlayWordMappings = 0;
  let totalPunctuationTokens = 0;
  let totalSandhiAnnotations = 0;
  let unresolvedCount = 0;

  // 1. Validate all 20 dialogues, 80 dialogue turns, and 20 role-play prompts
  assert(
    DIALOGUES.length === 20,
    `Expected 20 HSK 1 conversations, found ${DIALOGUES.length}.`
  );

  for (const dialogue of DIALOGUES) {
    for (const turn of dialogue.turns) {
      totalTurns += 1;
      const result = getAlignedDialogueTurn(turn);

      if (!result.aligned) {
        unresolvedCount += 1;
        throw new Error(
          `Unresolved dialogue turn ${turn.id} ("${turn.hanzi}"): ${result.unresolvedReason}`
        );
      }

      // Round-trip reconstruction must exactly match original Hanzi
      const reconstructed = result.tokens.map((t) => t.hanzi).join('');
      const normalizedOriginal = turn.hanzi.replace(/\s+/g, '');
      assert(
        reconstructed === normalizedOriginal,
        `Round-trip mismatch in ${turn.id}: "${reconstructed}" !== "${normalizedOriginal}"`
      );

      // Unique IDs per token occurrence within the turn
      const seenIds = new Set<string>();
      for (const token of result.tokens) {
        assert(
          !seenIds.has(token.id),
          `Duplicate token ID "${token.id}" in ${turn.id}`
        );
        seenIds.add(token.id);

        if (token.type === 'punctuation') {
          totalPunctuationTokens += 1;
          assert(
            !HANZI_REGEX.test(token.hanzi),
            `Punctuation token "${token.hanzi}" in ${turn.id} contains Hanzi!`
          );
          assert(
            token.audioText === undefined,
            `Punctuation token "${token.hanzi}" in ${turn.id} must not have audioText!`
          );
        } else {
          totalWordMappings += 1;
          totalTurnWordMappings += 1;
          assert(
            HANZI_REGEX.test(token.hanzi),
            `Word token "${token.hanzi}" in ${turn.id} must contain Hanzi!`
          );
          assert(
            Boolean(token.audioText && HANZI_REGEX.test(token.audioText)),
            `Word token "${token.hanzi}" in ${turn.id} must have authentic Hanzi audioText!`
          );
          assert(
            Boolean(token.pinyin && !HANZI_REGEX.test(token.pinyin)),
            `Word token "${token.hanzi}" in ${turn.id} has invalid dictionary pinyin "${token.pinyin}".`
          );

          // Ensure dictionary pinyin is never overwritten by tone sandhi
          if (token.hanzi === '不') {
            assert(
              token.pinyin === 'bù',
              `Dictionary pinyin for 不 in ${turn.id} must remain "bù", got "${token.pinyin}".`
            );
          }
          if (token.hanzi === '一') {
            assert(
              token.pinyin === 'yī',
              `Dictionary pinyin for 一 in ${turn.id} must remain "yī", got "${token.pinyin}".`
            );
          }
          if (token.spokenPinyin && token.spokenPinyin !== token.pinyin) {
            totalSandhiAnnotations += 1;
          }

          // Verify PronunciationTarget compatibility with AudioService
          const target = toPronunciationTarget(token);
          assert(
            target.id === token.id,
            `PronunciationTarget ID mismatch for ${token.id}`
          );
          assert(
            target.hanzi === token.hanzi && HANZI_REGEX.test(target.hanzi),
            `PronunciationTarget must send authentic Hanzi to AudioService, not Latin Pinyin (got "${target.hanzi}").`
          );
        }
      }
    }

    for (const rp of dialogue.rolePlayPrompts) {
      totalRolePlays += 1;
      const result = getAlignedRolePlayPrompt(rp);

      if (!result.aligned) {
        unresolvedCount += 1;
        throw new Error(
          `Unresolved role-play prompt ${rp.id} ("${rp.suggestedHanzi}"): ${result.unresolvedReason}`
        );
      }

      const reconstructed = result.tokens.map((t) => t.hanzi).join('');
      const normalizedOriginal = rp.suggestedHanzi.replace(/\s+/g, '');
      assert(
        reconstructed === normalizedOriginal,
        `Round-trip mismatch in role-play ${rp.id}: "${reconstructed}" !== "${normalizedOriginal}"`
      );

      const seenIds = new Set<string>();
      for (const token of result.tokens) {
        assert(
          !seenIds.has(token.id),
          `Duplicate token ID "${token.id}" in role-play ${rp.id}`
        );
        seenIds.add(token.id);
        if (token.type === 'punctuation') {
          totalPunctuationTokens += 1;
          assert(
            token.audioText === undefined,
            `Punctuation token in role-play ${rp.id} must not have audioText.`
          );
        } else {
          totalWordMappings += 1;
          totalRolePlayWordMappings += 1;
          const target = toPronunciationTarget(token);
          assert(
            target.hanzi === token.hanzi && HANZI_REGEX.test(target.hanzi),
            `Role-play target "${target.hanzi}" must be authentic Hanzi.`
          );
        }
      }
    }
  }

  // 2. Explicit acceptance checks on reference sentence t-1-1: 你好！我是学生。请问，你是老师吗？
  const turn1 = DIALOGUES[0].turns[0];
  assert(
    turn1.id === 't-1-1' && turn1.hanzi === '你好！我是学生。请问，你是老师吗？',
    `Expected first turn to be t-1-1 reference sentence.`
  );
  const t1Result = getAlignedDialogueTurn(turn1);
  assert(t1Result.aligned, 'Reference turn t-1-1 must align cleanly.');

  const t1Words = t1Result.tokens.filter((t) => t.type === 'word');
  const t1Puncts = t1Result.tokens.filter((t) => t.type === 'punctuation');

  // Test 1: xuésheng <-> 学生
  const xuesheng = t1Words.find((t) => t.pinyin === 'xuésheng');
  assert(
    Boolean(xuesheng && xuesheng.hanzi === '学生' && xuesheng.audioText === '学生'),
    'Acceptance Test 1 failed: xuésheng must map to 学生.'
  );

  // Test 2: lǎoshī <-> 老师
  const laoshi = t1Words.find((t) => t.pinyin === 'lǎoshī');
  assert(
    Boolean(laoshi && laoshi.hanzi === '老师' && laoshi.audioText === '老师'),
    'Acceptance Test 2 failed: lǎoshī must map to 老师.'
  );

  // Test 3: 请问 <-> qǐngwèn
  const qingwen = t1Words.find((t) => t.hanzi === '请问');
  assert(
    Boolean(
      qingwen &&
        qingwen.pinyin === 'qǐngwèn' &&
        qingwen.displayPinyin === 'Qǐngwèn' &&
        qingwen.audioText === '请问'
    ),
    'Acceptance Test 3 failed: 请问 must map to qǐngwèn.'
  );

  // Test 5: Second occurrence of 你 has its own unique ID distinct from first 你
  const niTokens = t1Words.filter((t) => t.hanzi === '你');
  assert(
    niTokens.length === 2 && niTokens[0].id !== niTokens[1].id,
    'Acceptance Test 5 failed: repeated word 你 must have distinct occurrence IDs.'
  );
  assert(
    niTokens[0].pinyin === 'nǐ' &&
      niTokens[0].spokenPinyin === 'ní' &&
      niTokens[1].pinyin === 'nǐ' &&
      !niTokens[1].spokenPinyin,
    'Tone sandhi metadata on first 你 (ní before 好) vs second 你 (no sandhi) failed.'
  );

  // Test 6: Second occurrence of 是 has its own unique ID distinct from first 是
  const shiTokens = t1Words.filter((t) => t.hanzi === '是');
  assert(
    shiTokens.length === 2 && shiTokens[0].id !== shiTokens[1].id,
    'Acceptance Test 6 failed: repeated word 是 must have distinct occurrence IDs.'
  );

  // Test 7: Punctuation tokens (!, 。, ，, ？) are non-playable punctuation tokens
  assert(
    t1Puncts.map((p) => p.hanzi).join('') === '！。，？' &&
      t1Puncts.every((p) => p.type === 'punctuation' && !p.audioText),
    'Acceptance Test 7 failed: punctuation tokens must be non-playable.'
  );

  // Check natural Pinyin spacing rendering on t-1-1
  const renderedT1Pinyin = t1Result.tokens
    .map(
      (tk, idx) =>
        (needsLeadingSpaceInPinyin(t1Result.tokens, idx) ? ' ' : '') +
        (tk.displayPinyin || tk.pinyin)
    )
    .join('');
  assert(
    renderedT1Pinyin === 'Nǐ hǎo! Wǒ shì xuésheng. Qǐngwèn, nǐ shì lǎoshī ma?',
    `Unexpected rendered Pinyin spacing for t-1-1: "${renderedT1Pinyin}"`
  );

  // 3. Verify tone sandhi on 不 + 下雨 (t-17-4) and 很 + 好吃 (t-11-3)
  const turn11_3 = DIALOGUES[10].turns[2];
  const res11_3 = getAlignedDialogueTurn(turn11_3);
  const hen11_3 = res11_3.tokens.find((t) => t.hanzi === '很');
  assert(
    Boolean(hen11_3 && hen11_3.pinyin === 'hěn' && hen11_3.spokenPinyin === 'hén'),
    'Tone sandhi check failed for 很好吃 in t-11-3.'
  );

  const turn17_4 = DIALOGUES[16].turns[3];
  const res17_4 = getAlignedDialogueTurn(turn17_4);
  const buBeforeXiayu = res17_4.tokens.find((t) => t.hanzi === '不');
  assert(
    Boolean(
      buBeforeXiayu &&
        buBeforeXiayu.pinyin === 'bù' &&
        buBeforeXiayu.spokenPinyin === 'bú'
    ),
    'Tone sandhi check failed for 不下雨 in t-17-4.'
  );

  // 4. Safe fallback verification when sentence contains unmapped Hanzi (BMP & Extension B)
  const fallbackBmp = alignChineseSentence('test-unknown-bmp', '你好龍！');
  assert(
    !fallbackBmp.aligned &&
      fallbackBmp.tokens.length === 0 &&
      Boolean(fallbackBmp.unresolvedReason),
    'Safe fallback test failed: unmapped BMP Hanzi must return aligned: false with empty tokens.'
  );

  const fallbackExt = alignChineseSentence('test-unknown-ext', '你好𠀀！');
  assert(
    !fallbackExt.aligned &&
      fallbackExt.tokens.length === 0 &&
      Boolean(fallbackExt.unresolvedReason),
    'Safe fallback test failed: unmapped CJK Extension character must return aligned: false with empty tokens.'
  );

  console.log('✅ Hanzi–Pinyin Bidirectional Alignment Verification PASSED');
  console.log({
    conversationsUpgraded: DIALOGUES.length,
    dialogueTurnsUpgraded: totalTurns,
    rolePlayPromptsUpgraded: totalRolePlays,
    validatedTurnWordMappings: totalTurnWordMappings,
    validatedRolePlayWordMappings: totalRolePlayWordMappings,
    totalValidatedWordMappings: totalWordMappings,
    nonPlayablePunctuationTokens: totalPunctuationTokens,
    contextualToneSandhiAnnotations: totalSandhiAnnotations,
    unresolvedAlignmentCases: unresolvedCount,
    referenceT1RenderedPinyin: renderedT1Pinyin,
  });
}

runVerification();
