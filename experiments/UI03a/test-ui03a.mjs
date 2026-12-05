import assert from 'node:assert/strict';import './ui03a-policy.js';
const P=globalThis.AstralQuickPolicyUI02a;
const provider=(context,opts={})=>({read(){if(opts.error)throw Error('bad provider');return {visible:opts.visible!==false,context,title:context,actions:[{id:'accept',label:'Hyväksy',run:()=>{}},{id:'cancel',label:'Peruuta',run:()=>{}},{id:'accept',label:'Duplicate',run:()=>{}},{id:'bad'}]}}});
const contexts=Object.keys(P.priority);let comparisons=0;
for(const a of contexts)for(const b of contexts)for(const reverse of [false,true]){
 const entries=[['a',provider(a)],['b',provider(b)]];if(reverse)entries.reverse();
 const x=P.choosePrioritized(entries);const expected=P.priority[a]>=P.priority[b]?'a':'b';assert.equal(x.selected.providerId,expected);assert.equal(x.selected.actions.length,2);
 const held=P.choosePrioritized(entries,'b');if(P.priority[b]>=85)assert.equal(held.selected.providerId,'b');
 if(P.priority[a]>=85&&P.priority[b]>=85)assert.equal(x.conflicts.length,1);comparisons++;
}
assert.equal(P.choosePrioritized([['bad',provider('recording',{error:true})],['good',provider('object')]]).selected.providerId,'good');
assert.deepEqual(P.choosePrioritized([['bad',provider('recording',{error:true})]]).faults,['bad']);
assert.equal(P.choosePrioritized([['hidden',provider('recording',{visible:false})]]).selected,null);
assert.equal(P.choosePrioritized([],null).selected,null);
let panels=0;
for(const requested of [null,'a','b','c'])for(const current of [null,'a','b','c'])for(const opened of [[],['a'],['b'],['a','b'],['b','a']]){
 const expect=opened.includes(requested)?requested:opened.includes(current)?current:opened[0]||null;
 assert.equal(P.resolvePanel(opened,requested,current),expect);panels++;
}
assert.equal(P.choosePrioritized([['old',provider('recording',{visible:false})],['new',provider('object')]],'old').selected.providerId,'new');
console.log('UI03a POLICY PASS '+JSON.stringify({comparisons,panels,providerFaultIsolation:true,transactionOwnership:true,duplicateActionsRemoved:true}));
