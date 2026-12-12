import fs from 'fs';
import path from 'path';
import {
  buildSessionSetCookieHeader,
  getServerOAuthConfig,
  parseCookieHeader,
  sealSessionCookie,
  SESSION_COOKIE_NAME,
  unsealSessionCookie,
  verifySameOriginPost,
} from '../api/_lib/googleOAuthSession';
import {
  evaluateGoogleAuthReadiness,
  GOOGLE_DRIVE_APPDATA_SCOPE,
  GOOGLE_INITIAL_IDENTITY_SCOPES,
} from '../src/config/googleAuthConfig';
import {
  clearActiveProfileSession,
  getAccountProgressKey,
  loadAccountSyncMeta,
  loadActiveProfileSession,
  loadLocalRecoverySnapshots,
  loadProgressForNamespace,
  saveAccountSyncMeta,
  saveActiveProfileSession,
  saveProgressForNamespace,
  StorageLike,
} from '../src/services/accountStorageService';
import { CloudSyncService } from '../src/services/cloudSyncService';
import {
  __resetAuthRuntimeStateForTest,
  __setInMemoryDriveTokenForTest,
  clearInMemoryDriveToken,
  getValidInMemoryDriveToken,
  refreshDriveTokenFromServer,
  restoreApplicationSession,
  signOutGoogleSession,
} from '../src/services/googleAuthService';
import {
  awardIdempotentActivityXp,
  createDefaultUserProgress,
  markLessonCompleted,
  recordItemReview,
} from '../src/services/storageService';
import {
  APP_RELEASE_VERSION,
  CLOUD_PROGRESS_FILENAME,
  CLOUD_SYNC_SCHEMA_VERSION,
  CLOUD_SYNC_STATUS_LABELS_VI,
  CloudProgressDocument,
} from '../src/types/authSync';
import {
  mergeProgressDocuments,
  userProgressToCloudDocument,
  validateCloudProgressDocument,
} from '../src/utils/progressSyncMerge';
import { calculateStreakDays } from '../src/utils/srsScheduler';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();

  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  keys(): string[] {
    return Array.from(this.map.keys());
  }

  dumpAllValues(): string {
    return Array.from(this.map.values()).join('\n');
  }
}

interface MockDriveFileRecord {
  id: string;
  name: string;
  content: string;
  modifiedTime: string;
  version: number;
}

class MockGoogleDriveServer {
  files = new Map<string, MockDriveFileRecord>();
  createCalls = 0;
  patchCalls = 0;
  deleteCalls = 0;
  listCalls = 0;
  force401 = false;
  force401Once = false;
  force403 = false;
  injectStaleBeforeNextPatch: ((server: MockGoogleDriveServer) => void) | null =
    null;
  private nextId = 1;
  private clockTick = 1;

  private nextIsoTime(): string {
    const sec = String(10 + this.clockTick).padStart(2, '0');
    this.clockTick += 1;
    return `2026-12-12T10:00:${sec}.000Z`;
  }

  seedFile(content: string, modifiedTime?: string): MockDriveFileRecord {
    const id = `file_${this.nextId++}`;
    const rec: MockDriveFileRecord = {
      id,
      name: CLOUD_PROGRESS_FILENAME,
      content,
      modifiedTime: modifiedTime || this.nextIsoTime(),
      version: 1,
    };
    this.files.set(id, rec);
    return rec;
  }

  private extractJsonFromMultipart(body: string): {
    metadata: Record<string, unknown>;
    content: string;
  } {
    const parts = body
      .split(/--cb_sync_[a-z0-9_]+(?:--)?/i)
      .map((p) => p.trim())
      .filter(Boolean);
    assert(parts.length >= 2, 'Multipart payload must contain metadata & media parts.');

    const extractPayload = (part: string): string => {
      const splitIdx = part.indexOf('\r\n\r\n');
      assert(splitIdx >= 0, 'Malformed multipart part headers.');
      return part.slice(splitIdx + 4).trim();
    };

    const metadata = JSON.parse(extractPayload(parts[0])) as Record<
      string,
      unknown
    >;
    const content = extractPayload(parts[1]);
    return { metadata, content };
  }

  createFetch(): typeof fetch {
    return (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method || 'GET').toUpperCase();
      const headers = new Headers(init?.headers);
      const authHeader = headers.get('Authorization') || '';

      if (this.force403) {
        return new Response(
          JSON.stringify({
            error: { code: 403, message: 'Insufficient Permission' },
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (this.force401Once) {
        this.force401Once = false;
        return new Response(
          JSON.stringify({ error: { code: 401, message: 'Expired token once' } }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (this.force401 || !authHeader?.startsWith('Bearer ')) {
        return new Response(
          JSON.stringify({ error: { code: 401, message: 'Invalid Credentials' } }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // 1. LIST files in appDataFolder
      if (
        method === 'GET' &&
        url.startsWith('https://www.googleapis.com/drive/v3/files?')
      ) {
        assert(
          url.includes('spaces=appDataFolder'),
          'Drive list query MUST be scoped to spaces=appDataFolder.'
        );
        this.listCalls += 1;

        if (this.injectStaleBeforeNextPatch && this.listCalls > 1) {
          const hook = this.injectStaleBeforeNextPatch;
          this.injectStaleBeforeNextPatch = null;
          hook(this);
        }

        const list = Array.from(this.files.values())
          .sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime))
          .map((f) => ({
            id: f.id,
            name: f.name,
            modifiedTime: f.modifiedTime,
            size: String(Buffer.byteLength(f.content, 'utf8')),
            version: String(f.version),
          }));

        return new Response(JSON.stringify({ files: list }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // 2. DOWNLOAD file media
      const downloadMatch = url.match(
        /^https:\/\/www\.googleapis\.com\/drive\/v3\/files\/([^?]+)\?alt=media$/
      );
      if (method === 'GET' && downloadMatch) {
        const id = decodeURIComponent(downloadMatch[1]);
        const rec = this.files.get(id);
        if (!rec) {
          return new Response('Not found', { status: 404 });
        }
        return new Response(rec.content, {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // 3. CREATE multipart file in appDataFolder
      if (
        method === 'POST' &&
        url.startsWith(
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart'
        )
      ) {
        this.createCalls += 1;
        const { metadata, content } = this.extractJsonFromMultipart(
          String(init?.body || '')
        );
        assert(
          metadata.name === CLOUD_PROGRESS_FILENAME,
          'Created Drive file name must be chinese-beginner-progress.json.'
        );
        assert(
          Array.isArray(metadata.parents) &&
            metadata.parents[0] === 'appDataFolder',
          'Created Drive file MUST specify parents: ["appDataFolder"].'
        );
        const created = this.seedFile(content);
        return new Response(
          JSON.stringify({
            id: created.id,
            name: created.name,
            modifiedTime: created.modifiedTime,
            version: String(created.version),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // 4. UPDATE multipart file in place
      const patchMatch = url.match(
        /^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\/([^?]+)\?uploadType=multipart/
      );
      if (method === 'PATCH' && patchMatch) {
        this.patchCalls += 1;
        const id = decodeURIComponent(patchMatch[1]);
        const existing = this.files.get(id);
        if (!existing) {
          return new Response('Not found', { status: 404 });
        }
        const { content } = this.extractJsonFromMultipart(
          String(init?.body || '')
        );
        existing.content = content;
        existing.modifiedTime = this.nextIsoTime();
        existing.version += 1;
        return new Response(
          JSON.stringify({
            id: existing.id,
            name: existing.name,
            modifiedTime: existing.modifiedTime,
            version: String(existing.version),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // 5. DELETE file
      const deleteMatch = url.match(
        /^https:\/\/www\.googleapis\.com\/drive\/v3\/files\/([^?]+)$/
      );
      if (method === 'DELETE' && deleteMatch) {
        this.deleteCalls += 1;
        const id = decodeURIComponent(deleteMatch[1]);
        this.files.delete(id);
        return new Response(null, { status: 204 });
      }

      throw new Error(`Unhandled mock Drive request: ${method} ${url}`);
    }) as typeof fetch;
  }
}

async function runTests(): Promise<void> {
  // 1. Exact 9 Vietnamese sync status labels (Section 8) & release version
  assert(
    APP_RELEASE_VERSION === 'v1.1.0-beta',
    'Release version must be v1.1.0-beta.'
  );
  const expectedLabels = {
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
  assert(
    Object.keys(CLOUD_SYNC_STATUS_LABELS_VI).length === 9,
    'Must define exactly the 9 required sync status labels.'
  );
  for (const [key, label] of Object.entries(expectedLabels)) {
    assert(
      CLOUD_SYNC_STATUS_LABELS_VI[
        key as keyof typeof CLOUD_SYNC_STATUS_LABELS_VI
      ] === label,
      `Mismatch for Vietnamese sync label "${key}".`
    );
  }

  // 2. Guest Mode fallback without VITE_GOOGLE_CLIENT_ID & separated scopes
  const unconfigured = evaluateGoogleAuthReadiness('');
  assert(
    unconfigured.loginEnabled === false &&
      unconfigured.driveSyncEnabled === false &&
      unconfigured.guestModeActive === true,
    'App must run in Guest Mode when VITE_GOOGLE_CLIENT_ID is empty.'
  );
  assert(
    GOOGLE_INITIAL_IDENTITY_SCOPES.join(' ') === 'openid email profile',
    'Step 1 identity scopes must strictly be openid email profile.'
  );
  assert(
    GOOGLE_DRIVE_APPDATA_SCOPE ===
      'https://www.googleapis.com/auth/drive.appdata',
    'Step 2 Drive scope must strictly be drive.appdata.'
  );

  // 2b. Server-side AES-256-GCM HttpOnly session cookie encryption, tamper detection & CSRF verification
  const testSecret = 'a_very_secure_test_cookie_secret_key_at_least_32_bytes_long';
  const sealed = sealSessionCookie(
    {
      v: 1,
      sub: 'sub-server-user-1',
      name: 'Lan Tran',
      email: 'lan@example.com',
      emailVerified: true,
      signedInAt: '2026-12-12T07:00:00.000Z',
      driveGranted: true,
      refreshToken: '1//0gFakeRefreshTokenSealedServerSide',
      updatedAt: '2026-12-12T07:00:00.000Z',
    },
    testSecret
  );
  assert(
    !sealed.includes('1//0gFakeRefreshToken') && !sealed.includes('lan@example.com'),
    'Sealed HttpOnly cookie must be encrypted ciphertext, never plaintext JSON.'
  );
  const unsealed = unsealSessionCookie(sealed, testSecret);
  assert(
    unsealed !== null &&
      unsealed.sub === 'sub-server-user-1' &&
      unsealed.driveGranted === true &&
      unsealed.refreshToken === '1//0gFakeRefreshTokenSealedServerSide',
    'Unsealing valid encrypted cookie with matching secret must succeed.'
  );
  // Tamper check
  const tampered = `${sealed.slice(0, -4)}AAAA`;
  assert(
    unsealSessionCookie(tampered, testSecret) === null,
    'Tampered HttpOnly session cookie must be rejected by AES-GCM auth tag.'
  );
  assert(
    unsealSessionCookie(sealed, 'different_secret_key_that_is_also_32_bytes_long') ===
      null,
    'Cookie decrypted with wrong secret must return null.'
  );
  const setCookieHeader = buildSessionSetCookieHeader(sealed, true);
  assert(
    setCookieHeader.includes(`${SESSION_COOKIE_NAME}=`) &&
      setCookieHeader.includes('HttpOnly') &&
      setCookieHeader.includes('Secure') &&
      setCookieHeader.includes('SameSite=Lax'),
    'Session cookie header must enforce HttpOnly, Secure, and SameSite=Lax.'
  );
  const parsedCookies = parseCookieHeader(`foo=bar; ${SESSION_COOKIE_NAME}=${sealed}`);
  assert(
    parsedCookies[SESSION_COOKIE_NAME] === sealed,
    'parseCookieHeader must extract sealed session cookie accurately.'
  );
  assert(
    getServerOAuthConfig().available === false,
    'Server OAuth config must safely report unavailable when env vars are unset.'
  );
  // CSRF check: requires X-Requested-With + matching Origin host
  const validPostReq = {
    headers: {
      host: 'chinese-beginner.vercel.app',
      origin: 'https://chinese-beginner.vercel.app',
      'x-requested-with': 'XMLHttpRequest',
    },
  } as unknown as Parameters<typeof verifySameOriginPost>[0];
  const evilPostReq = {
    headers: {
      host: 'chinese-beginner.vercel.app',
      origin: 'https://evil-site.example',
      'x-requested-with': 'XMLHttpRequest',
    },
  } as unknown as Parameters<typeof verifySameOriginPost>[0];
  assert(
    verifySameOriginPost(validPostReq) === true &&
      verifySameOriginPost(evilPostReq) === false,
    'CSRF origin verification must allow same-origin XMLHttpRequest and reject cross-origin POST.'
  );

  // 2c. Reload (F5) & Browser Restart Restoration Tests (BOTH server_session & client_gis_only modes!)
  __resetAuthRuntimeStateForTest('unknown');
  const reloadSessionStore = new MemoryStorage();
  // Mode A: server_session silently restores verified identity + fresh RAM Drive token across F5 / restart (even when sessionStorage is empty!)
  const serverRestore = await restoreApplicationSession({
    sessionStorageOverride: reloadSessionStore,
    fetchFn: (async () =>
      new Response(
        JSON.stringify({
          backendAvailable: true,
          mode: 'server_session',
          authenticated: true,
          account: {
            sub: 'sub-server-user-1',
            name: 'Lan Tran',
            email: 'lan@example.com',
            emailVerified: true,
            signedInAt: '2026-12-12T07:00:00.000Z',
          },
          driveAuthorized: true,
          driveRevoked: false,
          accessToken: 'ya29.fresh_server_restored_token',
          expiresIn: 3500,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch,
  });
  assert(
    serverRestore.backendMode === 'server_session' &&
      serverRestore.sessionTrust === 'verified_server' &&
      serverRestore.driveAuthorized === true &&
      serverRestore.account?.sub === 'sub-server-user-1' &&
      getValidInMemoryDriveToken('sub-server-user-1') ===
        'ya29.fresh_server_restored_token',
    'Server session restore must silently restore verified identity + RAM Drive token on F5/browser restart.'
  );
  assert(
    !reloadSessionStore.dumpAllValues().includes('ya29.'),
    'Restored Drive access token must stay strictly in JS RAM, never in sessionStorage.'
  );

  // Mode A (authoritative server says unauthenticated): stale sessionStorage profile MUST be cleared!
  const unauthRestore = await restoreApplicationSession({
    sessionStorageOverride: reloadSessionStore,
    fetchFn: (async () =>
      new Response(
        JSON.stringify({
          backendAvailable: true,
          mode: 'server_session',
          authenticated: false,
          account: null,
          driveAuthorized: false,
          driveRevoked: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch,
  });
  assert(
    unauthRestore.sessionTrust === 'none' &&
      unauthRestore.account === null &&
      loadActiveProfileSession(reloadSessionStore) === null &&
      getValidInMemoryDriveToken('sub-server-user-1') === null,
    'When authoritative server reports unauthenticated, stale cached profile and RAM tokens must be cleared.'
  );

  // Mode B: client_gis_only (when backend env vars are not configured) after F5 reload
  __resetAuthRuntimeStateForTest('unknown');
  const clientReloadSession = new MemoryStorage();
  saveActiveProfileSession(
    {
      sub: 'sub-client-only',
      name: 'Minh Client',
      email: 'minh@example.com',
      emailVerified: true,
      signedInAt: '2026-12-12T07:30:00.000Z',
    },
    clientReloadSession
  );
  const clientOnlyRestore = await restoreApplicationSession({
    sessionStorageOverride: clientReloadSession,
    fetchFn: (async () =>
      new Response(
        JSON.stringify({
          backendAvailable: false,
          mode: 'client_gis_only',
          authenticated: false,
          account: null,
          driveAuthorized: false,
          driveRevoked: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch,
  });
  assert(
    clientOnlyRestore.backendMode === 'client_gis_only' &&
      clientOnlyRestore.sessionTrust === 'cached_unverified' &&
      clientOnlyRestore.driveAuthorized === false &&
      clientOnlyRestore.account?.sub === 'sub-client-only',
    'Client-only GIS reload must mark cached profile strictly as cached_unverified with driveAuthorized=false (never fake persistence).'
  );

  // Server refresh helper test
  const refreshOk = await refreshDriveTokenFromServer(
    'sub-server-user-1',
    (async () =>
      new Response(
        JSON.stringify({
          authenticated: true,
          driveAuthorized: true,
          accountSub: 'sub-server-user-1',
          accessToken: 'ya29.silently_refreshed_token',
          expiresIn: 3500,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch
  );
  assert(
    refreshOk.accessToken === 'ya29.silently_refreshed_token' &&
      refreshOk.revoked === false,
    'refreshDriveTokenFromServer must mint fresh RAM access token cleanly.'
  );
  __resetAuthRuntimeStateForTest('client_gis_only');

  // 3. Account isolation: Guest vs Account A vs Account B + Logout
  const localStore = new MemoryStorage();
  const sessionStore = new MemoryStorage();

  let guestProg = createDefaultUserProgress();
  guestProg = markLessonCompleted(
    guestProg,
    'pinyin-01',
    ['hsk1-v001'],
    '2026-12-10'
  ).updated;
  saveProgressForNamespace(null, guestProg, localStore);

  let acctAProg = createDefaultUserProgress();
  acctAProg = markLessonCompleted(
    acctAProg,
    'hsk1-01',
    ['hsk1-v001', 'hsk1-v002'],
    '2026-12-11'
  ).updated;
  saveProgressForNamespace('sub-account-A', acctAProg, localStore);

  let acctBProg = createDefaultUserProgress();
  acctBProg = markLessonCompleted(
    acctBProg,
    'hsk1-02',
    ['hsk1-v003'],
    '2026-12-12'
  ).updated;
  saveProgressForNamespace('sub-account-B', acctBProg, localStore);

  assert(
    loadProgressForNamespace(null, localStore).completedLessonIds.includes(
      'pinyin-01'
    ) &&
      !loadProgressForNamespace(null, localStore).completedLessonIds.includes(
        'hsk1-01'
      ),
    'Guest progress must stay isolated from Google accounts.'
  );
  assert(
    loadProgressForNamespace('sub-account-A', localStore).completedLessonIds[0] ===
      'hsk1-01' &&
      loadProgressForNamespace(
        'sub-account-B',
        localStore
      ).completedLessonIds[0] === 'hsk1-02',
    'Account A and Account B must use separate namespaces.'
  );

  saveActiveProfileSession(
    {
      sub: 'sub-account-A',
      name: 'Minh Nguyen',
      email: 'minh@example.com',
      emailVerified: true,
      signedInAt: '2026-12-12T08:00:00.000Z',
    },
    sessionStore
  );
  __setInMemoryDriveTokenForTest({
    accessToken: 'ya29.fake_in_memory_token_only',
    expiresAtMs: Date.now() + 3600_000,
    accountSub: 'sub-account-A',
    grantedScopes: [GOOGLE_DRIVE_APPDATA_SCOPE],
  });
  assert(
    getValidInMemoryDriveToken('sub-account-A') === 'ya29.fake_in_memory_token_only' &&
      getValidInMemoryDriveToken('sub-account-B') === null,
    'In-memory Drive token must be scoped strictly to active account sub.'
  );
  assert(
    !sessionStore.dumpAllValues().includes('ya29.') &&
      !localStore.dumpAllValues().includes('ya29.'),
    'OAuth access token must NEVER be written to localStorage or sessionStorage.'
  );
  await signOutGoogleSession();
  clearActiveProfileSession(sessionStore);
  assert(
    getValidInMemoryDriveToken('sub-account-A') === null &&
      loadActiveProfileSession(sessionStore) === null,
    'Logout must clear in-memory Drive token and active session profile.'
  );

  // 4. Existing Guest progress migration -> empty Drive -> POST create once + local recovery backup
  const driveServer = new MockGoogleDriveServer();
  const device1Store = new MemoryStorage();
  let device1Guest = createDefaultUserProgress();
  device1Guest = markLessonCompleted(
    device1Guest,
    'pinyin-01',
    ['hsk1-v001'],
    '2026-12-10'
  ).updated;
  device1Guest = {
    ...device1Guest,
    favoriteVocabIds: ['hsk1-v001', 'hsk1-v002'],
    favoriteUpdatedAt: {
      'hsk1-v001': '2026-12-10T09:00:00.000Z',
      'hsk1-v002': '2026-12-10T09:05:00.000Z',
    },
  };
  saveProgressForNamespace(null, device1Guest, device1Store);

  let device1Online = true;
  let device1Token: string | null = 'ya29.device1_valid';
  let refreshHook: (
    sub: string
  ) => Promise<{ accessToken: string | null; revoked?: boolean }> = async () => ({
    accessToken: null,
    revoked: false,
  });

  const syncDev1 = new CloudSyncService({
    fetchFn: driveServer.createFetch(),
    storage: device1Store,
    isOnlineFn: () => device1Online,
    getTokenFn: () => device1Token,
    refreshTokenFn: (sub) => refreshHook(sub),
    onTokenInvalidated: () => {
      device1Token = null;
    },
    nowFn: () => '2026-12-12T10:00:00.000Z',
  });

  // Disabled sync must report exact `'disabled'` status (NOT 'disconnected')
  const disabledRes = await syncDev1.syncAccountProgress(
    'sub-user-1',
    device1Guest
  );
  assert(
    !disabledRes.ok && disabledRes.status === 'disabled',
    'Sync when driveEnabled=false must return status="disabled".'
  );

  const migPlan1 = await syncDev1.inspectMigrationPlan('sub-user-1');
  assert(
    migPlan1.scenario === 'upload_local_to_empty_cloud' &&
      migPlan1.sourceNamespace === 'guest',
    'First-time migration should detect Guest progress against empty Drive.'
  );
  const migRes1 = await syncDev1.executeMigrationDecision(
    'sub-user-1',
    migPlan1,
    'upload_local'
  );
  assert(
    migRes1.ok &&
      migRes1.status === 'synced' &&
      driveServer.createCalls === 1 &&
      driveServer.files.size === 1,
    'Initial migration upload must create exactly 1 file via multipart POST.'
  );
  assert(
    loadLocalRecoverySnapshots(null, device1Store).length === 1,
    'Pre-migration local recovery snapshot must be saved before modifying data.'
  );

  // Subsequent local edit on Device 1 -> PATCH update in place (must NOT create a 2nd file!)
  let dev1Prog = loadProgressForNamespace('sub-user-1', device1Store);
  dev1Prog = markLessonCompleted(
    dev1Prog,
    'pinyin-02',
    ['hsk1-v002'],
    '2026-12-11'
  ).updated;
  saveProgressForNamespace('sub-user-1', dev1Prog, device1Store);
  saveAccountSyncMeta(
    'sub-user-1',
    { ...loadAccountSyncMeta('sub-user-1', device1Store), dirty: true },
    device1Store
  );
  const patchRes = await syncDev1.syncAccountProgress('sub-user-1', dev1Prog);
  assert(
    patchRes.ok &&
      driveServer.createCalls === 1 &&
      driveServer.patchCalls === 1 &&
      driveServer.files.size === 1,
    'Subsequent sync must update existing file via PATCH without creating duplicate files.'
  );

  // Repeated reloads -> zero duplicate files & no redundant writes
  for (let i = 0; i < 3; i += 1) {
    const reloadSync = await syncDev1.syncAccountProgress('sub-user-1', dev1Prog);
    assert(
      reloadSync.ok &&
        reloadSync.status === 'synced' &&
        reloadSync.uploaded === false &&
        driveServer.files.size === 1 &&
        driveServer.createCalls === 1,
      'Repeated reloads must never create duplicate files or redundant writes.'
    );
  }

  // 5. New Device (Device 2) empty local -> NEVER overwrites existing cloud data (both migration & performSync guards!)
  const device2Store = new MemoryStorage();
  let device2Token: string | null = 'ya29.device2_valid';
  const syncDev2 = new CloudSyncService({
    fetchFn: driveServer.createFetch(),
    storage: device2Store,
    isOnlineFn: () => true,
    getTokenFn: () => device2Token,
    refreshTokenFn: async () => ({ accessToken: null, revoked: false }),
    onTokenInvalidated: () => {
      device2Token = null;
    },
    nowFn: () => '2026-12-12T10:05:00.000Z',
  });

  // Even if performSync is somehow invoked with an empty local default + dirty=true, it MUST pull cloud instead of overwriting!
  saveAccountSyncMeta(
    'sub-user-1',
    {
      ...loadAccountSyncMeta('sub-user-1', device2Store),
      driveEnabled: true,
      dirty: true,
      migrationCompleted: true,
    },
    device2Store
  );
  const guardRes = await syncDev2.syncAccountProgress(
    'sub-user-1',
    createDefaultUserProgress(),
    { forceUpload: true }
  );
  assert(
    Boolean(
      guardRes.ok &&
        guardRes.uploaded === false &&
        guardRes.downloaded === true &&
        guardRes.progress?.completedLessonIds.includes('pinyin-01') &&
        guardRes.progress?.completedLessonIds.includes('pinyin-02')
    ),
    'Empty/uninitialized local state must NEVER overwrite non-empty cloud progress even when dirty/forceUpload is set.'
  );

  // Also verify inspectMigrationPlan on fresh Device 3
  const device3Store = new MemoryStorage();
  const syncDev3 = new CloudSyncService({
    fetchFn: driveServer.createFetch(),
    storage: device3Store,
    isOnlineFn: () => true,
    getTokenFn: () => 'ya29.device3_valid',
    refreshTokenFn: async () => ({ accessToken: null, revoked: false }),
    nowFn: () => '2026-12-12T10:06:00.000Z',
  });
  const migPlan3 = await syncDev3.inspectMigrationPlan('sub-user-1');
  assert(
    migPlan3.scenario === 'restore_cloud_to_empty_local' &&
      migPlan3.cloudMetrics?.completedLessonsCount === 2,
    'Empty new device must detect restore_cloud_to_empty_local and never overwrite cloud.'
  );

  // 6. Two-device concurrent edits: lesson union, XP dedup, Streak, favorite tombstone, SRS conflict snapshot
  let dev1Concurrent = loadProgressForNamespace('sub-user-1', device1Store);
  dev1Concurrent = markLessonCompleted(
    dev1Concurrent,
    'hsk1-01',
    ['hsk1-v003'],
    '2026-12-12'
  ).updated;
  dev1Concurrent = recordItemReview(
    dev1Concurrent,
    'hsk1-v001',
    'vocab',
    'easy',
    '2026-12-12'
  ).updated;
  dev1Concurrent.reviewStates['hsk1-v001'].updatedAt = '2026-12-12T11:00:00.000Z';
  dev1Concurrent = {
    ...dev1Concurrent,
    favoriteVocabIds: dev1Concurrent.favoriteVocabIds.filter(
      (id) => id !== 'hsk1-v002'
    ),
    favoriteRemovedAt: {
      ...(dev1Concurrent.favoriteRemovedAt || {}),
      'hsk1-v002': '2026-12-12T11:00:00.000Z',
    },
  };
  saveProgressForNamespace('sub-user-1', dev1Concurrent, device1Store);
  saveAccountSyncMeta(
    'sub-user-1',
    { ...loadAccountSyncMeta('sub-user-1', device1Store), dirty: true },
    device1Store
  );
  const dev1Upload = await syncDev1.syncAccountProgress(
    'sub-user-1',
    dev1Concurrent
  );
  assert(dev1Upload.ok, 'Device 1 concurrent upload should succeed.');

  let dev2Concurrent = loadProgressForNamespace('sub-user-1', device2Store);
  dev2Concurrent = markLessonCompleted(
    dev2Concurrent,
    'hsk1-02',
    ['hsk1-v004'],
    '2026-12-12'
  ).updated;
  dev2Concurrent = awardIdempotentActivityXp(
    dev2Concurrent,
    'lesson_complete:pinyin-01',
    25,
    '2026-12-10'
  ).updated;
  dev2Concurrent = recordItemReview(
    dev2Concurrent,
    'hsk1-v001',
    'vocab',
    'again',
    '2026-12-12'
  ).updated;
  dev2Concurrent.reviewStates['hsk1-v001'].updatedAt = '2026-12-12T11:05:00.000Z';
  saveProgressForNamespace('sub-user-1', dev2Concurrent, device2Store);
  saveAccountSyncMeta(
    'sub-user-1',
    { ...loadAccountSyncMeta('sub-user-1', device2Store), dirty: true },
    device2Store
  );

  const dev2MergeSync = await syncDev2.syncAccountProgress(
    'sub-user-1',
    dev2Concurrent
  );
  assert(
    dev2MergeSync.ok &&
      dev2MergeSync.hadConflict === true &&
      dev2MergeSync.progress !== undefined,
    'Two-device concurrent sync should merge cleanly and flag concurrent SRS conflict.'
  );
  const mergedProg = dev2MergeSync.progress!;
  assert(
    ['pinyin-01', 'pinyin-02', 'hsk1-01', 'hsk1-02'].every((id) =>
      mergedProg.completedLessonIds.includes(id)
    ),
    'Lesson union must preserve all completed lessons from both devices.'
  );
  assert(
    mergedProg.favoriteVocabIds.includes('hsk1-v001') &&
      !mergedProg.favoriteVocabIds.includes('hsk1-v002'),
    'Intentional favorite removal tombstone from Device 1 must NOT be resurrected by Device 2.'
  );
  const expectedMinXp = 25 * 4 + 10;
  assert(
    mergedProg.totalXp === expectedMinXp,
    `XP must be deduplicated cleanly (expected ${expectedMinXp}, got ${mergedProg.totalXp}).`
  );
  assert(
    calculateStreakDays(mergedProg.xpByDate, '2026-12-12') === 3,
    'Streak must be accurately calculated as 3 consecutive study days.'
  );
  const dev2Snaps = loadLocalRecoverySnapshots('sub-user-1', device2Store);
  assert(
    dev2Snaps.some((s) => s.reason === 'conflict_snapshot'),
    'Concurrent same-revision SRS conflict must save a recoverable local conflict_snapshot.'
  );

  // 7. Duplicate files on Drive -> safely consolidated & obsolete duplicate cleaned up
  const dupDoc = userProgressToCloudDocument(
    markLessonCompleted(
      createDefaultUserProgress(),
      'hsk1-03',
      [],
      '2026-12-12'
    ).updated,
    'sub-user-1',
    1,
    'dev_dup',
    '2026-12-12T09:00:00.000Z'
  );
  driveServer.seedFile(JSON.stringify(dupDoc), '2026-12-12T09:00:00.000Z');
  assert(
    driveServer.files.size === 2,
    'Test setup should have 2 duplicate progress files on Drive.'
  );
  const dedupRes = await syncDev2.syncAccountProgress(
    'sub-user-1',
    loadProgressForNamespace('sub-user-1', device2Store)
  );
  assert(
    Boolean(
      dedupRes.ok &&
        driveServer.files.size === 1 &&
        dedupRes.progress?.completedLessonIds.includes('hsk1-03') &&
        dedupRes.progress?.completedLessonIds.includes('hsk1-02')
    ),
    'Duplicate files on Drive must be merged into canonical file and duplicate deleted.'
  );

  // 8. Stale remote modifiedTime check + retry-merge
  let dev1AfterStale = loadProgressForNamespace('sub-user-1', device1Store);
  dev1AfterStale = markLessonCompleted(
    dev1AfterStale,
    'hsk1-04',
    [],
    '2026-12-12'
  ).updated;
  saveProgressForNamespace('sub-user-1', dev1AfterStale, device1Store);
  saveAccountSyncMeta(
    'sub-user-1',
    { ...loadAccountSyncMeta('sub-user-1', device1Store), dirty: true },
    device1Store
  );
  driveServer.injectStaleBeforeNextPatch = (srv) => {
    const primary = Array.from(srv.files.values())[0];
    const parsed = JSON.parse(primary.content) as CloudProgressDocument;
    parsed.completedLessons = Array.from(
      new Set([...parsed.completedLessons, 'hsk1-05'])
    );
    parsed.revision += 1;
    primary.content = JSON.stringify(parsed);
    primary.modifiedTime = '2026-12-12T12:30:00.000Z';
  };
  const staleRes = await syncDev1.syncAccountProgress(
    'sub-user-1',
    dev1AfterStale
  );
  assert(
    Boolean(
      staleRes.ok &&
        staleRes.progress?.completedLessonIds.includes('hsk1-04') &&
        staleRes.progress?.completedLessonIds.includes('hsk1-05')
    ),
    'Stale remote write detection must re-download, merge hsk1-05 + hsk1-04, and retry cleanly.'
  );

  // 9. Offline learning -> local save + dirty flag -> online reconnect syncs cleanly
  device1Online = false;
  let dev1OfflineProg = loadProgressForNamespace('sub-user-1', device1Store);
  dev1OfflineProg = markLessonCompleted(
    dev1OfflineProg,
    'hsk1-06',
    [],
    '2026-12-12'
  ).updated;
  saveProgressForNamespace('sub-user-1', dev1OfflineProg, device1Store);
  saveAccountSyncMeta(
    'sub-user-1',
    { ...loadAccountSyncMeta('sub-user-1', device1Store), dirty: true },
    device1Store
  );
  const offlineRes = await syncDev1.syncAccountProgress(
    'sub-user-1',
    dev1OfflineProg
  );
  assert(
    !offlineRes.ok &&
      offlineRes.status === 'offline' &&
      loadAccountSyncMeta('sub-user-1', device1Store).dirty === true,
    'Offline sync must keep dirty flag and report offline status.'
  );

  device1Online = true;
  const reconnectRes = await syncDev1.syncAccountProgress(
    'sub-user-1',
    dev1OfflineProg
  );
  assert(
    Boolean(
      reconnectRes.ok &&
        reconnectRes.status === 'synced' &&
        loadAccountSyncMeta('sub-user-1', device1Store).dirty === false &&
        reconnectRes.progress?.completedLessonIds.includes('hsk1-06')
    ),
    'Online reconnect must upload pending offline edits and clear dirty flag.'
  );

  // 10a. Expired token (401) WITH server silent refresh -> recovers automatically in 1 retry with ZERO popup!
  let silentRefreshCount = 0;
  refreshHook = async () => {
    silentRefreshCount += 1;
    device1Token = 'ya29.auto_refreshed_server_token';
    return { accessToken: device1Token, revoked: false };
  };
  driveServer.force401Once = true;
  const silentRecoverRes = await syncDev1.syncAccountProgress(
    'sub-user-1',
    loadProgressForNamespace('sub-user-1', device1Store)
  );
  assert(
    silentRecoverRes.ok &&
      silentRecoverRes.status === 'synced' &&
      silentRefreshCount === 1,
    'Single 401 in server_session mode must silently refresh token once and complete sync.'
  );

  // 10b. Persistent 401 (no valid refresh) -> max 1 retry, clears token, reports reauth_required, zero infinite loops
  let failedRefreshCount = 0;
  refreshHook = async () => {
    failedRefreshCount += 1;
    return { accessToken: null, revoked: false };
  };
  driveServer.force401 = true;
  const expiredRes = await syncDev1.syncAccountProgress(
    'sub-user-1',
    loadProgressForNamespace('sub-user-1', device1Store),
    { forceUpload: true }
  );
  assert(
    !expiredRes.ok &&
      expiredRes.status === 'reauth_required' &&
      device1Token === null &&
      failedRefreshCount === 1,
    'Unrecoverable 401 must try refresh at most once, clear RAM token, and transition to reauth_required.'
  );
  driveServer.force401 = false;
  device1Token = 'ya29.reauthorized_valid';

  // 10c. Revoked Google Drive permission (403) -> immediately clears RAM token & reports reauth_required + driveRevoked=true
  driveServer.force403 = true;
  const revokedRes = await syncDev1.syncAccountProgress(
    'sub-user-1',
    loadProgressForNamespace('sub-user-1', device1Store)
  );
  assert(
    !revokedRes.ok &&
      revokedRes.status === 'reauth_required' &&
      revokedRes.driveRevoked === true &&
      device1Token === null &&
      loadAccountSyncMeta('sub-user-1', device1Store).driveEnabled === true,
    '403 revoked Drive permission must invalidate RAM token, keep driveEnabled=true, and report reauth_required + driveRevoked.'
  );
  driveServer.force403 = false;
  device1Token = 'ya29.reconnected_after_revoke';

  // 11. Invalid/corrupted cloud JSON & accountId mismatch -> rejected safely without crashing
  const invalidValidation = validateCloudProgressDocument(
    { schemaVersion: 999, accountId: '', completedLessons: 'bad' },
    'sub-user-1'
  );
  assert(!invalidValidation.valid, 'Invalid schema JSON must be rejected.');

  const mismatchDoc = userProgressToCloudDocument(
    createDefaultUserProgress(),
    'sub-DIFFERENT-user',
    1,
    'dev_x',
    '2026-12-12T10:00:00.000Z'
  );
  const mismatchValidation = validateCloudProgressDocument(
    mismatchDoc,
    'sub-user-1'
  );
  assert(
    !mismatchValidation.valid,
    'Cloud JSON belonging to a different accountId must be rejected.'
  );

  // Verify device-local TTS settings are stripped from CloudProgressDocument
  const withLocalTts = createDefaultUserProgress();
  withLocalTts.preferences.preferredVoiceURI = 'com.android.local.voice';
  withLocalTts.preferences.serverTtsEndpoint = 'https://local.example/tts';
  const strippedDoc = userProgressToCloudDocument(
    withLocalTts,
    'sub-user-1',
    1,
    'dev_tts',
    '2026-12-12T10:00:00.000Z'
  );
  assert(
    strippedDoc.schemaVersion === CLOUD_SYNC_SCHEMA_VERSION &&
      !JSON.stringify(strippedDoc).includes('com.android.local.voice') &&
      !JSON.stringify(strippedDoc).includes('https://local.example/tts'),
    'Device-local TTS URIs and endpoints must NOT be uploaded to Google Drive.'
  );

  const directMerge = mergeProgressDocuments(
    strippedDoc,
    strippedDoc,
    'sub-user-1',
    'dev_tts',
    '2026-12-12T10:10:00.000Z'
  );
  assert(
    directMerge.hadConflict === false && directMerge.merged.revision === 2,
    'Merging identical docs should succeed cleanly with incremented revision.'
  );

  // 12. Explicit cloud deletion -> deletes remote file(s), preserves local progress
  const localBeforeDelete = loadProgressForNamespace(
    'sub-user-1',
    device1Store
  );
  const delRes = await syncDev1.deleteAllCloudProgress('sub-user-1');
  const localAfterDelete = loadProgressForNamespace('sub-user-1', device1Store);
  assert(
    delRes.deletedCount === 1 &&
      driveServer.files.size === 0 &&
      delRes.meta.driveEnabled === false &&
      localAfterDelete.completedLessonIds.length ===
        localBeforeDelete.completedLessonIds.length &&
      device1Store.getItem(getAccountProgressKey('sub-user-1')) !== null,
    'Deleting cloud data must delete Drive file and preserve local progress.'
  );

  // 13. Static UI copy, reconnect UX, & security hygiene verification
  const rootDir = process.cwd();
  const modalSource = fs.readFileSync(
    path.join(rootDir, 'src/components/AuthAccountModal.tsx'),
    'utf8'
  );
  const requiredPhrases = [
    'Chào mừng bạn đến với Chinese Beginner',
    'Đăng nhập với Google',
    'Tiếp tục với tư cách khách',
    'Đồng bộ tiến độ học tập trên nhiều thiết bị',
    'Miễn phí và không bắt buộc đăng nhập',
    'Chinese Beginner cần quyền lưu dữ liệu riêng của ứng dụng trên Google Drive để sao lưu và đồng bộ tiến độ học tập của bạn giữa các thiết bị. Ứng dụng không truy cập ảnh, tài liệu hoặc các tệp cá nhân khác của bạn.',
    'Cho phép đồng bộ',
    'Để sau',
  ];
  for (const phrase of requiredPhrases) {
    assert(
      modalSource.includes(phrase),
      `AuthAccountModal.tsx must contain exact required Vietnamese copy: "${phrase}"`
    );
  }

  const sidebarSource = fs.readFileSync(
    path.join(rootDir, 'src/components/AccountSidebarCard.tsx'),
    'utf8'
  );
  const settingsSource = fs.readFileSync(
    path.join(rootDir, 'src/components/SettingsView.tsx'),
    'utf8'
  );
  assert(
    sidebarSource.includes('Kết nối lại Google Drive') &&
      settingsSource.includes('Kết nối lại Google Drive'),
    'Both AccountSidebarCard and SettingsView must display "Kết nối lại Google Drive" for reauth_required.'
  );

  // Security check: ZERO client secrets in src/
  const srcFiles = [
    'src/services/googleAuthService.ts',
    'src/services/cloudSyncService.ts',
    'src/config/googleAuthConfig.ts',
    'src/App.tsx',
  ];
  for (const rel of srcFiles) {
    const content = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    assert(
      !content.includes('VITE_GOOGLE_CLIENT_SECRET') &&
        !content.includes('GOOGLE_CLIENT_SECRET'),
      `Frontend file ${rel} must NEVER reference GOOGLE_CLIENT_SECRET.`
    );
  }

  // Verify Phase 03 docs & Vercel API handlers exist
  for (const reqFile of [
    'docs/PHASE03_IMPLEMENTATION.md',
    'docs/GOOGLE_AUTH_SETUP.md',
    'docs/CLOUD_SYNC_ARCHITECTURE.md',
    'docs/PHASE03_TEST_CHECKLIST.md',
    'api/_lib/googleOAuthSession.ts',
    'api/auth/session.ts',
    'api/auth/exchange.ts',
    'api/auth/refresh.ts',
    'api/auth/logout.ts',
  ]) {
    assert(
      fs.existsSync(path.join(rootDir, reqFile)),
      `Required file missing: ${reqFile}`
    );
  }

  // Clean up test token
  clearInMemoryDriveToken();
  __resetAuthRuntimeStateForTest('unknown');

  console.log('✅ Phase 03 & Google Drive Sync Persistence Hotfix Verification PASSED');
  console.log({
    releaseVersion: APP_RELEASE_VERSION,
    schemaVersion: CLOUD_SYNC_SCHEMA_VERSION,
    driveCreateCalls: driveServer.createCalls,
    drivePatchCalls: driveServer.patchCalls,
    driveDeleteCalls: driveServer.deleteCalls,
    verifiedScenarios: 17,
  });
}

runTests().catch((err) => {
  console.error('❌ Phase 03 verification failed:', err);
  process.exit(1);
});
