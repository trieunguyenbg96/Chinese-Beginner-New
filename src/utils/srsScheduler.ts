import {
  MasteryStatus,
  ReviewRating,
  ReviewState,
} from '../types/curriculum';

/**
 * Returns local calendar date in YYYY-MM-DD format.
 */
export function getLocalCalendarDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Adds a deterministic number of days to a YYYY-MM-DD date string using local calendar arithmetic.
 */
export function addDaysToIsoDate(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + daysToAdd);
  return getLocalCalendarDate(dt);
}

/**
 * Creates an initial review state due today.
 */
export function createInitialReviewState(
  itemId: string,
  itemType: 'vocab' | 'exercise',
  todayIso: string = getLocalCalendarDate()
): ReviewState {
  return {
    itemId,
    itemType,
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    dueDateIso: todayIso,
    lastReviewedIso: todayIso,
  };
}

/**
 * Deterministic Spaced Repetition (SM-2 adapted) scheduling for Again / Hard / Good / Easy.
 */
export function calculateNextReviewState(
  current: ReviewState | undefined,
  itemId: string,
  itemType: 'vocab' | 'exercise',
  rating: ReviewRating,
  todayIso: string = getLocalCalendarDate()
): ReviewState {
  const base: ReviewState =
    current ?? createInitialReviewState(itemId, itemType, todayIso);

  let { intervalDays, easeFactor, repetitions } = base;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0; // Due today
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
  } else if (rating === 'hard') {
    repetitions = repetitions + 1;
    intervalDays =
      intervalDays === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    easeFactor = Math.max(1.3, Number((easeFactor - 0.15).toFixed(2)));
  } else if (rating === 'good') {
    repetitions = repetitions + 1;
    if (repetitions === 1) {
      intervalDays = 2;
    } else if (repetitions === 2) {
      intervalDays = 5;
    } else {
      intervalDays = Math.max(2, Math.round(intervalDays * easeFactor));
    }
  } else if (rating === 'easy') {
    repetitions = repetitions + 1;
    if (repetitions === 1) {
      intervalDays = 4;
    } else if (repetitions === 2) {
      intervalDays = 9;
    } else {
      intervalDays = Math.max(4, Math.round(intervalDays * easeFactor * 1.3));
    }
    easeFactor = Number((easeFactor + 0.15).toFixed(2));
  }

  const dueDateIso = addDaysToIsoDate(todayIso, intervalDays);

  return {
    itemId,
    itemType,
    intervalDays,
    easeFactor,
    repetitions,
    dueDateIso,
    lastReviewedIso: todayIso,
    lastRating: rating,
  };
}

/**
 * Preview intervals in Vietnamese for UI buttons.
 */
export function getRatingIntervalPreviewVi(
  current: ReviewState | undefined,
  rating: ReviewRating
): string {
  const simulated = calculateNextReviewState(
    current,
    'preview',
    'vocab',
    rating,
    '2026-01-01'
  );
  if (simulated.intervalDays === 0) return 'Hôm nay';
  return `${simulated.intervalDays} ngày`;
}

/**
 * Checks if a ReviewState is due on or before todayIso.
 */
export function isReviewDue(
  state: ReviewState,
  todayIso: string = getLocalCalendarDate()
): boolean {
  return state.dueDateIso <= todayIso;
}

/**
 * Distinguishes learned words from mastered words:
 * - 'unseen': not yet in reviewStates
 * - 'learned': present in reviewStates (introduced / reviewed at least once) but not yet mastered
 * - 'mastered': repetitions >= 3 and intervalDays >= 7 and lastRating is not 'again'
 */
export function getVocabMasteryStatus(
  state: ReviewState | undefined
): MasteryStatus {
  if (!state) return 'unseen';
  if (
    state.repetitions >= 3 &&
    state.intervalDays >= 7 &&
    state.lastRating !== 'again'
  ) {
    return 'mastered';
  }
  return 'learned';
}

/**
 * Counts learned (including mastered) and mastered vocabulary items separately.
 */
export function countLearnedAndMasteredVocab(
  reviewStates: Record<string, ReviewState>
): { learnedCount: number; masteredCount: number } {
  let learnedCount = 0;
  let masteredCount = 0;

  for (const state of Object.values(reviewStates)) {
    if (state.itemType !== 'vocab') continue;
    const status = getVocabMasteryStatus(state);
    if (status === 'learned' || status === 'mastered') {
      learnedCount += 1;
    }
    if (status === 'mastered') {
      masteredCount += 1;
    }
  }

  return { learnedCount, masteredCount };
}

export type DetailedVocabStatus = 'unseen' | 'learning' | 'scheduled' | 'mastered';

/**
 * 4-state learner-facing status:
 * - 'unseen': not yet added to SRS
 * - 'mastered': repetitions >= 3 && intervalDays >= 7 && lastRating !== 'again'
 * - 'scheduled': in SRS with future due date (dueDateIso > todayIso)
 * - 'learning': in SRS and currently due today (or repetitions === 0 / rated 'again')
 */
export function getVocabDetailedStatus(
  state: ReviewState | undefined,
  todayIso: string = getLocalCalendarDate()
): DetailedVocabStatus {
  if (!state) return 'unseen';
  if (getVocabMasteryStatus(state) === 'mastered') return 'mastered';
  if (state.dueDateIso > todayIso && state.repetitions >= 1) return 'scheduled';
  return 'learning';
}

/**
 * Counts official HSK 1 progress separately from supplementary vocabulary so
 * official HSK 1 completion is always calculated strictly out of 150 official entries.
 */
export function countVocabProgressBySet(
  reviewStates: Record<string, ReviewState>,
  officialVocabIdSet: Set<string>
): {
  officialLearnedCount: number;
  officialMasteredCount: number;
  supplementaryLearnedCount: number;
  supplementaryMasteredCount: number;
} {
  let officialLearnedCount = 0;
  let officialMasteredCount = 0;
  let supplementaryLearnedCount = 0;
  let supplementaryMasteredCount = 0;

  for (const state of Object.values(reviewStates)) {
    if (state.itemType !== 'vocab') continue;
    const status = getVocabMasteryStatus(state);
    const isLearned = status === 'learned' || status === 'mastered';
    const isMastered = status === 'mastered';

    if (officialVocabIdSet.has(state.itemId)) {
      if (isLearned) officialLearnedCount += 1;
      if (isMastered) officialMasteredCount += 1;
    } else {
      if (isLearned) supplementaryLearnedCount += 1;
      if (isMastered) supplementaryMasteredCount += 1;
    }
  }

  return {
    officialLearnedCount,
    officialMasteredCount,
    supplementaryLearnedCount,
    supplementaryMasteredCount,
  };
}

/**
 * Counts Official HSK 1, Supplementary HSK 1, and Essential Chinese vocabulary progress independently
 * so Essential Chinese items NEVER inflate Official HSK 1 completion (strictly out of 150)
 * and Supplementary HSK 1 counts stay strictly out of the 3 preserved supplementary items.
 */
export function countVocabProgressByCategory(
  reviewStates: Record<string, ReviewState>,
  officialVocabIdSet: Set<string>,
  supplementaryVocabIdSet: Set<string>,
  essentialVocabIdSet: Set<string>
): {
  officialLearnedCount: number;
  officialMasteredCount: number;
  supplementaryLearnedCount: number;
  supplementaryMasteredCount: number;
  essentialLearnedCount: number;
  essentialMasteredCount: number;
} {
  let officialLearnedCount = 0;
  let officialMasteredCount = 0;
  let supplementaryLearnedCount = 0;
  let supplementaryMasteredCount = 0;
  let essentialLearnedCount = 0;
  let essentialMasteredCount = 0;

  for (const state of Object.values(reviewStates)) {
    if (state.itemType !== 'vocab') continue;
    const status = getVocabMasteryStatus(state);
    const isLearned = status === 'learned' || status === 'mastered';
    const isMastered = status === 'mastered';

    if (officialVocabIdSet.has(state.itemId)) {
      if (isLearned) officialLearnedCount += 1;
      if (isMastered) officialMasteredCount += 1;
    } else if (supplementaryVocabIdSet.has(state.itemId)) {
      if (isLearned) supplementaryLearnedCount += 1;
      if (isMastered) supplementaryMasteredCount += 1;
    }

    if (essentialVocabIdSet.has(state.itemId)) {
      if (isLearned) essentialLearnedCount += 1;
      if (isMastered) essentialMasteredCount += 1;
    }
  }

  return {
    officialLearnedCount,
    officialMasteredCount,
    supplementaryLearnedCount,
    supplementaryMasteredCount,
    essentialLearnedCount,
    essentialMasteredCount,
  };
}

/**
 * Calculates current streak in days from xpByDate and today's local date.
 * Derived strictly from real completed activities and local calendar dates.
 */
export function calculateStreakDays(
  xpByDate: Record<string, number>,
  todayIso: string = getLocalCalendarDate()
): number {
  let streak = 0;
  let cursor = todayIso;

  // If no XP today yet, check if yesterday had XP so streak isn't lost until end of today
  if (!xpByDate[cursor] || xpByDate[cursor] <= 0) {
    const yesterday = addDaysToIsoDate(todayIso, -1);
    if (!xpByDate[yesterday] || xpByDate[yesterday] <= 0) {
      return 0;
    }
    cursor = yesterday;
  }

  while (xpByDate[cursor] && xpByDate[cursor] > 0) {
    streak += 1;
    cursor = addDaysToIsoDate(cursor, -1);
  }

  return streak;
}
