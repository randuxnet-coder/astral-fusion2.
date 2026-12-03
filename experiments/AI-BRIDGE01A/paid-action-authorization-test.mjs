import assert from 'node:assert/strict';
import {authorizePaidAction} from './paid-action-authorization.mjs';
const base={authenticatedUserId:'owner-1',actionDigest:'sha256:action-1',quoteId:'quote-1',currency:'EUR',estimatedCostMicros:120000,userBudgetCapMicros:200000,firstApprovalId:'approval-1',secondApprovalId:'approval-2',now:()=>3000};
const records={
 'approval-1':{approvalId:'approval-1',eventId:'event-1',actorId:'owner-1',actionDigest:'sha256:action-1',quoteId:'quote-1',currency:'EUR',estimatedCostMicros:120000,userBudgetCapMicros:200000,confirmed:true,costDisclosed:true,capDisclosed:true,createdAt:1000},
 'approval-2':{approvalId:'approval-2',eventId:'event-2',actorId:'owner-1',actionDigest:'sha256:action-1',quoteId:'quote-1',currency:'EUR',estimatedCostMicros:120000,userBudgetCapMicros:200000,confirmed:true,costDisclosed:true,capDisclosed:true,createdAt:2000}
};
const deps={loadApproval:async id=>records[id],verifyApproval:async()=>true};
assert.equal((await authorizePaidAction({...base,...deps})).approvalCount,2);
assert.equal((await authorizePaidAction({...base,secondApprovalId:'approval-1',...deps})).reason,'two-distinct-approvals-required');
assert.equal((await authorizePaidAction({...base,estimatedCostMicros:200001,...deps})).reason,'cost-over-user-cap');
assert.equal((await authorizePaidAction({...base,currency:'USD',...deps})).reason,'currency-not-supported');
const undisclosed={...records['approval-2'],capDisclosed:false};
assert.equal((await authorizePaidAction({...base,...deps,loadApproval:async id=>id==='approval-2'?undisclosed:records[id]})).reason,'approval-record-mismatch');
assert.equal((await authorizePaidAction({...base,...deps,verifyApproval:async()=>false})).reason,'approval-signature-invalid');
assert.equal((await authorizePaidAction({...base,...deps,loadApproval:async()=>null})).reason,'approval-record-mismatch');
assert.equal((await authorizePaidAction({...base,...deps,loadApproval:async id=>({...records[id],approvalId:'forged-id'})})).reason,'approval-record-mismatch');
assert.equal((await authorizePaidAction({...base,authenticatedUserId:'other-user',...deps})).reason,'approval-record-mismatch');
assert.equal((await authorizePaidAction({...base,firstApprovalId:'approval-2',secondApprovalId:'approval-1',...deps})).reason,'sequential-confirmations-required');
assert.equal((await authorizePaidAction({...base})).reason,'server-approval-verifier-required');
assert.equal((await authorizePaidAction({...base,...deps,verifyApproval:async()=>{throw Error('private');}})).reason,'approval-signature-invalid');
console.log('E4 paid authorization policy: dual distinct signed approvals, disclosed EUR quote, owner cap, action binding and fail-closed checks PASS');
