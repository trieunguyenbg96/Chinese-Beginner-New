import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  buildClearSessionCookieHeader,
  buildSessionSetCookieHeader,
  getServerOAuthConfig,
  isSecureRequest,
  parseCookieHeader,
  refreshGoogleAccessToken,
  scopeListIncludesDriveAppData,
  sealSessionCookie,
  sendJson,
  SESSION_COOKIE_NAME,
  toPublicAccount,
  unsealSessionCookie,
} from '../_lib/googleOAuthSession.js';

/**
 * GET /api/auth/session
 * Restores and validates the server-side HttpOnly Google session on F5 or browser restart.
 * If Google Drive scope was previously granted and a sealed refresh token exists,
 * securely mints a fresh short-lived Drive access token server-side without opening OAuth popups.
 */
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }

  const config = getServerOAuthConfig();
  if (!config.available) {
    sendJson(res, 200, {
      backendAvailable: false,
      mode: 'client_gis_only',
      authenticated: false,
      account: null,
      driveAuthorized: false,
      driveRevoked: false,
    });
    return;
  }

  const cookies = parseCookieHeader(req.headers.cookie);
  const rawCookie = cookies[SESSION_COOKIE_NAME];
  const secure = isSecureRequest(req);

  if (!rawCookie) {
    sendJson(res, 200, {
      backendAvailable: true,
      mode: 'server_session',
      authenticated: false,
      account: null,
      driveAuthorized: false,
      driveRevoked: false,
    });
    return;
  }

  const session = unsealSessionCookie(rawCookie, config.cookieSecret);
  if (!session) {
    sendJson(
      res,
      200,
      {
        backendAvailable: true,
        mode: 'server_session',
        authenticated: false,
        account: null,
        driveAuthorized: false,
        driveRevoked: false,
      },
      { 'Set-Cookie': buildClearSessionCookieHeader(secure) }
    );
    return;
  }

  // Authenticated identity session exists; check if Drive access can be silently restored
  if (!session.driveGranted || !session.refreshToken) {
    sendJson(res, 200, {
      backendAvailable: true,
      mode: 'server_session',
      authenticated: true,
      account: toPublicAccount(session),
      driveAuthorized: false,
      driveRevoked: false,
    });
    return;
  }

  try {
    const refreshed = await refreshGoogleAccessToken(
      session.refreshToken,
      config
    );

    if (!refreshed.ok || !refreshed.accessToken) {
      if (refreshed.revoked) {
        // Permission was revoked on Google: preserve identity session cleanly, clear invalid Drive grant
        const downgraded = {
          ...session,
          driveGranted: false,
          refreshToken: undefined,
          updatedAt: new Date().toISOString(),
        };
        sendJson(
          res,
          200,
          {
            backendAvailable: true,
            mode: 'server_session',
            authenticated: true,
            account: toPublicAccount(downgraded),
            driveAuthorized: false,
            driveRevoked: true,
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

      // Transient network/Google error: keep session intact, report temporary failure
      sendJson(res, 200, {
        backendAvailable: true,
        mode: 'server_session',
        authenticated: true,
        account: toPublicAccount(session),
        driveAuthorized: false,
        driveRevoked: false,
        transientError: true,
      });
      return;
    }

    const grantedDrive =
      !refreshed.scope || scopeListIncludesDriveAppData(refreshed.scope);
    if (!grantedDrive) {
      const downgraded = {
        ...session,
        driveGranted: false,
        updatedAt: new Date().toISOString(),
      };
      sendJson(
        res,
        200,
        {
          backendAvailable: true,
          mode: 'server_session',
          authenticated: true,
          account: toPublicAccount(downgraded),
          driveAuthorized: false,
          driveRevoked: true,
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

    sendJson(res, 200, {
      backendAvailable: true,
      mode: 'server_session',
      authenticated: true,
      account: toPublicAccount(session),
      driveAuthorized: true,
      driveRevoked: false,
      accessToken: refreshed.accessToken,
      expiresIn: refreshed.expiresIn ?? 3500,
    });
  } catch {
    sendJson(res, 200, {
      backendAvailable: true,
      mode: 'server_session',
      authenticated: true,
      account: toPublicAccount(session),
      driveAuthorized: false,
      driveRevoked: false,
      transientError: true,
    });
  }
}
