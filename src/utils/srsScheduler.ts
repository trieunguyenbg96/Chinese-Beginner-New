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
