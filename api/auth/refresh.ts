import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  buildSessionSetCookieHeader,
  getServerOAuthConfig,
  isSecureRequest,
  parseCookieHeader,
  refreshGoogleAccessToken,
  scopeListIncludesDriveAppData,
  sealSessionCookie,
  sendJson,
  SESSION_COOKIE_NAME,
  unsealSessionCookie,
  verifySameOriginPost,
} from '../_lib/googleOAuthSession.js';

/**
 * POST /api/auth/refresh
 * Silently mints a fresh short-lived Google Drive access token from the sealed
 * server-side HttpOnly refresh token without opening any OAuth popup.
 */
export default async function handler(
  req: IncomingMessage,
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

  const cookies = parseCookieHeader(req.headers.cookie);
  const session = unsealSessionCookie(
    cookies[SESSION_COOKIE_NAME],
    config.cookieSecret
  );

  if (!session) {
    sendJson(res, 401, {
      authenticated: false,
      driveAuthorized: false,
      error: 'no_active_session',
    });
    return;
  }

  if (!session.driveGranted || !session.refreshToken) {
    sendJson(res, 401, {
      authenticated: true,
      driveAuthorized: false,
      driveRevoked: false,
      error: 'drive_reauth_required',
    });
    return;
  }

  const refreshed = await refreshGoogleAccessToken(
    session.refreshToken,
    config
  );

  if (!refreshed.ok || !refreshed.accessToken) {
    if (refreshed.revoked) {
      const secure = isSecureRequest(req);
      const downgraded = {
        ...session,
        driveGranted: false,
        refreshToken: undefined,
        updatedAt: new Date().toISOString(),
      };
      sendJson(
        res,
        401,
        {
          authenticated: true,
          driveAuthorized: false,
          driveRevoked: true,
          error: 'drive_permission_revoked',
        },
        {
          'Set-Cookie': buildSessionSetCookieHeader(
            sealSessionCookie(downgraded, config.cookieSecret),
            secure
          ),
        }
      );
      return;
    }

    sendJson(res, 502, {
      authenticated: true,
      driveAuthorized: false,
      error: 'token_refresh_transient_error',
    });
    return;
  }

  const grantedDrive =
    !refreshed.scope || scopeListIncludesDriveAppData(refreshed.scope);
  if (!grantedDrive) {
    sendJson(res, 401, {
      authenticated: true,
      driveAuthorized: false,
      driveRevoked: true,
      error: 'drive_scope_missing',
    });
    return;
  }

  sendJson(res, 200, {
    authenticated: true,
    driveAuthorized: true,
    accountSub: session.sub,
    accessToken: refreshed.accessToken,
    expiresIn: refreshed.expiresIn ?? 3500,
  });
}
