import assert from 'node:assert/strict';
import { validateCurriculumIntegrity } from '../src/data/curriculumData';
import {
  ALL_VOCABULARY,
  ESSENTIAL_CHINESE_CATEGORIES,
  ESSENTIAL_CHINESE_NEW_ENTRIES,
  ESSENTIAL_CHINESE_NEW_VOCAB_ID_SET,
  ESSENTIAL_CHINESE_VOCABULARY,
  ESSENTIAL_CHINESE_VOCAB_ID_SET,
  EXISTING_ESSENTIAL_LINK_MAP,
  HSK1_VOCABULARY,
  OFFICIAL_HSK1_VOCABULARY,
  OFFICIAL_HSK1_VOCAB_ID_SET,
  SUPPLEMENTARY_HSK1_VOCABULARY,
  SUPPLEMENTARY_HSK1_VOCAB_ID_SET,
} from '../src/data/vocabData';
import {
  createDefaultUserProgress,
  DEFAULT_PREFERENCES,
  recordItemReview,
  validateUserProgressPayload,
} from '../src/services/storageService';
import {
  cloudDocumentToUserProgress,
  mergeProgressDocuments,
  userProgressToCloudDocument,
  validateCloudProgressDocument,
} from '../src/utils/progressSyncMerge';
import {
  getVocabExampleAlignment,
  getVocabHeadwordAlignment,
  toPronunciationTarget,
} from '../src/utils/dialogueAlignment';
import { getVocabPronunciationTarget } from '../src/utils/pinyinTargetMapper';
import { matchesSearchQuery, stripVietnameseTones } from '../src/utils/pinyinUtils';
import {
  countVocabProgressByCategory,
  countVocabProgressBySet,
  createInitialReviewState,
} from '../src/utils/srsScheduler';

function runEssentialChineseVerification() {
  // 1. Curriculum integrity check
  const integrity = validateCurriculumIntegrity();
  assert.equal(
    integrity.valid,
    true,
    `Curriculum integrity warnings: ${integrity.warnings.join('; ')}`
  );

  // 2. Exact preservation of HSK 1 Official (150) & Supplementary (3)
  assert.equal(
    OFFICIAL_HSK1_VOCABULARY.length,
    150,
    'Official HSK 1 vocabulary count MUST remain exactly 150.'
  );
  assert.equal(
    SUPPLEMENTARY_HSK1_VOCABULARY.length,
    3,
    'Supplementary HSK 1 vocabulary count MUST remain exactly 3.'
  );
  assert.equal(
    HSK1_VOCABULARY.length,
    153,
    'Legacy HSK1_VOCABULARY export MUST remain 153 for full backward compatibility.'
  );

  // Verify all 153 legacy IDs voc-hsk1-01..voc-hsk1-153 exist unchanged
  const legacyIdSet = new Set(HSK1_VOCABULARY.map((v) => v.id));
  for (let i = 1; i <= 153; i += 1) {
    const expectedId = `voc-hsk1-${String(i).padStart(2, '0')}`;
    assert.ok(
      legacyIdSet.has(expectedId),
      `Missing preserved legacy ID: ${expectedId}`
    );
  }

  // 3. Essential Chinese expansion counts & 7 categories
  assert.ok(
    ESSENTIAL_CHINESE_NEW_ENTRIES.length >= 100,
    `Expected >= 100 new Essential Chinese entries, found ${ESSENTIAL_CHINESE_NEW_ENTRIES.length}`
  );
  assert.equal(ESSENTIAL_CHINESE_NEW_ENTRIES.length, 105);
  assert.equal(ESSENTIAL_CHINESE_CATEGORIES.length, 7);

  const linkedIds = Object.keys(EXISTING_ESSENTIAL_LINK_MAP);
  assert.equal(linkedIds.length, 8, 'Expected 8 linked existing HSK 1 items');
  for (const linkedId of linkedIds) {
    const found = ALL_VOCABULARY.find((v) => v.id === linkedId);
    assert.ok(found, `Linked existing ID not found: ${linkedId}`);
    assert.equal(
      found.isEssentialChinese,
      true,
      `Linked item ${linkedId} must be tagged isEssentialChinese=true`
    );
  }

  assert.equal(
    ALL_VOCABULARY.length,
    HSK1_VOCABULARY.length + ESSENTIAL_CHINESE_NEW_ENTRIES.length,
    'ALL_VOCABULARY must equal 153 HSK 1 + 105 Essential Chinese = 258'
  );
  assert.equal(
    ESSENTIAL_CHINESE_VOCABULARY.length,
    ESSENTIAL_CHINESE_NEW_ENTRIES.length + linkedIds.length,
    'ESSENTIAL_CHINESE_VOCABULARY must equal 105 new + 8 linked = 113'
  );

  // 4. Zero duplicate IDs and zero duplicate Hanzi across ALL_VOCABULARY
  const seenIds = new Set<string>();
  const seenHanzi = new Set<string>();
  for (const item of ALL_VOCABULARY) {
    assert.ok(!seenIds.has(item.id), `Duplicate vocab ID detected: ${item.id}`);
    seenIds.add(item.id);
    const normalizedHanzi = item.hanzi.trim();
    assert.ok(
      !seenHanzi.has(normalizedHanzi),
      `Duplicate Hanzi detected: ${normalizedHanzi} (id: ${item.id})`
    );
    seenHanzi.add(normalizedHanzi);
  }

  // 5. Category distribution & multi-category linking (single stable ID)
  const categoryCounts: Record<string, number> = {};
  for (const cat of ESSENTIAL_CHINESE_CATEGORIES) {
    const itemsInCat = ESSENTIAL_CHINESE_VOCABULARY.filter((item) =>
      item.essentialCategories?.includes(cat.id)
    );
    categoryCounts[cat.id] = itemsInCat.length;
    assert.ok(
      itemsInCat.length >= 12,
      `Category ${cat.id} has too few items (${itemsInCat.length})`
    );
  }
  const multiCatItems = ESSENTIAL_CHINESE_NEW_ENTRIES.filter(
    (item) => (item.essentialCategories?.length ?? 0) > 1
  );
  assert.ok(
    multiCatItems.length >= 4,
    'Expected multi-category Essential Chinese items sharing a single stable ID.'
  );

  // 6. Content quality & schema checks on all 105 new entries
  let totalEssentialExamples = 0;
  for (const item of ESSENTIAL_CHINESE_NEW_ENTRIES) {
    assert.ok(item.id.startsWith('voc-ess-'), `Invalid Essential ID: ${item.id}`);
    assert.equal(item.level, 'essential');
    assert.equal(item.isOfficialHsk1, false);
    assert.equal(item.vocabularyCategory, 'essential_chinese');
    assert.equal(item.isEssentialChinese, true);
    assert.ok(
      /[\u4e00-\u9fff]/.test(item.hanzi),
      `Missing simplified Hanzi on ${item.id}`
    );
    assert.equal(
      item.pinyin,
      item.pinyin.normalize('NFC'),
      `Pinyin not NFC normalized on ${item.id}`
    );
    assert.ok(item.meaningVi.trim().length >= 2, `Missing meaningVi on ${item.id}`);
    assert.ok(item.partOfSpeech.trim().length >= 2, `Missing partOfSpeech on ${item.id}`);
    assert.ok(
      item.examples.length >= 2,
      `Expected >= 2 examples for ${item.id}, found ${item.examples.length}`
    );

    // Pronunciation target must always carry authentic Chinese Hanzi, never Latin-only
    const target = getVocabPronunciationTarget(item);
    assert.ok(
      /[\u4e00-\u9fff]/.test(target.hanzi),
      `Pronunciation target for ${item.id} must use authentic Hanzi`
    );

    // Headword bidirectional alignment check
    const headAlignment = getVocabHeadwordAlignment(item);
    assert.equal(
      headAlignment.aligned,
      true,
      `Headword alignment failed for ${item.id} (${item.hanzi}): ${headAlignment.unresolvedReason}`
    );
    for (const tok of headAlignment.tokens) {
      if (tok.type === 'word') {
        const pt = toPronunciationTarget(tok);
        assert.ok(
          /[\u4e00-\u9fff]/.test(pt.hanzi),
          `Aligned word token lacks CJK audioText in ${item.id}: ${tok.hanzi}`
        );
      }
    }

    // Example bidirectional alignment check (100% coverage)
    item.examples.forEach((ex, idx) => {
      totalEssentialExamples += 1;
      assert.ok(/[\u4e00-\u9fff]/.test(ex.hanzi), `Example missing Hanzi: ${item.id}#${idx}`);
      assert.equal(ex.pinyin, ex.pinyin.normalize('NFC'), `Example Pinyin not NFC: ${item.id}#${idx}`);
      assert.ok(ex.meaningVi.trim().length >= 2, `Example missing meaningVi: ${item.id}#${idx}`);
      const exAlignment = getVocabExampleAlignment(item.id, idx, ex);
      assert.equal(
        exAlignment.aligned,
        true,
        `Example alignment failed for ${item.id}#${idx} (${ex.hanzi}): ${exAlignment.unresolvedReason}`
      );
      for (const tok of exAlignment.tokens) {
        if (tok.type === 'word') {
          const pt = toPronunciationTarget(tok);
          assert.ok(
            /[\u4e00-\u9fff]/.test(pt.hanzi),
            `Example token lacks CJK audioText in ${item.id}#${idx}: ${tok.hanzi}`
          );
        }
      }
    });
  }

  // 7. Search & Filter verification (Hanzi, tone Pinyin, toneless Pinyin, Vietnamese with/without diacritics)
  assert.equal(stripVietnameseTones('Chúc ngủ ngon · Đi thẳng'), 'chuc ngu ngon · di thang');

  const searchCases: { query: string; mustMatchId: string }[] = [
    { query: '晚安', mustMatchId: 'voc-ess-006' },
    { query: "wǎn'ān", mustMatchId: 'voc-ess-006' },
    { query: 'wanan', mustMatchId: 'voc-ess-006' },
    { query: 'Chúc ngủ ngon', mustMatchId: 'voc-ess-006' },
    { query: 'chuc ngu ngon', mustMatchId: 'voc-ess-006' },
    { query: 'haojiu bu jian', mustMatchId: 'voc-ess-007' },
    { query: 'qing shuo man yidian', mustMatchId: 'voc-ess-021' },
    { query: 'nha ve sinh', mustMatchId: 'voc-ess-085' },
    { query: '洗手间', mustMatchId: 'voc-ess-085' },
    { query: 're hon mot chut', mustMatchId: 'voc-ess-067' },
    { query: 'di thang', mustMatchId: 'voc-ess-084' },
    { query: 'co len', mustMatchId: 'voc-ess-093' },
  ];

  for (const sc of searchCases) {
    const matched = ALL_VOCABULARY.filter((item) => matchesSearchQuery(sc.query, item));
    assert.ok(
      matched.some((item) => item.id === sc.mustMatchId),
      `Search query "${sc.query}" failed to match expected entry ${sc.mustMatchId}`
    );
  }

  // 8. Separate HSK 1 vs Essential Chinese Progress Tracking & XP/SRS
  let prog = createDefaultUserProgress();
  // Learn 2 Essential Chinese new entries + 1 Official HSK 1 entry
  prog = recordItemReview(prog, 'voc-ess-001', 'vocab', 'good', '2026-12-12').updated;
  prog = recordItemReview(prog, 'voc-ess-051', 'vocab', 'good', '2026-12-12').updated;
  const countsAfterEssentialOnly = countVocabProgressByCategory(
    prog.reviewStates,
    OFFICIAL_HSK1_VOCAB_ID_SET,
    SUPPLEMENTARY_HSK1_VOCAB_ID_SET,
    ESSENTIAL_CHINESE_VOCAB_ID_SET
  );
  assert.equal(
    countsAfterEssentialOnly.officialLearnedCount,
    0,
    'Learning Essential Chinese new entries MUST NOT increment Official HSK 1 count!'
  );
  assert.equal(countsAfterEssentialOnly.essentialLearnedCount, 2);
  assert.equal(countsAfterEssentialOnly.supplementaryLearnedCount, 0);

  // Also verify backward-compatible countVocabProgressBySet does NOT miscount voc-ess-* as Official HSK 1
  const legacyCount = countVocabProgressBySet(
    prog.reviewStates,
    OFFICIAL_HSK1_VOCAB_ID_SET
  );
  assert.equal(legacyCount.officialLearnedCount, 0);

  // Now learn 1 Official HSK 1 linked item (voc-hsk1-02 谢谢) -> counts in both Official & Essential (shared ID)
  prog = recordItemReview(prog, 'voc-hsk1-02', 'vocab', 'good', '2026-12-12').updated;
  const countsWithLinked = countVocabProgressByCategory(
    prog.reviewStates,
    OFFICIAL_HSK1_VOCAB_ID_SET,
    SUPPLEMENTARY_HSK1_VOCAB_ID_SET,
    ESSENTIAL_CHINESE_VOCAB_ID_SET
  );
  assert.equal(countsWithLinked.officialLearnedCount, 1);
  assert.equal(countsWithLinked.essentialLearnedCount, 3);

  // 9. Backward compatibility: legacy v1/v2 payload migration NEVER auto-adds the 105 new entries to SRS
  const legacyPayload = {
    version: 2,
    completedLessonIds: ['lesson-hsk1-1'],
    completedActivityIds: [],
    favoriteVocabIds: ['voc-hsk1-01'],
    reviewStates: {
      'voc-hsk1-01': createInitialReviewState('voc-hsk1-01', 'vocab', '2026-12-10'),
    },
    xpByDate: { '2026-12-10': 30 },
    totalXp: 30,
    lastActiveLessonId: 'lesson-hsk1-1',
    preferences: { ...DEFAULT_PREFERENCES },
  };
  const migratedResult = validateUserProgressPayload(legacyPayload);
  assert.equal(migratedResult.valid, true, migratedResult.errorVi);
  const migrated = migratedResult.progress!;
  assert.equal(
    Object.keys(migrated.reviewStates).length,
    1,
    'Migration MUST NOT auto-add Essential Chinese items into user reviewStates!'
  );
  for (const essId of ESSENTIAL_CHINESE_NEW_VOCAB_ID_SET) {
    assert.equal(
      migrated.reviewStates[essId],
      undefined,
      `Essential entry ${essId} must NOT be auto-seeded into legacy user SRS`
    );
  }

  // 10. Cloud Sync round-trip compatibility for Essential Chinese favorites & SRS states
  prog = {
    ...prog,
    favoriteVocabIds: ['voc-hsk1-02', 'voc-ess-006', 'voc-ess-085'],
    favoriteUpdatedAt: {
      'voc-hsk1-02': '2026-12-12T10:00:00.000Z',
      'voc-ess-006': '2026-12-12T10:01:00.000Z',
      'voc-ess-085': '2026-12-12T10:02:00.000Z',
    },
  };
  const docA = userProgressToCloudDocument(prog, 'account-sub-A', 1, 'device-A');
  const validated = validateCloudProgressDocument(docA, 'account-sub-A');
  assert.equal(
    validated.valid,
    true,
    `Cloud progress doc with voc-ess-* IDs must validate: ${validated.errorVi}`
  );

  let progDeviceB = createDefaultUserProgress();
  progDeviceB = recordItemReview(progDeviceB, 'voc-ess-093', 'vocab', 'easy', '2026-12-12').updated;
  progDeviceB = {
    ...progDeviceB,
    favoriteVocabIds: ['voc-ess-093'],
    favoriteUpdatedAt: { 'voc-ess-093': '2026-12-12T10:05:00.000Z' },
  };
  const docB = userProgressToCloudDocument(progDeviceB, 'account-sub-A', 2, 'device-B');
  const merged = mergeProgressDocuments(docA, docB, 'account-sub-A', 'device-A');
  const restored = cloudDocumentToUserProgress(merged.merged);

  assert.ok(restored.reviewStates['voc-ess-001'], 'Merged cloud progress lost voc-ess-001');
  assert.ok(restored.reviewStates['voc-ess-051'], 'Merged cloud progress lost voc-ess-051');
  assert.ok(restored.reviewStates['voc-ess-093'], 'Merged cloud progress lost voc-ess-093');
  assert.ok(restored.favoriteVocabIds.includes('voc-ess-006'));
  assert.ok(restored.favoriteVocabIds.includes('voc-ess-085'));
  assert.ok(restored.favoriteVocabIds.includes('voc-ess-093'));

  console.log('✅ Essential Chinese Expansion Verification PASSED', {
    totalVocabulary: ALL_VOCABULARY.length,
    officialHsk1: OFFICIAL_HSK1_VOCABULARY.length,
    supplementaryHsk1: SUPPLEMENTARY_HSK1_VOCABULARY.length,
    essentialNewEntries: ESSENTIAL_CHINESE_NEW_ENTRIES.length,
    essentialLinkedExisting: linkedIds.length,
    essentialTotalView: ESSENTIAL_CHINESE_VOCABULARY.length,
    essentialExamplesAligned: totalEssentialExamples,
    categories: categoryCounts,
    multiCategoryItems: multiCatItems.length,
    searchCasesPassed: searchCases.length,
    cloudSyncRoundTrip: 'PASS',
  });
}

runEssentialChineseVerification();
