// Dormant paid-action policy gate. Not wired to any route or provider.
const denied=reason=>Object.freeze({ok:false,reason,paidActionEnabled:false});
export async function authorizePaidAction({
 authenticatedUserId,actionDigest,quoteId,currency,estimatedCostMicros,userBudgetCapMicros,
 firstApprovalId,secondApprovalId,loadApproval,verifyApproval,now=Date.now
}={}){
 if(typeof authenticatedUserId!=='string'||!authenticatedUserId||typeof actionDigest!=='string'||!actionDigest||typeof quoteId!=='string'||!quoteId)return denied('authorization-context');
 if(currency!=='EUR')return denied('currency-not-supported');
 if(!Number.isSafeInteger(estimatedCostMicros)||estimatedCostMicros<=0||!Number.isSafeInteger(userBudgetCapMicros)||userBudgetCapMicros<=0)return denied('invalid-cost-limit');
 if(estimatedCostMicros>userBudgetCapMicros)return denied('cost-over-user-cap');
 if(typeof firstApprovalId!=='string'||typeof secondApprovalId!=='string'||firstApprovalId===secondApprovalId)return denied('two-distinct-approvals-required');
 if(typeof loadApproval!=='function'||typeof verifyApproval!=='function')return denied('server-approval-verifier-required');
 let first,second;
 try{[first,second]=await Promise.all([loadApproval(firstApprovalId),loadApproval(secondApprovalId)]);}catch{return denied('approval-record-unavailable');}
 const matches=(r,expectedId)=>r&&r.approvalId===expectedId&&r.confirmed===true&&r.costDisclosed===true&&r.capDisclosed===true&&r.approvalId&&r.eventId&&r.actorId===authenticatedUserId&&r.actionDigest===actionDigest&&r.quoteId===quoteId&&r.currency===currency&&r.estimatedCostMicros===estimatedCostMicros&&r.userBudgetCapMicros===userBudgetCapMicros&&Number.isSafeInteger(r.createdAt)&&r.createdAt<=now();
 if(!matches(first,firstApprovalId)||!matches(second,secondApprovalId))return denied('approval-record-mismatch');
 if(first.approvalId===second.approvalId||first.eventId===second.eventId)return denied('two-distinct-approvals-required');
 if(first.createdAt>=second.createdAt)return denied('sequential-confirmations-required');
 try{const [a,b]=await Promise.all([verifyApproval(first),verifyApproval(second)]);if(a!==true||b!==true)return denied('approval-signature-invalid');}catch{return denied('approval-signature-invalid');}
 return Object.freeze({ok:true,paidActionEnabled:true,currency,estimatedCostMicros,userBudgetCapMicros,approvalCount:2});
}
