import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyRigEdit(source){
 const window={};vm.runInNewContext(source,{window});
 const engine=window.AstralJointD07f;
 const parts=[{sourceId:'arm',jointRig:{id:'a',parent:null,pivotIndex:0,limits:{z:[-90,90]},slideLimits:{x:[-2,2]}},points:[[0,0,0],[1,0,0],[2,0,0]]},{sourceId:'hand',jointRig:{id:'h',parent:'a',pivotIndex:0},points:[[2,0,0],[3,0,0]]}];
 const entry={jointTracks:[{partId:'arm',axis:'z',keys:[{t:0,deg:0},{t:2,deg:90}]}]};
 const before=JSON.stringify({parts,entry});
 const run=(changes,e=entry)=>engine.prepareRigEdit(parts,e,{partId:'arm',changes},2);
 const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-8,JSON.stringify([a,b])));
 let r=run({pivotIndex:1});assert.ok(r.ok,r.reason);assert.equal(r.after.pivotIndex,1);assert.equal(r.after.id,'a');assert.equal(r.after.parent,null);near(r.preview[1].points[1],[1,2,0]);
 r=run({limits:{z:[-30,30]}});assert.ok(r.ok,r.reason);near(r.preview[1].points[1],[3*Math.cos(Math.PI/6),1.5,0]);assert.equal(r.after.slideLimits.x[1],2);
 const spin={mechanismTracks:[{partId:'arm',kind:'spin',axis:'y',rate:90}]};
 assert.equal(run({limits:{y:[-10,10]}},spin).ok,false);
 const slide={mechanismTracks:[{partId:'arm',kind:'slide',axis:'x',keys:[{t:0,distance:0},{t:2,distance:2}]}]};
 r=run({slideLimits:{x:[-1,1]}},slide);assert.ok(r.ok,r.reason);near(r.preview[1].points[1],[4,0,0]);
 assert.equal(run({slideLimits:{x:null}},slide).ok,false);
 for(const edit of [{pivotIndex:3},{pivotIndex:1.5},{limits:{z:[-181,30]}},{limits:{z:[1,30]}},{slideLimits:{x:[-1,Infinity]}},{parent:'h'},{id:'different'},{limits:{w:[-1,1]}}])assert.equal(run(edit).ok,false);
 r=run({limits:{z:[-90,90]}});assert.ok(r.ok);assert.equal(r.changed,false);
 assert.equal(JSON.stringify({parts,entry}),before);
 console.log('RIG01c4a PASS pivot and limit edit preparation, descendant pose, incompatible tracks, identity and immutable source');
}
