import assert from 'node:assert/strict';
import { createPaidAuthorizationService } from './paid-authorization-service.mjs';
import { signApprovalRecord } from './paid-approval-signatures.mjs';

const now = 1_800_000_000_000;
const keyRing = { activeKeyVersion: 'k1', keys: { k1: { status: 'active', secret: 'z'.repeat(48) } } };
const quote = { quoteId:'q', userId:'u', actionDigest:'sha256:d', currency:'EUR', estimatedCostMicros:100000, createdAt:now-1000, expiresAt:now+600000 };
const make = (approvalId,eventId,createdAt) => signApprovalRecord({approvalId,eventId,actorId:'u',actionDigest:'sha256:d',quoteId:'q',currency:'EUR',estimatedCostMicros:100000,userBudgetCapMicros:200000,confirmed:true,costDisclosed:true,capDisclosed:true,createdAt,expiresAt:now+300000},keyRing);
const records = new Map([['a',make('a','e1',now-500)],['b',make('b','e2',now-100)]]);
let consumed = 0;
const service = createPaidAuthorizationService({
 loadApproval: async (id,userId) => userId==='u' ? records.get(id) : null,
 loadQuote: async (id,userId) => id==='q'&&userId==='u' ? quote : null,
 loadUserBudgetCap: async () => 200000,
 consumeApprovals: async request => { consumed++; assert.deepEqual(request.approvalIds,['a','b']); return true; },
 keyRing, now:()=>now
});
const args={authenticatedUserId:'u',actionDigest:'sha256:d',quoteId:'q',firstApprovalId:'a',secondApprovalId:'b'};
const ok=await service.authorize(args);
assert.equal(ok.ok,true);
assert.equal(ok.approvalCount,2);
assert.equal(consumed,1);
assert.equal((await service.authorize({...args,firstApprovalId:'a',secondApprovalId:'a'})).ok,false);
assert.equal(consumed,1);
const tampered=new Map(records); tampered.set('b',{...records.get('b'),estimatedCostMicros:999999});
const bad=createPaidAuthorizationService({loadApproval:async id=>tampered.get(id),loadQuote:async()=>quote,loadUserBudgetCap:async()=>200000,consumeApprovals:async()=>{throw new Error('must not consume');},keyRing,now:()=>now});
assert.equal((await bad.authorize(args)).ok,false);
const closed=createPaidAuthorizationService({});
assert.equal((await closed.authorize(args)).ok,false);
console.log('E4 composed authorization service: two signed approvals, actor-scoped loaders, HMAC verification, atomic consume adapter and fail-closed behavior PASS');
