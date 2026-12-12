import {
  AssessmentRecord,
  AudioSpeed,
  ReviewState,
  UserProgress,
  XpEventRecord,
} from './curriculum';

export const CLOUD_SYNC_SCHEMA_VERSION = 3 as const;
export const CLOUD_PROGRESS_FILENAME = 'chinese-beginner-progress.json' as const;
export const APP_RELEASE_VERSION = 'v1.1.0-beta' as const;

export interface GoogleAccountProfile {
  /** Authoritative stable Google subject identifier (NEVER email alone). */
  sub: string;
  name: string;
  email: string;
  picture?: string;
  emailVerified?: boolean;
  signedInAt: string;
}

export type AuthMode = 'guest' | 'google';

/**
 * Exact Vietnamese synchronization status labels required by Phase 03.
 */
export type CloudSyncStatusCode =
  | 'disconnected'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'pending'
  | 'reauth_required'
  | 'error';

export const CLOUD_SYNC_STATUS_LABELS_VI: Record<CloudSyncStatusCode, string> = {
  disconnected: 'Chưa kết nối',
  syncing: 'Đang đồng bộ...',
  synced: 'Đã đồng bộ',
  offline: 'Đang học ngoại tuyến',
  pending: 'Có dữ liệu chưa đồng bộ',
  reauth_required: 'Cần cấp lại quyền Google Drive',
  error: 'Đồng bộ thất bại — Thử lại',
};

/**
 * Preferences safe to synchronize across devices (excludes device-specific TTS voice URIs
 * and local server TTS endpoints so macOS/Android/Windows settings never break each other).
 */
export interface SyncableUserPreferences {
  audioSpeed: AudioSpeed;
  dailyGoalXp: number;
  showPinyinDefault: boolean;
  showTranslationDefault: boolean;
  hanziSize: 'normal' | 'large';
  theme: 'light' | 'dark';
  showPronunciationIcons: boolean;
  autoplayNewVocab: boolean;
  updatedAt: string;
}

export interface SyncableFavoriteState {
  ids: string[];
  updatedAtById: Record<string, string>;
  removedAtById: Record<string, string>;
}

/**
 * Versioned cloud progress document stored exclusively as
 * `chinese-beginner-progress.json` inside Google Drive `appDataFolder`.
 * Never contains tokens, API keys, secrets, or unrelated localStorage entries.
 */
export interface CloudProgressDocument {
  schemaVersion: typeof CLOUD_SYNC_SCHEMA_VERSION;
  app: 'chinese-beginner';
  accountId: string;
  revision: number;
  updatedAt: string;
  lastSyncedDeviceId: string;
  completedLessons: string[];
  vocabularyProgress: Record<string, ReviewState>;
  masteredVocabulary: string[];
  favoriteVocabulary: SyncableFavoriteState;
  srsProgress: Record<string, ReviewState>;
  pinyinProgress: {
    completedLessonIds: string[];
    completedActivityIds: string[];
  };
  sentenceProgress: {
    completedActivityIds: string[];
  };
  conversationProgress: {
    completedActivityIds: string[];
  };
  assessmentHistory: Record<string, AssessmentRecord>;
  xpEvents: Record<string, XpEventRecord>;
  completedActivityIds: string[];
  studyActivityDates: string[];
  dailyGoal: number;
  lastActiveLessonId: string;
  userPreferences: SyncableUserPreferences;
}

export interface AccountSyncMeta {
  driveEnabled: boolean;
  dirty: boolean;
  pendingReason?: string | null;
  lastSyncedRevision: number;
  lastSyncedAt: string | null;
  cloudFileId: string | null;
  lastRemoteModifiedTime: string | null;
  migrationCompleted: boolean;
}

export interface LocalRecoverySnapshot {
  id: string;
  createdAt: string;
  reason: 'pre_migration' | 'pre_merge' | 'conflict_snapshot' | 'pre_cloud_restore';
  labelVi: string;
  progress: UserProgress;
}

export interface ProgressComparisonMetrics {
  completedLessonsCount: number;
  totalXp: number;
  learnedVocabCount: number;
  masteredVocabCount: number;
  favoriteCount: number;
  assessmentCount: number;
  studyDaysCount: number;
  hasMeaningfulProgress: boolean;
}

export type MigrationScenario =
  | 'upload_local_to_empty_cloud'
  | 'restore_cloud_to_empty_local'
  | 'reconcile_both_non_empty'
  | 'both_empty';

export interface MigrationPlan {
  scenario: MigrationScenario;
  sourceNamespace: 'guest' | 'account';
  localMetrics: ProgressComparisonMetrics;
  cloudMetrics: ProgressComparisonMetrics | null;
  localProgress: UserProgress;
  cloudDoc: CloudProgressDocument | null;
  cloudFileId: string | null;
  remoteModifiedTime: string | null;
}

export type MigrationDecision =
  | 'upload_local'
  | 'start_fresh_cloud'
  | 'use_cloud'
  | 'merge_both'
  | 'keep_local_overwrite_cloud';

export interface MergeSummary {
  lessonsAdded: number;
  xpEventsMerged: number;
  srsMergedCount: number;
  favoritesResolvedCount: number;
  concurrentSrsConflicts: string[];
}

export interface MergeDocumentsResult {
  merged: CloudProgressDocument;
  summary: MergeSummary;
  hadConflict: boolean;
}
