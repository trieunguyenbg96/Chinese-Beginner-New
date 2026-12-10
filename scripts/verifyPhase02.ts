/**
 * Phase 02 Automated Verification Suite
 * Verifies:
 * 1. Exact 150 official HSK 1 (HSK 2.0 / Hanban 2012) vocabulary entries + 3 preserved supplementary entries, 0 duplicates, all 34 legacy IDs preserved.
 * 2. 15 progressive HSK 1 lessons (lesson-hsk1-1..15), 100% official vocab coverage, 0 orphans, validateCurriculumIntegrity() passes, every HSK 1 lesson has listening + grammar drills.
 * 3. Sentence Builder >= 100 exercises (105), legacy ex-sent-01..10 preserved, every exercise has valid acceptedAnswers reachable from tokens.
 * 4. Conversations >= 20 dialogues, legacy dlg-hsk1-01..03 preserved, all turns produce valid interactive Pinyin segments with Chinese characters.
 * 5. 3 Practice Assessments covering all 6 categories, valid relatedVocabIds & recommendedLessonId, clear non-official disclaimer.
 * 6. AudioService.playSequence() multi-item playback invokes all items without self-aborting.
 * 7. Backwards-compatible v1/v2 LocalStorage migration & JSON export/import round-trip (preserving legacy progress, never auto-adding new vocab to SRS).
 * 8. Official vs Supplementary progress counting strictly out of 150 official entries.
 */

import assert from 'node:assert/strict';
import {
  HSK1_VOCABULARY,
  OFFICIAL_HSK1_HANZI_LIST,
  OFFICIAL_HSK1_VOCABULARY,
  OFFICIAL_HSK1_VOCAB_ID_SET,
  SUPPLEMENTARY_HSK1_VOCABULARY,
} from '../src/data/vocabData';
import {
  ALL_EXERCISES,
  CURRICULUM_LESSONS,
  CURRICULUM_LEVELS,
  validateCurriculumIntegrity,
} from '../src/data/curriculumData';
import {
  DIALOGUES,
  HANZI_COMPONENTS,
  SENTENCE_EXERCISES,
} from '../src/data/exercisesAndDialoguesData';
import {
  HSK1_PRACTICE_ASSESSMENTS,
  PRACTICE_ASSESSMENT_DISCLAIMER_VI,
} from '../src/data/assessmentsData';
import {
  getDialogueTurnSegments,
  getRolePlayPromptSegments,
} from '../src/utils/pinyinTargetMapper';
import { isSentenceAnswerValid } from '../src/utils/pinyinUtils';
import {
  countVocabProgressBySet,
  createInitialReviewState,
  getVocabDetailedStatus,
} from '../src/utils/srsScheduler';
import {
  CURRENT_SCHEMA_VERSION,
  validateUserProgressPayload,
} from '../src/services/storageService';
import {
  MandarinAudioService,
  SpeechSynthesisLike,
  UtteranceLike,
} from '../src/services/audioService';

function runSection(name: string, fn: () => void | Promise<void>): Promise<void> {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      console.log(`  [PASS] ${name}`);
    });
}

async function main() {
  console.log('=== Running Phase 02 Verification Suite ===');

  // 1. Official 150 HSK 1 Vocabulary & Legacy ID Preservation
  await runSection('1. Official 150 HSK 1 (HSK 2.0) vocabulary exact reconciliation', () => {
    assert.equal(OFFICIAL_HSK1_HANZI_LIST.length, 150, 'OFFICIAL_HSK1_HANZI_LIST must have 150 entries');
    assert.equal(OFFICIAL_HSK1_VOCABULARY.length, 150, 'OFFICIAL_HSK1_VOCABULARY must have 150 entries');
    assert.equal(SUPPLEMENTARY_HSK1_VOCABULARY.length, 3, 'SUPPLEMENTARY_HSK1_VOCABULARY must have 3 entries');
    assert.equal(HSK1_VOCABULARY.length, 153, 'HSK1_VOCABULARY total must be 153');

    const ids = new Set(HSK1_VOCABULARY.map((v) => v.id));
    assert.equal(ids.size, 153, 'All vocabulary IDs must be unique');

    // Verify all 34 legacy IDs preserved
    for (let i = 1; i <= 34; i++) {
      const legacyId = `voc-hsk1-${String(i).padStart(2, '0')}`;
      assert.ok(ids.has(legacyId), `Legacy vocab ID ${legacyId} must be preserved`);
    }

    // Exact 1-to-1 match with official Hanban 2012 HSK 1 Hanzi list
    const officialHanziSet = new Set(OFFICIAL_HSK1_VOCABULARY.map((v) => v.hanzi));
    assert.equal(officialHanziSet.size, 150, 'Official HSK 1 Hanzi must have 0 duplicates');
    for (const hanzi of OFFICIAL_HSK1_HANZI_LIST) {
      assert.ok(officialHanziSet.has(hanzi), `Missing official HSK 1 entry: ${hanzi}`);
    }

    // Every vocab item must have Vietnamese meaning, Pinyin, topic, partOfSpeech, and >= 1 example
    for (const v of HSK1_VOCABULARY) {
      assert.ok(v.hanzi.trim().length > 0, `Empty hanzi on ${v.id}`);
      assert.ok(v.pinyin.trim().length > 0, `Empty pinyin on ${v.id}`);
      assert.ok(v.meaningVi.trim().length > 0, `Empty meaningVi on ${v.id}`);
      assert.ok(v.examples.length >= 1, `Missing example on ${v.id}`);
    }
  });

  // 2. 15 Progressive HSK 1 Lessons & Curriculum Integrity
  await runSection('2. 15 progressive HSK 1 lessons & 100% vocabulary coverage', () => {
    const integrity = validateCurriculumIntegrity();
    assert.equal(
      integrity.valid,
      true,
      `Curriculum integrity failed: ${integrity.warnings.join('; ')}`
    );

    const pinyinLevel = CURRICULUM_LEVELS.find((l) => l.id === 'pinyin-0');
    const hsk1Level = CURRICULUM_LEVELS.find((l) => l.id === 'hsk-1');
    assert.equal(pinyinLevel?.status, 'complete');
    assert.equal(hsk1Level?.status, 'complete');

    const hsk1Lessons = CURRICULUM_LESSONS.filter(
      (l) => l.levelId === 'hsk-1' && l.status === 'available'
    );
    assert.equal(hsk1Lessons.length, 15, 'Must have 15 available HSK 1 lessons');

    const coveredVocabIds = new Set<string>();
    const exerciseMap = new Map(ALL_EXERCISES.map((e) => [e.id, e]));

    for (let i = 1; i <= 15; i++) {
      const lessonId = `lesson-hsk1-${i}`;
      const lesson = hsk1Lessons.find((l) => l.id === lessonId);
      assert.ok(lesson, `Missing ${lessonId}`);
      lesson.vocabIds.forEach((vid) => coveredVocabIds.add(vid));

      // Verify listening + grammar/sentence drill presence
      const lessonExercises = lesson.exerciseIds
        .map((eid) => exerciseMap.get(eid))
        .filter((e): e is NonNullable<typeof e> => Boolean(e));
      assert.ok(
        lessonExercises.some((e) => e.type === 'listening_meaning'),
        `${lessonId} must include at least 1 listening_meaning drill`
      );
      assert.ok(
        lessonExercises.some((e) => e.type === 'grammar_choice'),
        `${lessonId} must include at least 1 grammar_choice drill`
      );
      assert.ok(
        lessonExercises.some((e) => e.type === 'sentence_order'),
        `${lessonId} must include at least 1 sentence_order drill`
      );
    }

    // Verify 100% of all 150 official HSK 1 words are covered across Lessons 1-15
    const missingFromLessons = OFFICIAL_HSK1_VOCABULARY.filter(
      (v) => !coveredVocabIds.has(v.id)
    );
    assert.equal(
      missingFromLessons.length,
      0,
      `Orphan official vocab not in any lesson: ${missingFromLessons.map((v) => v.id).join(', ')}`
    );
  });

  // 3. Sentence Builder >= 100 Exercises & Token/Answer Validity
  await runSection('3. Sentence Builder (105 exercises, legacy preserved, tokens valid)', () => {
    assert.ok(
      SENTENCE_EXERCISES.length >= 100,
      `Expected >= 100 sentence exercises, got ${SENTENCE_EXERCISES.length}`
    );
    const idSet = new Set(SENTENCE_EXERCISES.map((e) => e.id));
    assert.equal(idSet.size, SENTENCE_EXERCISES.length, 'Duplicate sentence exercise IDs found');

    for (let i = 1; i <= 10; i++) {
      const legacyId = `ex-sent-${String(i).padStart(2, '0')}`;
      assert.ok(idSet.has(legacyId), `Legacy sentence exercise ${legacyId} missing`);
    }

    for (const ex of SENTENCE_EXERCISES) {
      assert.ok(ex.tokens && ex.tokens.length >= 2, `${ex.id} must have >= 2 tokens`);
      assert.ok(ex.acceptedAnswers.length >= 1, `${ex.id} must have >= 1 accepted answer`);
      // Verify concatenating some permutation (specifically tokens joined or multiset of chars) matches acceptedAnswers[0]
      const tokenChars = ex.tokens.join('').replace(/[。？！，、？!.,\s]/g, '').split('').sort().join('');
      const ansChars = ex.acceptedAnswers[0].replace(/[。？！，、？!.,\s]/g, '').split('').sort().join('');
      assert.equal(
        tokenChars,
        ansChars,
        `Token characters mismatch acceptedAnswers[0] on ${ex.id}: tokens=[${ex.tokens.join('|')}] vs ans="${ex.acceptedAnswers[0]}"`
      );
      // Verify isSentenceAnswerValid accepts acceptedAnswers[0]
      assert.equal(
        isSentenceAnswerValid([ex.acceptedAnswers[0]], ex.acceptedAnswers),
        true,
        `isSentenceAnswerValid failed for ${ex.id}`
      );
    }
  });

  // 4. Conversations >= 20 Dialogues & Interactive Pinyin Coverage
  await runSection('4. Conversations (20 dialogues, legacy preserved, interactive Pinyin valid)', () => {
    assert.ok(DIALOGUES.length >= 20, `Expected >= 20 dialogues, got ${DIALOGUES.length}`);
    const idSet = new Set(DIALOGUES.map((d) => d.id));
    assert.equal(idSet.size, DIALOGUES.length, 'Duplicate dialogue IDs found');

    for (let i = 1; i <= 3; i++) {
      const legacyId = `dlg-hsk1-${String(i).padStart(2, '0')}`;
      assert.ok(idSet.has(legacyId), `Legacy dialogue ${legacyId} missing`);
    }

    for (const dlg of DIALOGUES) {
      assert.ok(dlg.turns.length >= 4, `${dlg.id} should have >= 4 turns`);
      for (let tIdx = 0; tIdx < dlg.turns.length; tIdx++) {
        const turn = dlg.turns[tIdx];
        const segs = getDialogueTurnSegments(turn);
        assert.ok(segs.length > 0, `No interactive segments for ${dlg.id} turn ${tIdx}`);
        for (const seg of segs) {
          assert.ok(
            /[\u4e00-\u9fff]/.test(seg.hanzi),
            `Interactive target ${seg.id} must contain Hanzi, got "${seg.hanzi}"`
          );
          assert.ok(
            !/^[\u4e00-\u9fff]+$/.test(seg.displayText),
            `Fallback unmapped Hanzi found in ${dlg.id} turn ${tIdx}: "${seg.displayText}" (add to CURRICULUM_LEXICON!)`
          );
        }
      }
      if (dlg.rolePlayPrompts) {
        for (let pIdx = 0; pIdx < dlg.rolePlayPrompts.length; pIdx++) {
          const p = dlg.rolePlayPrompts[pIdx];
          const segs = getRolePlayPromptSegments(p);
          assert.ok(segs.length > 0, `No rolePlay segments for ${dlg.id} prompt ${pIdx}`);
          for (const seg of segs) {
            assert.ok(
              !/^[\u4e00-\u9fff]+$/.test(seg.displayText),
              `Fallback unmapped Hanzi in rolePlay ${dlg.id} prompt ${pIdx}: "${seg.displayText}"`
            );
          }
        }
      }
    }
  });

  // 5. 3 Practice Assessments Across 6 Categories
  await runSection('5. 3 Practice Assessments (18 questions each, 6 categories, valid refs)', () => {
    assert.equal(HSK1_PRACTICE_ASSESSMENTS.length, 3);
    assert.ok(
      PRACTICE_ASSESSMENT_DISCLAIMER_VI.includes('KHÔNG phải đề thi chứng chỉ HSK chính thức'),
      'Disclaimer must clearly state non-official exam status'
    );

    const vocabIds = new Set(HSK1_VOCABULARY.map((v) => v.id));
    const lessonIds = new Set(CURRICULUM_LESSONS.map((l) => l.id));
    const requiredCategories = [
      'listening',
      'vocabulary',
      'pinyin',
      'reading',
      'grammar',
      'sentence_construction',
    ] as const;

    for (const assess of HSK1_PRACTICE_ASSESSMENTS) {
      assert.equal(assess.questions.length, 18, `${assess.id} must have 18 questions`);
      const catCounts = new Map<string, number>();

      for (const q of assess.questions) {
        catCounts.set(q.category, (catCounts.get(q.category) || 0) + 1);
        assert.ok(q.acceptedAnswers.length >= 1, `${q.id} needs acceptedAnswers`);
        for (const vid of q.relatedVocabIds) {
          assert.ok(vocabIds.has(vid), `${q.id} references unknown vocab ${vid}`);
        }
        if (q.recommendedLessonId) {
          assert.ok(
            lessonIds.has(q.recommendedLessonId),
            `${q.id} references unknown lesson ${q.recommendedLessonId}`
          );
        }
        if (q.category === 'sentence_construction') {
          assert.ok(q.tokens && q.tokens.length >= 2, `${q.id} missing tokens`);
          const tokenChars = q.tokens.join('').replace(/[。？！，、？!.,\s]/g, '').split('').sort().join('');
          const ansChars = q.acceptedAnswers[0].replace(/[。？！，、？!.,\s]/g, '').split('').sort().join('');
          assert.equal(
            tokenChars,
            ansChars,
            `Assessment sentence token mismatch on ${q.id}`
          );
        } else {
          assert.ok(q.options && q.options.length >= 3, `${q.id} missing options`);
          assert.ok(
            q.options.includes(q.acceptedAnswers[0]),
            `${q.id} acceptedAnswer not in options`
          );
        }
      }

      for (const cat of requiredCategories) {
        assert.equal(
          catCounts.get(cat),
          3,
          `${assess.id} must have 3 questions for category ${cat}`
        );
      }
    }
  });

  // 6. MandarinAudioService.playSequence() Multi-Turn Regression Test
  await runSection('6. MandarinAudioService.playSequence() plays every item sequentially without self-aborting', async () => {
    const spokenTexts: string[] = [];

    const mockSynth: SpeechSynthesisLike = {
      getVoices: () => [
        {
          name: 'Google 普通话（中国大陆）',
          lang: 'zh-CN',
          voiceURI: 'mock-zh-cn',
          localService: true,
        },
      ],
      cancel: () => {},
      speak: (u: UtteranceLike) => {
        spokenTexts.push(u.text);
        setTimeout(() => {
          u.onstart?.();
          u.onend?.();
        }, 5);
      },
    };

    const svc = new MandarinAudioService({
      synth: mockSynth,
      createUtterance: (text: string): UtteranceLike => ({
        text,
        lang: '',
        rate: 1,
        pitch: 1,
        voice: null,
        onstart: null,
        onend: null,
        onerror: null,
      }),
    });

    try {
      svc.refreshVoices();
      const visitedIndices: number[] = [];
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('playSequence timed out waiting for completion'));
        }, 2000);
        svc.playSequence(
          [
            { id: 'seq-0', displayText: '你好！', pinyin: 'nǐ hǎo', hanzi: '你好！', audioType: 'sentence' },
            { id: 'seq-1', displayText: '你叫什么名字？', pinyin: 'nǐ jiào shénme míngzi', hanzi: '你叫什么名字？', audioType: 'sentence' },
            { id: 'seq-2', displayText: '我叫小明。', pinyin: 'wǒ jiào Xiǎomíng', hanzi: '我叫小明。', audioType: 'sentence' },
          ],
          'normal',
          (idx) => {
            if (idx === null) {
              clearTimeout(timeout);
              resolve();
            } else {
              visitedIndices.push(idx);
            }
          },
          10
        );
      });

      assert.deepEqual(
        spokenTexts,
        ['你好！', '你叫什么名字？', '我叫小明。'],
        'playSequence must speak all 3 turns sequentially'
      );
      assert.deepEqual(
        visitedIndices,
        [0, 1, 2],
        'onItemChange must visit indices 0, 1, 2 before null'
      );
    } finally {
      svc.dispose();
    }
  });

  // 7. Backwards-Compatible v1/v2 Migration, JSON Import/Export & No Auto-SRS Injection
  await runSection('7. Legacy v1/v2 payload migration preserves progress & never auto-adds new vocab to SRS', () => {
    const legacyV1Payload = {
      version: 1,
      completedLessonIds: ['lesson-pinyin-1', 'lesson-hsk1-1'],
      completedActivityIds: ['lesson:lesson-pinyin-1', 'lesson:lesson-hsk1-1'],
      lastActiveLessonId: 'lesson-hsk1-1',
      totalXp: 85,
      xpByDate: { '2026-04-01': 85 },
      favoriteVocabIds: ['voc-hsk1-01', 'voc-hsk1-06'],
      reviewStates: {
        'voc-hsk1-06': createInitialReviewState('voc-hsk1-06', 'vocab', '2026-04-01'),
      },
      preferences: {
        theme: 'dark',
        audioSpeed: 'slow',
        dailyGoalXp: 50,
        showPinyinDefault: true,
        showTranslationDefault: true,
        hanziSize: 'large',
      },
    };

    const res = validateUserProgressPayload(legacyV1Payload);
    assert.equal(res.valid, true, `v1 payload validation failed: ${res.errorVi}`);
    assert.ok(res.progress);
    assert.equal(res.progress.version, CURRENT_SCHEMA_VERSION);
    assert.equal(res.progress.totalXp, 85);
    assert.deepEqual(res.progress.completedLessonIds, ['lesson-pinyin-1', 'lesson-hsk1-1']);
    assert.deepEqual(res.progress.favoriteVocabIds, ['voc-hsk1-01', 'voc-hsk1-06']);
    // Must NOT auto-add newly added HSK 1 words into reviewStates
    assert.equal(
      Object.keys(res.progress.reviewStates).length,
      1,
      'Migration must NOT auto-add new vocabulary to SRS reviewStates'
    );

    // Round-trip with assessmentRecords
    const withAssessments = {
      ...res.progress,
      assessmentRecords: {
        'assess-hsk1-01': {
          assessmentId: 'assess-hsk1-01',
          attempts: 1,
          bestScorePercent: 89,
          lastScorePercent: 89,
          passed: true,
          lastCompletedIso: '2026-04-02',
          weakVocabIds: ['voc-hsk1-42'],
        },
      },
    };
    const roundTrip = validateUserProgressPayload(
      JSON.parse(JSON.stringify(withAssessments))
    );
    assert.equal(roundTrip.valid, true);
    assert.equal(
      roundTrip.progress?.assessmentRecords?.['assess-hsk1-01']?.bestScorePercent,
      89
    );
  });

  // 8. Official 150 vs Supplementary Progress Counting & 4-State Status
  await runSection('8. Official 150 vs Supplementary progress counting & 4-state vocab status', () => {
    const states = {
      // Supplementary word (voc-hsk1-01 = 你好)
      'voc-hsk1-01': {
        ...createInitialReviewState('voc-hsk1-01', 'vocab', '2026-04-01'),
        repetitions: 3,
        intervalDays: 14,
      },
      // Official word: mastered
      'voc-hsk1-06': {
        ...createInitialReviewState('voc-hsk1-06', 'vocab', '2026-04-01'),
        repetitions: 3,
        intervalDays: 14,
      },
      // Official word: scheduled (future due date)
      'voc-hsk1-07': {
        ...createInitialReviewState('voc-hsk1-07', 'vocab', '2026-04-01'),
        repetitions: 1,
        intervalDays: 4,
        dueDateIso: '2026-04-05',
      },
      // Official word: learning (repetitions 0, due today)
      'voc-hsk1-08': createInitialReviewState('voc-hsk1-08', 'vocab', '2026-04-01'),
    };

    const counts = countVocabProgressBySet(states, OFFICIAL_HSK1_VOCAB_ID_SET);
    assert.equal(counts.officialLearnedCount, 3, 'All 3 official words in SRS are counted as official learned');
    assert.equal(counts.officialMasteredCount, 1, 'Only 1 official word is mastered');
    assert.equal(counts.supplementaryLearnedCount, 1, 'Supplementary word counted separately');
    assert.equal(counts.supplementaryMasteredCount, 1, 'Supplementary mastered word counted separately');

    assert.equal(getVocabDetailedStatus(undefined, '2026-04-01'), 'unseen');
    assert.equal(getVocabDetailedStatus(states['voc-hsk1-08'], '2026-04-01'), 'learning');
    assert.equal(getVocabDetailedStatus(states['voc-hsk1-07'], '2026-04-01'), 'scheduled');
    assert.equal(getVocabDetailedStatus(states['voc-hsk1-06'], '2026-04-01'), 'mastered');
    assert.ok(HANZI_COMPONENTS.length >= 10, 'Hanzi Explorer must preserve & expand optional components');
  });

  console.log('=== ALL PHASE 02 AUTOMATED CHECKS PASSED ===');
}

main().catch((err) => {
  console.error('Phase 02 verification FAILED:', err);
  process.exit(1);
});
