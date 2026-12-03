import assert from 'node:assert/strict';
import { issuePaidApproval } from './paid-approval-issuer.mjs';
import { verifyApprovalSignature } from './paid-approval-signatures.mjs';

const now = 1_800_000_000_000;
const keyRing = { activeKeyVersion: 'k2', keys: { k2: { status: 'active', secret: 'x'.repeat(48) } } };
const quote = { quoteId: 'q-1', userId: 'user-1', actionDigest: 'sha256:action', currency: 'EUR', estimatedCostMicros: 125000, createdAt: now - 1000, expiresAt: now + 600000 };
const base = {
 authenticatedUserId: 'user-1', approvalId: 'approval-1', eventId: 'event-1', quoteId: 'q-1', actionDigest: 'sha256:action',
 confirmed: true, costDisclosed: true, capDisclosed: true,
 loadQuote: async () => quote, loadUserBudgetCap: async () => 200000,
 insertApproval: async () => true, keyRing, now: () => now
};

let inserted;
const ok = await issuePaidApproval({ ...base, insertApproval: async record => { inserted = record; return true; } });
assert.equal(ok.ok, true);
assert.equal(ok.issued, true);
assert.equal(inserted.actorId, 'user-1');
assert.equal(inserted.currency, 'EUR');
assert.equal(inserted.userBudgetCapMicros, 200000);
assert.equal(verifyApprovalSignature(inserted, keyRing, now), true);
assert.equal(inserted.expiresAt, now + 300000);

for (const patch of [
 { confirmed: false }, { costDisclosed: false }, { capDisclosed: false },
 { authenticatedUserId: '' }, { approvalId: '' }
]) {
 let writes = 0;
 const result = await issuePaidApproval({ ...base, ...patch, insertApproval: async () => { writes++; return true; } });
 assert.equal(result.ok, false);
 assert.equal(writes, 0);
}
assert.equal((await issuePaidApproval({ ...base, loadUserBudgetCap: async () => 100000 })).reason, 'cost-over-user-cap');
assert.equal((await issuePaidApproval({ ...base, loadQuote: async () => ({ ...quote, expiresAt: now }) })).reason, 'server-quote-invalid-or-expired');
assert.equal((await issuePaidApproval({ ...base, insertApproval: async () => false })).reason, 'approval-persistence-failed');
assert.equal((await issuePaidApproval({ ...base, keyRing: null })).reason, 'server-issuer-services-required');
assert.equal((await issuePaidApproval({ ...base, approvalTtlMs: 999 })).reason, 'approval-ttl-invalid');
console.log('E4 approval issuer: explicit confirmation, server quote/cap, HMAC self-verification and append-only persistence boundary PASS');
