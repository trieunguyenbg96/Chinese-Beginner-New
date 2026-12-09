import {
  ALL_EXERCISES,
  CURRICULUM_LESSONS,
  CURRICULUM_LEVELS,
  validateCurriculumIntegrity,
} from '../src/data/curriculumData';
import {
  DIALOGUES,
  HANZI_COMPONENTS,
  REVIEW_DRILL_EXERCISES,
  SENTENCE_EXERCISES,
} from '../src/data/exercisesAndDialoguesData';
import { PINYIN_ITEMS, VALID_SYLLABLE_COMBOS } from '../src/data/pinyinData';
import {
  PINYIN_FOUNDATION_LESSONS,
  PINYIN_MASTERY_EXERCISES,
} from '../src/data/pinyinLessonsData';
import { HSK1_VOCABULARY } from '../src/data/vocabData';
import {
  awardIdempotentActivityXp,
  createDefaultUserProgress,
  CURRENT_SCHEMA_VERSION,
  markLessonCompleted,
  validateUserProgressPayload,
} from '../src/services/storageService';
import {
  addDaysToIsoDate,
  calculateNextReviewState,
  calculateStreakDays,
  countLearnedAndMasteredVocab,
  createInitialReviewState,
  getLocalCalendarDate,
  getVocabMasteryStatus,
  isReviewDue,
} from '../src/utils/srsScheduler';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

function runCheckpointAAudit() {
  console.log('=== CHECKPOINT A: PINYIN MASTERY & REGRESSION AUDIT ===');

  // 1. Curriculum integrity & IDs
  const integrity = validateCurriculumIntegrity();
  assert(
    integrity.valid,
    `Curriculum integrity failed: ${integrity.warnings.join('; ')}`
  );
  console.log('[PASS] Curriculum integrity check (0 duplicate IDs, 0 broken refs)');

  // 2. 10 Pinyin lessons & >= 5 exercises per lesson
  const pinyinLessons = CURRICULUM_LESSONS.filter(
    (l) => l.levelId === 'pinyin-0'
  );
  assert(
    pinyinLessons.length === 10,
    `Expected 10 Pinyin lessons, found ${pinyinLessons.length}`
  );
  for (const lesson of pinyinLessons) {
    assert(
      lesson.exerciseIds.length >= 5,
      `Lesson ${lesson.id} has fewer than 5 exercises (${lesson.exerciseIds.length})`
    );
  }
  console.log(
    `[PASS] 10 Pinyin foundation lessons verified (${pinyinLessons.map((l) => `${l.id}:${l.exerciseIds.length}ex`).join(', ')})`
  );

  // 3. Verify 21 consonant initials + zero initial + finals + tones + sandhi + spelling + minimal pairs
  const initials = PINYIN_ITEMS.filter((i) => i.category === 'initial');
  const zeroInitials = PINYIN_ITEMS.filter((i) => i.category === 'zero_initial');
  const finals = PINYIN_ITEMS.filter((i) => i.category === 'final');
  const tones = PINYIN_ITEMS.filter((i) => i.category === 'tone');
  const sandhi = PINYIN_ITEMS.filter((i) => i.category === 'sandhi');
  const spelling = PINYIN_ITEMS.filter((i) => i.category === 'spelling_rule');
  const minimalPairs = PINYIN_ITEMS.filter((i) => i.category === 'minimal_pair');

  assert(
    initials.length === 21,
    `Expected all 21 consonant initials, found ${initials.length}`
  );
  assert(zeroInitials.length >= 3, 'Expected zero-initial & y/w items');
  assert(finals.length >= 9, 'Expected comprehensive final groups including er');
  assert(tones.length >= 5, 'Expected 4 tones + half-3rd + neutral tone');
  assert(sandhi.length >= 3, 'Expected 3+3, bu, and yi sandhi rules');
  assert(spelling.length >= 4, 'Expected spelling rules including apostrophe');
  assert(minimalPairs.length >= 3, 'Expected minimal pair groups');
  assert(
    VALID_SYLLABLE_COMBOS.length === 27,
    `Expected 27 validated legal syllable combos, found ${VALID_SYLLABLE_COMBOS.length}`
  );
  console.log(
    `[PASS] Pinyin dataset coverage: ${initials.length} initials, ${zeroInitials.length} zero-initial/y/w, ${finals.length} final groups, ${tones.length} tone items, ${sandhi.length} sandhi rules, ${spelling.length} spelling rules, ${minimalPairs.length} minimal-pair groups, ${VALID_SYLLABLE_COMBOS.length} legal syllable matrix entries.`
  );

  // 4. Versioned v1 -> v2 migration without awarding unearned completion
  const mockV1Payload = {
    version: 1,
    completedLessonIds: ['lesson-pinyin-1', 'lesson-pinyin-2', 'lesson-hsk1-1'],
    completedActivityIds: [
      'lesson_complete:lesson-pinyin-1',
      'lesson_complete:lesson-pinyin-2',
      'lesson_complete:lesson-hsk1-1',
    ],
    xpByDate: { '2026-12-01': 75 },
    totalXp: 75,
    favoriteVocabIds: ['voc-hsk1-01'],
    reviewStates: {},
    lastActiveLessonId: 'lesson-pinyin-2',
    preferences: {
      audioSpeed: 'normal',
      dailyGoalXp: 50,
      showPinyinDefault: true,
      showTranslationDefault: true,
      hanziSize: 'large',
      theme: 'dark',
    },
  };

  const migratedRes = validateUserProgressPayload(mockV1Payload);
  assert(migratedRes.valid && Boolean(migratedRes.progress), 'v1 migration failed');
  const migrated = migratedRes.progress!;
  assert(
    migrated.version === CURRENT_SCHEMA_VERSION,
    `Expected migrated version ${CURRENT_SCHEMA_VERSION}, got ${migrated.version}`
  );
  assert(
    migrated.migratedFromVersion === 1,
    'Expected migratedFromVersion === 1'
  );
  assert(
    migrated.completedLessonIds.includes('lesson-pinyin-1') &&
      migrated.completedLessonIds.includes('lesson-pinyin-2') &&
      !migrated.completedLessonIds.includes('lesson-pinyin-4') &&
      !migrated.completedLessonIds.includes('lesson-pinyin-10'),
    'Migration should preserve completed v1 lessons without awarding unearned completion to new lessons 4..10'
  );
  // Idempotency of migrating an already v2 payload
  const reMigrated = validateUserProgressPayload(migrated);
  assert(
    reMigrated.valid &&
      reMigrated.progress?.totalXp === 75 &&
      reMigrated.progress?.completedLessonIds.length === 3,
    'v2 validation idempotency failed'
  );
  console.log('[PASS] Versioned v1 -> v2 migration & unearned-completion protection');

  // 5. XP idempotency & uncapped actual XP above daily target
  let p = createDefaultUserProgress();
  const firstLesson = markLessonCompleted(
    p,
    'lesson-pinyin-1',
    ['voc-hsk1-01', 'voc-hsk1-02'],
    '2026-12-03'
  );
  assert(firstLesson.awardedXp === 25, 'First lesson completion must award 25 XP');
  p = firstLesson.updated;

  const duplicateLesson = markLessonCompleted(
    p,
    'lesson-pinyin-1',
    ['voc-hsk1-01', 'voc-hsk1-02'],
    '2026-12-03'
  );
  assert(
    duplicateLesson.awardedXp === 0 && duplicateLesson.updated.totalXp === 25,
    'Repeated lesson completion must award 0 XP (idempotent)'
  );

  // Exceed daily goal (dailyGoalXp = 50)
  p = markLessonCompleted(p, 'lesson-pinyin-2', [], '2026-12-03').updated; // 50 XP
  p = markLessonCompleted(p, 'lesson-pinyin-3', [], '2026-12-03').updated; // 75 XP
  const act1 = awardIdempotentActivityXp(p, 'pinyin_drill:td-1', 10, '2026-12-03');
  const act1Dup = awardIdempotentActivityXp(
    act1.updated,
    'pinyin_drill:td-1',
    10,
    '2026-12-03'
  );
  assert(act1.awardedXp === 10 && act1Dup.awardedXp === 0, 'Activity XP idempotency failed');
  p = act1Dup.updated;
  assert(
    p.xpByDate['2026-12-03'] === 85 && p.totalXp === 85,
    `Actual XP above daily target (50) must be preserved at 85, got ${p.xpByDate['2026-12-03']}`
  );
  console.log('[PASS] XP idempotency & uncapped actual XP above daily goal (85 / 50 XP)');

  // 6. Learned vs Mastered distinction
  let revState = createInitialReviewState('voc-hsk1-01', 'vocab', '2026-12-01');
  assert(
    getVocabMasteryStatus(revState) === 'learned',
    'Initial scheduled vocab must be classified as learned, not mastered'
  );
  revState = calculateNextReviewState(
    revState,
    'voc-hsk1-01',
    'vocab',
    'good',
    '2026-12-01'
  ); // rep 1, interval 2
  revState = calculateNextReviewState(
    revState,
    'voc-hsk1-01',
    'vocab',
    'good',
    '2026-12-03'
  ); // rep 2, interval 5
  assert(
    getVocabMasteryStatus(revState) === 'learned',
    'Rep 2 (interval 5d) must still be classified as learned'
  );
  revState = calculateNextReviewState(
    revState,
    'voc-hsk1-01',
    'vocab',
    'good',
    '2026-12-08'
  ); // rep 3, interval >= 7 (13d)
  assert(
    getVocabMasteryStatus(revState) === 'mastered',
    `Rep 3 with interval ${revState.intervalDays}d must be classified as mastered`
  );
  const counts = countLearnedAndMasteredVocab({
    'voc-hsk1-01': revState,
    'voc-hsk1-02': createInitialReviewState('voc-hsk1-02', 'vocab', '2026-12-03'),
  });
  assert(
    counts.learnedCount === 2 && counts.masteredCount === 1,
    `Expected learned=2, mastered=1; got learned=${counts.learnedCount}, mastered=${counts.masteredCount}`
  );
  console.log('[PASS] Learned vs Mastered vocabulary distinction verified');

  // 7. Local calendar dates across midnight & streak calculations
  const beforeMidnight = new Date(2026, 11, 2, 23, 59, 59); // Local Dec 2, 2026 23:59:59
  const afterMidnight = new Date(2026, 11, 3, 0, 0, 1); // Local Dec 3, 2026 00:00:01
  const isoBefore = getLocalCalendarDate(beforeMidnight);
  const isoAfter = getLocalCalendarDate(afterMidnight);
  assert(
    isoBefore === '2026-12-02' && isoAfter === '2026-12-03',
    `Midnight boundary test failed: ${isoBefore} -> ${isoAfter}`
  );
  assert(
    addDaysToIsoDate(isoBefore, 1) === isoAfter,
    'addDaysToIsoDate across midnight boundary failed'
  );
  const streakActive = calculateStreakDays(
    { '2026-12-01': 30, '2026-12-02': 40, '2026-12-03': 25 },
    '2026-12-03'
  );
  const streakPendingToday = calculateStreakDays(
    { '2026-12-01': 30, '2026-12-02': 40, '2026-12-03': 0 },
    '2026-12-03'
  );
  const streakBroken = calculateStreakDays(
    { '2026-12-01': 30, '2026-12-02': 0, '2026-12-03': 0 },
    '2026-12-03'
  );
  assert(
    streakActive === 3 && streakPendingToday === 2 && streakBroken === 0,
    `Streak test failed: active=${streakActive}, pending=${streakPendingToday}, broken=${streakBroken}`
  );
  assert(
    isReviewDue(revState, revState.dueDateIso) === true,
    'SRS due date boundary test failed'
  );
  console.log('[PASS] Local calendar date, midnight boundary, SRS due date & streak tests');

  // Summary counts
  console.log('\n=== DATASET SUMMARY COUNTS ===');
  console.log(`- Curriculum Levels: ${CURRICULUM_LEVELS.length}`);
  console.log(`- Total Lessons: ${CURRICULUM_LESSONS.length} (${PINYIN_FOUNDATION_LESSONS.length} Pinyin available, 2 HSK 1 available, 3 HSK 2/3 in_development)`);
  console.log(`- Pinyin Items: ${PINYIN_ITEMS.length}`);
  console.log(`- Legal Syllable Combos: ${VALID_SYLLABLE_COMBOS.length}`);
  console.log(`- Pinyin Mastery Exercises: ${PINYIN_MASTERY_EXERCISES.length}`);
  console.log(`- Sentence Builder Exercises: ${SENTENCE_EXERCISES.length}`);
  console.log(`- Review Drill Exercises: ${REVIEW_DRILL_EXERCISES.length}`);
  console.log(`- Total Exercises (ALL_EXERCISES): ${ALL_EXERCISES.length}`);
  console.log(`- HSK 1 Vocabulary (Current Starter Set): ${HSK1_VOCABULARY.length}`);
  console.log(`- Dialogues: ${DIALOGUES.length}`);
  console.log(`- Hanzi Components: ${HANZI_COMPONENTS.length}`);
}

runCheckpointAAudit();
