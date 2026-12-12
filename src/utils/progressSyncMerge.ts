import {
  CLOUD_SYNC_SCHEMA_VERSION,
  CloudProgressDocument,
  MergeDocumentsResult,
  ProgressComparisonMetrics,
  SyncableFavoriteState,
  SyncableUserPreferences,
} from '../types/authSync';
import {
  AssessmentRecord,
  ReviewState,
  UserPreferences,
  UserProgress,
  XpEventRecord,
} from '../types/curriculum';
import {
  countLearnedAndMasteredVocab,
  getVocabMasteryStatus,
} from './srsScheduler';
import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_PREFERENCES,
} from '../services/storageService';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Ensures any UserProgress (including legacy v2 localStorage data without xpEvents)
 * has a deterministic deduplicated xpEvents map without losing or inflating legacy XP.
 */
export function buildNormalizedXpEvents(
  progress: UserProgress,
  fallbackRecordedAt: string = new Date().toISOString()
): Record<string, XpEventRecord> {
  const events: Record<string, XpEventRecord> = {};

  if (progress.xpEvents && typeof progress.xpEvents === 'object') {
    for (const [id, ev] of Object.entries(progress.xpEvents)) {
      if (
        ev &&
        typeof ev.id === 'string' &&
        typeof ev.xp === 'number' &&
        ev.xp >= 0 &&
        !Number.isNaN(ev.xp) &&
        typeof ev.dateIso === 'string' &&
        ISO_DATE_RE.test(ev.dateIso)
      ) {
        events[id] = {
          id: ev.id,
          xp: ev.xp,
          dateIso: ev.dateIso,
          recordedAt:
            typeof ev.recordedAt === 'string' && ev.recordedAt
              ? ev.recordedAt
              : fallbackRecordedAt,
          source: ev.source,
        };
      }
    }
  }

  // Reconcile any legacy xpByDate entries not yet accounted for in xpEvents
  const accountedByDate: Record<string, number> = {};
  for (const ev of Object.values(events)) {
    accountedByDate[ev.dateIso] = (accountedByDate[ev.dateIso] || 0) + ev.xp;
  }

  for (const [dateIso, dayTotal] of Object.entries(progress.xpByDate || {})) {
    if (!ISO_DATE_RE.test(dateIso)) continue;
    if (typeof dayTotal !== 'number' || dayTotal <= 0 || Number.isNaN(dayTotal)) {
      continue;
    }
    const existingForDay = accountedByDate[dateIso] || 0;
    const remainder = dayTotal - existingForDay;
    if (remainder > 0) {
      const legacyId = `legacy_day:${dateIso}`;
      const prevLegacy = events[legacyId];
      events[legacyId] = {
        id: legacyId,
        xp: (prevLegacy?.xp || 0) + remainder,
        dateIso,
        recordedAt: prevLegacy?.recordedAt || `${dateIso}T00:00:00.000Z`,
        source: 'legacy_migration',
      };
      accountedByDate[dateIso] = existingForDay + remainder;
    }
  }

  // Handle any rare legacy totalXp surplus with no dated entry
  const accountedTotal = Object.values(events).reduce((sum, e) => sum + e.xp, 0);
  if (progress.totalXp > accountedTotal) {
    const surplus = progress.totalXp - accountedTotal;
    const sortedDates = Object.keys(progress.xpByDate || {})
      .filter((d) => ISO_DATE_RE.test(d))
      .sort();
    const anchorDate = sortedDates[0] || fallbackRecordedAt.slice(0, 10);
    const surplusId = `legacy_surplus:${anchorDate}`;
    events[surplusId] = {
      id: surplusId,
      xp: (events[surplusId]?.xp || 0) + surplus,
      dateIso: anchorDate,
      recordedAt: `${anchorDate}T00:00:00.000Z`,
      source: 'legacy_migration',
    };
  }

  return events;
}

/**
 * Deterministically recomputes totalXp, xpByDate, and sorted studyActivityDates
 * strictly from deduplicated XP events.
 */
export function computeXpAndActivityFromEvents(
  xpEvents: Record<string, XpEventRecord>
): {
  totalXp: number;
  xpByDate: Record<string, number>;
  studyActivityDates: string[];
} {
  const xpByDate: Record<string, number> = {};
  let totalXp = 0;

  for (const ev of Object.values(xpEvents)) {
    if (!ev || typeof ev.xp !== 'number' || ev.xp <= 0 || Number.isNaN(ev.xp)) {
      continue;
    }
    if (!ISO_DATE_RE.test(ev.dateIso)) continue;
    xpByDate[ev.dateIso] = (xpByDate[ev.dateIso] || 0) + ev.xp;
    totalXp += ev.xp;
  }

  const studyActivityDates = Object.keys(xpByDate)
    .filter((d) => xpByDate[d] > 0)
    .sort();

  return { totalXp, xpByDate, studyActivityDates };
}

/**
 * Converts a local UserProgress into a clean, versioned CloudProgressDocument.
 * Strips device-specific TTS URIs/endpoints and never includes tokens or secrets.
 */
export function userProgressToCloudDocument(
  progress: UserProgress,
  accountId: string,
  revision: number,
  deviceId: string,
  nowIso: string = new Date().toISOString()
): CloudProgressDocument {
  const xpEvents = buildNormalizedXpEvents(progress, nowIso);
  const { studyActivityDates } = computeXpAndActivityFromEvents(xpEvents);

  const srsProgress: Record<string, ReviewState> = {};
  const vocabularyProgress: Record<string, ReviewState> = {};
  const masteredVocabulary: string[] = [];

  for (const [id, st] of Object.entries(progress.reviewStates || {})) {
    const normalized: ReviewState = {
      ...st,
      revision:
        typeof st.revision === 'number' && st.revision >= 0
          ? st.revision
          : Math.max(1, st.repetitions),
      updatedAt:
        typeof st.updatedAt === 'string' && st.updatedAt
          ? st.updatedAt
          : `${st.lastReviewedIso}T00:00:00.000Z`,
      historyCount:
        typeof st.historyCount === 'number' && st.historyCount >= 0
          ? st.historyCount
          : st.repetitions,
    };
    srsProgress[id] = normalized;
    if (normalized.itemType === 'vocab') {
      vocabularyProgress[id] = normalized;
      if (getVocabMasteryStatus(normalized) === 'mastered') {
        masteredVocabulary.push(id);
      }
    }
  }

  masteredVocabulary.sort();

  const completedLessons = Array.from(
    new Set(progress.completedLessonIds || [])
  ).sort();
  const completedActivityIds = Array.from(
    new Set(progress.completedActivityIds || [])
  ).sort();

  const favoriteUpdatedAt: Record<string, string> = {
    ...(progress.favoriteUpdatedAt || {}),
  };
  const favoriteRemovedAt: Record<string, string> = {
    ...(progress.favoriteRemovedAt || {}),
  };
  const favoriteIds = Array.from(new Set(progress.favoriteVocabIds || [])).sort();
  for (const favId of favoriteIds) {
    if (!favoriteUpdatedAt[favId]) {
      favoriteUpdatedAt[favId] = '1970-01-01T00:00:00.000Z';
    }
  }

  const syncablePreferences: SyncableUserPreferences = {
    audioSpeed: progress.preferences.audioSpeed === 'slow' ? 'slow' : 'normal',
    dailyGoalXp: progress.preferences.dailyGoalXp,
    showPinyinDefault: Boolean(progress.preferences.showPinyinDefault),
    showTranslationDefault: Boolean(progress.preferences.showTranslationDefault),
    hanziSize: progress.preferences.hanziSize === 'normal' ? 'normal' : 'large',
    theme: progress.preferences.theme === 'dark' ? 'dark' : 'light',
    showPronunciationIcons: progress.preferences.showPronunciationIcons !== false,
    autoplayNewVocab: Boolean(progress.preferences.autoplayNewVocab),
    updatedAt: progress.preferencesUpdatedAt || nowIso,
  };

  return {
    schemaVersion: CLOUD_SYNC_SCHEMA_VERSION,
    app: 'chinese-beginner',
    accountId,
    revision: Math.max(1, revision),
    updatedAt: nowIso,
    lastSyncedDeviceId: deviceId,
    completedLessons,
    vocabularyProgress,
    masteredVocabulary,
    favoriteVocabulary: {
      ids: favoriteIds,
      updatedAtById: favoriteUpdatedAt,
      removedAtById: favoriteRemovedAt,
    },
    srsProgress,
    pinyinProgress: {
      completedLessonIds: completedLessons.filter((id) =>
        id.startsWith('lesson-pinyin-')
      ),
      completedActivityIds: completedActivityIds.filter(
        (id) => id.includes('pinyin') || id.startsWith('lesson_complete:lesson-pinyin-')
      ),
    },
    sentenceProgress: {
      completedActivityIds: completedActivityIds.filter(
        (id) => id.includes('sentence') || id.startsWith('sb:')
      ),
    },
    conversationProgress: {
      completedActivityIds: completedActivityIds.filter(
        (id) =>
          id.startsWith('dialogue_question:') ||
          id.startsWith('roleplay:') ||
          id.includes('dialogue')
      ),
    },
    assessmentHistory: { ...(progress.assessmentRecords || {}) },
    xpEvents,
    completedActivityIds,
    studyActivityDates,
    dailyGoal: syncablePreferences.dailyGoalXp,
    lastActiveLessonId: progress.lastActiveLessonId || 'lesson-pinyin-1',
    userPreferences: syncablePreferences,
  };
}

/**
 * Strictly validates an untrusted JSON object downloaded from Google Drive appDataFolder.
 */
export function validateCloudProgressDocument(
  raw: unknown,
  expectedAccountId?: string
): {
  valid: boolean;
  errorVi?: string;
  document?: CloudProgressDocument;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      errorVi: 'Tệp đồng bộ trên Google Drive không phải là đối tượng JSON hợp lệ.',
    };
  }

  const obj = raw as Record<string, unknown>;

  if (obj.schemaVersion !== CLOUD_SYNC_SCHEMA_VERSION) {
    return {
      valid: false,
      errorVi: `Phiên bản lược đồ đồng bộ (${String(obj.schemaVersion)}) không được hỗ trợ.`,
    };
  }

  if (obj.app !== 'chinese-beginner') {
    return {
      valid: false,
      errorVi: 'Tệp trên Google Drive không thuộc định dạng của Chinese Beginner.',
    };
  }

  if (typeof obj.accountId !== 'string' || !obj.accountId.trim()) {
    return {
      valid: false,
      errorVi: 'Thiếu mã định danh tài khoản (accountId) trong tệp đám mây.',
    };
  }

  if (expectedAccountId && obj.accountId.trim() !== expectedAccountId.trim()) {
    return {
      valid: false,
      errorVi: 'Tệp tiến độ trên Google Drive thuộc về một tài khoản Google khác.',
    };
  }

  if (
    typeof obj.revision !== 'number' ||
    !Number.isInteger(obj.revision) ||
    obj.revision < 0
  ) {
    return {
      valid: false,
      errorVi: 'Số phiên bản đồng bộ (revision) không hợp lệ.',
    };
  }

  if (typeof obj.updatedAt !== 'string' || !obj.updatedAt.trim()) {
    return {
      valid: false,
      errorVi: 'Thiếu dấu thời gian cập nhật (updatedAt) trong tệp đám mây.',
    };
  }

  if (
    !Array.isArray(obj.completedLessons) ||
    !obj.completedLessons.every((x) => typeof x === 'string')
  ) {
    return {
      valid: false,
      errorVi: 'Danh sách bài học đã hoàn thành (completedLessons) không hợp lệ.',
    };
  }

  if (
    !obj.srsProgress ||
    typeof obj.srsProgress !== 'object' ||
    Array.isArray(obj.srsProgress)
  ) {
    return {
      valid: false,
      errorVi: 'Dữ liệu lịch ôn tập (srsProgress) không hợp lệ.',
    };
  }

  if (
    !obj.xpEvents ||
    typeof obj.xpEvents !== 'object' ||
    Array.isArray(obj.xpEvents)
  ) {
    return {
      valid: false,
      errorVi: 'Dữ liệu sự kiện XP (xpEvents) không hợp lệ.',
    };
  }

  if (
    !obj.favoriteVocabulary ||
    typeof obj.favoriteVocabulary !== 'object' ||
    Array.isArray(obj.favoriteVocabulary)
  ) {
    return {
      valid: false,
      errorVi: 'Dữ liệu từ vựng yêu thích (favoriteVocabulary) không hợp lệ.',
    };
  }

  const favRaw = obj.favoriteVocabulary as Record<string, unknown>;
  if (
    !Array.isArray(favRaw.ids) ||
    !favRaw.ids.every((x) => typeof x === 'string')
  ) {
    return {
      valid: false,
      errorVi: 'Danh sách mã từ yêu thích không hợp lệ.',
    };
  }

  if (
    !obj.userPreferences ||
    typeof obj.userPreferences !== 'object' ||
    Array.isArray(obj.userPreferences)
  ) {
    return {
      valid: false,
      errorVi: 'Tùy chọn người dùng (userPreferences) không hợp lệ.',
    };
  }

  // Validate individual SRS records safely
  const cleanSrs: Record<string, ReviewState> = {};
  for (const [id, val] of Object.entries(
    obj.srsProgress as Record<string, unknown>
  )) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const r = val as Record<string, unknown>;
    if (
      typeof r.itemId === 'string' &&
      (r.itemType === 'vocab' || r.itemType === 'exercise') &&
      typeof r.intervalDays === 'number' &&
      typeof r.easeFactor === 'number' &&
      typeof r.repetitions === 'number' &&
      typeof r.dueDateIso === 'string' &&
      typeof r.lastReviewedIso === 'string'
    ) {
      cleanSrs[id] = {
        itemId: r.itemId,
        itemType: r.itemType,
        intervalDays: Math.max(0, r.intervalDays),
        easeFactor: Math.max(1.3, r.easeFactor),
        repetitions: Math.max(0, r.repetitions),
        dueDateIso: r.dueDateIso,
        lastReviewedIso: r.lastReviewedIso,
        lastRating:
          r.lastRating === 'again' ||
          r.lastRating === 'hard' ||
          r.lastRating === 'good' ||
          r.lastRating === 'easy'
            ? r.lastRating
            : undefined,
        revision: typeof r.revision === 'number' ? r.revision : r.repetitions,
        updatedAt:
          typeof r.updatedAt === 'string'
            ? r.updatedAt
            : `${r.lastReviewedIso}T00:00:00.000Z`,
        historyCount:
          typeof r.historyCount === 'number' ? r.historyCount : r.repetitions,
      };
    }
  }

  // Validate XP events
  const cleanXpEvents: Record<string, XpEventRecord> = {};
  for (const [id, val] of Object.entries(
    obj.xpEvents as Record<string, unknown>
  )) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const ev = val as Record<string, unknown>;
    if (
      typeof ev.id === 'string' &&
      typeof ev.xp === 'number' &&
      ev.xp >= 0 &&
      !Number.isNaN(ev.xp) &&
      typeof ev.dateIso === 'string' &&
      ISO_DATE_RE.test(ev.dateIso)
    ) {
      cleanXpEvents[id] = {
        id: ev.id,
        xp: ev.xp,
        dateIso: ev.dateIso,
        recordedAt:
          typeof ev.recordedAt === 'string'
            ? ev.recordedAt
            : `${ev.dateIso}T00:00:00.000Z`,
        source:
          ev.source === 'lesson' ||
          ev.source === 'review' ||
          ev.source === 'assessment' ||
          ev.source === 'activity' ||
          ev.source === 'legacy_migration'
            ? ev.source
            : undefined,
      };
    }
  }

  const cleanVocabProgress: Record<string, ReviewState> = {};
  const cleanMastered: string[] = [];
  for (const [id, st] of Object.entries(cleanSrs)) {
    if (st.itemType === 'vocab') {
      cleanVocabProgress[id] = st;
      if (getVocabMasteryStatus(st) === 'mastered') {
        cleanMastered.push(id);
      }
    }
  }
  cleanMastered.sort();

  const prefsRaw = obj.userPreferences as Record<string, unknown>;
  const cleanPrefs: SyncableUserPreferences = {
    audioSpeed: prefsRaw.audioSpeed === 'slow' ? 'slow' : 'normal',
    dailyGoalXp:
      typeof prefsRaw.dailyGoalXp === 'number' &&
      prefsRaw.dailyGoalXp >= 10 &&
      prefsRaw.dailyGoalXp <= 500
        ? prefsRaw.dailyGoalXp
        : DEFAULT_PREFERENCES.dailyGoalXp,
    showPinyinDefault:
      typeof prefsRaw.showPinyinDefault === 'boolean'
        ? prefsRaw.showPinyinDefault
        : DEFAULT_PREFERENCES.showPinyinDefault,
    showTranslationDefault:
      typeof prefsRaw.showTranslationDefault === 'boolean'
        ? prefsRaw.showTranslationDefault
        : DEFAULT_PREFERENCES.showTranslationDefault,
    hanziSize: prefsRaw.hanziSize === 'normal' ? 'normal' : 'large',
    theme: prefsRaw.theme === 'dark' ? 'dark' : 'light',
    showPronunciationIcons:
      typeof prefsRaw.showPronunciationIcons === 'boolean'
        ? prefsRaw.showPronunciationIcons
        : true,
    autoplayNewVocab:
      typeof prefsRaw.autoplayNewVocab === 'boolean'
        ? prefsRaw.autoplayNewVocab
        : false,
    updatedAt:
      typeof prefsRaw.updatedAt === 'string' && prefsRaw.updatedAt
        ? prefsRaw.updatedAt
        : (obj.updatedAt as string),
  };

  const cleanAssessments: Record<string, AssessmentRecord> = {};
  if (
    obj.assessmentHistory &&
    typeof obj.assessmentHistory === 'object' &&
    !Array.isArray(obj.assessmentHistory)
  ) {
    for (const [id, val] of Object.entries(
      obj.assessmentHistory as Record<string, unknown>
    )) {
      if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
      const a = val as Record<string, unknown>;
      if (
        typeof a.assessmentId === 'string' &&
        typeof a.attempts === 'number' &&
        typeof a.bestScorePercent === 'number' &&
        typeof a.lastScorePercent === 'number' &&
        typeof a.passed === 'boolean' &&
        typeof a.lastCompletedIso === 'string'
      ) {
        cleanAssessments[id] = {
          assessmentId: a.assessmentId,
          attempts: Math.max(0, a.attempts),
          bestScorePercent: Math.min(100, Math.max(0, a.bestScorePercent)),
          lastScorePercent: Math.min(100, Math.max(0, a.lastScorePercent)),
          passed: a.passed,
          lastCompletedIso: a.lastCompletedIso,
          weakVocabIds: Array.isArray(a.weakVocabIds)
            ? a.weakVocabIds.filter((x): x is string => typeof x === 'string')
            : [],
        };
      }
    }
  }

  const cleanFavUpdatedAt: Record<string, string> = {};
  if (favRaw.updatedAtById && typeof favRaw.updatedAtById === 'object') {
    for (const [k, v] of Object.entries(
      favRaw.updatedAtById as Record<string, unknown>
    )) {
      if (typeof v === 'string') cleanFavUpdatedAt[k] = v;
    }
  }
  const cleanFavRemovedAt: Record<string, string> = {};
  if (favRaw.removedAtById && typeof favRaw.removedAtById === 'object') {
    for (const [k, v] of Object.entries(
      favRaw.removedAtById as Record<string, unknown>
    )) {
      if (typeof v === 'string') cleanFavRemovedAt[k] = v;
    }
  }

  const completedLessons = Array.from(
    new Set(obj.completedLessons as string[])
  ).sort();
  const completedActivityIds = Array.isArray(obj.completedActivityIds)
    ? Array.from(
        new Set(
          (obj.completedActivityIds as unknown[]).filter(
            (x): x is string => typeof x === 'string'
          )
        )
      ).sort()
    : Object.keys(cleanXpEvents)
        .filter((id) => !id.startsWith('legacy_'))
        .sort();

  const { studyActivityDates } = computeXpAndActivityFromEvents(cleanXpEvents);

  const document: CloudProgressDocument = {
    schemaVersion: CLOUD_SYNC_SCHEMA_VERSION,
    app: 'chinese-beginner',
    accountId: (obj.accountId as string).trim(),
    revision: obj.revision as number,
    updatedAt: obj.updatedAt as string,
    lastSyncedDeviceId:
      typeof obj.lastSyncedDeviceId === 'string'
        ? obj.lastSyncedDeviceId
        : 'unknown-device',
    completedLessons,
    vocabularyProgress: cleanVocabProgress,
    masteredVocabulary: cleanMastered,
    favoriteVocabulary: {
      ids: Array.from(new Set(favRaw.ids as string[])).sort(),
      updatedAtById: cleanFavUpdatedAt,
      removedAtById: cleanFavRemovedAt,
    },
    srsProgress: cleanSrs,
    pinyinProgress: {
      completedLessonIds: completedLessons.filter((id) =>
        id.startsWith('lesson-pinyin-')
      ),
      completedActivityIds: completedActivityIds.filter(
        (id) => id.includes('pinyin') || id.startsWith('lesson_complete:lesson-pinyin-')
      ),
    },
    sentenceProgress: {
      completedActivityIds: completedActivityIds.filter(
        (id) => id.includes('sentence') || id.startsWith('sb:')
      ),
    },
    conversationProgress: {
      completedActivityIds: completedActivityIds.filter(
        (id) =>
          id.startsWith('dialogue_question:') ||
          id.startsWith('roleplay:') ||
          id.includes('dialogue')
      ),
    },
    assessmentHistory: cleanAssessments,
    xpEvents: cleanXpEvents,
    completedActivityIds,
    studyActivityDates,
    dailyGoal: cleanPrefs.dailyGoalXp,
    lastActiveLessonId:
      typeof obj.lastActiveLessonId === 'string' && obj.lastActiveLessonId
        ? obj.lastActiveLessonId
        : 'lesson-pinyin-1',
    userPreferences: cleanPrefs,
  };

  return { valid: true, document };
}

/**
 * Converts a validated CloudProgressDocument back into a local UserProgress v2 object,
 * preserving device-local audio/TTS preferences.
 */
export function cloudDocumentToUserProgress(
  doc: CloudProgressDocument,
  localDevicePrefs?: Partial<UserPreferences>
): UserProgress {
  const { totalXp, xpByDate } = computeXpAndActivityFromEvents(doc.xpEvents);

  const mergedActivityIds = Array.from(
    new Set([
      ...(doc.completedActivityIds || []),
      ...Object.keys(doc.xpEvents || {}).filter(
        (id) => !id.startsWith('legacy_')
      ),
    ])
  );

  const preferences: UserPreferences = {
    audioSpeed: doc.userPreferences.audioSpeed,
    dailyGoalXp: doc.userPreferences.dailyGoalXp,
    showPinyinDefault: doc.userPreferences.showPinyinDefault,
    showTranslationDefault: doc.userPreferences.showTranslationDefault,
    hanziSize: doc.userPreferences.hanziSize,
    theme: doc.userPreferences.theme,
    showPronunciationIcons: doc.userPreferences.showPronunciationIcons,
    autoplayNewVocab: doc.userPreferences.autoplayNewVocab,
    // Keep device-bound TTS fields strictly local
    preferredVoiceURI: localDevicePrefs?.preferredVoiceURI ?? null,
    browserManagedTtsConfirmed: Boolean(
      localDevicePrefs?.browserManagedTtsConfirmed
    ),
    serverTtsEndpoint: localDevicePrefs?.serverTtsEndpoint ?? null,
  };

  return {
    version: CURRENT_SCHEMA_VERSION,
    completedLessonIds: [...doc.completedLessons],
    completedActivityIds: mergedActivityIds,
    favoriteVocabIds: [...doc.favoriteVocabulary.ids],
    reviewStates: { ...doc.srsProgress },
    xpByDate,
    totalXp,
    lastActiveLessonId: doc.lastActiveLessonId || 'lesson-pinyin-1',
    preferences,
    assessmentRecords: { ...doc.assessmentHistory },
    xpEvents: { ...doc.xpEvents },
    favoriteUpdatedAt: { ...doc.favoriteVocabulary.updatedAtById },
    favoriteRemovedAt: { ...doc.favoriteVocabulary.removedAtById },
    preferencesUpdatedAt: doc.userPreferences.updatedAt,
  };
}

/**
 * Merges favorite vocabulary states while preserving intentional removals via timestamps.
 */
function mergeFavorites(
  localFav: SyncableFavoriteState,
  remoteFav: SyncableFavoriteState
): SyncableFavoriteState {
  const allIds = new Set<string>([
    ...localFav.ids,
    ...remoteFav.ids,
    ...Object.keys(localFav.updatedAtById),
    ...Object.keys(remoteFav.updatedAtById),
    ...Object.keys(localFav.removedAtById),
    ...Object.keys(remoteFav.removedAtById),
  ]);

  const ids: string[] = [];
  const updatedAtById: Record<string, string> = {};
  const removedAtById: Record<string, string> = {};

  for (const id of allIds) {
    const localAdd =
      localFav.updatedAtById[id] ||
      (localFav.ids.includes(id) ? '1970-01-01T00:00:00.000Z' : '');
    const remoteAdd =
      remoteFav.updatedAtById[id] ||
      (remoteFav.ids.includes(id) ? '1970-01-01T00:00:00.000Z' : '');
    const latestAdd = localAdd >= remoteAdd ? localAdd : remoteAdd;

    const localRem = localFav.removedAtById[id] || '';
    const remoteRem = remoteFav.removedAtById[id] || '';
    const latestRem = localRem >= remoteRem ? localRem : remoteRem;

    if (latestAdd) updatedAtById[id] = latestAdd;
    if (latestRem) removedAtById[id] = latestRem;

    // Intentional removal wins if removedAt is strictly newer than addedAt
    if (latestAdd && (!latestRem || latestAdd > latestRem)) {
      ids.push(id);
    }
  }

  ids.sort();
  return { ids, updatedAtById, removedAtById };
}

/**
 * Merges two SRS records for the same item using per-record revision, review history count,
 * and timestamps. Flags concurrent divergence at identical revisions so a recoverable
 * snapshot can be preserved.
 */
function mergeSrsRecord(
  localRec: ReviewState,
  remoteRec: ReviewState
): { merged: ReviewState; concurrentConflict: boolean } {
  const localRev = localRec.revision ?? localRec.repetitions;
  const remoteRev = remoteRec.revision ?? remoteRec.repetitions;
  const localTime =
    localRec.updatedAt || `${localRec.lastReviewedIso}T00:00:00.000Z`;
  const remoteTime =
    remoteRec.updatedAt || `${remoteRec.lastReviewedIso}T00:00:00.000Z`;

  if (localRev > remoteRev) {
    return { merged: localRec, concurrentConflict: false };
  }
  if (remoteRev > localRev) {
    return { merged: remoteRec, concurrentConflict: false };
  }

  // Same revision: check whether records are effectively identical
  const identical =
    localRec.intervalDays === remoteRec.intervalDays &&
    localRec.repetitions === remoteRec.repetitions &&
    localRec.dueDateIso === remoteRec.dueDateIso &&
    localRec.lastReviewedIso === remoteRec.lastReviewedIso &&
    localRec.lastRating === remoteRec.lastRating;

  if (identical) {
    return {
      merged: localTime >= remoteTime ? localRec : remoteRec,
      concurrentConflict: false,
    };
  }

  // Concurrent edits at the same revision on two devices -> flag conflict + deterministic resolution
  const winner =
    localTime !== remoteTime
      ? localTime > remoteTime
        ? localRec
        : remoteRec
      : localRec.repetitions >= remoteRec.repetitions
      ? localRec
      : remoteRec;

  return {
    merged: {
      ...winner,
      revision: Math.max(localRev, remoteRev) + 1,
      historyCount: Math.max(
        localRec.historyCount ?? localRec.repetitions,
        remoteRec.historyCount ?? remoteRec.repetitions
      ),
    },
    concurrentConflict: true,
  };
}

/**
 * Performs fine-grained, field-level conflict resolution between a local and remote
 * CloudProgressDocument (never naive whole-document last-write-wins).
 */
export function mergeProgressDocuments(
  localDoc: CloudProgressDocument,
  remoteDoc: CloudProgressDocument,
  accountId: string,
  deviceId: string,
  nowIso: string = new Date().toISOString()
): MergeDocumentsResult {
  // 1. Completed lessons: stable ID union
  const completedLessons = Array.from(
    new Set([...localDoc.completedLessons, ...remoteDoc.completedLessons])
  ).sort();

  // 2. Deduplicated XP events + activity IDs
  const xpEvents: Record<string, XpEventRecord> = { ...remoteDoc.xpEvents };
  for (const [id, ev] of Object.entries(localDoc.xpEvents)) {
    const existing = xpEvents[id];
    if (!existing) {
      xpEvents[id] = ev;
    } else if (id.startsWith('legacy_')) {
      // For legacy migrated day totals, take max rather than double-counting
      xpEvents[id] = ev.xp >= existing.xp ? ev : existing;
    } else {
      // Idempotent event ID: keep canonical earliest timestamp
      xpEvents[id] = ev.recordedAt <= existing.recordedAt ? ev : existing;
    }
  }

  const completedActivityIds = Array.from(
    new Set([
      ...localDoc.completedActivityIds,
      ...remoteDoc.completedActivityIds,
      ...Object.keys(xpEvents).filter((id) => !id.startsWith('legacy_')),
    ])
  ).sort();

  const { studyActivityDates } = computeXpAndActivityFromEvents(xpEvents);

  // 3. Assessment history merge per assessmentId
  const assessmentHistory: Record<string, AssessmentRecord> = {
    ...remoteDoc.assessmentHistory,
  };
  for (const [id, localRec] of Object.entries(localDoc.assessmentHistory)) {
    const remoteRec = assessmentHistory[id];
    if (!remoteRec) {
      assessmentHistory[id] = localRec;
    } else {
      const localNewer = localRec.lastCompletedIso >= remoteRec.lastCompletedIso;
      assessmentHistory[id] = {
        assessmentId: id,
        attempts: Math.max(localRec.attempts, remoteRec.attempts),
        bestScorePercent: Math.max(
          localRec.bestScorePercent,
          remoteRec.bestScorePercent
        ),
        lastScorePercent: localNewer
          ? localRec.lastScorePercent
          : remoteRec.lastScorePercent,
        passed: localRec.passed || remoteRec.passed,
        lastCompletedIso: localNewer
          ? localRec.lastCompletedIso
          : remoteRec.lastCompletedIso,
        weakVocabIds: localNewer
          ? [...localRec.weakVocabIds]
          : [...remoteRec.weakVocabIds],
      };
    }
  }

  // 4. Favorites merge preserving intentional removals
  const favoriteVocabulary = mergeFavorites(
    localDoc.favoriteVocabulary,
    remoteDoc.favoriteVocabulary
  );

  // 5. SRS merge per record using revisions/timestamps
  const srsProgress: Record<string, ReviewState> = {};
  const vocabularyProgress: Record<string, ReviewState> = {};
  const masteredVocabulary: string[] = [];
  const concurrentSrsConflicts: string[] = [];

  const allSrsIds = new Set<string>([
    ...Object.keys(localDoc.srsProgress),
    ...Object.keys(remoteDoc.srsProgress),
  ]);

  for (const id of allSrsIds) {
    const localRec = localDoc.srsProgress[id];
    const remoteRec = remoteDoc.srsProgress[id];
    let resolved: ReviewState;
    if (localRec && remoteRec) {
      const { merged, concurrentConflict } = mergeSrsRecord(
        localRec,
        remoteRec
      );
      resolved = merged;
      if (concurrentConflict) {
        concurrentSrsConflicts.push(id);
      }
    } else {
      resolved = (localRec || remoteRec)!;
    }

    srsProgress[id] = resolved;
    if (resolved.itemType === 'vocab') {
      vocabularyProgress[id] = resolved;
      if (getVocabMasteryStatus(resolved) === 'mastered') {
        masteredVocabulary.push(id);
      }
    }
  }
  masteredVocabulary.sort();

  // 6. Preferences & lastActiveLessonId (pick newer preferencesUpdatedAt)
  const localPrefsNewer =
    localDoc.userPreferences.updatedAt >= remoteDoc.userPreferences.updatedAt;
  const userPreferences: SyncableUserPreferences = localPrefsNewer
    ? { ...localDoc.userPreferences }
    : { ...remoteDoc.userPreferences };

  const lastActiveLessonId =
    localDoc.updatedAt >= remoteDoc.updatedAt
      ? localDoc.lastActiveLessonId
      : remoteDoc.lastActiveLessonId;

  const merged: CloudProgressDocument = {
    schemaVersion: CLOUD_SYNC_SCHEMA_VERSION,
    app: 'chinese-beginner',
    accountId,
    revision: Math.max(localDoc.revision, remoteDoc.revision) + 1,
    updatedAt: nowIso,
    lastSyncedDeviceId: deviceId,
    completedLessons,
    vocabularyProgress,
    masteredVocabulary,
    favoriteVocabulary,
    srsProgress,
    pinyinProgress: {
      completedLessonIds: completedLessons.filter((id) =>
        id.startsWith('lesson-pinyin-')
      ),
      completedActivityIds: completedActivityIds.filter(
        (id) => id.includes('pinyin') || id.startsWith('lesson_complete:lesson-pinyin-')
      ),
    },
    sentenceProgress: {
      completedActivityIds: completedActivityIds.filter(
        (id) => id.includes('sentence') || id.startsWith('sb:')
      ),
    },
    conversationProgress: {
      completedActivityIds: completedActivityIds.filter(
        (id) =>
          id.startsWith('dialogue_question:') ||
          id.startsWith('roleplay:') ||
          id.includes('dialogue')
      ),
    },
    assessmentHistory,
    xpEvents,
    completedActivityIds,
    studyActivityDates,
    dailyGoal: userPreferences.dailyGoalXp,
    lastActiveLessonId,
    userPreferences,
  };

  return {
    merged,
    summary: {
      lessonsAdded: Math.max(
        0,
        completedLessons.length - localDoc.completedLessons.length
      ),
      xpEventsMerged: Object.keys(xpEvents).length,
      srsMergedCount: Object.keys(srsProgress).length,
      favoritesResolvedCount: favoriteVocabulary.ids.length,
      concurrentSrsConflicts,
    },
    hadConflict: concurrentSrsConflicts.length > 0,
  };
}

/**
 * Summarizes a UserProgress dataset for human-readable migration/merge comparison.
 */
export function summarizeProgressMetrics(
  progress: UserProgress
): ProgressComparisonMetrics {
  const { learnedCount, masteredCount } = countLearnedAndMasteredVocab(
    progress.reviewStates || {}
  );
  const completedLessonsCount = (progress.completedLessonIds || []).length;
  const favoriteCount = (progress.favoriteVocabIds || []).length;
  const assessmentCount = Object.keys(progress.assessmentRecords || {}).length;
  const studyDaysCount = Object.values(progress.xpByDate || {}).filter(
    (v) => v > 0
  ).length;
  const totalXp = progress.totalXp || 0;

  const hasMeaningfulProgress =
    completedLessonsCount > 0 ||
    totalXp > 0 ||
    learnedCount > 0 ||
    favoriteCount > 0 ||
    assessmentCount > 0;

  return {
    completedLessonsCount,
    totalXp,
    learnedVocabCount: learnedCount,
    masteredVocabCount: masteredCount,
    favoriteCount,
    assessmentCount,
    studyDaysCount,
    hasMeaningfulProgress,
  };
}
