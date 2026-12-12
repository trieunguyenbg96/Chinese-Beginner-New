import {
  evaluateGoogleAuthReadiness,
  GOOGLE_DRIVE_APPDATA_SCOPE,
  GOOGLE_INITIAL_IDENTITY_SCOPES,
} from '../config/googleAuthConfig';
import {
  AuthBackendMode,
  AuthSessionTrust,
  GoogleAccountProfile,
  SessionRestoreResult,
} from '../types/authSync';
import {
  clearActiveProfileSession,
  loadActiveProfileSession,
  saveActiveProfileSession,
  StorageLike,
} from './accountStorageService';

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const OIDC_USERINFO_ENDPOINT = 'https://openidconnect.googleapis.com/v1/userinfo';
const TOKEN_EXPIRY_SAFETY_BUFFER_MS = 30_000;

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

interface GisCodeResponse {
  code?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

interface GisClientError {
  type?: 'popup_closed' | 'popup_failed_to_open' | 'unknown' | string;
  message?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: {
    prompt?: string;
    hint?: string;
    scope?: string;
  }) => void;
}

interface GisCodeClient {
  requestCode: () => void;
}

interface GisOAuth2Namespace {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    hint?: string;
    include_granted_scopes?: boolean;
    callback: (response: GisTokenResponse) => void;
    error_callback?: (error: GisClientError) => void;
  }) => GisTokenClient;
  initCodeClient?: (config: {
    client_id: string;
    scope: string;
    ux_mode?: 'popup' | 'redirect';
    hint?: string;
    select_account?: boolean;
    include_granted_scopes?: boolean;
    callback: (response: GisCodeResponse) => void;
    error_callback?: (error: GisClientError) => void;
  }) => GisCodeClient;
  revoke?: (token: string, done?: () => void) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GisOAuth2Namespace;
      };
    };
  }
}

export type GoogleAuthErrorCode =
  | 'NOT_CONFIGURED'
  | 'GIS_LOAD_FAILED'
  | 'POPUP_BLOCKED'
  | 'POPUP_CLOSED'
  | 'ACCESS_DENIED'
  | 'ORIGIN_OR_CONFIG_ERROR'
  | 'USERINFO_FAILED'
  | 'ACCOUNT_MISMATCH'
  | 'SERVER_EXCHANGE_FAILED'
  | 'OFFLINE'
  | 'UNKNOWN';

export class GoogleAuthError extends Error {
  readonly code: GoogleAuthErrorCode;
  readonly messageVi: string;

  constructor(code: GoogleAuthErrorCode, messageVi: string, detail?: string) {
    super(detail || messageVi);
    this.name = 'GoogleAuthError';
    this.code = code;
    this.messageVi = messageVi;
  }
}

export interface InMemoryDriveToken {
  accessToken: string;
  expiresAtMs: number;
  accountSub: string;
  grantedScopes: string[];
}

export interface SignInResult {
  profile: GoogleAccountProfile;
  sessionTrust: AuthSessionTrust;
  backendMode: AuthBackendMode;
  driveAuthorized: boolean;
}

export interface DriveAuthResult {
  accessToken: string;
  expiresAtMs: number;
  backendMode: AuthBackendMode;
  sessionTrust: AuthSessionTrust;
  hasPersistentRefresh: boolean;
}

interface ServerSessionApiResponse {
  backendAvailable?: boolean;
  mode?: 'server_session' | 'client_gis_only';
  authenticated?: boolean;
  account?: GoogleAccountProfile | null;
  driveAuthorized?: boolean;
  driveRevoked?: boolean;
  transientError?: boolean;
  accessToken?: string;
  expiresIn?: number;
  hasPersistentRefresh?: boolean;
  accountSub?: string;
  error?: string;
  messageVi?: string;
}

/**
 * STRICTLY IN-MEMORY OAuth access token storage.
 * Never persisted to localStorage, sessionStorage, cookies, or logs.
 */
let inMemoryDriveToken: InMemoryDriveToken | null = null;
let gisScriptLoadPromise: Promise<void> | null = null;
let detectedBackendMode: AuthBackendMode = 'unknown';
let inFlightRestorePromise: Promise<SessionRestoreResult> | null = null;

function mapGisError(
  err: GisClientError | GisTokenResponse | GisCodeResponse
): GoogleAuthError {
  if ('type' in err && err.type) {
    if (err.type === 'popup_failed_to_open') {
      return new GoogleAuthError(
        'POPUP_BLOCKED',
        'Trình duyệt đã chặn cửa sổ đăng nhập Google (Popup Blocker). Vui lòng cho phép cửa sổ bật lên cho trang này rồi thử lại.'
      );
    }
    if (err.type === 'popup_closed') {
      return new GoogleAuthError(
        'POPUP_CLOSED',
        'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.'
      );
    }
  }

  if ('error' in err && err.error) {
    const code = String(err.error).toLowerCase();
    if (code === 'access_denied') {
      return new GoogleAuthError(
        'ACCESS_DENIED',
        'Bạn đã từ chối cấp quyền cho ứng dụng. Bạn vẫn có thể tiếp tục học bình thường trên thiết bị này.'
      );
    }
    if (
      code.includes('origin') ||
      code.includes('invalid_client') ||
      code.includes('unauthorized')
    ) {
      return new GoogleAuthError(
        'ORIGIN_OR_CONFIG_ERROR',
        'Cấu hình Google OAuth chưa khớp với địa chỉ trang web hiện tại (Authorized JavaScript origins hoặc Client ID). Vui lòng kiểm tra Google Cloud Console.'
      );
    }
  }

  return new GoogleAuthError(
    'UNKNOWN',
    'Không thể hoàn tất xác thực Google lúc này. Vui lòng kiểm tra kết nối mạng và thử lại.'
  );
}

function storeDriveTokenInRam(
  accountSub: string,
  accessToken: string,
  expiresInSec: number,
  grantedScopes: string[] = [GOOGLE_DRIVE_APPDATA_SCOPE]
): number {
  const safeExpiresIn =
    typeof expiresInSec === 'number' && expiresInSec > 60 ? expiresInSec : 3500;
  const expiresAtMs = Date.now() + safeExpiresIn * 1000;
  inMemoryDriveToken = {
    accessToken,
    expiresAtMs,
    accountSub,
    grantedScopes,
  };
  return expiresAtMs;
}

export function getDetectedBackendMode(): AuthBackendMode {
  return detectedBackendMode;
}

/**
 * Single-flight, React StrictMode-safe startup restoration sequence (Steps 1-5):
 * 1. Probes GET /api/auth/session (HttpOnly encrypted server session when configured on Vercel).
 * 2. If server_session is available:
 *    - Validates authenticated Google account server-side.
 *    - If previously granted Drive scope + valid sealed refresh token, silently mints a short-lived
 *      Drive access token into RAM with ZERO OAuth popups on reload/restart.
 *    - If server reports unauthenticated, clears any stale sessionStorage profile (never fakes auth).
 * 3. If backend is not configured (client_gis_only):
 *    - Never simulates server persistence.
 *    - Marks any cached tab profile honestly as `cached_unverified` with `driveAuthorized: false`
 *      so UI transitions to `Cần kết nối lại Google Drive` instead of faking synced state or
 *      resetting `driveEnabled` back to `"Bật đồng bộ"`.
 */
export function restoreApplicationSession(options?: {
  fetchFn?: typeof fetch;
  sessionStorageOverride?: StorageLike;
  isOnlineFn?: () => boolean;
  force?: boolean;
}): Promise<SessionRestoreResult> {
  if (!options?.force && !options?.fetchFn && inFlightRestorePromise) {
    return inFlightRestorePromise;
  }

  const run = async (): Promise<SessionRestoreResult> => {
    const fetchImpl = options?.fetchFn ?? (typeof fetch === 'function' ? fetch : null);
    const isOnline = options?.isOnlineFn
      ? options.isOnlineFn()
      : typeof navigator !== 'undefined'
      ? navigator.onLine !== false
      : true;

    const cachedProfile = loadActiveProfileSession(options?.sessionStorageOverride);

    if (!isOnline || !fetchImpl) {
      return {
        backendMode: detectedBackendMode,
        sessionTrust: cachedProfile ? 'cached_unverified' : 'none',
        account: cachedProfile,
        driveAuthorized: cachedProfile
          ? hasInMemoryDriveToken(cachedProfile.sub)
          : false,
        driveRevoked: false,
        transientError: !isOnline,
      };
    }

    try {
      const resp = await fetchImpl('/api/auth/session', {
        method: 'GET',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      const contentType = resp.headers?.get?.('content-type') || '';
      if (!resp.ok || !contentType.includes('application/json')) {
        // Static Vite dev server or deployment without /api/auth/* serverless functions
        detectedBackendMode = 'client_gis_only';
        return {
          backendMode: 'client_gis_only',
          sessionTrust: cachedProfile ? 'cached_unverified' : 'none',
          account: cachedProfile,
          driveAuthorized: cachedProfile
            ? hasInMemoryDriveToken(cachedProfile.sub)
            : false,
          driveRevoked: false,
          transientError: false,
        };
      }

      const data = (await resp.json()) as ServerSessionApiResponse;

      if (!data.backendAvailable) {
        detectedBackendMode = 'client_gis_only';
        return {
          backendMode: 'client_gis_only',
          sessionTrust: cachedProfile ? 'cached_unverified' : 'none',
          account: cachedProfile,
          driveAuthorized: cachedProfile
            ? hasInMemoryDriveToken(cachedProfile.sub)
            : false,
          driveRevoked: false,
          transientError: false,
        };
      }

      detectedBackendMode = 'server_session';

      if (!data.authenticated || !data.account || !data.account.sub) {
        // Authoritative backend says unauthenticated: never trust stale local profile!
        inMemoryDriveToken = null;
        clearActiveProfileSession(options?.sessionStorageOverride);
        return {
          backendMode: 'server_session',
          sessionTrust: 'none',
          account: null,
          driveAuthorized: false,
          driveRevoked: false,
          transientError: false,
        };
      }

      // Verified Google session restored from HttpOnly cookie
      saveActiveProfileSession(data.account, options?.sessionStorageOverride);

      if (data.driveAuthorized && typeof data.accessToken === 'string' && data.accessToken) {
        storeDriveTokenInRam(
          data.account.sub,
          data.accessToken,
          typeof data.expiresIn === 'number' ? data.expiresIn : 3500
        );
        return {
          backendMode: 'server_session',
          sessionTrust: 'verified_server',
          account: data.account,
          driveAuthorized: true,
          driveRevoked: false,
          transientError: false,
        };
      }

      inMemoryDriveToken = null;
      return {
        backendMode: 'server_session',
        sessionTrust: 'verified_server',
        account: data.account,
        driveAuthorized: false,
        driveRevoked: Boolean(data.driveRevoked),
        transientError: Boolean(data.transientError),
      };
    } catch {
      // Network error while probing session: keep cached display profile marked strictly unverified
      return {
        backendMode: detectedBackendMode,
        sessionTrust: cachedProfile ? 'cached_unverified' : 'none',
        account: cachedProfile,
        driveAuthorized: cachedProfile
          ? hasInMemoryDriveToken(cachedProfile.sub)
          : false,
        driveRevoked: false,
        transientError: true,
      };
    }
  };

  if (options?.fetchFn) {
    return run();
  }

  inFlightRestorePromise = run().finally(() => {
    inFlightRestorePromise = null;
  });
  return inFlightRestorePromise;
}

/**
 * Silently refreshes a short-lived Drive access token from the server-side HttpOnly session.
 * Never opens popups and never fakes refresh in `client_gis_only` mode.
 */
export async function refreshDriveTokenFromServer(
  accountSub: string,
  fetchOverride?: typeof fetch
): Promise<{ accessToken: string | null; revoked: boolean }> {
  if (!fetchOverride && detectedBackendMode !== 'server_session') {
    return { accessToken: null, revoked: false };
  }

  const fetchImpl = fetchOverride ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchImpl) {
    return { accessToken: null, revoked: false };
  }

  try {
    const resp = await fetchImpl('/api/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: '{}',
    });

    const contentType = resp.headers?.get?.('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { accessToken: null, revoked: false };
    }

    const data = (await resp.json()) as ServerSessionApiResponse;

    if (
      resp.ok &&
      data.driveAuthorized &&
      typeof data.accessToken === 'string' &&
      data.accessToken &&
      (!data.accountSub || data.accountSub === accountSub)
    ) {
      storeDriveTokenInRam(
        accountSub,
        data.accessToken,
        typeof data.expiresIn === 'number' ? data.expiresIn : 3500
      );
      return { accessToken: data.accessToken, revoked: false };
    }

    if (resp.status === 401) {
      inMemoryDriveToken = null;
      return { accessToken: null, revoked: Boolean(data.driveRevoked) };
    }

    return { accessToken: null, revoked: false };
  } catch {
    return { accessToken: null, revoked: false };
  }
}

/**
 * Lazily loads Google Identity Services script only when needed and configured.
 */
export function loadGoogleIdentityServicesScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(
      new GoogleAuthError(
        'GIS_LOAD_FAILED',
        'Google Identity Services chỉ khả dụng trên trình duyệt.'
      )
    );
  }

  if (window.google?.accounts?.oauth2?.initTokenClient) {
    return Promise.resolve();
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return Promise.reject(
      new GoogleAuthError(
        'OFFLINE',
        'Thiết bị đang ngoại tuyến. Vui lòng kết nối mạng để đăng nhập Google.'
      )
    );
  }

  if (gisScriptLoadPromise) {
    return gisScriptLoadPromise;
  }

  gisScriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    if (existing) {
      if (window.google?.accounts?.oauth2?.initTokenClient) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisScriptLoadPromise = null;
          reject(
            new GoogleAuthError(
              'GIS_LOAD_FAILED',
              'Không thể tải thư viện Google Identity Services. Kiểm tra kết nối mạng hoặc trình chặn quảng cáo.'
            )
          );
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.oauth2?.initTokenClient) {
        resolve();
      } else {
        gisScriptLoadPromise = null;
        reject(
          new GoogleAuthError(
            'GIS_LOAD_FAILED',
            'Thư viện Google Identity Services tải xong nhưng không khởi tạo được mô-đun OAuth2.'
          )
        );
      }
    };
    script.onerror = () => {
      gisScriptLoadPromise = null;
      reject(
        new GoogleAuthError(
          'GIS_LOAD_FAILED',
          'Không thể kết nối đến Google Identity Services. Vui lòng kiểm tra mạng hoặc trình chặn theo dõi.'
        )
      );
    };
    document.head.appendChild(script);
  });

  return gisScriptLoadPromise;
}

async function requestGisAuthorizationCode(
  oauth2: GisOAuth2Namespace,
  clientId: string,
  params: {
    scope: string;
    hint?: string;
    selectAccount?: boolean;
    includeGrantedScopes?: boolean;
  }
): Promise<string> {
  if (!oauth2.initCodeClient) {
    throw new GoogleAuthError(
      'GIS_LOAD_FAILED',
      'Thư viện Google Identity Services không hỗ trợ Authorization Code client.'
    );
  }

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    const client = oauth2.initCodeClient!({
      client_id: clientId,
      scope: params.scope,
      ux_mode: 'popup',
      hint: params.hint,
      select_account: params.selectAccount,
      include_granted_scopes: params.includeGrantedScopes,
      callback: (response) => {
        if (settled) return;
        settled = true;
        if (response.error || !response.code) {
          reject(mapGisError(response));
          return;
        }
        resolve(response.code);
      },
      error_callback: (err) => {
        if (settled) return;
        settled = true;
        reject(mapGisError(err));
      },
    });

    try {
      client.requestCode();
    } catch {
      if (!settled) {
        settled = true;
        reject(
          new GoogleAuthError(
            'ORIGIN_OR_CONFIG_ERROR',
            'Không thể mở cửa sổ xác thực Google. Vui lòng kiểm tra cấu hình Authorized JavaScript origins.'
          )
        );
      }
    }
  });
}

async function exchangeAuthCodeWithServer(
  code: string,
  intent: 'identity' | 'drive'
): Promise<ServerSessionApiResponse> {
  let resp: Response;
  try {
    resp = await fetch('/api/auth/exchange', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ code, intent }),
    });
  } catch {
    throw new GoogleAuthError(
      'OFFLINE',
      'Không thể kết nối tới máy chủ xác thực. Vui lòng kiểm tra kết nối mạng.'
    );
  }

  const data = (await resp.json().catch(() => ({}))) as ServerSessionApiResponse;

  if (!resp.ok) {
    if (resp.status === 403 && data.error === 'drive_scope_not_granted') {
      throw new GoogleAuthError(
        'ACCESS_DENIED',
        data.messageVi ||
          'Quyền lưu dữ liệu ứng dụng trên Google Drive chưa được cấp. Bạn vẫn có thể tiếp tục học bình thường.'
      );
    }
    throw new GoogleAuthError(
      'SERVER_EXCHANGE_FAILED',
      data.messageVi ||
        'Không thể hoàn tất phiên đăng nhập bảo mật với máy chủ. Vui lòng thử lại.'
    );
  }

  return data;
}

/**
 * Step 1 (Authentication ONLY — separated from Google Drive):
 * Signs in with Google requesting ONLY `openid email profile` scopes.
 * - In `server_session` mode: uses GIS Authorization Code -> `/api/auth/exchange` -> HttpOnly session.
 * - In `client_gis_only` mode: uses GIS Token Client + OIDC UserInfo verification.
 */
export async function signInWithGoogleIdentity(): Promise<SignInResult> {
  const readiness = evaluateGoogleAuthReadiness();
  if (!readiness.loginEnabled || !readiness.clientId) {
    throw new GoogleAuthError(
      'NOT_CONFIGURED',
      'Đăng nhập Google chưa được kích hoạt trên bản triển khai này (thiếu VITE_GOOGLE_CLIENT_ID hợp lệ).'
    );
  }

  if (detectedBackendMode === 'unknown') {
    await restoreApplicationSession();
  }

  await loadGoogleIdentityServicesScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new GoogleAuthError(
      'GIS_LOAD_FAILED',
      'Không tìm thấy Google Identity Services OAuth2 client trên trình duyệt.'
    );
  }

  // Server-backed HttpOnly session flow (persists across F5 & browser restart)
  if (detectedBackendMode === 'server_session' && oauth2.initCodeClient) {
    const code = await requestGisAuthorizationCode(oauth2, readiness.clientId, {
      scope: GOOGLE_INITIAL_IDENTITY_SCOPES.join(' '),
      selectAccount: true,
      includeGrantedScopes: true,
    });

    const exchanged = await exchangeAuthCodeWithServer(code, 'identity');
    if (!exchanged.account || !exchanged.account.sub) {
      throw new GoogleAuthError(
        'USERINFO_FAILED',
        'Máy chủ không trả về thông tin hồ sơ Google hợp lệ.'
      );
    }

    saveActiveProfileSession(exchanged.account);

    let driveAuthorized = false;
    if (
      exchanged.driveAuthorized &&
      typeof exchanged.accessToken === 'string' &&
      exchanged.accessToken
    ) {
      storeDriveTokenInRam(
        exchanged.account.sub,
        exchanged.accessToken,
        typeof exchanged.expiresIn === 'number' ? exchanged.expiresIn : 3500
      );
      driveAuthorized = true;
    }

    return {
      profile: exchanged.account,
      sessionTrust: 'verified_server',
      backendMode: 'server_session',
      driveAuthorized,
    };
  }

  // Frontend-only GIS flow (honest fallback when server env vars are not configured)
  const identityToken = await new Promise<string>((resolve, reject) => {
    let settled = false;
    const client = oauth2.initTokenClient({
      client_id: readiness.clientId!,
      scope: GOOGLE_INITIAL_IDENTITY_SCOPES.join(' '),
      include_granted_scopes: false,
      callback: (response) => {
        if (settled) return;
        settled = true;
        if (response.error || !response.access_token) {
          reject(mapGisError(response));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (err) => {
        if (settled) return;
        settled = true;
        reject(mapGisError(err));
      },
    });

    try {
      client.requestAccessToken({ prompt: 'select_account' });
    } catch {
      if (!settled) {
        settled = true;
        reject(
          new GoogleAuthError(
            'ORIGIN_OR_CONFIG_ERROR',
            'Không thể mở hộp thoại đăng nhập Google. Vui lòng kiểm tra cấu hình Authorized JavaScript origins.'
          )
        );
      }
    }
  });

  // Fetch authoritative Google identity profile (sub, name, email, picture)
  let userInfoResp: Response;
  try {
    userInfoResp = await fetch(OIDC_USERINFO_ENDPOINT, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${identityToken}`,
      },
    });
  } catch {
    throw new GoogleAuthError(
      'OFFLINE',
      'Không thể xác minh thông tin tài khoản Google do lỗi kết nối mạng.'
    );
  }

  if (!userInfoResp.ok) {
    throw new GoogleAuthError(
      'USERINFO_FAILED',
      'Không thể đọc thông tin hồ sơ từ Google. Vui lòng thử đăng nhập lại.'
    );
  }

  const raw = (await userInfoResp.json()) as {
    sub?: unknown;
    name?: unknown;
    email?: unknown;
    picture?: unknown;
    email_verified?: unknown;
  };

  if (
    typeof raw.sub !== 'string' ||
    !raw.sub.trim() ||
    typeof raw.email !== 'string' ||
    !raw.email.trim()
  ) {
    throw new GoogleAuthError(
      'USERINFO_FAILED',
      'Google không trả về đủ mã định danh tài khoản (sub) và email.'
    );
  }

  const profile: GoogleAccountProfile = {
    sub: raw.sub.trim(),
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim()
        : raw.email.trim(),
    email: raw.email.trim(),
    picture:
      typeof raw.picture === 'string' && raw.picture.startsWith('https://')
        ? raw.picture
        : undefined,
    emailVerified: Boolean(raw.email_verified),
    signedInAt: new Date().toISOString(),
  };

  // Persist ONLY non-sensitive display profile in tab sessionStorage (zero tokens!)
  saveActiveProfileSession(profile);
  return {
    profile,
    sessionTrust: 'verified_client',
    backendMode: 'client_gis_only',
    driveAuthorized: false,
  };
}

/**
 * Step 2 (Incremental Google Drive Authorization ONLY):
 * Requests `https://www.googleapis.com/auth/drive.appdata` on explicit user action.
 * Never forces `prompt=consent` on reconnect.
 * Stores the short-lived Drive access token strictly in JS memory.
 */
export async function authorizeGoogleDriveAppData(
  account: GoogleAccountProfile,
  options?: { isReconnect?: boolean; forceConsent?: boolean }
): Promise<DriveAuthResult> {
  const readiness = evaluateGoogleAuthReadiness();
  if (!readiness.driveSyncEnabled || !readiness.clientId) {
    throw new GoogleAuthError(
      'NOT_CONFIGURED',
      'Đồng bộ Google Drive chưa khả dụng vì thiếu VITE_GOOGLE_CLIENT_ID hợp lệ.'
    );
  }

  if (detectedBackendMode === 'unknown') {
    await restoreApplicationSession();
  }

  await loadGoogleIdentityServicesScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new GoogleAuthError(
      'GIS_LOAD_FAILED',
      'Không thể khởi tạo Google Drive authorization client.'
    );
  }

  // Server-backed Authorization Code flow (seals refresh token in HttpOnly cookie)
  if (detectedBackendMode === 'server_session' && oauth2.initCodeClient) {
    const code = await requestGisAuthorizationCode(oauth2, readiness.clientId, {
      scope: [...GOOGLE_INITIAL_IDENTITY_SCOPES, GOOGLE_DRIVE_APPDATA_SCOPE].join(
        ' '
      ),
      hint: account.email,
      includeGrantedScopes: true,
    });

    const exchanged = await exchangeAuthCodeWithServer(code, 'drive');
    if (
      !exchanged.account ||
      !exchanged.driveAuthorized ||
      typeof exchanged.accessToken !== 'string' ||
      !exchanged.accessToken
    ) {
      throw new GoogleAuthError(
        'ACCESS_DENIED',
        'Quyền lưu dữ liệu ứng dụng trên Google Drive chưa được cấp.'
      );
    }

    if (exchanged.account.sub !== account.sub) {
      throw new GoogleAuthError(
        'ACCOUNT_MISMATCH',
        'Bạn đã chọn một tài khoản Google khác trong cửa sổ cấp quyền. Vui lòng chọn đúng tài khoản đang đăng nhập hoặc đăng xuất để đổi tài khoản.'
      );
    }

    saveActiveProfileSession(exchanged.account);
    const expiresAtMs = storeDriveTokenInRam(
      account.sub,
      exchanged.accessToken,
      typeof exchanged.expiresIn === 'number' ? exchanged.expiresIn : 3500
    );

    return {
      accessToken: exchanged.accessToken,
      expiresAtMs,
      backendMode: 'server_session',
      sessionTrust: 'verified_server',
      hasPersistentRefresh: Boolean(exchanged.hasPersistentRefresh),
    };
  }

  // Frontend-only GIS token flow: NEVER force prompt='consent' on reconnect!
  const tokenResult = await new Promise<{
    accessToken: string;
    expiresInSec: number;
    grantedScopes: string[];
  }>((resolve, reject) => {
    let settled = false;
    const client = oauth2.initTokenClient({
      client_id: readiness.clientId!,
      scope: GOOGLE_DRIVE_APPDATA_SCOPE,
      hint: account.email,
      include_granted_scopes: true,
      callback: (response) => {
        if (settled) return;
        settled = true;
        if (response.error || !response.access_token) {
          reject(mapGisError(response));
          return;
        }
        const grantedScopes = (response.scope || '')
          .split(/\s+/)
          .filter(Boolean);
        const hasAppDataScope = grantedScopes.includes(
          GOOGLE_DRIVE_APPDATA_SCOPE
        );
        if (grantedScopes.length > 0 && !hasAppDataScope) {
          reject(
            new GoogleAuthError(
              'ACCESS_DENIED',
              'Quyền lưu dữ liệu ứng dụng trên Google Drive chưa được cấp. Bạn vẫn có thể tiếp tục học bình thường.'
            )
          );
          return;
        }
        resolve({
          accessToken: response.access_token,
          expiresInSec:
            typeof response.expires_in === 'number' && response.expires_in > 0
              ? response.expires_in
              : 3500,
          grantedScopes:
            grantedScopes.length > 0
              ? grantedScopes
              : [GOOGLE_DRIVE_APPDATA_SCOPE],
        });
      },
      error_callback: (err) => {
        if (settled) return;
        settled = true;
        reject(mapGisError(err));
      },
    });

    try {
      // Never force consent on reconnect; let Google reuse existing grant when already approved
      const promptValue =
        options?.forceConsent && !options?.isReconnect ? 'consent' : '';
      client.requestAccessToken({
        prompt: promptValue,
        hint: account.email,
      });
    } catch {
      if (!settled) {
        settled = true;
        reject(
          new GoogleAuthError(
            'ORIGIN_OR_CONFIG_ERROR',
            'Không thể mở cửa sổ cấp quyền Google Drive. Vui lòng kiểm tra trình chặn popup hoặc cấu hình OAuth.'
          )
        );
      }
    }
  });

  const expiresAtMs = storeDriveTokenInRam(
    account.sub,
    tokenResult.accessToken,
    tokenResult.expiresInSec,
    tokenResult.grantedScopes
  );

  return {
    accessToken: tokenResult.accessToken,
    expiresAtMs,
    backendMode: 'client_gis_only',
    sessionTrust: 'verified_client',
    hasPersistentRefresh: false,
  };
}

/**
 * Returns the valid in-memory Drive access token for the active account, or null
 * if missing, expired, or belonging to a different account.
 */
export function getValidInMemoryDriveToken(accountSub: string): string | null {
  if (!inMemoryDriveToken) return null;
  if (inMemoryDriveToken.accountSub !== accountSub) {
    return null;
  }
  if (
    Date.now() + TOKEN_EXPIRY_SAFETY_BUFFER_MS >=
    inMemoryDriveToken.expiresAtMs
  ) {
    inMemoryDriveToken = null;
    return null;
  }
  return inMemoryDriveToken.accessToken;
}

export function hasInMemoryDriveToken(accountSub: string): boolean {
  return getValidInMemoryDriveToken(accountSub) !== null;
}

/**
 * Clears active in-memory Drive access token (and optionally revokes it via GIS).
 */
export function clearInMemoryDriveToken(options?: {
  revokeRemote?: boolean;
}): void {
  const tokenToRevoke = inMemoryDriveToken?.accessToken ?? null;
  inMemoryDriveToken = null;

  if (
    options?.revokeRemote &&
    tokenToRevoke &&
    typeof window !== 'undefined' &&
    window.google?.accounts?.oauth2?.revoke
  ) {
    try {
      window.google.accounts.oauth2.revoke(tokenToRevoke, () => {
        // Best-effort revocation completed
      });
    } catch {
      // Ignore network/revocation errors cleanly
    }
  }
}

/**
 * Disconnects Google Drive sync while keeping the user signed in to their Google identity.
 * Clears RAM Drive token and downgrades the server HttpOnly session when available.
 */
export async function disconnectGoogleDriveSession(): Promise<void> {
  clearInMemoryDriveToken({ revokeRemote: true });
  if (detectedBackendMode === 'server_session' && typeof fetch === 'function') {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ mode: 'disconnect_drive' }),
      });
    } catch {
      // Best-effort server downgrade
    }
  }
}

/**
 * Signs out active Google session cleanly:
 * - Clears in-memory Drive access tokens.
 * - Clears active session profile.
 * - Clears server HttpOnly session cookie when in server_session mode.
 * - Does NOT delete cloud progress or local account backups.
 */
export async function signOutGoogleSession(): Promise<void> {
  clearInMemoryDriveToken({ revokeRemote: false });
  clearActiveProfileSession();
  if (detectedBackendMode === 'server_session' && typeof fetch === 'function') {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ mode: 'sign_out' }),
      });
    } catch {
      // Best-effort cookie cleanup
    }
  }
}

export function restoreSavedGoogleProfileSession(): GoogleAccountProfile | null {
  return loadActiveProfileSession();
}

/**
 * Test-only helpers to inspect/inject token and backend state safely without logging tokens.
 */
export function __setInMemoryDriveTokenForTest(
  token: InMemoryDriveToken | null
): void {
  inMemoryDriveToken = token;
}

export function __resetAuthRuntimeStateForTest(
  backendMode: AuthBackendMode = 'unknown'
): void {
  inMemoryDriveToken = null;
  detectedBackendMode = backendMode;
  inFlightRestorePromise = null;
}
