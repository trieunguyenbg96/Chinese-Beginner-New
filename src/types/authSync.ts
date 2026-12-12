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
 * Capability of the runtime environment:
 * - 'server_session': Vercel Serverless /api/auth/* configured with HttpOnly encrypted refresh session.
 * - 'client_gis_only': Frontend-only GIS mode (no server refresh token persistence across F5).
 */
export type AuthBackendMode = 'unknown' | 'server_session' | 'client_gis_only';

/**
 * Strict separation of identity verification vs cached display profile.
 * Cached profile in sessionStorage is NEVER treated as verified authentication.
 */
export type AuthSessionTrust =
  | 'none'
  | 'cached_unverified'
  | 'verified_server'
  | 'verified_client';

/**
 * Exact 9 Vietnamese synchronization status labels required by the persistence hotfix.
 */
export type CloudSyncStatusCode =
  | 'restoring_session'
  | 'connecting_drive'
  | 'syncing'
  | 'synced'
  | 'pending'
  | 'offline'
  | 'reauth_required'
  | 'disabled'
  | 'error';

export const CLOUD_SYNC_STATUS_LABELS_VI: Record<CloudSyncStatusCode, string> = {
  restoring_session: 'Đang khôi phục phiên...',
  connecting_drive: 'Đang kết nối Google Drive...',
  syncing: 'Đang đồng bộ...',
  synced: 'Đã đồng bộ',
  pending: 'Chờ đồng bộ',
  offline: 'Mất kết nối mạng',
  reauth_required: 'Cần kết nối lại Google Drive',
  disabled: 'Đồng bộ đã tắt',
  error: 'Đồng bộ thất bại',
};

export interface SessionRestoreResult {
  backendMode: AuthBackendMode;
  sessionTrust: AuthSessionTrust;
  account: GoogleAccountProfile | null;
  driveAuthorized: boolean;
  driveRevoked: boolean;
  transientError: boolean;
}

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
  driveAuthorizedAt?: string | null;
  lastAuthErrorCode?: string | null;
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
