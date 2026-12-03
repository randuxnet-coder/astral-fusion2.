// Dormant paid-action policy gate. Not wired to any route or provider.
// All financial facts and one-time approval consumption must come from trusted server adapters.
const denied=reason=>Object.freeze({ok:false,reason,paidActionEnabled:false});
export async function authorizePaidAction({
 authenticatedUserId,actionDigest,quoteId,firstApprovalId,secondApprovalId,
 loadApproval,loadQuote,loadUserBudgetCap,verifyApproval,consumeApprovals,now=Date.now
}={}){
 if(typeof authenticatedUserId!=='string'||!authenticatedUserId||typeof actionDigest!=='string'||!actionDigest||typeof quoteId!=='string'||!quoteId)return denied('authorization-context');
 if(typeof firstApprovalId!=='string'||typeof secondApprovalId!=='string'||firstApprovalId===secondApprovalId)return denied('two-distinct-approvals-required');
 if(typeof loadApproval!=='function'||typeof loadQuote!=='function'||typeof loadUserBudgetCap!=='function'||typeof verifyApproval!=='function'||typeof consumeApprovals!=='function')return denied('server-authorization-services-required');
 let first,second,quote,budgetCapMicros;
 try{
  [first,second,quote,budgetCapMicros]=await Promise.all([
   loadApproval(firstApprovalId),loadApproval(secondApprovalId),loadQuote(quoteId),loadUserBudgetCap(authenticatedUserId)
  ]);
 }catch{return denied('server-authorization-data-unavailable');}
 const timestamp=now();
 if(!quote||quote.quoteId!==quoteId||quote.userId!==authenticatedUserId||quote.actionDigest!==actionDigest||quote.currency!=='EUR'||
  !Number.isSafeInteger(quote.estimatedCostMicros)||quote.estimatedCostMicros<=0||
  !Number.isSafeInteger(quote.createdAt)||!Number.isSafeInteger(quote.expiresAt)||quote.createdAt>timestamp||quote.expiresAt<=timestamp)
  return denied('server-quote-invalid-or-expired');
 if(!Number.isSafeInteger(budgetCapMicros)||budgetCapMicros<=0)return denied('server-budget-cap-unavailable');
 if(quote.estimatedCostMicros>budgetCapMicros)return denied('cost-over-user-cap');
 const matches=(r,expectedId)=>r&&r.approvalId===expectedId&&r.confirmed===true&&r.costDisclosed===true&&r.capDisclosed===true&&r.eventId&&
  r.actorId===authenticatedUserId&&r.actionDigest===actionDigest&&r.quoteId===quoteId&&r.currency==='EUR'&&
  r.estimatedCostMicros===quote.estimatedCostMicros&&r.userBudgetCapMicros===budgetCapMicros&&
  Number.isSafeInteger(r.createdAt)&&r.createdAt<=timestamp&&Number.isSafeInteger(r.expiresAt)&&r.expiresAt>timestamp;
 if(!matches(first,firstApprovalId)||!matches(second,secondApprovalId))return denied('approval-record-mismatch');
 if(first.approvalId===second.approvalId||first.eventId===second.eventId)return denied('two-distinct-approvals-required');
 if(first.createdAt>=second.createdAt)return denied('sequential-confirmations-required');
 try{
  const [a,b]=await Promise.all([verifyApproval(first),verifyApproval(second)]);
  if(a!==true||b!==true)return denied('approval-signature-invalid');
 }catch{return denied('approval-signature-invalid');}
 // Must be a single atomic, one-time consume in durable server storage to prevent replay.
 try{
  const consumed=await consumeApprovals({userId:authenticatedUserId,quoteId,actionDigest,approvalIds:[firstApprovalId,secondApprovalId]});
  if(consumed!==true)return denied('approval-already-used-or-consume-failed');
 }catch{return denied('approval-already-used-or-consume-failed');}
 return Object.freeze({ok:true,paidActionEnabled:true,currency:'EUR',estimatedCostMicros:quote.estimatedCostMicros,userBudgetCapMicros:budgetCapMicros,approvalCount:2});
}
