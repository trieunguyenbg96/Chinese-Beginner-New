import {
  evaluateGoogleAuthReadiness,
  GOOGLE_DRIVE_APPDATA_SCOPE,
  GOOGLE_INITIAL_IDENTITY_SCOPES,
} from '../config/googleAuthConfig';
import { GoogleAccountProfile } from '../types/authSync';
import {
  clearActiveProfileSession,
  loadActiveProfileSession,
  saveActiveProfileSession,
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

interface GisTokenClientError {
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

interface GisOAuth2Namespace {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    hint?: string;
    include_granted_scopes?: boolean;
    callback: (response: GisTokenResponse) => void;
    error_callback?: (error: GisTokenClientError) => void;
  }) => GisTokenClient;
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

interface InMemoryDriveToken {
  accessToken: string;
  expiresAtMs: number;
  accountSub: string;
  grantedScopes: string[];
}

/**
 * STRICTLY IN-MEMORY OAuth access token storage.
 * Never persisted to localStorage, sessionStorage, cookies, or logs.
 */
let inMemoryDriveToken: InMemoryDriveToken | null = null;
let gisScriptLoadPromise: Promise<void> | null = null;

function mapGisError(err: GisTokenClientError | GisTokenResponse): GoogleAuthError {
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

/**
 * Step 1 (Authentication ONLY — separated from Google Drive):
 * Signs in with Google requesting ONLY `openid email profile` scopes,
 * verifies identity via Google's OIDC UserInfo endpoint, and discards the
 * short-lived identity token immediately after fetching profile metadata.
 */
export async function signInWithGoogleIdentity(): Promise<GoogleAccountProfile> {
  const readiness = evaluateGoogleAuthReadiness();
  if (!readiness.loginEnabled || !readiness.clientId) {
    throw new GoogleAuthError(
      'NOT_CONFIGURED',
      'Đăng nhập Google chưa được kích hoạt trên bản triển khai này (thiếu VITE_GOOGLE_CLIENT_ID hợp lệ).'
    );
  }

  await loadGoogleIdentityServicesScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new GoogleAuthError(
      'GIS_LOAD_FAILED',
      'Không tìm thấy Google Identity Services OAuth2 client trên trình duyệt.'
    );
  }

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
  return profile;
}

/**
 * Step 2 (Incremental Google Drive Authorization ONLY):
 * Requests ONLY `https://www.googleapis.com/auth/drive.appdata` after explicit
 * user consent. Stores the resulting access token strictly in JS memory.
 */
export async function authorizeGoogleDriveAppData(
  account: GoogleAccountProfile,
  options?: { forceConsent?: boolean }
): Promise<{ accessToken: string; expiresAtMs: number }> {
  const readiness = evaluateGoogleAuthReadiness();
  if (!readiness.driveSyncEnabled || !readiness.clientId) {
    throw new GoogleAuthError(
      'NOT_CONFIGURED',
      'Đồng bộ Google Drive chưa khả dụng vì thiếu VITE_GOOGLE_CLIENT_ID hợp lệ.'
    );
  }

  await loadGoogleIdentityServicesScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new GoogleAuthError(
      'GIS_LOAD_FAILED',
      'Không thể khởi tạo Google Drive authorization client.'
    );
  }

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
      include_granted_scopes: false,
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
      client.requestAccessToken({
        prompt: options?.forceConsent ? 'consent' : '',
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

  const expiresAtMs = Date.now() + tokenResult.expiresInSec * 1000;
  inMemoryDriveToken = {
    accessToken: tokenResult.accessToken,
    expiresAtMs,
    accountSub: account.sub,
    grantedScopes: tokenResult.grantedScopes,
  };

  return {
    accessToken: tokenResult.accessToken,
    expiresAtMs,
  };
}

/**
 * Returns the valid in-memory Drive access token for the active account, or null
 * if missing, expired, or belonging to a different account.
 * Never performs fake background token refresh.
 */
export function getValidInMemoryDriveToken(accountSub: string): string | null {
  if (!inMemoryDriveToken) return null;
  if (inMemoryDriveToken.accountSub !== accountSub) {
    return null;
  }
  if (Date.now() + TOKEN_EXPIRY_SAFETY_BUFFER_MS >= inMemoryDriveToken.expiresAtMs) {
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
 * Signs out active Google session cleanly:
 * - Clears in-memory Drive access tokens.
 * - Clears active session profile.
 * - Does NOT delete cloud progress or local account backups.
 */
export function signOutGoogleSession(): void {
  clearInMemoryDriveToken({ revokeRemote: false });
  clearActiveProfileSession();
}

export function restoreSavedGoogleProfileSession(): GoogleAccountProfile | null {
  return loadActiveProfileSession();
}

/**
 * Test-only helper for unit tests to inspect/inject token state safely without logging tokens.
 */
export function __setInMemoryDriveTokenForTest(
  token: InMemoryDriveToken | null
): void {
  inMemoryDriveToken = token;
}
