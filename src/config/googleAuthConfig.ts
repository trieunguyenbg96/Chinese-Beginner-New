/**
 * Google Authentication Configuration Readiness Module (Phase 02 — Preparation Only)
 *
 * Responsibilities:
 * - Safely read public VITE_GOOGLE_CLIENT_ID configuration.
 * - Detect missing, placeholder, malformed, or accidentally pasted secret values.
 * - Report honest readiness diagnostics while preserving Guest Mode fallback.
 *
 * Strict Non-Goals in Phase 02:
 * - Does NOT initialize Google Identity Services (GIS).
 * - Does NOT simulate login or create fake user profiles/sessions/tokens.
 * - Does NOT request any Google Drive scopes.
 * - Does NOT treat a syntactically valid Client ID as proof that Google Cloud Console
 *   origins, consent screen, or test users are correctly configured.
 */

export const GOOGLE_AUTH_PHASE = 'phase-02-preparation' as const;

/**
 * Least-privilege identity scopes planned for Phase 03 initial Google Sign-In.
 * No Google Drive or unrelated Workspace scopes are requested at sign-in.
 */
export const GOOGLE_INITIAL_IDENTITY_SCOPES = [
  'openid',
  'email',
  'profile',
] as const;

/**
 * Reference-only scope candidates evaluated for future Phase 04–05 incremental authorization.
 * Strictly INACTIVE in Phase 02 and never requested automatically.
 */
export const GOOGLE_FUTURE_DRIVE_SCOPE_CANDIDATES = {
  appData: 'https://www.googleapis.com/auth/drive.appdata',
  userVisibleFile: 'https://www.googleapis.com/auth/drive.file',
} as const;

export type GoogleAuthConfigStatus =
  | 'unconfigured'
  | 'invalid_format'
  | 'client_id_configured_unverified';

export interface GoogleAuthReadinessReport {
  phase: typeof GOOGLE_AUTH_PHASE;
  /** Always false in Phase 02 — full Google Sign-In is implemented in Phase 03. */
  loginEnabled: false;
  /** Always false in Phase 02 — Google Drive sync is planned for Phases 04–05. */
  driveSyncEnabled: false;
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
 * Performs basic syntactic validation on a Google OAuth 2.0 Web Client ID.
 * Note: Passing this check does NOT verify that the Client ID exists in Google Cloud
 * or that Authorized JavaScript origins / consent screen settings are valid.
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
 * Evaluates current Google Authentication configuration readiness without
 * initializing Google Identity Services or creating any authenticated session.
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
      diagnosticMessageVi:
        'Chế độ Khách (Guest Mode) đang hoạt động. Biến môi trường VITE_GOOGLE_CLIENT_ID chưa được cấu hình — mọi bài học và tiến độ vẫn được lưu an toàn trên trình duyệt.',
      devHint:
        'Set VITE_GOOGLE_CLIENT_ID in .env.local or Vercel Environment Variables after completing docs/GOOGLE_CLOUD_SETUP.md. Full Google Login will be enabled in Phase 03.',
      warnings,
    };
  }

  if (looksLikeGoogleClientSecret(rawValue)) {
    warnings.push(
      'CẢNH BÁO BẢO MẬT: Giá trị hiện tại có định dạng giống OAuth Client Secret (GOCSPX-...). Tuyệt đối không đặt Client Secret trong biến VITE_* của frontend; hãy xóa ngay và thu hồi/tạo lại secret trên Google Cloud Console nếu đã lộ.'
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
      diagnosticMessageVi:
        'Cấu hình VITE_GOOGLE_CLIENT_ID không hợp lệ (có dấu hiệu chứa khóa bí mật thay vì Client ID công khai). Ứng dụng tự động duy trì Chế độ Khách an toàn.',
      devHint:
        'SECURITY: Remove the OAuth Client Secret from VITE_GOOGLE_CLIENT_ID immediately and rotate it in Google Cloud Console if exposed. Use only the public *.apps.googleusercontent.com Client ID.',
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
      diagnosticMessageVi:
        'Biến VITE_GOOGLE_CLIENT_ID đã được đặt nhưng sai định dạng chuẩn của Google Web Client ID. Ứng dụng tự động duy trì Chế độ Khách an toàn.',
      devHint:
        'Expected format: "<6-20 digits>-<alphanumeric>.apps.googleusercontent.com". Check Google Cloud Console -> Google Auth Platform -> Clients.',
      warnings,
    };
  }

  warnings.push(
    'Định dạng Client ID hợp lệ chỉ xác nhận cú pháp chuỗi; cấu hình Google Cloud (Authorized JavaScript origins, OAuth Consent Screen, Test Users) cần được chủ dự án xác minh thủ công. Đăng nhập Google chính thức sẽ được bật ở Phase 03.'
  );

  return {
    phase: GOOGLE_AUTH_PHASE,
    loginEnabled: false,
    driveSyncEnabled: false,
    guestModeActive: true,
    status: 'client_id_configured_unverified',
    hasClientId: true,
    isClientIdFormatValid: true,
    clientId: rawValue,
    maskedClientId: maskGoogleClientId(rawValue),
    plannedInitialScopes: GOOGLE_INITIAL_IDENTITY_SCOPES,
    diagnosticMessageVi:
      'Đã phát hiện VITE_GOOGLE_CLIENT_ID đúng định dạng chuẩn (chưa xác minh phía Google Cloud). Chế độ Khách vẫn đang hoạt động; tính năng Đăng nhập Google sẽ được kích hoạt ở Phase 03.',
    devHint:
      'Client ID format looks valid, but Google Cloud origins/consent screen still require manual owner verification. GIS is intentionally NOT initialized in Phase 02.',
    warnings,
  };
}
