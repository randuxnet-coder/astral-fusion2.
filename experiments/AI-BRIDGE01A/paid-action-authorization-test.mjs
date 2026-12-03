import assert from 'node:assert/strict';
import {authorizePaidAction} from './paid-action-authorization.mjs';
const base={authenticatedUserId:'owner-1',actionDigest:'sha256:action-1',quoteId:'quote-1',firstApprovalId:'approval-1',secondApprovalId:'approval-2',now:()=>3000};
const quote={quoteId:'quote-1',userId:'owner-1',actionDigest:'sha256:action-1',currency:'EUR',estimatedCostMicros:120000,createdAt:500,expiresAt:4000};
const records={
 'approval-1':{approvalId:'approval-1',eventId:'event-1',actorId:'owner-1',actionDigest:'sha256:action-1',quoteId:'quote-1',currency:'EUR',estimatedCostMicros:120000,userBudgetCapMicros:200000,confirmed:true,costDisclosed:true,capDisclosed:true,createdAt:1000},
 'approval-2':{approvalId:'approval-2',eventId:'event-2',actorId:'owner-1',actionDigest:'sha256:action-1',quoteId:'quote-1',currency:'EUR',estimatedCostMicros:120000,userBudgetCapMicros:200000,confirmed:true,costDisclosed:true,capDisclosed:true,createdAt:2000}
};
let consumed=false;
const deps={
 loadApproval:async id=>records[id],
 loadQuote:async id=>id==='quote-1'?quote:null,
 loadUserBudgetCap:async userId=>userId==='owner-1'?200000:null,
 verifyApproval:async()=>true,
 consumeApprovals:async()=>{if(consumed)return false;consumed=true;return true;}
};
assert.equal((await authorizePaidAction({...base,...deps})).approvalCount,2);
assert.equal((await authorizePaidAction({...base,...deps})).reason,'approval-already-used-or-consume-failed');
consumed=false;
assert.equal((await authorizePaidAction({...base,secondApprovalId:'approval-1',...deps})).reason,'two-distinct-approvals-required');
assert.equal((await authorizePaidAction({...base,...deps,loadUserBudgetCap:async()=>100000})).reason,'cost-over-user-cap');
assert.equal((await authorizePaidAction({...base,...deps,loadQuote:async()=>({...quote,currency:'USD'})})).reason,'server-quote-invalid-or-expired');
assert.equal((await authorizePaidAction({...base,...deps,loadQuote:async()=>({...quote,expiresAt:3000})})).reason,'server-quote-invalid-or-expired');
assert.equal((await authorizePaidAction({...base,...deps,loadQuote:async()=>null})).reason,'server-quote-invalid-or-expired');
assert.equal((await authorizePaidAction({...base,...deps,loadUserBudgetCap:async()=>null})).reason,'server-budget-cap-unavailable');
assert.equal((await authorizePaidAction({...base,...deps,loadApproval:async id=>id==='approval-2'?{...records[id],capDisclosed:false}:records[id]})).reason,'approval-record-mismatch');
assert.equal((await authorizePaidAction({...base,...deps,verifyApproval:async()=>false})).reason,'approval-signature-invalid');
assert.equal((await authorizePaidAction({...base,...deps,loadApproval:async()=>null})).reason,'approval-record-mismatch');
assert.equal((await authorizePaidAction({...base,...deps,loadApproval:async id=>({...records[id],approvalId:'forged-id'})})).reason,'approval-record-mismatch');
assert.equal((await authorizePaidAction({...base,authenticatedUserId:'other-user',...deps})).reason,'server-quote-invalid-or-expired');
assert.equal((await authorizePaidAction({...base,firstApprovalId:'approval-2',secondApprovalId:'approval-1',...deps})).reason,'sequential-confirmations-required');
assert.equal((await authorizePaidAction({...base,...deps,verifyApproval:async()=>{throw Error('private');}})).reason,'approval-signature-invalid');
assert.equal((await authorizePaidAction({...base})).reason,'server-authorization-services-required');
assert.equal((await authorizePaidAction({...base,...deps,consumeApprovals:async()=>false})).reason,'approval-already-used-or-consume-failed');
console.log('E4 paid authorization policy: server quote, server budget cap, dual signed approvals, atomic one-time consumption and fail-closed checks PASS');
