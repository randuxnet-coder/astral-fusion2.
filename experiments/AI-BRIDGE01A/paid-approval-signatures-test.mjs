import assert from 'node:assert/strict';
import { signApprovalRecord, verifyApprovalSignature } from './paid-approval-signatures.mjs';

const oldSecret = 'old-key-material-'.padEnd(48, 'x');
const newSecret = 'new-key-material-'.padEnd(48, 'y');
const oldRing = { activeKeyVersion:'v1', keys:{ v1:{status:'active',secret:oldSecret} } };
const record = {
 approvalId:'approval-1',eventId:'event-1',actorId:'owner-1',actionDigest:'sha256:abc',
 quoteId:'quote-1',currency:'EUR',estimatedCostMicros:120000,userBudgetCapMicros:250000,
 confirmed:true,costDisclosed:true,capDisclosed:true,createdAt:1000,expiresAt:5000
};
const signedV1 = signApprovalRecord(record, oldRing);
assert.ok(signedV1);
assert.equal(verifyApprovalSignature(signedV1, oldRing, 2000), true);
assert.equal(verifyApprovalSignature({...signedV1,estimatedCostMicros:120001}, oldRing, 2000), false);
assert.equal(verifyApprovalSignature({...signedV1,signature:'not-a-signature'}, oldRing, 2000), false);

// Rotation: new key signs; old key remains verification-only for a bounded overlap.
const rotatedRing = { activeKeyVersion:'v2', keys:{
 v1:{status:'verify-only',secret:oldSecret,verifyUntil:4000},
 v2:{status:'active',secret:newSecret}
}};
const signedV2 = signApprovalRecord(record, rotatedRing);
assert.equal(signedV2.keyVersion,'v2');
assert.equal(verifyApprovalSignature(signedV2,rotatedRing,2000),true);
assert.equal(verifyApprovalSignature(signedV1,rotatedRing,2000),true);
assert.equal(verifyApprovalSignature(signedV1,rotatedRing,4000),false);
assert.equal(signApprovalRecord(record,{activeKeyVersion:'v1',keys:{v1:{status:'verify-only',secret:oldSecret,verifyUntil:9000}}}),null);

// Revocation immediately disables old signatures; unknown versions fail closed.
const revokedRing={activeKeyVersion:'v2',keys:{v1:{status:'revoked',secret:oldSecret},v2:{status:'active',secret:newSecret}}};
assert.equal(verifyApprovalSignature(signedV1,revokedRing,2000),false);
assert.equal(verifyApprovalSignature({...signedV2,keyVersion:'unknown'},rotatedRing,2000),false);
assert.equal(verifyApprovalSignature(signedV2,{activeKeyVersion:'v2',keys:{v2:{status:'active',secret:'short'}}},2000),false);
assert.equal(verifyApprovalSignature({...signedV2,capDisclosed:false},rotatedRing,2000),false);

console.log('E4 approval HMAC: canonical fields, active signing, bounded rotation overlap, expiry, revocation and fail-closed checks PASS');
