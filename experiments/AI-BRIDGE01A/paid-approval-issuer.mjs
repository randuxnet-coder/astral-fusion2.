// Dormant server-only approval issuer. Not wired to the API route or any payment action.
// The caller must supply authenticated server context, durable loaders and an INSERT-only DB adapter.
import { signApprovalRecord, verifyApprovalSignature } from './paid-approval-signatures.mjs';

const denied = reason => Object.freeze({ ok: false, reason, issued: false });

export async function issuePaidApproval({
  authenticatedUserId, approvalId, eventId, quoteId, actionDigest,
  confirmed, costDisclosed, capDisclosed,
  loadQuote, loadUserBudgetCap, insertApproval, keyRing,
  now = Date.now, approvalTtlMs = 5 * 60 * 1000
} = {}) {
  if (typeof authenticatedUserId !== 'string' || !authenticatedUserId ||
      typeof approvalId !== 'string' || !approvalId ||
      typeof eventId !== 'string' || !eventId ||
      typeof quoteId !== 'string' || !quoteId ||
      typeof actionDigest !== 'string' || !actionDigest) return denied('approval-context-required');
  if (confirmed !== true || costDisclosed !== true || capDisclosed !== true)
    return denied('separate-cost-and-cap-confirmation-required');
  if (typeof loadQuote !== 'function' || typeof loadUserBudgetCap !== 'function' ||
      typeof insertApproval !== 'function' || !keyRing) return denied('server-issuer-services-required');
  if (!Number.isSafeInteger(approvalTtlMs) || approvalTtlMs < 1000 || approvalTtlMs > 15 * 60 * 1000)
    return denied('approval-ttl-invalid');

  let quote, cap;
  try {
    [quote, cap] = await Promise.all([
      loadQuote(quoteId, authenticatedUserId),
      loadUserBudgetCap(authenticatedUserId)
    ]);
  } catch { return denied('server-approval-data-unavailable'); }

  const timestamp = now();
  if (!Number.isSafeInteger(timestamp) || !quote || quote.quoteId !== quoteId ||
      quote.userId !== authenticatedUserId || quote.actionDigest !== actionDigest ||
      quote.currency !== 'EUR' || !Number.isSafeInteger(quote.estimatedCostMicros) ||
      quote.estimatedCostMicros <= 0 || !Number.isSafeInteger(quote.createdAt) ||
      !Number.isSafeInteger(quote.expiresAt) || quote.createdAt > timestamp || quote.expiresAt <= timestamp)
    return denied('server-quote-invalid-or-expired');
  if (!Number.isSafeInteger(cap) || cap <= 0) return denied('server-budget-cap-unavailable');
  if (quote.estimatedCostMicros > cap) return denied('cost-over-user-cap');

  const record = {
    approvalId, eventId, actorId: authenticatedUserId, actionDigest, quoteId,
    currency: 'EUR', estimatedCostMicros: quote.estimatedCostMicros,
    userBudgetCapMicros: cap, confirmed: true, costDisclosed: true, capDisclosed: true,
    createdAt: timestamp, expiresAt: Math.min(quote.expiresAt, timestamp + approvalTtlMs)
  };
  if (record.expiresAt <= timestamp) return denied('approval-expiry-invalid');

  const signed = signApprovalRecord(record, keyRing);
  if (!signed || verifyApprovalSignature(signed, keyRing, timestamp) !== true)
    return denied('approval-signature-self-check-failed');
  try {
    const inserted = await insertApproval(Object.freeze({ ...signed }));
    if (inserted !== true) return denied('approval-persistence-failed');
  } catch { return denied('approval-persistence-failed'); }
  return Object.freeze({ ok: true, issued: true, approvalId, eventId, quoteId, expiresAt: signed.expiresAt });
}
