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

const roots=[...P.menuRoots,P.projectRoot].map(r=>r.id);
assert.deepEqual(roots,['camera','models','edit','animate','presets','project']);
const rows=roots.flatMap(root=>P.menuEntries(root));
assert.equal(rows.length,46);
const maintenance=[
 ['maintenance.return','AstralProjectLibraryD16ZK.returnMaintenanceNative'],
 ['maintenance.cancel','AstralProjectLibraryD16ZK.cancelMaintenanceNative'],
 ['maintenance.root','AstralProjectLibraryD16ZK.returnCleanMaintenanceRoot'],
 ['maintenance.enter','AstralProjectLibraryD16ZK.enterUfoMaintenance'],
 ['maintenance.nested','AstralProjectLibraryD16ZK.enterNativePartMaintenance']
];
assert.deepEqual(rows.filter(r=>r.group==='maintenance').map(r=>[r.id,r.target]),maintenance);
for(const [id] of maintenance){
 const cmd=P.menuCommand(id);
 assert.equal(cmd.root,'edit');
 assert.equal(cmd.kind,'command');
 assert.equal(P.menuCommandPermission(id,{targetReady:false}).reason,'native-target-unavailable');
 assert.equal(P.menuCommandPermission(id,{targetReady:true,transaction:'maintenance'}).reason,'finish-transaction');
}
assert.equal(P.menuCommandPermission('camera.fullscreen',{targetReady:true,playing:true}).ok,true);
assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
assert.equal(new Set(rows.map(r=>r.target)).size,rows.length);
for(const row of rows){
 assert.equal(P.menuCommand(row.id),row);
 assert.ok(row.fi&&row.en&&row.target&&Object.isFrozen(row));
 assert.equal(row.verified,false);
 assert.equal(P.menuCommandPermission(row.id).reason,'native-target-unavailable');
 assert.equal(P.menuCommandPermission(row.id,{targetReady:true}).ok,true);
 assert.equal(P.menuCommandPermission(row.id,{targetReady:true,transaction:'placement'}).reason,'finish-transaction');
 assert.equal(P.menuCommandPermission(row.id,{targetReady:true,modalOpen:true}).reason,'modal-open');
 assert.equal(P.menuCommandPermission(row.id,{targetReady:true,playing:true}).ok,row.kind!=='edit');
}
let transitions=0;
for(const current of [null,...roots])for(const next of roots){
 const state={panel:current,group:null};
 for(const type of ['open','toggle']){
  const expected=type==='toggle'&&current===next?null:next;
  assert.deepEqual(P.menuTransition(state,{type,root:next}),{ok:true,state:{panel:expected,group:null}});
  const held=P.menuTransition(state,{type,root:next},{transaction:'placement'});
  assert.equal(held.ok,expected===current);
  assert.equal(held.state.panel,current);
  const modal=P.menuTransition(state,{type,root:next},{modalOpen:true});
  assert.equal(modal.ok,false);assert.equal(modal.state.panel,current);
  transitions++;
 }
 const closed=P.menuTransition(state,{type:'close'});
 assert.equal(closed.state.panel,null);
}
for(const row of rows){
 const a=P.menuTransition({panel:row.root},{type:'group',group:row.group});
 assert.deepEqual(a,{ok:true,state:{panel:row.root,group:row.group}});
 assert.deepEqual(P.menuTransition(a.state,{type:'back'}),{ok:true,state:{panel:row.root,group:null}});
}
assert.equal(P.menuTransition({panel:'camera'},{type:'open',root:'unknown'}).reason,'invalid-root');
assert.equal(P.menuTransition({panel:'camera'},{type:'group',group:'invalid'}).reason,'invalid-group');
assert.equal(P.menuCommandPermission('unknown',{targetReady:true}).reason,'unknown-command');
console.log('MENU-CORE01B POLICY PASS '+JSON.stringify({roots:roots.length-1,project:true,commands:rows.length,transitions,nativeTargetsVerified:false}));
