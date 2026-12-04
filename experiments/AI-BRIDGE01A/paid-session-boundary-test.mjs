import assert from 'node:assert/strict';
import { createPaidSessionBoundary } from './paid-session-boundary.mjs';

const calls=[];
const boundary=createPaidSessionBoundary({
 resolveSession:async request=>request?.trustedSession || null,
 issuer:async args=>{calls.push(args);return {ok:true,issued:true};},
 authorizationService:{authorize:async args=>{calls.push(args);return {ok:true,paidActionEnabled:true};}}
});
const request={trustedSession:{authenticated:true,userId:'session-user',expiresAt:Date.now()+60000}};
const issued=await boundary.issue({request,input:{authenticatedUserId:'forged-client-user',approvalId:'a'}});
assert.equal(issued.ok,true);
assert.equal(calls[0].authenticatedUserId,'session-user');
assert.equal(calls[0].approvalId,'a');
const authorized=await boundary.authorize({request,input:{authenticatedUserId:'another-forged-user',quoteId:'q'}});
assert.equal(authorized.ok,true);
assert.equal(calls[1].authenticatedUserId,'session-user');
assert.equal(calls[1].quoteId,'q');
assert.equal((await boundary.issue({request:{trustedSession:{authenticated:false,userId:'session-user'}},input:{}})).ok,false);
assert.equal((await boundary.authorize({request:{trustedSession:{authenticated:true,userId:'',expiresAt:Date.now()+10000}},input:{}})).ok,false);
const expired=createPaidSessionBoundary({resolveSession:async()=>({authenticated:true,userId:'u',expiresAt:Date.now()-1}),issuer:async()=>({ok:true})});
assert.equal((await expired.issue({request:{},input:{}})).ok,false);
const broken=createPaidSessionBoundary({resolveSession:async()=>{throw new Error('auth unavailable');},issuer:async()=>({ok:true})});
assert.equal((await broken.issue({request:{},input:{}})).ok,false);
const noResolver=createPaidSessionBoundary({issuer:async()=>({ok:true})});
assert.equal((await noResolver.issue({request:{},input:{}})).ok,false);
console.log('E4 trusted session boundary: server-resolved identity overrides client identity; unauthenticated, expired, failed and missing resolvers deny PASS');
