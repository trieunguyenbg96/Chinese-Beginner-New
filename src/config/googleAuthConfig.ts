/**
 * Google Authentication & Drive Sync Configuration Module (Phase 03 — v1.1.0-beta)
 *
 * Responsibilities:
 * - Safely read public VITE_GOOGLE_CLIENT_ID configuration.
 * - Detect missing, placeholder, malformed, or accidentally pasted secret values.
 * - Strictly separate initial identity scopes (openid, email, profile) from
 *   incremental Google Drive AppData scope (https://www.googleapis.com/auth/drive.appdata).
 * - Guarantee graceful fallback to Guest Mode when VITE_GOOGLE_CLIENT_ID is absent or invalid.
 */

export const GOOGLE_AUTH_PHASE = 'phase-03-google-auth-and-sync' as const;

/**
 * Least-privilege identity scopes requested during Google Sign-In.
 * Google Drive access is NEVER requested at initial login.
 */
export const GOOGLE_INITIAL_IDENTITY_SCOPES = [
  'openid',
  'email',
  'profile',
] as const;

/**
 * Minimum Google Drive scope requested ONLY when the user explicitly opts in
 * to cloud synchronization via incremental authorization.
 */
export const GOOGLE_DRIVE_APPDATA_SCOPE =
  'https://www.googleapis.com/auth/drive.appdata' as const;

/**
 * Reference scope map preserved for documentation and test backward compatibility.
 */
export const GOOGLE_FUTURE_DRIVE_SCOPE_CANDIDATES = {
  appData: GOOGLE_DRIVE_APPDATA_SCOPE,
  userVisibleFile: 'https://www.googleapis.com/auth/drive.file',
} as const;

export type GoogleAuthConfigStatus =
  | 'unconfigured'
  | 'invalid_format'
  | 'ready';

export interface GoogleAuthReadinessReport {
  phase: typeof GOOGLE_AUTH_PHASE;
  /** True only when a syntactically valid public VITE_GOOGLE_CLIENT_ID is configured. */
  loginEnabled: boolean;
  /** True only when login is enabled; Drive authorization still requires explicit user opt-in. */
  driveSyncEnabled: boolean;
  /** Guest Mode remains unconditionally available regardless of OAuth configuration. */
  guestModeActive: true;
  status: GoogleAuthConfigStatus;
  hasClientId: boolean;
  isClientIdFormatValid: boolean;
  /** Public OAuth Client ID only when syntactically valid; null otherwise. */
  clientId: string | null;
  /** Redacted display form for safe diagnostics (never logs raw secrets). */
  maskedClientId: string | null;
  plannedInitialScopes: readonly string[];
  driveScope: typeof GOOGLE_DRIVE_APPDATA_SCOPE;
  diagnosticMessageVi: string;
  devHint: string;
  warnings: string[];
}

/**
 * Standard Google OAuth 2.0 Web Client ID pattern:
 * "<numeric-project-number>-<alphanumeric-hash>.apps.googleusercontent.com"
 */
const GOOGLE_WEB_CLIENT_ID_PATTERN =
  /^[0-9]{6,20}-[a-z0-9]{16,64}\.apps\.googleusercontent\.com$/i;

const PLACEHOLDER_MARKERS = [
  'your_client_id',
  'your-client-id',
  'my_google_client_id',
  'replace_me',
  'placeholder',
  'example',
];

/**
 * Detects if a value resembles a Google OAuth Client Secret (e.g. GOCSPX-...),
 * which must NEVER be placed in VITE_GOOGLE_CLIENT_ID or any frontend bundle.
 */
export function looksLikeGoogleClientSecret(rawValue: string): boolean {
  const trimmed = rawValue.trim();
  if (!trimmed) return false;
  return /^GOCSPX-[A-Za-z0-9_-]{10,}$/.test(trimmed);
}

/**
 * Performs syntactic validation on a Google OAuth 2.0 Web Client ID.
 */
export function isValidGoogleClientIdFormat(rawValue: string): boolean {
  const trimmed = rawValue.trim();
  if (!trimmed) return false;
  if (looksLikeGoogleClientSecret(trimmed)) return false;

  const lowered = trimmed.toLowerCase();
  if (PLACEHOLDER_MARKERS.some((marker) => lowered.includes(marker))) {
    return false;
  }

  return GOOGLE_WEB_CLIENT_ID_PATTERN.test(trimmed);
}

/**
 * Masks a syntactically valid Client ID for compact diagnostic display.
 */
export function maskGoogleClientId(validClientId: string): string {
  const suffix = '.apps.googleusercontent.com';
  const trimmed = validClientId.trim();
  if (!trimmed.toLowerCase().endsWith(suffix)) {
    return '(không hợp lệ)';
  }
  const prefix = trimmed.slice(0, trimmed.length - suffix.length);
  if (prefix.length <= 10) {
    return `${prefix.slice(0, 4)}...${suffix}`;
  }
  return `${prefix.slice(0, 6)}...${prefix.slice(-4)}${suffix}`;
}

/**
 * Reads VITE_GOOGLE_CLIENT_ID safely across Vite browser and Node/tsx test runtimes.
 */
export function getConfiguredGoogleClientId(overrideValue?: string): string {
  if (typeof overrideValue === 'string') {
    return overrideValue.trim();
  }

  try {
    const env = (import.meta as unknown as { env?: Record<string, unknown> })
      ?.env;
    const raw = env?.VITE_GOOGLE_CLIENT_ID;
    return typeof raw === 'string' ? raw.trim() : '';
  } catch {
    return '';
  }
}

/**
 * Evaluates current Google Authentication & Drive Sync configuration readiness.
 * Never creates fake sessions or exposes secrets.
 */
export function evaluateGoogleAuthReadiness(
  overrideClientId?: string
): GoogleAuthReadinessReport {
  const rawValue = getConfiguredGoogleClientId(overrideClientId);
  const warnings: string[] = [];

  if (!rawValue) {
    return {
      phase: GOOGLE_AUTH_PHASE,
      loginEnabled: false,
      driveSyncEnabled: false,
      guestModeActive: true,
      status: 'unconfigured',
      hasClientId: false,
      isClientIdFormatValid: false,
      clientId: null,
      maskedClientId: null,
      plannedInitialScopes: GOOGLE_INITIAL_IDENTITY_SCOPES,
      driveScope: GOOGLE_DRIVE_APPDATA_SCOPE,
      diagnosticMessageVi:
        'Chế độ Khách (Guest Mode) đang hoạt động. Biến môi trường VITE_GOOGLE_CLIENT_ID chưa được cấu hình — tính năng đăng nhập Google và đồng bộ đám mây được tạm tắt an toàn.',
      devHint:
        'Set VITE_GOOGLE_CLIENT_ID in .env.local or Vercel Environment Variables to enable Google Sign-In and Drive appDataFolder sync.',
      warnings,
    };
  }

  if (looksLikeGoogleClientSecret(rawValue)) {
    warnings.push(
      'CẢNH BÁO BẢO MẬT: Giá trị hiện tại có định dạng giống OAuth Client Secret (GOCSPX-...). Tuyệt đối không đặt Client Secret trong biến VITE_* của frontend; hãy xóa ngay và thu hồi/tạo lại secret trên Google Cloud Console.'
    );
    return {
      phase: GOOGLE_AUTH_PHASE,
      loginEnabled: false,
      driveSyncEnabled: false,
      guestModeActive: true,
      status: 'invalid_format',
      hasClientId: true,
      isClientIdFormatValid: false,
      clientId: null,
      maskedClientId: null,
      plannedInitialScopes: GOOGLE_INITIAL_IDENTITY_SCOPES,
      driveScope: GOOGLE_DRIVE_APPDATA_SCOPE,
      diagnosticMessageVi:
        'Cấu hình VITE_GOOGLE_CLIENT_ID không hợp lệ (có dấu hiệu chứa khóa bí mật thay vì Client ID công khai). Ứng dụng tự động duy trì Chế độ Khách an toàn.',
      devHint:
        'SECURITY: Remove the OAuth Client Secret from VITE_GOOGLE_CLIENT_ID immediately and rotate it in Google Cloud Console if exposed.',
      warnings,
    };
  }

  if (!isValidGoogleClientIdFormat(rawValue)) {
    warnings.push(
      'Định dạng VITE_GOOGLE_CLIENT_ID chưa khớp mẫu Web Client ID chuẩn (<project-number>-<hash>.apps.googleusercontent.com).'
    );
    return {
      phase: GOOGLE_AUTH_PHASE,
      loginEnabled: false,
      driveSyncEnabled: false,
      guestModeActive: true,
      status: 'invalid_format',
      hasClientId: true,
      isClientIdFormatValid: false,
      clientId: null,
      maskedClientId: null,
      plannedInitialScopes: GOOGLE_INITIAL_IDENTITY_SCOPES,
      driveScope: GOOGLE_DRIVE_APPDATA_SCOPE,
      diagnosticMessageVi:
        'Biến VITE_GOOGLE_CLIENT_ID đã được đặt nhưng sai định dạng chuẩn của Google Web Client ID. Tính năng đăng nhập Google tạm tắt và Chế độ Khách vẫn hoạt động bình thường.',
      devHint:
        'Expected format: "<6-20 digits>-<alphanumeric>.apps.googleusercontent.com". Check Google Cloud Console -> Google Auth Platform -> Clients.',
      warnings,
    };
  }

  return {
    phase: GOOGLE_AUTH_PHASE,
    loginEnabled: true,
    driveSyncEnabled: true,
    guestModeActive: true,
    status: 'ready',
    hasClientId: true,
    isClientIdFormatValid: true,
    clientId: rawValue,
    maskedClientId: maskGoogleClientId(rawValue),
    plannedInitialScopes: GOOGLE_INITIAL_IDENTITY_SCOPES,
    driveScope: GOOGLE_DRIVE_APPDATA_SCOPE,
    diagnosticMessageVi:
      'Đã sẵn sàng Đăng nhập Google và Đồng bộ tiến độ tùy chọn qua Google Drive (appDataFolder). Chế độ Khách vẫn luôn khả dụng không bắt buộc đăng nhập.',
    devHint:
      'Google Identity Services ready. Drive permission (drive.appdata) is only requested incrementally after explicit user confirmation.',
    warnings,
  };
}
