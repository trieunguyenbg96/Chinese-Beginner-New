import {
  AccountSyncMeta,
  CLOUD_PROGRESS_FILENAME,
  CloudProgressDocument,
  CloudSyncStatusCode,
  MigrationDecision,
  MigrationPlan,
  MigrationScenario,
} from '../types/authSync';
import { UserProgress } from '../types/curriculum';
import {
  cloudDocumentToUserProgress,
  mergeProgressDocuments,
  summarizeProgressMetrics,
  userProgressToCloudDocument,
  validateCloudProgressDocument,
} from '../utils/progressSyncMerge';
import {
  getOrCreateDeviceId,
  hasStoredProgressForAccount,
  loadAccountSyncMeta,
  loadProgressForNamespace,
  saveAccountSyncMeta,
  saveLocalRecoverySnapshot,
  saveProgressForNamespace,
  StorageLike,
} from './accountStorageService';
import {
  clearInMemoryDriveToken,
  getValidInMemoryDriveToken,
  refreshDriveTokenFromServer,
} from './googleAuthService';
import { createDefaultUserProgress } from './storageService';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';
const MAX_STALE_RETRY_ATTEMPTS = 2;

export type CloudSyncErrorCode =
  | 'OFFLINE'
  | 'TOKEN_EXPIRED'
  | 'PERMISSION_DENIED'
  | 'INVALID_CLOUD_DATA'
  | 'ACCOUNT_MISMATCH'
  | 'NETWORK_ERROR'
  | 'API_ERROR';

export class CloudSyncError extends Error {
  readonly code: CloudSyncErrorCode;
  readonly messageVi: string;
  readonly httpStatus?: number;
  readonly revoked?: boolean;

  constructor(
    code: CloudSyncErrorCode,
    messageVi: string,
    httpStatus?: number,
    detail?: string,
    revoked?: boolean
  ) {
    super(detail || messageVi);
    this.name = 'CloudSyncError';
    this.code = code;
    this.messageVi = messageVi;
    this.httpStatus = httpStatus;
    this.revoked = revoked;
  }
}

export interface DriveFileMetadata {
  id: string;
  name: string;
  modifiedTime?: string;
  size?: string;
  version?: string;
}

export interface CloudSyncEnv {
  fetchFn?: typeof fetch;
  storage?: StorageLike;
  isOnlineFn?: () => boolean;
  getTokenFn?: (accountSub: string) => string | null;
  refreshTokenFn?: (
    accountSub: string
  ) => Promise<{ accessToken: string | null; revoked?: boolean }>;
  onTokenInvalidated?: () => void;
  nowFn?: () => string;
}

export interface CloudSyncResult {
  ok: boolean;
  status: CloudSyncStatusCode;
  progress?: UserProgress;
  meta: AccountSyncMeta;
  messageVi?: string;
  hadConflict?: boolean;
  uploaded?: boolean;
  downloaded?: boolean;
  driveRevoked?: boolean;
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  jsonContent: string
): { contentType: string; body: string } {
  const boundary = `cb_sync_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;
  const body =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    jsonContent +
    closeDelimiter;

  return {
    contentType: `multipart/related; boundary=${boundary}`,
    body,
  };
}

export class CloudSyncService {
  private readonly fetchFn: typeof fetch;
  private readonly storage?: StorageLike;
  private readonly isOnlineFn: () => boolean;
  private readonly getTokenFn: (accountSub: string) => string | null;
  private readonly refreshTokenFn: (
    accountSub: string
  ) => Promise<{ accessToken: string | null; revoked?: boolean }>;
  private readonly onTokenInvalidated: () => void;
  private readonly nowFn: () => string;
  private readonly inFlightByAccount = new Map<string, Promise<CloudSyncResult>>();

  constructor(env: CloudSyncEnv = {}) {
    this.fetchFn =
      env.fetchFn ||
      ((input, init) => {
        return fetch(input, init);
      });
    this.storage = env.storage;
    this.isOnlineFn =
      env.isOnlineFn ||
      (() => (typeof navigator !== 'undefined' ? navigator.onLine !== false : true));
    this.getTokenFn = env.getTokenFn || getValidInMemoryDriveToken;
    this.refreshTokenFn = env.refreshTokenFn || refreshDriveTokenFromServer;
    this.onTokenInvalidated =
      env.onTokenInvalidated ||
      (() => clearInMemoryDriveToken({ revokeRemote: false }));
    this.nowFn = env.nowFn || (() => new Date().toISOString());
  }

  private assertOnline(): void {
    if (!this.isOnlineFn()) {
      throw new CloudSyncError(
        'OFFLINE',
        'Thiết bị đang ngoại tuyến. Tiến độ vẫn được lưu cục bộ và sẽ đồng bộ khi có mạng.'
      );
    }
  }

  private async resolveAccessToken(accountSub: string): Promise<{
    token: string | null;
    revoked: boolean;
  }> {
    const existing = this.getTokenFn(accountSub);
    if (existing) {
      return { token: existing, revoked: false };
    }
    const refreshed = await this.refreshTokenFn(accountSub);
    if (refreshed.accessToken) {
      return { token: refreshed.accessToken, revoked: false };
    }
    return { token: null, revoked: Boolean(refreshed.revoked) };
  }

  private async requireAccessToken(accountSub: string): Promise<string> {
    const resolved = await this.resolveAccessToken(accountSub);
    if (!resolved.token) {
      throw new CloudSyncError(
        resolved.revoked ? 'PERMISSION_DENIED' : 'TOKEN_EXPIRED',
        resolved.revoked
          ? 'Quyền truy cập Google Drive đã bị thu hồi. Vui lòng kết nối lại Google Drive.'
          : 'Phiên quyền Google Drive đã hết hạn hoặc cần khôi phục. Vui lòng kết nối lại Google Drive.',
        resolved.revoked ? 403 : 401,
        undefined,
        resolved.revoked
      );
    }
    return resolved.token;
  }

  private async authorizedFetch(
    url: string,
    accessToken: string,
    init: RequestInit = {},
    accountSub?: string,
    hasRetriedAfterRefresh = false
  ): Promise<Response> {
    this.assertOnline();

    let response: Response;
    try {
      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${accessToken}`);
      response = await this.fetchFn(url, { ...init, headers });
    } catch {
      if (!this.isOnlineFn()) {
        throw new CloudSyncError(
          'OFFLINE',
          'Mất kết nối mạng trong lúc đồng bộ. Tiến độ cục bộ vẫn được giữ nguyên.'
        );
      }
      throw new CloudSyncError(
        'NETWORK_ERROR',
        'Không thể kết nối tới Google Drive API. Vui lòng thử lại sau.'
      );
    }

    if (response.status === 401) {
      // Allow AT MOST ONE silent server refresh attempt (zero retry loops)
      if (!hasRetriedAfterRefresh && accountSub) {
        const refreshed = await this.refreshTokenFn(accountSub);
        if (refreshed.accessToken) {
          return this.authorizedFetch(
            url,
            refreshed.accessToken,
            init,
            accountSub,
            true
          );
        }
        if (refreshed.revoked) {
          this.onTokenInvalidated();
          throw new CloudSyncError(
            'PERMISSION_DENIED',
            'Quyền truy cập Google Drive đã bị thu hồi. Vui lòng kết nối lại Google Drive.',
            403,
            undefined,
            true
          );
        }
      }

      this.onTokenInvalidated();
      throw new CloudSyncError(
        'TOKEN_EXPIRED',
        'Quyền truy cập Google Drive đã hết hạn. Vui lòng kết nối lại Google Drive.',
        401
      );
    }

    if (response.status === 403) {
      // Immediately clear RAM token when Drive revokes/rejects appDataFolder access
      this.onTokenInvalidated();
      throw new CloudSyncError(
        'PERMISSION_DENIED',
        'Google Drive từ chối quyền truy cập hoặc quyền đã bị thu hồi. Vui lòng kết nối lại Google Drive.',
        403,
        undefined,
        true
      );
    }

    if (!response.ok) {
      throw new CloudSyncError(
        'API_ERROR',
        `Google Drive API trả về lỗi (${response.status}). Vui lòng thử lại.`,
        response.status
      );
    }

    return response;
  }

  /**
   * Lists all non-trashed progress files inside Google Drive appDataFolder, newest first.
   */
  async findProgressFiles(
    accessToken: string,
    accountSub?: string
  ): Promise<DriveFileMetadata[]> {
    const q = encodeURIComponent(
      `name='${CLOUD_PROGRESS_FILENAME}' and trashed=false`
    );
    const fields = encodeURIComponent(
      'files(id,name,modifiedTime,size,version)'
    );
    const orderBy = encodeURIComponent('modifiedTime desc');
    const url = `${DRIVE_FILES_API}?spaces=appDataFolder&q=${q}&fields=${fields}&orderBy=${orderBy}&pageSize=10`;

    const resp = await this.authorizedFetch(
      url,
      accessToken,
      { method: 'GET' },
      accountSub
    );
    const data = (await resp.json()) as { files?: DriveFileMetadata[] };
    return Array.isArray(data.files) ? data.files : [];
  }

  /**
   * Downloads and strictly validates a CloudProgressDocument from Drive appDataFolder.
   */
  async downloadProgressFile(
    accessToken: string,
    fileId: string,
    expectedAccountSub?: string
  ): Promise<CloudProgressDocument> {
    const url = `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media`;
    const resp = await this.authorizedFetch(
      url,
      accessToken,
      { method: 'GET' },
      expectedAccountSub
    );

    let rawJson: unknown;
    try {
      rawJson = await resp.json();
    } catch {
      throw new CloudSyncError(
        'INVALID_CLOUD_DATA',
        'Tệp tiến độ trên Google Drive bị hỏng hoặc không phải JSON hợp lệ.'
      );
    }

    const validation = validateCloudProgressDocument(rawJson);
    if (!validation.valid || !validation.document) {
      throw new CloudSyncError(
        'INVALID_CLOUD_DATA',
        validation.errorVi || 'Cấu trúc tệp tiến độ trên Google Drive không hợp lệ.'
      );
    }

    if (
      expectedAccountSub &&
      validation.document.accountId !== expectedAccountSub
    ) {
      throw new CloudSyncError(
        'ACCOUNT_MISMATCH',
        'Tệp tiến độ đám mây không khớp với tài khoản Google đang đăng nhập.'
      );
    }

    return validation.document;
  }

  /**
   * Creates `chinese-beginner-progress.json` inside `appDataFolder` via multipart upload.
   */
  async createProgressFile(
    accessToken: string,
    doc: CloudProgressDocument,
    accountSub?: string
  ): Promise<DriveFileMetadata> {
    const metadata = {
      name: CLOUD_PROGRESS_FILENAME,
      parents: ['appDataFolder'],
      mimeType: 'application/json',
    };
    const { contentType, body } = buildMultipartBody(
      metadata,
      JSON.stringify(doc)
    );
    const fields = encodeURIComponent('id,name,modifiedTime,size,version');
    const url = `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=${fields}`;

    const resp = await this.authorizedFetch(
      url,
      accessToken,
      {
        method: 'POST',
        headers: {
          'Content-Type': contentType,
        },
        body,
      },
      accountSub
    );

    return (await resp.json()) as DriveFileMetadata;
  }

  /**
   * Updates an existing progress file in place via multipart PATCH (never creates duplicate files).
   */
  async updateProgressFile(
    accessToken: string,
    fileId: string,
    doc: CloudProgressDocument,
    accountSub?: string
  ): Promise<DriveFileMetadata> {
    const metadata = {
      name: CLOUD_PROGRESS_FILENAME,
      mimeType: 'application/json',
    };
    const { contentType, body } = buildMultipartBody(
      metadata,
      JSON.stringify(doc)
    );
    const fields = encodeURIComponent('id,name,modifiedTime,size,version');
    const url = `${DRIVE_UPLOAD_API}/${encodeURIComponent(
      fileId
    )}?uploadType=multipart&fields=${fields}`;

    const resp = await this.authorizedFetch(
      url,
      accessToken,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': contentType,
        },
        body,
      },
      accountSub
    );

    return (await resp.json()) as DriveFileMetadata;
  }

  /**
   * Deletes a single file from appDataFolder.
   */
  async deleteFileById(
    accessToken: string,
    fileId: string,
    accountSub?: string
  ): Promise<void> {
    const url = `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}`;
    await this.authorizedFetch(
      url,
      accessToken,
      { method: 'DELETE' },
      accountSub
    );
  }

  /**
   * Safely resolves duplicate `chinese-beginner-progress.json` files if simultaneous
   * first-time syncs ever created more than one file in `appDataFolder`.
   */
  private async resolveCanonicalRemoteFile(
    accessToken: string,
    accountSub: string
  ): Promise<{
    file: DriveFileMetadata | null;
    doc: CloudProgressDocument | null;
    duplicateIdsToCleanup: string[];
  }> {
    const files = await this.findProgressFiles(accessToken, accountSub);
    if (files.length === 0) {
      return { file: null, doc: null, duplicateIdsToCleanup: [] };
    }

    const activeToken = this.getTokenFn(accountSub) || accessToken;

    if (files.length === 1) {
      const doc = await this.downloadProgressFile(
        activeToken,
        files[0].id,
        accountSub
      );
      return { file: files[0], doc, duplicateIdsToCleanup: [] };
    }

    // Multiple duplicate files detected: download all valid copies and merge safely
    const validEntries: {
      file: DriveFileMetadata;
      doc: CloudProgressDocument;
    }[] = [];

    for (const file of files) {
      try {
        const doc = await this.downloadProgressFile(
          this.getTokenFn(accountSub) || activeToken,
          file.id,
          accountSub
        );
        validEntries.push({ file, doc });
      } catch (err) {
        // Re-throw auth/network errors; skip corrupted duplicate if another valid file exists
        if (
          err instanceof CloudSyncError &&
          (err.code === 'TOKEN_EXPIRED' ||
            err.code === 'PERMISSION_DENIED' ||
            err.code === 'OFFLINE' ||
            err.code === 'NETWORK_ERROR')
        ) {
          throw err;
        }
      }
    }

    if (validEntries.length === 0) {
      throw new CloudSyncError(
        'INVALID_CLOUD_DATA',
        'Các tệp tiến độ trên Google Drive đều không hợp lệ. Dữ liệu cục bộ vẫn được bảo toàn.'
      );
    }

    // Sort by highest revision first, then newest updatedAt
    validEntries.sort((a, b) => {
      if (b.doc.revision !== a.doc.revision) {
        return b.doc.revision - a.doc.revision;
      }
      return b.doc.updatedAt.localeCompare(a.doc.updatedAt);
    });

    const deviceId = getOrCreateDeviceId(this.storage);
    const primary = validEntries[0];
    let consolidatedDoc = primary.doc;

    for (let i = 1; i < validEntries.length; i += 1) {
      const { merged } = mergeProgressDocuments(
        consolidatedDoc,
        validEntries[i].doc,
        accountSub,
        deviceId,
        this.nowFn()
      );
      consolidatedDoc = merged;
    }

    const duplicateIdsToCleanup = files
      .map((f) => f.id)
      .filter((id) => id !== primary.file.id);

    return {
      file: primary.file,
      doc: consolidatedDoc,
      duplicateIdsToCleanup,
    };
  }

  /**
   * Inspects local progress (account or first-time Guest import candidate) vs Google Drive
   * appDataFolder and constructs a clear MigrationPlan before altering any user data.
   */
  async inspectMigrationPlan(
    accountSub: string,
    activeLocalProgress?: UserProgress
  ): Promise<MigrationPlan> {
    const accessToken = await this.requireAccessToken(accountSub);
    const hasAccountLocal = hasStoredProgressForAccount(
      accountSub,
      this.storage
    );

    // If this Google account has never synced on this device, offer Guest progress as migration source
    // (NEVER read another Google account's namespace!).
    const sourceNamespace: 'guest' | 'account' = hasAccountLocal
      ? 'account'
      : 'guest';
    const localProgress =
      activeLocalProgress && hasAccountLocal
        ? activeLocalProgress
        : loadProgressForNamespace(
            sourceNamespace === 'account' ? accountSub : null,
            this.storage
          );

    const localMetrics = summarizeProgressMetrics(localProgress);

    const { file, doc } = await this.resolveCanonicalRemoteFile(
      accessToken,
      accountSub
    );
    const cloudProgress = doc
      ? cloudDocumentToUserProgress(doc, localProgress.preferences)
      : null;
    const cloudMetrics = cloudProgress
      ? summarizeProgressMetrics(cloudProgress)
      : null;

    let scenario: MigrationScenario;
    if (!doc && localMetrics.hasMeaningfulProgress) {
      scenario = 'upload_local_to_empty_cloud';
    } else if (doc && !localMetrics.hasMeaningfulProgress) {
      scenario = 'restore_cloud_to_empty_local';
    } else if (doc && localMetrics.hasMeaningfulProgress) {
      scenario = 'reconcile_both_non_empty';
    } else {
      scenario = 'both_empty';
    }

    return {
      scenario,
      sourceNamespace,
      localMetrics,
      cloudMetrics,
      localProgress,
      cloudDoc: doc,
      cloudFileId: file?.id ?? null,
      remoteModifiedTime: file?.modifiedTime ?? null,
    };
  }

  /**
   * Executes the user's explicit migration/merge confirmation with automatic local recovery
   * backups before mutating progress, verifying Drive upload success before marking synced.
   */
  async executeMigrationDecision(
    accountSub: string,
    plan: MigrationPlan,
    decision: MigrationDecision
  ): Promise<CloudSyncResult> {
    const accessToken = await this.requireAccessToken(accountSub);
    const deviceId = getOrCreateDeviceId(this.storage);
    const nowIso = this.nowFn();
    const prevMeta = loadAccountSyncMeta(accountSub, this.storage);

    // Always preserve a local recovery backup BEFORE modifying data
    if (plan.localMetrics.hasMeaningfulProgress) {
      saveLocalRecoverySnapshot(
        plan.sourceNamespace === 'account' ? accountSub : null,
        plan.localProgress,
        decision === 'merge_both'
          ? 'pre_merge'
          : decision === 'use_cloud'
          ? 'pre_cloud_restore'
          : 'pre_migration',
        `Bản sao lưu trước đồng bộ (${decision})`,
        this.storage
      );
    }

    let finalProgress: UserProgress;
    let docToUpload: CloudProgressDocument | null = null;
    let hadConflict = false;
    let downloaded = false;
    let uploaded = false;

    if (decision === 'start_fresh_cloud') {
      finalProgress = createDefaultUserProgress();
      finalProgress.preferences = {
        ...finalProgress.preferences,
        preferredVoiceURI: plan.localProgress.preferences.preferredVoiceURI,
        browserManagedTtsConfirmed:
          plan.localProgress.preferences.browserManagedTtsConfirmed,
        serverTtsEndpoint: plan.localProgress.preferences.serverTtsEndpoint,
      };
      docToUpload = userProgressToCloudDocument(
        finalProgress,
        accountSub,
        1,
        deviceId,
        nowIso
      );
    } else if (decision === 'use_cloud' && plan.cloudDoc) {
      finalProgress = cloudDocumentToUserProgress(
        plan.cloudDoc,
        plan.localProgress.preferences
      );
      downloaded = true;
    } else if (decision === 'merge_both' && plan.cloudDoc) {
      const localDoc = userProgressToCloudDocument(
        plan.localProgress,
        accountSub,
        Math.max(1, prevMeta.lastSyncedRevision),
        deviceId,
        nowIso
      );
      const mergeRes = mergeProgressDocuments(
        localDoc,
        plan.cloudDoc,
        accountSub,
        deviceId,
        nowIso
      );
      docToUpload = mergeRes.merged;
      hadConflict = mergeRes.hadConflict;
      if (hadConflict) {
        saveLocalRecoverySnapshot(
          accountSub,
          plan.localProgress,
          'conflict_snapshot',
          'Bản sao lưu xung đột SRS trước khi gộp',
          this.storage
        );
      }
      finalProgress = cloudDocumentToUserProgress(
        mergeRes.merged,
        plan.localProgress.preferences
      );
      downloaded = true;
    } else {
      // 'upload_local' or 'keep_local_overwrite_cloud'
      const nextRev = plan.cloudDoc ? plan.cloudDoc.revision + 1 : 1;
      docToUpload = userProgressToCloudDocument(
        plan.localProgress,
        accountSub,
        nextRev,
        deviceId,
        nowIso
      );
      finalProgress = cloudDocumentToUserProgress(
        docToUpload,
        plan.localProgress.preferences
      );
    }

    let savedFileId = plan.cloudFileId;
    let savedModifiedTime = plan.remoteModifiedTime;
    let savedRevision = plan.cloudDoc?.revision ?? 1;

    if (docToUpload) {
      const latestToken = this.getTokenFn(accountSub) || accessToken;
      const fileMeta = savedFileId
        ? await this.updateProgressFile(
            latestToken,
            savedFileId,
            docToUpload,
            accountSub
          )
        : await this.createProgressFile(latestToken, docToUpload, accountSub);
      savedFileId = fileMeta.id;
      savedModifiedTime = fileMeta.modifiedTime || nowIso;
      savedRevision = docToUpload.revision;
      uploaded = true;
    }

    // Save isolated account progress & sync metadata ONLY after Drive API verified success
    saveProgressForNamespace(accountSub, finalProgress, this.storage);
    const nextMeta: AccountSyncMeta = {
      ...prevMeta,
      driveEnabled: true,
      dirty: false,
      pendingReason: null,
      lastSyncedRevision: savedRevision,
      lastSyncedAt: nowIso,
      cloudFileId: savedFileId,
      lastRemoteModifiedTime: savedModifiedTime,
      migrationCompleted: true,
      driveAuthorizedAt: prevMeta.driveAuthorizedAt || nowIso,
      lastAuthErrorCode: null,
    };
    saveAccountSyncMeta(accountSub, nextMeta, this.storage);

    return {
      ok: true,
      status: 'synced',
      progress: finalProgress,
      meta: nextMeta,
      hadConflict,
      uploaded,
      downloaded,
    };
  }

  /**
   * Performs local-first multi-device synchronization with single-flight protection,
   * stale remote revision detection, conflict-preserving merge, and duplicate file cleanup.
   */
  syncAccountProgress(
    accountSub: string,
    localProgress: UserProgress,
    options?: { forceUpload?: boolean; reason?: string }
  ): Promise<CloudSyncResult> {
    const existingFlight = this.inFlightByAccount.get(accountSub);
    if (existingFlight) {
      return existingFlight;
    }

    const promise = this.performSync(accountSub, localProgress, options).finally(
      () => {
        this.inFlightByAccount.delete(accountSub);
      }
    );
    this.inFlightByAccount.set(accountSub, promise);
    return promise;
  }

  private async performSync(
    accountSub: string,
    localProgress: UserProgress,
    options?: { forceUpload?: boolean; reason?: string }
  ): Promise<CloudSyncResult> {
    const meta = loadAccountSyncMeta(accountSub, this.storage);

    if (!meta.driveEnabled) {
      return {
        ok: false,
        status: 'disabled',
        meta,
        messageVi: 'Đồng bộ Google Drive đang tắt cho tài khoản này.',
      };
    }

    if (!this.isOnlineFn()) {
      const offlineMeta: AccountSyncMeta = {
        ...meta,
        dirty: meta.dirty || Boolean(options?.forceUpload),
      };
      saveAccountSyncMeta(accountSub, offlineMeta, this.storage);
      return {
        ok: false,
        status: 'offline',
        meta: offlineMeta,
        messageVi: 'Mất kết nối mạng — tiến độ vẫn được lưu cục bộ.',
      };
    }

    const resolvedAuth = await this.resolveAccessToken(accountSub);
    if (!resolvedAuth.token) {
      const nextMeta: AccountSyncMeta = {
        ...meta,
        lastAuthErrorCode: resolvedAuth.revoked
          ? 'PERMISSION_DENIED'
          : 'TOKEN_EXPIRED',
      };
      saveAccountSyncMeta(accountSub, nextMeta, this.storage);
      return {
        ok: false,
        status: 'reauth_required',
        meta: nextMeta,
        driveRevoked: resolvedAuth.revoked,
        messageVi: resolvedAuth.revoked
          ? 'Quyền truy cập Google Drive đã bị thu hồi. Vui lòng kết nối lại Google Drive.'
          : 'Phiên quyền Google Drive cần được kết nối lại để tiếp tục đồng bộ.',
      };
    }

    let accessToken = resolvedAuth.token;
    const deviceId = getOrCreateDeviceId(this.storage);
    let workingProgress = localProgress;
    let workingMeta = meta;
    let hadConflict = false;

    try {
      for (let attempt = 0; attempt <= MAX_STALE_RETRY_ATTEMPTS; attempt += 1) {
        const nowIso = this.nowFn();
        accessToken = this.getTokenFn(accountSub) || accessToken;
        const { file, doc: remoteDoc, duplicateIdsToCleanup } =
          await this.resolveCanonicalRemoteFile(accessToken, accountSub);
        accessToken = this.getTokenFn(accountSub) || accessToken;

        // Case 1: No remote file exists yet -> create once
        if (!file || !remoteDoc) {
          const localMetrics = summarizeProgressMetrics(workingProgress);
          // Safety guard: never silently overwrite a previously synced account with empty local data
          if (
            !localMetrics.hasMeaningfulProgress &&
            workingMeta.lastSyncedRevision > 0
          ) {
            return {
              ok: false,
              status: 'error',
              meta: workingMeta,
              messageVi:
                'Không tìm thấy tệp đám mây trước đó; đã dừng tải lên hồ sơ trống để bảo vệ dữ liệu.',
            };
          }

          const newDoc = userProgressToCloudDocument(
            workingProgress,
            accountSub,
            Math.max(1, workingMeta.lastSyncedRevision + 1),
            deviceId,
            nowIso
          );
          const created = await this.createProgressFile(
            accessToken,
            newDoc,
            accountSub
          );
          const nextMeta: AccountSyncMeta = {
            ...workingMeta,
            driveEnabled: true,
            dirty: false,
            pendingReason: null,
            lastSyncedRevision: newDoc.revision,
            lastSyncedAt: nowIso,
            cloudFileId: created.id,
            lastRemoteModifiedTime: created.modifiedTime || nowIso,
            migrationCompleted: true,
            lastAuthErrorCode: null,
          };
          saveProgressForNamespace(accountSub, workingProgress, this.storage);
          saveAccountSyncMeta(accountSub, nextMeta, this.storage);
          return {
            ok: true,
            status: 'synced',
            progress: workingProgress,
            meta: nextMeta,
            uploaded: true,
            downloaded: false,
          };
        }

        const localMetrics = summarizeProgressMetrics(workingProgress);
        const remoteAsProgress = cloudDocumentToUserProgress(
          remoteDoc,
          workingProgress.preferences
        );
        const remoteMetrics = summarizeProgressMetrics(remoteAsProgress);

        // Safety guard: NEVER overwrite non-empty cloud progress with an empty/uninitialized local state!
        if (
          !localMetrics.hasMeaningfulProgress &&
          remoteMetrics.hasMeaningfulProgress
        ) {
          const nextMeta: AccountSyncMeta = {
            ...workingMeta,
            driveEnabled: true,
            dirty: false,
            pendingReason: null,
            lastSyncedRevision: remoteDoc.revision,
            lastSyncedAt: nowIso,
            cloudFileId: file.id,
            lastRemoteModifiedTime: file.modifiedTime || nowIso,
            migrationCompleted: true,
            lastAuthErrorCode: null,
          };
          saveProgressForNamespace(accountSub, remoteAsProgress, this.storage);
          saveAccountSyncMeta(accountSub, nextMeta, this.storage);
          return {
            ok: true,
            status: 'synced',
            progress: remoteAsProgress,
            meta: nextMeta,
            uploaded: false,
            downloaded: true,
          };
        }

        const remoteChanged =
          remoteDoc.revision > workingMeta.lastSyncedRevision ||
          (Boolean(file.modifiedTime) &&
            file.modifiedTime !== workingMeta.lastRemoteModifiedTime) ||
          duplicateIdsToCleanup.length > 0;

        const needsUpload =
          workingMeta.dirty ||
          Boolean(options?.forceUpload) ||
          duplicateIdsToCleanup.length > 0;

        // Case 2: Neither local nor remote changed -> avoid redundant Drive write!
        if (!remoteChanged && !needsUpload) {
          const confirmedMeta: AccountSyncMeta = {
            ...workingMeta,
            cloudFileId: file.id,
            lastRemoteModifiedTime:
              file.modifiedTime || workingMeta.lastRemoteModifiedTime,
            lastSyncedAt: nowIso,
            dirty: false,
            lastAuthErrorCode: null,
          };
          saveAccountSyncMeta(accountSub, confirmedMeta, this.storage);
          return {
            ok: true,
            status: 'synced',
            progress: workingProgress,
            meta: confirmedMeta,
            uploaded: false,
            downloaded: false,
          };
        }

        // Case 3: Remote changed and local has NO pending edits -> cleanly pull remote
        if (remoteChanged && !needsUpload) {
          const nextMeta: AccountSyncMeta = {
            ...workingMeta,
            driveEnabled: true,
            dirty: false,
            pendingReason: null,
            lastSyncedRevision: remoteDoc.revision,
            lastSyncedAt: nowIso,
            cloudFileId: file.id,
            lastRemoteModifiedTime: file.modifiedTime || nowIso,
            migrationCompleted: true,
            lastAuthErrorCode: null,
          };
          saveProgressForNamespace(accountSub, remoteAsProgress, this.storage);
          saveAccountSyncMeta(accountSub, nextMeta, this.storage);
          return {
            ok: true,
            status: 'synced',
            progress: remoteAsProgress,
            meta: nextMeta,
            uploaded: false,
            downloaded: true,
          };
        }

        // Case 4: Upload required (either local-only edits or concurrent local+remote merge)
        let docToUpload: CloudProgressDocument;
        if (remoteChanged) {
          const localDoc = userProgressToCloudDocument(
            workingProgress,
            accountSub,
            Math.max(1, workingMeta.lastSyncedRevision),
            deviceId,
            nowIso
          );
          const mergeRes = mergeProgressDocuments(
            localDoc,
            remoteDoc,
            accountSub,
            deviceId,
            nowIso
          );
          docToUpload = mergeRes.merged;
          if (mergeRes.hadConflict) {
            hadConflict = true;
            saveLocalRecoverySnapshot(
              accountSub,
              workingProgress,
              'conflict_snapshot',
              'Bản sao lưu cục bộ khi phát hiện xung đột SRS đồng thời',
              this.storage
            );
          }
          workingProgress = cloudDocumentToUserProgress(
            docToUpload,
            workingProgress.preferences
          );
        } else {
          docToUpload = userProgressToCloudDocument(
            workingProgress,
            accountSub,
            Math.max(workingMeta.lastSyncedRevision, remoteDoc.revision) + 1,
            deviceId,
            nowIso
          );
          workingProgress = cloudDocumentToUserProgress(
            docToUpload,
            workingProgress.preferences
          );
        }

        // Stale-check immediately before PATCH to detect concurrent remote writes
        if (attempt < MAX_STALE_RETRY_ATTEMPTS && file.modifiedTime) {
          const latestFiles = await this.findProgressFiles(
            this.getTokenFn(accountSub) || accessToken,
            accountSub
          );
          const latestPrimary = latestFiles.find((f) => f.id === file.id);
          if (
            latestPrimary?.modifiedTime &&
            latestPrimary.modifiedTime !== file.modifiedTime
          ) {
            // Remote changed while we were preparing merge — retry cleanly
            workingMeta = {
              ...workingMeta,
              lastRemoteModifiedTime: file.modifiedTime,
            };
            continue;
          }
        }

        const updatedFile = await this.updateProgressFile(
          this.getTokenFn(accountSub) || accessToken,
          file.id,
          docToUpload,
          accountSub
        );

        // Clean up duplicate files ONLY after primary update succeeds
        for (const dupId of duplicateIdsToCleanup) {
          try {
            await this.deleteFileById(
              this.getTokenFn(accountSub) || accessToken,
              dupId,
              accountSub
            );
          } catch {
            // Non-fatal cleanup error; primary file already holds merged canonical state
          }
        }

        const nextMeta: AccountSyncMeta = {
          ...workingMeta,
          driveEnabled: true,
          dirty: false,
          pendingReason: null,
          lastSyncedRevision: docToUpload.revision,
          lastSyncedAt: nowIso,
          cloudFileId: updatedFile.id,
          lastRemoteModifiedTime: updatedFile.modifiedTime || nowIso,
          migrationCompleted: true,
          lastAuthErrorCode: null,
        };
        saveProgressForNamespace(accountSub, workingProgress, this.storage);
        saveAccountSyncMeta(accountSub, nextMeta, this.storage);

        return {
          ok: true,
          status: 'synced',
          progress: workingProgress,
          meta: nextMeta,
          hadConflict,
          uploaded: true,
          downloaded: remoteChanged,
        };
      }

      return {
        ok: false,
        status: 'error',
        meta: workingMeta,
        messageVi:
          'Dữ liệu đám mây đang được cập nhật liên tục từ thiết bị khác. Vui lòng thử đồng bộ lại.',
      };
    } catch (err) {
      if (err instanceof CloudSyncError) {
        if (err.code === 'OFFLINE') {
          return {
            ok: false,
            status: 'offline',
            meta: workingMeta,
            messageVi: err.messageVi,
          };
        }
        if (err.code === 'TOKEN_EXPIRED' || err.code === 'PERMISSION_DENIED') {
          const authErrMeta: AccountSyncMeta = {
            ...workingMeta,
            lastAuthErrorCode: err.code,
          };
          saveAccountSyncMeta(accountSub, authErrMeta, this.storage);
          return {
            ok: false,
            status: 'reauth_required',
            meta: authErrMeta,
            driveRevoked: Boolean(err.revoked || err.code === 'PERMISSION_DENIED'),
            messageVi: err.messageVi,
          };
        }
        return {
          ok: false,
          status: 'error',
          meta: workingMeta,
          messageVi: err.messageVi,
        };
      }

      return {
        ok: false,
        status: 'error',
        meta: workingMeta,
        messageVi: 'Đồng bộ thất bại do lỗi không xác định. Vui lòng thử lại.',
      };
    }
  }

  /**
   * Deletes all `chinese-beginner-progress.json` files from Google Drive appDataFolder
   * ONLY after explicit user confirmation in UI. Preserves local learning progress.
   */
  async deleteAllCloudProgress(accountSub: string): Promise<{
    deletedCount: number;
    meta: AccountSyncMeta;
  }> {
    const accessToken = await this.requireAccessToken(accountSub);
    const files = await this.findProgressFiles(accessToken, accountSub);

    let deletedCount = 0;
    for (const file of files) {
      await this.deleteFileById(
        this.getTokenFn(accountSub) || accessToken,
        file.id,
        accountSub
      );
      deletedCount += 1;
    }

    const prevMeta = loadAccountSyncMeta(accountSub, this.storage);
    const nextMeta: AccountSyncMeta = {
      ...prevMeta,
      cloudFileId: null,
      lastRemoteModifiedTime: null,
      lastSyncedRevision: 0,
      lastSyncedAt: null,
      dirty: false,
      driveEnabled: false,
      migrationCompleted: false,
      lastAuthErrorCode: null,
    };
    saveAccountSyncMeta(accountSub, nextMeta, this.storage);

    return { deletedCount, meta: nextMeta };
  }
}

export const cloudSyncService = new CloudSyncService();
