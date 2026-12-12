import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  buildSessionSetCookieHeader,
  exchangeGoogleAuthCode,
  getServerOAuthConfig,
  isSecureRequest,
  parseCookieHeader,
  readJsonBody,
  scopeListIncludesDriveAppData,
  SealedSessionPayload,
  sealSessionCookie,
  sendJson,
  SESSION_COOKIE_NAME,
  toPublicAccount,
  unsealSessionCookie,
  verifyGoogleUserInfo,
  verifySameOriginPost,
} from '../_lib/googleOAuthSession.js';

/**
 * POST /api/auth/exchange
 * Exchanges a one-time GIS Authorization Code (`redirect_uri: 'postmessage'`)
 * on the server, verifies Google identity via OIDC UserInfo, and seals the
 * verified profile + refresh_token inside an AES-256-GCM encrypted HttpOnly cookie.
 */
export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }

  if (!verifySameOriginPost(req)) {
    sendJson(res, 403, { error: 'csrf_origin_mismatch' });
    return;
  }

  const config = getServerOAuthConfig();
  if (!config.available) {
    sendJson(res, 503, {
      backendAvailable: false,
      error: 'server_oauth_not_configured',
    });
    return;
  }

  const body = await readJsonBody(req);
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const intent = body.intent === 'drive' ? 'drive' : 'identity';

  if (!code || code.length > 2048) {
    sendJson(res, 400, { error: 'invalid_authorization_code' });
    return;
  }

  const cookies = parseCookieHeader(req.headers.cookie);
  const existingSession = unsealSessionCookie(
    cookies[SESSION_COOKIE_NAME],
    config.cookieSecret
  );

  try {
    const tokenResp = await exchangeGoogleAuthCode(code, config);
    const verifiedUser = await verifyGoogleUserInfo(tokenResp.accessToken);
    const hasDriveScope = scopeListIncludesDriveAppData(tokenResp.scope);

    if (intent === 'drive' && !hasDriveScope) {
      sendJson(res, 403, {
        error: 'drive_scope_not_granted',
        messageVi:
          'Quyền lưu dữ liệu riêng của ứng dụng trên Google Drive chưa được cấp.',
      });
      return;
    }

    // Preserve existing refresh_token ONLY when it belongs to the exact same verified Google `sub`
    const sameAccountExisting =
      existingSession && existingSession.sub === verifiedUser.sub
        ? existingSession
        : null;

    const nowIso = new Date().toISOString();
    const nextSession: SealedSessionPayload = {
      v: 1,
      sub: verifiedUser.sub,
      name: verifiedUser.name,
      email: verifiedUser.email,
      picture: verifiedUser.picture,
      emailVerified: verifiedUser.emailVerified,
      signedInAt: sameAccountExisting?.signedInAt || nowIso,
      driveGranted:
        hasDriveScope || Boolean(sameAccountExisting?.driveGranted),
      refreshToken:
        tokenResp.refreshToken || sameAccountExisting?.refreshToken,
      updatedAt: nowIso,
    };

    const secure = isSecureRequest(req);
    const setCookie = buildSessionSetCookieHeader(
      sealSessionCookie(nextSession, config.cookieSecret),
      secure
    );

    sendJson(
      res,
      200,
      {
        backendAvailable: true,
        mode: 'server_session',
        authenticated: true,
        account: toPublicAccount(nextSession),
        driveAuthorized: hasDriveScope,
        hasPersistentRefresh: Boolean(nextSession.refreshToken),
        // Return short-lived Drive access token ONLY when drive.appdata scope was granted
        ...(hasDriveScope
          ? {
              accessToken: tokenResp.accessToken,
              expiresIn: tokenResp.expiresIn,
            }
          : {}),
      },
      { 'Set-Cookie': setCookie }
    );
  } catch (err) {
    const codeMsg = err instanceof Error ? err.message : 'exchange_failed';
    sendJson(res, 400, {
      error: 'oauth_exchange_failed',
      detail: codeMsg,
    });
  }
}
