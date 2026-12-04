// Dormant server-only composition of signed approval verification and atomic DB consumption.
// This does not execute a payment and is not wired to the API route/provider.
import { authorizePaidAction } from './paid-action-authorization.mjs';
import { verifyApprovalSignature } from './paid-approval-signatures.mjs';

const denied = reason => Object.freeze({ ok: false, reason, paidActionEnabled: false });

export function createPaidAuthorizationService({
  loadApproval, loadQuote, loadUserBudgetCap, consumeApprovals, keyRing, now = Date.now
} = {}) {
  if (typeof loadApproval !== 'function' || typeof loadQuote !== 'function' ||
      typeof loadUserBudgetCap !== 'function' || typeof consumeApprovals !== 'function' || !keyRing)
    return Object.freeze({ authorize: async () => denied('server-authorization-services-required') });

  return Object.freeze({
    authorize: async ({ authenticatedUserId, actionDigest, quoteId, firstApprovalId, secondApprovalId } = {}) => {
      if (typeof authenticatedUserId !== 'string' || !authenticatedUserId)
        return denied('authenticated-server-user-required');
      return authorizePaidAction({
        authenticatedUserId, actionDigest, quoteId, firstApprovalId, secondApprovalId,
        loadApproval: id => loadApproval(id, authenticatedUserId),
        loadQuote: (id) => loadQuote(id, authenticatedUserId),
        loadUserBudgetCap,
        verifyApproval: record => verifyApprovalSignature(record, keyRing, now()),
        consumeApprovals: async request => {
          if (request.userId !== authenticatedUserId) return false;
          return consumeApprovals(Object.freeze({
            userId: authenticatedUserId,
            quoteId: request.quoteId,
            actionDigest: request.actionDigest,
            approvalIds: Object.freeze([...request.approvalIds])
          }));
        },
        now
      });
    }
  });
}
