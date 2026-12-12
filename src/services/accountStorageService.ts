import {
  AccountSyncMeta,
  GoogleAccountProfile,
  LocalRecoverySnapshot,
} from '../types/authSync';
import { UserProgress } from '../types/curriculum';
import {
  createDefaultUserProgress,
  loadUserProgress,
  saveUserProgress,
  STORAGE_KEY,
  validateUserProgressPayload,
} from './storageService';

const DEVICE_ID_KEY = 'chinese_beginner_device_id_v1';
const ACTIVE_PROFILE_SESSION_KEY = 'chinese_beginner_active_google_profile_v1';
const GUEST_RECOVERY_BACKUP_KEY = 'chinese_beginner_guest_recovery_backup_v1';
const MAX_RECOVERY_SNAPSHOTS = 5;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getLocalStorageSafe(override?: StorageLike): StorageLike | null {
  if (override) return override;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getSessionStorageSafe(override?: StorageLike): StorageLike | null {
  if (override) return override;
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Sanitizes Google's stable subject identifier (`sub`) into a safe storage namespace key.
 * Always isolates accounts by `sub` rather than mutable email addresses.
 */
export function sanitizeAccountNamespace(accountSub: string): string {
  const cleaned = accountSub.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!cleaned) {
    throw new Error('Invalid Google account identifier (sub).');
  }
  return cleaned;
}

export function getAccountProgressKey(accountSub: string): string {
  return `chinese_beginner_acct_${sanitizeAccountNamespace(accountSub)}_progress_v2`;
}

export function getAccountSyncMetaKey(accountSub: string): string {
  return `chinese_beginner_acct_${sanitizeAccountNamespace(accountSub)}_sync_meta_v1`;
}

export function getAccountRecoveryBackupsKey(accountSub: string): string {
  return `chinese_beginner_acct_${sanitizeAccountNamespace(accountSub)}_recovery_backups_v1`;
}

export function createDefaultAccountSyncMeta(): AccountSyncMeta {
  return {
    driveEnabled: false,
    dirty: false,
    pendingReason: null,
    lastSyncedRevision: 0,
    lastSyncedAt: null,
    cloudFileId: null,
    lastRemoteModifiedTime: null,
    migrationCompleted: false,
    driveAuthorizedAt: null,
    lastAuthErrorCode: null,
  };
}

/**
 * Returns or creates an anonymous random per-browser device identifier (non-PII).
 */
export function getOrCreateDeviceId(storageOverride?: StorageLike): string {
  const store = getLocalStorageSafe(storageOverride);
  if (!store) return 'ephemeral-device';
  try {
    const existing = store.getItem(DEVICE_ID_KEY);
    if (existing && existing.trim()) return existing.trim();
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `dev_${crypto.randomUUID()}`
        : `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    store.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return 'ephemeral-device';
  }
}

/**
 * Loads progress for either Guest (legacy STORAGE_KEY) or a specific isolated Google account (`sub`).
 */
export function loadProgressForNamespace(
  accountSub: string | null,
  storageOverride?: StorageLike
): UserProgress {
  if (!accountSub) {
    if (!storageOverride) {
      return loadUserProgress();
    }
    try {
      const raw = storageOverride.getItem(STORAGE_KEY);
      if (!raw) return createDefaultUserProgress();
      const validation = validateUserProgressPayload(JSON.parse(raw));
      return validation.valid && validation.progress
        ? validation.progress
        : createDefaultUserProgress();
    } catch {
      return createDefaultUserProgress();
    }
  }

  const store = getLocalStorageSafe(storageOverride);
  if (!store) return createDefaultUserProgress();

  try {
    const raw = store.getItem(getAccountProgressKey(accountSub));
    if (!raw) return createDefaultUserProgress();
    const parsed = JSON.parse(raw);
    const validation = validateUserProgressPayload(parsed);
    if (validation.valid && validation.progress) {
      return validation.progress;
    }
    return createDefaultUserProgress();
  } catch {
    return createDefaultUserProgress();
  }
}

/**
 * Checks whether an account namespace already has a stored local progress record.
 */
export function hasStoredProgressForAccount(
  accountSub: string,
  storageOverride?: StorageLike
): boolean {
  const store = getLocalStorageSafe(storageOverride);
  if (!store) return false;
  try {
    return Boolean(store.getItem(getAccountProgressKey(accountSub)));
  } catch {
    return false;
  }
}

/**
 * Saves progress strictly into either the Guest namespace or the specified Google account namespace.
 */
export function saveProgressForNamespace(
  accountSub: string | null,
  progress: UserProgress,
  storageOverride?: StorageLike
): void {
  if (!accountSub) {
    if (!storageOverride) {
      saveUserProgress(progress);
      return;
    }
    try {
      storageOverride.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors gracefully
    }
    return;
  }

  const store = getLocalStorageSafe(storageOverride);
  if (!store) return;
  try {
    store.setItem(getAccountProgressKey(accountSub), JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAccountSyncMeta(
  accountSub: string,
  storageOverride?: StorageLike
): AccountSyncMeta {
  const store = getLocalStorageSafe(storageOverride);
  if (!store) return createDefaultAccountSyncMeta();
  try {
    const raw = store.getItem(getAccountSyncMetaKey(accountSub));
    if (!raw) return createDefaultAccountSyncMeta();
    const parsed = JSON.parse(raw) as Partial<AccountSyncMeta>;
    return {
      driveEnabled: Boolean(parsed.driveEnabled),
      dirty: Boolean(parsed.dirty),
      pendingReason:
        typeof parsed.pendingReason === 'string' ? parsed.pendingReason : null,
      lastSyncedRevision:
        typeof parsed.lastSyncedRevision === 'number' &&
        parsed.lastSyncedRevision >= 0
          ? parsed.lastSyncedRevision
          : 0,
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      cloudFileId:
        typeof parsed.cloudFileId === 'string' ? parsed.cloudFileId : null,
      lastRemoteModifiedTime:
        typeof parsed.lastRemoteModifiedTime === 'string'
          ? parsed.lastRemoteModifiedTime
          : null,
      migrationCompleted: Boolean(parsed.migrationCompleted),
      driveAuthorizedAt:
        typeof parsed.driveAuthorizedAt === 'string'
          ? parsed.driveAuthorizedAt
          : null,
      lastAuthErrorCode:
        typeof parsed.lastAuthErrorCode === 'string'
          ? parsed.lastAuthErrorCode
          : null,
    };
  } catch {
    return createDefaultAccountSyncMeta();
  }
}

export function saveAccountSyncMeta(
  accountSub: string,
  meta: AccountSyncMeta,
  storageOverride?: StorageLike
): void {
  const store = getLocalStorageSafe(storageOverride);
  if (!store) return;
  try {
    store.setItem(getAccountSyncMetaKey(accountSub), JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Preserves a timestamped local recovery snapshot before any migration, merge, or conflict resolution.
 */
export function saveLocalRecoverySnapshot(
  accountSub: string | null,
  progress: UserProgress,
  reason: LocalRecoverySnapshot['reason'],
  labelVi: string,
  storageOverride?: StorageLike
): LocalRecoverySnapshot {
  const snapshot: LocalRecoverySnapshot = {
    id: `snap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    reason,
    labelVi,
    progress,
  };

  const store = getLocalStorageSafe(storageOverride);
  if (!store) return snapshot;

  const key = accountSub
    ? getAccountRecoveryBackupsKey(accountSub)
    : GUEST_RECOVERY_BACKUP_KEY;

  try {
    const existing = loadLocalRecoverySnapshots(accountSub, storageOverride);
    const updated = [snapshot, ...existing].slice(0, MAX_RECOVERY_SNAPSHOTS);
    store.setItem(key, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors gracefully
  }

  return snapshot;
}

export function loadLocalRecoverySnapshots(
  accountSub: string | null,
  storageOverride?: StorageLike
): LocalRecoverySnapshot[] {
  const store = getLocalStorageSafe(storageOverride);
  if (!store) return [];

  const key = accountSub
    ? getAccountRecoveryBackupsKey(accountSub)
    : GUEST_RECOVERY_BACKUP_KEY;

  try {
    const raw = store.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalRecoverySnapshot =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.createdAt === 'string' &&
            item.progress
        )
    );
  } catch {
    return [];
  }
}

/**
 * Persists ONLY non-sensitive display identity metadata (`sub`, `name`, `email`, `picture`)
 * in tab-scoped sessionStorage. NEVER stores OAuth access tokens, ID tokens, or secrets.
 */
export function saveActiveProfileSession(
  profile: GoogleAccountProfile,
  sessionOverride?: StorageLike
): void {
  const store = getSessionStorageSafe(sessionOverride);
  if (!store) return;
  try {
    const safeProfile: GoogleAccountProfile = {
      sub: profile.sub,
      name: profile.name,
      email: profile.email,
      picture: profile.picture,
      emailVerified: profile.emailVerified,
      signedInAt: profile.signedInAt,
    };
    store.setItem(ACTIVE_PROFILE_SESSION_KEY, JSON.stringify(safeProfile));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadActiveProfileSession(
  sessionOverride?: StorageLike
): GoogleAccountProfile | null {
  const store = getSessionStorageSafe(sessionOverride);
  if (!store) return null;
  try {
    const raw = store.getItem(ACTIVE_PROFILE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GoogleAccountProfile>;
    if (
      typeof parsed.sub === 'string' &&
      parsed.sub.trim() &&
      typeof parsed.email === 'string' &&
      parsed.email.trim()
    ) {
      return {
        sub: parsed.sub.trim(),
        name:
          typeof parsed.name === 'string' && parsed.name.trim()
            ? parsed.name.trim()
            : parsed.email.trim(),
        email: parsed.email.trim(),
        picture:
          typeof parsed.picture === 'string' &&
          parsed.picture.startsWith('https://')
            ? parsed.picture
            : undefined,
        emailVerified: Boolean(parsed.emailVerified),
        signedInAt:
          typeof parsed.signedInAt === 'string'
            ? parsed.signedInAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearActiveProfileSession(sessionOverride?: StorageLike): void {
  const store = getSessionStorageSafe(sessionOverride);
  if (!store) return;
  try {
    store.removeItem(ACTIVE_PROFILE_SESSION_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}
