import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import process from 'node:process';

export const SESSION_COOKIE_NAME = 'cb_google_session_v1';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const GOOGLE_DRIVE_APPDATA_SCOPE =
  'https://www.googleapis.com/auth/drive.appdata';

const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_ENDPOINT =
  'https://openidconnect.googleapis.com/v1/userinfo';
const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';

export interface SealedSessionPayload {
  v: 1;
  sub: string;
  name: string;
  email: string;
  picture?: string;
  emailVerified: boolean;
  signedInAt: string;
  driveGranted: boolean;
  refreshToken?: string;
  updatedAt: string;
}

export interface ServerOAuthConfig {
  available: boolean;
  clientId: string;
  clientSecret: string;
  cookieSecret: string;
}

/**
 * Evaluates whether server-side OAuth Authorization Code & encrypted HttpOnly
 * session infrastructure is configured via server-only environment variables.
 * Never falls back to hardcoded secrets or simulates persistence when unconfigured.
 */
export function getServerOAuthConfig(
  env: Record<string, string | undefined> = process.env
): ServerOAuthConfig {
  const clientId = (
    env.GOOGLE_CLIENT_ID ||
    env.VITE_GOOGLE_CLIENT_ID ||
    ''
  ).trim();
  const clientSecret = (env.GOOGLE_CLIENT_SECRET || '').trim();
  const cookieSecret = (env.AUTH_COOKIE_SECRET || '').trim();

  const validClientId =
    /^[0-9]{6,}-[a-zA-Z0-9_-]{10,}\.apps\.googleusercontent\.com$/.test(
      clientId
    );
  const validSecret = clientSecret.length >= 12;
  const validCookieSecret = cookieSecret.length >= 32;

  return {
    available: validClientId && validSecret && validCookieSecret,
    clientId: validClientId ? clientId : '',
    clientSecret: validSecret ? clientSecret : '',
    cookieSecret: validCookieSecret ? cookieSecret : '',
  };
}

function deriveAesKey(cookieSecret: string): Buffer {
  return crypto
    .createHash('sha256')
    .update(`cb-google-session-v1:${cookieSecret}`, 'utf8')
    .digest();
}

/**
 * Encrypts session claims + server-side refresh_token into an authenticated
 * AES-256-GCM compact token suitable for an HttpOnly cookie.
 */
export function sealSessionCookie(
  payload: SealedSessionPayload,
  cookieSecret: string
): string {
  const key = deriveAesKey(cookieSecret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [
    'v1',
    iv.toString('base64url'),
    authTag.toString('base64url'),
    ciphertext.toString('base64url'),
  ].join('.');
}

/**
 * Decrypts and verifies authenticity of the HttpOnly session cookie.
 * Returns null if missing, tampered, or corrupted.
 */
export function unsealSessionCookie(
  rawToken: string | null | undefined,
  cookieSecret: string
): SealedSessionPayload | null {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const parts = rawToken.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return null;

  try {
    const key = deriveAesKey(cookieSecret);
    const iv = Buffer.from(parts[1], 'base64url');
    const authTag = Buffer.from(parts[2], 'base64url');
    const ciphertext = Buffer.from(parts[3], 'base64url');
    if (iv.length !== 12 || authTag.length !== 16 || ciphertext.length === 0) {
      return null;
    }

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    const parsed = JSON.parse(
      decrypted.toString('utf8')
    ) as Partial<SealedSessionPayload>;

    if (
      parsed.v !== 1 ||
      typeof parsed.sub !== 'string' ||
      !parsed.sub.trim() ||
      typeof parsed.email !== 'string' ||
      !parsed.email.trim()
    ) {
      return null;
    }

    return {
      v: 1,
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
      driveGranted: Boolean(parsed.driveGranted),
      refreshToken:
        typeof parsed.refreshToken === 'string' && parsed.refreshToken.trim()
          ? parsed.refreshToken.trim()
          : undefined,
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(
  cookieHeader: string | undefined
): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

export function isSecureRequest(req: IncomingMessage): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (proto === 'https') return true;
  const host = String(
    req.headers['x-forwarded-host'] || req.headers.host || ''
  ).toLowerCase();
  return !host.startsWith('localhost') && !host.startsWith('127.0.0.1');
}

export function buildSessionSetCookieHeader(
  sealedValue: string,
  secure: boolean
): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(sealedValue)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (secure) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

export function buildClearSessionCookieHeader(secure: boolean): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (secure) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

/**
 * Verifies same-origin CSRF protection for cookie-authenticated POST mutations.
 */
export function verifySameOriginPost(req: IncomingMessage): boolean {
  const xRequestedWith = String(req.headers['x-requested-with'] || '');
  if (xRequestedWith !== 'XMLHttpRequest') {
    return false;
  }

  const origin = req.headers.origin;
  if (!origin) return true; // Same-origin non-CORS request or server test

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const expectedHost = String(
      req.headers['x-forwarded-host'] || req.headers.host || ''
    )
      .split(',')[0]
      .trim()
      .toLowerCase();
    return Boolean(expectedHost && originHost === expectedHost);
  } catch {
    return false;
  }
}

export function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: Record<string, unknown>,
  extraHeaders?: Record<string, string>
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      res.setHeader(k, v);
    }
  }
  res.end(JSON.stringify(body));
}

export async function readJsonBody(
  req: IncomingMessage & { body?: unknown }
): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes <= 32_768) {
        chunks.push(buf);
      }
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw) {
          resolve({});
          return;
        }
        const parsed = JSON.parse(raw);
        resolve(
          parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : {}
        );
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export interface GoogleTokenExchangeResult {
  accessToken: string;
  expiresIn: number;
  refreshToken?: string;
  scope: string;
}

export async function exchangeGoogleAuthCode(
  code: string,
  config: ServerOAuthConfig,
  fetchFn: typeof fetch = fetch
): Promise<GoogleTokenExchangeResult> {
  const params = new URLSearchParams({
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: 'postmessage',
    grant_type: 'authorization_code',
  });

  const resp = await fetchFn(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  const data = (await resp.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    refresh_token?: string;
    scope?: string;
    error?: string;
    error_description?: string;
  };

  if (!resp.ok || !data.access_token) {
    throw new Error(data.error || `token_exchange_failed_${resp.status}`);
  }

  return {
    accessToken: data.access_token,
    expiresIn:
      typeof data.expires_in === 'number' && data.expires_in > 0
        ? data.expires_in
        : 3500,
    refreshToken:
      typeof data.refresh_token === 'string' && data.refresh_token.trim()
        ? data.refresh_token.trim()
        : undefined,
    scope: typeof data.scope === 'string' ? data.scope : '',
  };
}

export interface GoogleRefreshTokenResult {
  ok: boolean;
  revoked?: boolean;
  accessToken?: string;
  expiresIn?: number;
  scope?: string;
  errorCode?: string;
}

export async function refreshGoogleAccessToken(
  refreshToken: string,
  config: ServerOAuthConfig,
  fetchFn: typeof fetch = fetch
): Promise<GoogleRefreshTokenResult> {
  const params = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: 'refresh_token',
  });

  const resp = await fetchFn(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  const data = (await resp.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
  };

  if (!resp.ok || !data.access_token) {
    const errCode = String(data.error || `http_${resp.status}`).toLowerCase();
    const revoked =
      errCode === 'invalid_grant' ||
      errCode === 'unauthorized_client' ||
      resp.status === 400 ||
      resp.status === 401;
    return {
      ok: false,
      revoked,
      errorCode: errCode,
    };
  }

  return {
    ok: true,
    accessToken: data.access_token,
    expiresIn:
      typeof data.expires_in === 'number' && data.expires_in > 0
        ? data.expires_in
        : 3500,
    scope: typeof data.scope === 'string' ? data.scope : '',
  };
}

export async function verifyGoogleUserInfo(
  accessToken: string,
  fetchFn: typeof fetch = fetch
): Promise<{
  sub: string;
  name: string;
  email: string;
  picture?: string;
  emailVerified: boolean;
}> {
  const resp = await fetchFn(GOOGLE_USERINFO_ENDPOINT, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!resp.ok) {
    throw new Error(`userinfo_failed_${resp.status}`);
  }

  const raw = (await resp.json()) as {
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
    throw new Error('userinfo_incomplete');
  }

  return {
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
  };
}

export async function revokeGoogleTokenBestEffort(
  token: string,
  fetchFn: typeof fetch = fetch
): Promise<void> {
  try {
    const params = new URLSearchParams({ token });
    await fetchFn(GOOGLE_REVOKE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
  } catch {
    // Best-effort revocation; ignore network errors
  }
}

export function scopeListIncludesDriveAppData(scopeString: string): boolean {
  return scopeString
    .split(/\s+/)
    .filter(Boolean)
    .includes(GOOGLE_DRIVE_APPDATA_SCOPE);
}

export function toPublicAccount(session: SealedSessionPayload) {
  return {
    sub: session.sub,
    name: session.name,
    email: session.email,
    picture: session.picture,
    emailVerified: session.emailVerified,
    signedInAt: session.signedInAt,
  };
}
