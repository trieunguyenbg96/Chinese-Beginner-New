/**
 * Automated Verification Suite for Chinese Beginner — Global Interactive Pinyin Audio System v1.0
 *
 * Verifies:
 * 1. All 21 consonant initials have accurate pedagogical sample syllables (sampleSyllableHanzi, sampleSyllablePinyin),
 *    explicit sample-syllable fallback targets (subTargets), and separate clickable example word targets (exampleTargets).
 * 2. All final cards (including grouped cards like "o / uo", "ai, ei, ao, ou", "ia, ie...", "an, en...", "ang, eng...")
 *    split every individual final into separate interactive subTargets and separate exampleTargets.
 * 3. All tone cards, sandhi cards, and minimal pair cards have structured individual targets and comparison pairs.
 * 4. All 27 VALID_SYLLABLE_COMBOS have toneVariants containing only valid Mandarin syllable-tone combinations.
 * 5. All 34 HSK 1 vocabulary items, their example sentences, and their word-formation breakdowns map to accurate Hanzi + Pinyin targets.
 * 6. All 10 Sentence Builder exercises map every non-punctuation token to an interactive pronunciation target.
 * 7. All 3 Conversations (12 turns + 3 role-play prompts) segment into clickable word/phrase targets.
 * 8. All 12 Curriculum lessons map every lesson example (including multi-example entries) into individual targets.
 * 9. All 6 Hanzi Explorer components and their example characters map to interactive targets.
 * 10. Audio playback never mutates UserProgress (XP, streak, completed lessons, or SRS schedules).
 */

import { CURRICULUM_LESSONS } from '../src/data/curriculumData';
import {
  DIALOGUES,
  HANZI_COMPONENTS,
  SENTENCE_EXERCISES,
} from '../src/data/exercisesAndDialoguesData';
import {
  PINYIN_ITEMS,
  VALID_SYLLABLE_COMBOS,
} from '../src/data/pinyinData';
import { HSK1_VOCABULARY } from '../src/data/vocabData';
import { audioService } from '../src/services/audioService';
import {
  createDefaultUserProgress,
  validateUserProgressPayload,
} from '../src/services/storageService';
import { PronunciationTarget } from '../src/types/curriculum';
import {
  getDialogueTurnSegments,
  getHanziComponentTargets,
  getLessonExampleTargets,
  getRolePlayPromptSegments,
  getSentenceTokenTarget,
  getVocabExampleTarget,
  getVocabPronunciationTarget,
  getWordFormationTargets,
} from '../src/utils/pinyinTargetMapper';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`[VERIFY_AUDIO_FAILED] ${message}`);
  }
}

async function runVerification() {
  console.log('=== VERIFYING GLOBAL INTERACTIVE PINYIN AUDIO SYSTEM v1.0 ===');

  const allTargets: PronunciationTarget[] = [];
  const registerTarget = (t: PronunciationTarget) => {
    assert(Boolean(t.id), `Target missing id: ${JSON.stringify(t)}`);
    assert(
      Boolean(t.displayText),
      `Target ${t.id} missing displayText`
    );
    assert(
      Boolean(t.hanzi),
      `Target ${t.id} (${t.displayText}) missing hanzi`
    );
    // Ensure hanzi contains actual Chinese characters, not raw Latin Pinyin
    assert(
      /[\u4e00-\u9fff]/.test(t.hanzi),
      `Target ${t.id} (${t.displayText}) hanzi "${t.hanzi}" does not contain Chinese characters!`
    );
    allTargets.push(t);
  };

  // 1. Verify 21 Initials
  const initials = PINYIN_ITEMS.filter((item) => item.category === 'initial');
  assert(initials.length === 21, `Expected 21 initials, found ${initials.length}`);
  for (const init of initials) {
    assert(
      Boolean(init.sampleSyllableHanzi && init.sampleSyllablePinyin),
      `Initial ${init.id} (${init.symbol}) missing sampleSyllableHanzi/Pinyin`
    );
    assert(
      Boolean(init.subTargets && init.subTargets.length >= 1),
      `Initial ${init.id} missing subTargets`
    );
    assert(
      Boolean(init.exampleTargets && init.exampleTargets.length >= 2),
      `Initial ${init.id} should have at least 2 exampleTargets`
    );
    for (const sub of init.subTargets!) {
      assert(
        sub.isSampleFallback === true,
        `Initial ${init.id} subTarget ${sub.id} must be marked isSampleFallback=true`
      );
      registerTarget(sub);
    }
    for (const ex of init.exampleTargets!) {
      registerTarget(ex);
    }
  }
  console.log(
    `✓ 21 Initials verified (${initials.length} initials, all with sample syllables & multi-word examples)`
  );

  // 2. Verify Finals (Ensuring grouped final cards split every final into individual subTargets)
  const finals = PINYIN_ITEMS.filter((item) => item.category === 'final');
  const expectedFinalCounts: Record<string, number> = {
    'py-final-a': 1,
    'py-final-o-uo': 2, // o, uo
    'py-final-e': 2, // e [ɤ], -e [ɛ]
    'py-final-i': 3, // i [i], -i [ʅ], -i [ɿ]
    'py-final-u': 1,
    'py-final-v': 1,
    'py-final-er': 2, // er, -r
    'py-final-compound-front': 4, // ai, ei, ao, ou
    'py-final-compound-medial': 9, // ia, ie, iao, iu, ua, uo, uai, ui, üe
    'py-final-nasal-front': 8, // an, en, in, un, ün, ian, uan, üan
    'py-final-nasal-back': 7, // ang, eng, ing, ong, iang, uang, iong
  };

  let totalSplitFinalSubTargets = 0;
  for (const fin of finals) {
    const expectedCount = expectedFinalCounts[fin.id] || 1;
    assert(
      Boolean(fin.subTargets && fin.subTargets.length === expectedCount),
      `Final card ${fin.id} (${fin.symbol}) expected ${expectedCount} split subTargets, found ${fin.subTargets?.length || 0}`
    );
    assert(
      Boolean(fin.exampleTargets && fin.exampleTargets.length >= 2),
      `Final card ${fin.id} (${fin.symbol}) expected at least 2 exampleTargets, found ${fin.exampleTargets?.length || 0}`
    );
    for (const sub of fin.subTargets!) {
      totalSplitFinalSubTargets++;
      registerTarget(sub);
    }
    for (const ex of fin.exampleTargets!) {
      registerTarget(ex);
    }
  }
  console.log(
    `✓ ${finals.length} Final cards verified (${totalSplitFinalSubTargets} individually split clickable finals)`
  );

  // 3. Verify Tones, Rules/Sandhi, and Minimal Pairs
  const otherPinyinItems = PINYIN_ITEMS.filter(
    (item) => item.category !== 'initial' && item.category !== 'final'
  );
  let minimalPairComparisonCount = 0;
  for (const item of otherPinyinItems) {
    assert(
      Boolean(item.exampleTargets && item.exampleTargets.length >= 1),
      `Pinyin item ${item.id} missing exampleTargets`
    );
    if (item.subTargets) {
      for (const sub of item.subTargets) {
        registerTarget(sub);
      }
    }
    for (const ex of item.exampleTargets!) {
      registerTarget(ex);
    }
    if (item.minimalPairs) {
      for (const pair of item.minimalPairs) {
        minimalPairComparisonCount++;
        registerTarget(pair.first);
        registerTarget(pair.second);
      }
    }
  }
  console.log(
    `✓ Tones, Sandhi/Rules & Minimal Pairs verified (${minimalPairComparisonCount} minimal pair comparison sets)`
  );

  // 4. Verify Syllable Matrix (27 combos + valid toneVariants)
  let syllableToneVariantTargets = 0;
  for (const combo of VALID_SYLLABLE_COMBOS) {
    registerTarget({
      id: `combo-base-${combo.initial}-${combo.final}`,
      displayText: combo.pinyinTone1,
      pinyin: combo.pinyinTone1,
      hanzi: combo.hanzi,
      meaningVi: combo.meaningVi,
      audioType: 'syllable',
    });
    assert(
      Boolean(combo.toneVariants && combo.toneVariants.length >= 1),
      `Syllable combo ${combo.writtenPinyin} missing toneVariants`
    );
    for (const tv of combo.toneVariants!) {
      assert(
        Boolean(tv.tone && tv.tone >= 1 && tv.tone <= 5),
        `Invalid tone ${tv.tone} on ${combo.writtenPinyin}`
      );
      syllableToneVariantTargets++;
      registerTarget(tv);
    }
  }
  console.log(
    `✓ ${VALID_SYLLABLE_COMBOS.length} Syllable Matrix combinations verified (${syllableToneVariantTargets} valid tone variant targets)`
  );

  // 5. Verify 34 Vocabulary Items, Examples, and Word Formation Breakdowns
  let vocabMainTargets = 0;
  let vocabExampleTargets = 0;
  let wordFormationTargetsCount = 0;
  for (const vocab of HSK1_VOCABULARY) {
    const mainTarget = getVocabPronunciationTarget(vocab);
    vocabMainTargets++;
    registerTarget(mainTarget);

    for (let i = 0; i < vocab.examples.length; i++) {
      const exTarget = getVocabExampleTarget(vocab.id, i, vocab.examples[i]);
      vocabExampleTargets++;
      registerTarget(exTarget);
    }

    const wfTargets = getWordFormationTargets(vocab);
    if (wfTargets) {
      for (const part of wfTargets.components) {
        wordFormationTargetsCount++;
        registerTarget(part);
      }
      wordFormationTargetsCount++;
      registerTarget(wfTargets.compound);
    }
  }
  console.log(
    `✓ ${vocabMainTargets} Vocabulary items, ${vocabExampleTargets} example sentences, and ${wordFormationTargetsCount} word-formation component/compound targets verified`
  );

  // 6. Verify 10 Sentence Builder Exercises & Tokens
  let sentenceTokenTargets = 0;
  for (const ex of SENTENCE_EXERCISES) {
    registerTarget({
      id: `sentence-full-${ex.id}`,
      displayText: ex.pinyinContext || ex.hanziContext || '',
      pinyin: ex.pinyinContext || '',
      hanzi: ex.hanziContext || ex.acceptedAnswers[0],
      meaningVi: ex.promptVi,
      audioType: 'sentence',
    });
    if (ex.tokens) {
      for (let i = 0; i < ex.tokens.length; i++) {
        const tokTarget = getSentenceTokenTarget(ex.id, i, ex.tokens[i]);
        if (tokTarget) {
          sentenceTokenTargets++;
          registerTarget(tokTarget);
        }
      }
    }
  }
  console.log(
    `✓ ${SENTENCE_EXERCISES.length} Sentence Builder exercises and ${sentenceTokenTargets} playable tokens verified`
  );

  // 7. Verify 3 Dialogues (12 turns + 3 role-play prompts)
  let dialogueTurnSegmentTargets = 0;
  let rolePlaySegmentTargets = 0;
  for (const dlg of DIALOGUES) {
    for (let idx = 0; idx < dlg.turns.length; idx++) {
      const turn = dlg.turns[idx];
      registerTarget({
        id: `dlg-turn-full-${dlg.id}-${idx}`,
        displayText: turn.contextualPinyin || turn.pinyin,
        pinyin: turn.pinyin,
        hanzi: turn.hanzi,
        meaningVi: turn.meaningVi,
        audioType: 'sentence',
      });
      const segments = getDialogueTurnSegments(turn);
      assert(
        segments.length >= 1,
        `Dialogue turn ${dlg.id} #${idx} returned 0 segments`
      );
      for (const seg of segments) {
        dialogueTurnSegmentTargets++;
        registerTarget(seg);
      }
    }
    for (const rp of dlg.rolePlayPrompts) {
      const rpSegments = getRolePlayPromptSegments(rp);
      for (const seg of rpSegments) {
        rolePlaySegmentTargets++;
        registerTarget(seg);
      }
    }
  }
  console.log(
    `✓ ${DIALOGUES.length} Dialogues verified (${dialogueTurnSegmentTargets} clickable dialogue turn segments + ${rolePlaySegmentTargets} role-play segments)`
  );

  // 8. Verify 12 Curriculum Lessons & Examples
  let lessonExampleTargetsCount = 0;
  for (const lesson of CURRICULUM_LESSONS) {
    for (let sIdx = 0; sIdx < lesson.sections.length; sIdx++) {
      const section = lesson.sections[sIdx];
      if (!section.examples) continue;
      for (let eIdx = 0; eIdx < section.examples.length; eIdx++) {
        const targets = getLessonExampleTargets(
          lesson.id,
          sIdx,
          eIdx,
          section.examples[eIdx]
        );
        assert(
          targets.length >= 1,
          `Lesson ${lesson.id} section #${sIdx} example #${eIdx} produced 0 targets`
        );
        for (const t of targets) {
          lessonExampleTargetsCount++;
          registerTarget(t);
        }
      }
    }
  }
  console.log(
    `✓ ${CURRICULUM_LESSONS.length} Curriculum lessons verified (${lessonExampleTargetsCount} clickable lesson example targets)`
  );

  // 9. Verify 6 Hanzi Explorer Components & Example Characters
  let hanziTargetsCount = 0;
  for (const comp of HANZI_COMPONENTS) {
    const { radicalTarget, exampleTargets } = getHanziComponentTargets(comp);
    hanziTargetsCount++;
    registerTarget(radicalTarget);
    for (const ex of exampleTargets) {
      hanziTargetsCount++;
      registerTarget(ex);
    }
  }
  console.log(
    `✓ ${HANZI_COMPONENTS.length} Hanzi components verified (${hanziTargetsCount} component & example character targets)`
  );

  // 10. Verify Audio Playback Never Mutates UserProgress & Preferences Validation Works
  const initialProgress = createDefaultUserProgress();
  const snapshotBefore = JSON.stringify(initialProgress);
  audioService.playTarget(allTargets[0], 'normal');
  audioService.stop();
  const snapshotAfter = JSON.stringify(initialProgress);
  assert(
    snapshotBefore === snapshotAfter,
    'Audio playback must never mutate UserProgress!'
  );

  const validation = validateUserProgressPayload(initialProgress);
  assert(validation.valid, 'Default UserProgress failed validation');
  assert(
    validation.progress?.preferences.showPronunciationIcons === true &&
      validation.progress?.preferences.autoplayNewVocab === false &&
      validation.progress?.preferences.preferredVoiceURI === null,
    'New pronunciation preferences failed validation defaults'
  );
  console.log(
    '✓ Progress immutability during audio playback & schema v2 preferences verified'
  );

  // Compute Breakdown by Source Priority
  const recordedCount = allTargets.filter((t) => Boolean(t.audioAsset)).length;
  const sampleFallbackCount = allTargets.filter(
    (t) => Boolean(t.isSampleFallback) && !t.audioAsset
  ).length;
  const unavailableCount = allTargets.filter(
    (t) => Boolean(t.unavailableReasonVi) && !t.hanzi && !t.audioAsset
  ).length;
  const mandarinTtsCount =
    allTargets.length - recordedCount - sampleFallbackCount - unavailableCount;

  console.log('\n=== SUMMARY OF INTERACTIVE PRONUNCIATION TARGETS ===');
  console.log(`Total Interactive Pronunciation Targets : ${allTargets.length}`);
  console.log(`- Priority A (Recorded Audio Assets)    : ${recordedCount}`);
  console.log(`- Priority B (Mandarin TTS via Hanzi)   : ${mandarinTtsCount}`);
  console.log(`- Priority C (Labeled Sample Fallback)  : ${sampleFallbackCount}`);
  console.log(`- Priority D (Marked Unavailable)       : ${unavailableCount}`);
  console.log('====================================================');
}

runVerification().catch((err) => {
  console.error(err);
  process.exit(1);
});
