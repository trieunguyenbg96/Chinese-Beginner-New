import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  buildClearSessionCookieHeader,
  buildSessionSetCookieHeader,
  getServerOAuthConfig,
  isSecureRequest,
  parseCookieHeader,
  readJsonBody,
  revokeGoogleTokenBestEffort,
  sealSessionCookie,
  sendJson,
  SESSION_COOKIE_NAME,
  unsealSessionCookie,
  verifySameOriginPost,
} from '../_lib/googleOAuthSession.js';

/**
 * POST /api/auth/logout
 * Supports two clean actions:
 * - mode: 'sign_out' (default) -> clears HttpOnly session cookie completely.
 * - mode: 'disconnect_drive' -> preserves verified Google identity session while
 *   revoking & removing the sealed Drive refresh token.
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
  const secure = isSecureRequest(req);
  const body = await readJsonBody(req);
  const mode =
    body.mode === 'disconnect_drive' ? 'disconnect_drive' : 'sign_out';

  if (config.available) {
    const cookies = parseCookieHeader(req.headers.cookie);
    const session = unsealSessionCookie(
      cookies[SESSION_COOKIE_NAME],
      config.cookieSecret
    );

    if (mode === 'disconnect_drive' && session) {
      if (session.refreshToken) {
        await revokeGoogleTokenBestEffort(session.refreshToken);
      }
      const updated = {
        ...session,
        driveGranted: false,
        refreshToken: undefined,
        updatedAt: new Date().toISOString(),
      };
      sendJson(
        res,
        200,
        { ok: true, mode: 'disconnect_drive', authenticated: true },
        {
          'Set-Cookie': buildSessionSetCookieHeader(
            sealSessionCookie(updated, config.cookieSecret),
            secure
          ),
        }
      );
      return;
    }
  }

  sendJson(
    res,
    200,
    { ok: true, mode: 'sign_out', authenticated: false },
    { 'Set-Cookie': buildClearSessionCookieHeader(secure) }
  );
}
