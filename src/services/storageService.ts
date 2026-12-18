import {
  ReviewRating,
  UserPreferences,
  UserProgress,
} from '../types/curriculum';
import {
  calculateNextReviewState,
  getLocalCalendarDate,
} from '../utils/srsScheduler';

export const STORAGE_KEY = 'chinese_beginner_progress_v1';
export const BACKUP_V1_STORAGE_KEY = 'chinese_beginner_progress_v1_backup';
export const CURRENT_SCHEMA_VERSION = 2;

/**
 * Legacy lesson ID mapping (v1 3-lesson Pinyin -> v2 10-lesson Pinyin):
 * - 'lesson-pinyin-1' was "Thanh mẫu & Sự khác biệt Bật hơi / Không bật hơi" -> stays 'lesson-pinyin-1' (Lesson 1: Orientation & Aspiration Principle) OR maps to 'lesson-pinyin-2' without awarding unearned completion on the 7 new lessons.
 * Here we preserve 'lesson-pinyin-1', 'lesson-pinyin-2', 'lesson-pinyin-3' as the exact IDs of Pinyin Lessons 1, 2, and 3, and add 'lesson-pinyin-4' through 'lesson-pinyin-10'.
 * Thus any user who completed 'lesson-pinyin-1' keeps their exact completion for Lesson 1 and is never awarded unearned completion for Lessons 4–10!
 */
export const LEGACY_LESSON_ID_MAP: Record<string, string> = {
  'lesson-pinyin-1': 'lesson-pinyin-1',
  'lesson-pinyin-2': 'lesson-pinyin-2',
  'lesson-pinyin-3': 'lesson-pinyin-3',
  'lesson-hsk1-1': 'lesson-hsk1-1',
  'lesson-hsk1-2': 'lesson-hsk1-2',
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  audioSpeed: 'normal',
  audioMode: 'auto',
  dailyGoalXp: 50,
  showPinyinDefault: true,
  showTranslationDefault: true,
  hanziSize: 'large',
  theme: 'light',
  preferredVoiceURI: null,
  showPronunciationIcons: true,
  autoplayNewVocab: false,
  browserManagedTtsConfirmed: false,
  serverTtsEndpoint: null,
};

export function createDefaultUserProgress(): UserProgress {
  return {
    version: CURRENT_SCHEMA_VERSION,
    completedLessonIds: [],
    completedActivityIds: [],
    favoriteVocabIds: [],
    reviewStates: {},
    xpByDate: {},
    totalXp: 0,
    lastActiveLessonId: 'lesson-pinyin-1',
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

/**
 * Validates and migrates an arbitrary parsed JSON object to the latest UserProgress schema (v2).
 * Idempotent and non-destructive.
 */
export function validateUserProgressPayload(
  data: unknown
): { valid: boolean; errorVi?: string; progress?: UserProgress } {
  if (!data || typeof data !== 'object') {
    return {
      valid: false,
      errorVi: 'Dữ liệu JSON không phải là một đối tượng hợp lệ.',
    };
  }

  const obj = data as Record<string, unknown>;

  if (typeof obj.version !== 'number' || obj.version < 1) {
    return {
      valid: false,
      errorVi:
        'Thiếu thông tin phiên bản (version) hoặc phiên bản không hợp lệ.',
    };
  }

  if (
    !Array.isArray(obj.completedLessonIds) ||
    !obj.completedLessonIds.every((x) => typeof x === 'string')
  ) {
    return {
      valid: false,
      errorVi:
        'Danh sách bài học đã hoàn thành (completedLessonIds) không hợp lệ.',
    };
  }

  if (
    !Array.isArray(obj.completedActivityIds) ||
    !obj.completedActivityIds.every((x) => typeof x === 'string')
  ) {
    return {
      valid: false,
      errorVi: 'Danh sách hoạt động (completedActivityIds) không hợp lệ.',
    };
  }

  if (
    !Array.isArray(obj.favoriteVocabIds) ||
    !obj.favoriteVocabIds.every((x) => typeof x === 'string')
  ) {
    return {
      valid: false,
      errorVi: 'Danh sách từ vựng yêu thích (favoriteVocabIds) không hợp lệ.',
    };
  }

  if (
    typeof obj.totalXp !== 'number' ||
    obj.totalXp < 0 ||
    Number.isNaN(obj.totalXp)
  ) {
    return {
      valid: false,
      errorVi: 'Tổng điểm kinh nghiệm (totalXp) không hợp lệ.',
    };
  }

  if (
    !obj.xpByDate ||
    typeof obj.xpByDate !== 'object' ||
    Array.isArray(obj.xpByDate)
  ) {
    return {
      valid: false,
      errorVi: 'Lịch sử XP theo ngày (xpByDate) không hợp lệ.',
    };
  }

  if (
    !obj.reviewStates ||
    typeof obj.reviewStates !== 'object' ||
    Array.isArray(obj.reviewStates)
  ) {
    return {
      valid: false,
      errorVi: 'Dữ liệu lịch ôn tập (reviewStates) không hợp lệ.',
    };
  }

  if (!obj.preferences || typeof obj.preferences !== 'object') {
    return {
      valid: false,
      errorVi: 'Cài đặt người dùng (preferences) không hợp lệ.',
    };
  }

  const prefs = obj.preferences as Record<string, unknown>;
  const normalizedPreferences: UserPreferences = {
    audioSpeed: prefs.audioSpeed === 'slow' ? 'slow' : 'normal',
    audioMode:
      prefs.audioMode === 'static_first' || prefs.audioMode === 'native_tts'
        ? prefs.audioMode
        : 'auto',
    dailyGoalXp:
      typeof prefs.dailyGoalXp === 'number' &&
      prefs.dailyGoalXp >= 10 &&
      prefs.dailyGoalXp <= 500
        ? prefs.dailyGoalXp
        : DEFAULT_PREFERENCES.dailyGoalXp,
    showPinyinDefault:
      typeof prefs.showPinyinDefault === 'boolean'
        ? prefs.showPinyinDefault
        : DEFAULT_PREFERENCES.showPinyinDefault,
    showTranslationDefault:
      typeof prefs.showTranslationDefault === 'boolean'
        ? prefs.showTranslationDefault
        : DEFAULT_PREFERENCES.showTranslationDefault,
    hanziSize: prefs.hanziSize === 'normal' ? 'normal' : 'large',
    theme: prefs.theme === 'dark' ? 'dark' : 'light',
    preferredVoiceURI:
      typeof prefs.preferredVoiceURI === 'string' && prefs.preferredVoiceURI.trim()
        ? prefs.preferredVoiceURI.trim()
        : null,
    showPronunciationIcons:
      typeof prefs.showPronunciationIcons === 'boolean'
        ? prefs.showPronunciationIcons
        : true,
    autoplayNewVocab:
      typeof prefs.autoplayNewVocab === 'boolean'
        ? prefs.autoplayNewVocab
        : false,
    browserManagedTtsConfirmed:
      typeof prefs.browserManagedTtsConfirmed === 'boolean'
        ? prefs.browserManagedTtsConfirmed
        : false,
    serverTtsEndpoint:
      typeof prefs.serverTtsEndpoint === 'string' &&
      prefs.serverTtsEndpoint.trim()
        ? prefs.serverTtsEndpoint.trim()
        : null,
  };

  // Map any legacy lesson IDs safely without awarding unearned completion
  const mappedCompletedLessonIds = Array.from(
    new Set(
      (obj.completedLessonIds as string[]).map(
        (id) => LEGACY_LESSON_ID_MAP[id] || id
      )
    )
  );

  const rawLastActive =
    typeof obj.lastActiveLessonId === 'string' && obj.lastActiveLessonId
      ? obj.lastActiveLessonId
      : 'lesson-pinyin-1';
  const mappedLastActive =
    LEGACY_LESSON_ID_MAP[rawLastActive] || rawLastActive;

  const rawAssessmentRecords =
    obj.assessmentRecords &&
    typeof obj.assessmentRecords === 'object' &&
    !Array.isArray(obj.assessmentRecords)
      ? (obj.assessmentRecords as UserProgress['assessmentRecords'])
      : undefined;

  const rawXpEvents =
    obj.xpEvents &&
    typeof obj.xpEvents === 'object' &&
    !Array.isArray(obj.xpEvents)
      ? (obj.xpEvents as UserProgress['xpEvents'])
      : undefined;

  const rawFavUpdatedAt =
    obj.favoriteUpdatedAt &&
    typeof obj.favoriteUpdatedAt === 'object' &&
    !Array.isArray(obj.favoriteUpdatedAt)
      ? (obj.favoriteUpdatedAt as Record<string, string>)
      : undefined;

  const rawFavRemovedAt =
    obj.favoriteRemovedAt &&
    typeof obj.favoriteRemovedAt === 'object' &&
    !Array.isArray(obj.favoriteRemovedAt)
      ? (obj.favoriteRemovedAt as Record<string, string>)
      : undefined;

  const rawPrefsUpdatedAt =
    typeof obj.preferencesUpdatedAt === 'string' && obj.preferencesUpdatedAt
      ? obj.preferencesUpdatedAt
      : undefined;

  const progress: UserProgress = {
    version: CURRENT_SCHEMA_VERSION,
    completedLessonIds: mappedCompletedLessonIds,
    completedActivityIds: Array.from(
      new Set(obj.completedActivityIds as string[])
    ),
    favoriteVocabIds: Array.from(new Set(obj.favoriteVocabIds as string[])),
    reviewStates: obj.reviewStates as UserProgress['reviewStates'],
    xpByDate: obj.xpByDate as Record<string, number>,
    totalXp: obj.totalXp as number,
    lastActiveLessonId: mappedLastActive,
    preferences: normalizedPreferences,
    migratedFromVersion:
      obj.version < CURRENT_SCHEMA_VERSION
        ? (obj.version as number)
        : (obj.migratedFromVersion as number | undefined),
    ...(rawAssessmentRecords ? { assessmentRecords: rawAssessmentRecords } : {}),
    ...(rawXpEvents ? { xpEvents: rawXpEvents } : {}),
    ...(rawFavUpdatedAt ? { favoriteUpdatedAt: rawFavUpdatedAt } : {}),
    ...(rawFavRemovedAt ? { favoriteRemovedAt: rawFavRemovedAt } : {}),
    ...(rawPrefsUpdatedAt ? { preferencesUpdatedAt: rawPrefsUpdatedAt } : {}),
  };

  return { valid: true, progress };
}

/**
 * Loads user progress from localStorage and performs an automatic non-destructive backup
 * if upgrading from schema v1 to schema v2.
 */
export function loadUserProgress(): UserProgress {
  if (typeof window === 'undefined') {
    return createDefaultUserProgress();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultUserProgress();
    }
    const parsed = JSON.parse(raw);

    // Non-destructive backup before migrating v1 -> v2
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as { version?: number }).version === 1
    ) {
      const existingBackup = window.localStorage.getItem(BACKUP_V1_STORAGE_KEY);
      if (!existingBackup) {
        window.localStorage.setItem(BACKUP_V1_STORAGE_KEY, raw);
      }
    }

    const result = validateUserProgressPayload(parsed);
    if (result.valid && result.progress) {
      return result.progress;
    }
    return createDefaultUserProgress();
  } catch {
    return createDefaultUserProgress();
  }
}

export function saveUserProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors gracefully
  }
}

/**
 * Returns the raw v1 backup JSON string if present in localStorage.
 */
export function getV1BackupRawJson(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(BACKUP_V1_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Restores the pre-migration v1 backup if present in localStorage.
 */
export function rollbackToV1Backup(): UserProgress | null {
  if (typeof window === 'undefined') return null;
  try {
    const backupRaw = window.localStorage.getItem(BACKUP_V1_STORAGE_KEY);
    if (!backupRaw) return null;
    const parsed = JSON.parse(backupRaw);
    const result = validateUserProgressPayload(parsed);
    if (result.valid && result.progress) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result.progress));
      return result.progress;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Awards XP idempotently for a unique activityId.
 * Repeating the same activity click or refreshing the page will NOT inflate XP.
 */
export function awardIdempotentActivityXp(
  current: UserProgress,
  activityId: string,
  xpAmount: number,
  todayIso: string = getLocalCalendarDate()
): { updated: UserProgress; awardedXp: number } {
  if (current.completedActivityIds.includes(activityId)) {
    return { updated: current, awardedXp: 0 };
  }

  const nextTodayXp = (current.xpByDate[todayIso] || 0) + xpAmount;
  const source: 'lesson' | 'review' | 'assessment' | 'activity' =
    activityId.startsWith('lesson_complete:')
      ? 'lesson'
      : activityId.startsWith('review:')
      ? 'review'
      : activityId.startsWith('assessment_')
      ? 'assessment'
      : 'activity';

  const nextXpEvents = {
    ...(current.xpEvents || {}),
    [activityId]: {
      id: activityId,
      xp: xpAmount,
      dateIso: todayIso,
      recordedAt: new Date().toISOString(),
      source,
    },
  };

  const updated: UserProgress = {
    ...current,
    completedActivityIds: [...current.completedActivityIds, activityId],
    xpByDate: {
      ...current.xpByDate,
      [todayIso]: nextTodayXp,
    },
    totalXp: current.totalXp + xpAmount,
    xpEvents: nextXpEvents,
  };

  return { updated, awardedXp: xpAmount };
}

/**
 * Marks a lesson completed and awards lesson XP once.
 */
export function markLessonCompleted(
  current: UserProgress,
  lessonId: string,
  vocabIdsToSeedReview: string[],
  todayIso: string = getLocalCalendarDate()
): { updated: UserProgress; awardedXp: number } {
  const alreadyCompleted = current.completedLessonIds.includes(lessonId);
  const activityKey = `lesson_complete:${lessonId}`;
  const { updated: afterXp, awardedXp } = awardIdempotentActivityXp(
    current,
    activityKey,
    25,
    todayIso
  );

  const nextReviewStates = { ...afterXp.reviewStates };
  for (const vId of vocabIdsToSeedReview) {
    if (!nextReviewStates[vId]) {
      nextReviewStates[vId] = {
        itemId: vId,
        itemType: 'vocab',
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        dueDateIso: todayIso,
        lastReviewedIso: todayIso,
      };
    }
  }

  const updated: UserProgress = {
    ...afterXp,
    completedLessonIds: alreadyCompleted
      ? afterXp.completedLessonIds
      : [...afterXp.completedLessonIds, lessonId],
    reviewStates: nextReviewStates,
    lastActiveLessonId: lessonId,
  };

  return { updated, awardedXp };
}

/**
 * Records a review rating for a vocabulary item or exercise and awards XP once per item per calendar day.
 */
export function recordItemReview(
  current: UserProgress,
  itemId: string,
  itemType: 'vocab' | 'exercise',
  rating: ReviewRating,
  todayIso: string = getLocalCalendarDate()
): { updated: UserProgress; awardedXp: number } {
  const prevReview = current.reviewStates[itemId];
  const computedReview = calculateNextReviewState(
    prevReview,
    itemId,
    itemType,
    rating,
    todayIso
  );
  const nextReview = {
    ...computedReview,
    revision: (prevReview?.revision ?? prevReview?.repetitions ?? 0) + 1,
    historyCount: (prevReview?.historyCount ?? prevReview?.repetitions ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };

  const reviewActivityKey = `review:${itemId}:${todayIso}`;
  const { updated: afterXp, awardedXp } = awardIdempotentActivityXp(
    current,
    reviewActivityKey,
    10,
    todayIso
  );

  const updated: UserProgress = {
    ...afterXp,
    reviewStates: {
      ...afterXp.reviewStates,
      [itemId]: nextReview,
    },
  };

  return { updated, awardedXp };
}
