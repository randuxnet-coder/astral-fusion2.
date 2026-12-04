// Server-only identity boundary. resolveSession MUST validate the real server request
// using the application's trusted session/authentication mechanism.
// Never implement resolveSession by reading a user ID from request JSON or headers.
import { issuePaidApproval } from './paid-approval-issuer.mjs';

const denied = reason => Object.freeze({ ok:false, reason, issued:false });

export function createPaidSessionBoundary({ resolveSession, issuer = issuePaidApproval, authorizationService } = {}) {
  if (typeof resolveSession !== 'function' || typeof issuer !== 'function') {
    return Object.freeze({ issue:async()=>denied('trusted-session-resolver-required'), authorize:async()=>Object.freeze({ok:false,reason:'trusted-session-resolver-required',paidActionEnabled:false}) });
  }
  const getUser = async request => {
    let session;
    try { session = await resolveSession(request); } catch { return null; }
    if (!session || session.authenticated !== true || typeof session.userId !== 'string' || !session.userId.trim()) return null;
    if (session.expiresAt !== undefined && (!Number.isSafeInteger(session.expiresAt) || session.expiresAt <= Date.now())) return null;
    return session.userId;
  };
  return Object.freeze({
    issue: async ({ request, input } = {}) => {
      const authenticatedUserId = await getUser(request);
      if (!authenticatedUserId) return denied('authenticated-server-session-required');
      try { return await issuer({ ...(input || {}), authenticatedUserId }); }
      catch { return denied('approval-issuer-failed'); }
    },
    authorize: async ({ request, input } = {}) => {
      if (!authorizationService || typeof authorizationService.authorize !== 'function')
        return Object.freeze({ok:false,reason:'authorization-service-unavailable',paidActionEnabled:false});
      const authenticatedUserId = await getUser(request);
      if (!authenticatedUserId) return Object.freeze({ok:false,reason:'authenticated-server-session-required',paidActionEnabled:false});
      try { return await authorizationService.authorize({ ...(input || {}), authenticatedUserId }); }
      catch { return Object.freeze({ok:false,reason:'authorization-service-failed',paidActionEnabled:false}); }
    }
  });
}
