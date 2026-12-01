import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyMechanismEdit(source){
 const window={};vm.runInNewContext(source,{window});
 const engine=window.AstralJointD07f;
 const parts=[{sourceId:'motor',jointRig:{id:'m',parent:null,pivotIndex:0,slideLimits:{x:[-2,2]},limits:{y:[-30,30]}},points:[[0,0,0],[1,0,0]]},{sourceId:'blade',jointRig:{id:'b',parent:'m',pivotIndex:0},points:[[1,0,0],[2,0,0]]}];
 const spin={partId:'motor',kind:'spin',axis:'z',rate:90};
 const slide={partId:'motor',kind:'slide',axis:'x',keys:[{t:0,distance:0},{t:2,distance:2}]};
 const entry={id:'actor',jointTracks:[],mechanismTracks:[slide]};
 const frozen=JSON.stringify({parts,entry});
 const put=track=>({op:'put',track});
 const run=(edit,time=1,e=entry)=>engine.prepareMechanismEdit(parts,e,edit,time);
 let r=run(put(spin));assert.ok(r.ok,r.reason);assert.equal(r.tracks.length,2);assert.ok(r.changed);
 const tip=r.preview.find(p=>p.partId==='blade').points[1];assert.ok(Math.abs(tip[0])<1e-8&&Math.abs(tip[1]-3)<1e-8);
 assert.equal(JSON.stringify({parts,entry}),frozen);
 const again=run(put(spin),1,{...entry,mechanismTracks:r.tracks});assert.ok(again.ok);assert.equal(again.changed,false);
 const replaced=run(put({...spin,rate:-90}),1,{...entry,mechanismTracks:r.tracks});assert.ok(replaced.ok);assert.equal(replaced.tracks.length,2);
 const removed=run({op:'remove',partId:'motor',kind:'spin',axis:'z'},1,{...entry,mechanismTracks:r.tracks});assert.ok(removed.ok);assert.equal(removed.tracks.length,1);assert.equal(removed.tracks[0].kind,'slide');
 for(const edit of [put({...spin,partId:'missing'}),put({...spin,axis:'y'}),put({...slide,axis:'z'}),put({...spin,rate:Infinity}),{op:'remove',partId:'motor',kind:'spin',axis:'z'}])assert.equal(run(edit).ok,false);
 assert.equal(run(put(spin),121).ok,false);
 assert.equal(run(put(spin),1,{...entry,jointTracks:[{partId:'motor',axis:'z',keys:[{t:0,deg:0},{t:2,deg:20}]}]}).ok,false);
 assert.equal(run(put(spin),1,{...entry,mechanismTracks:[slide,slide]}).ok,false);
 assert.equal(JSON.stringify({parts,entry}),frozen);
 console.log('RIG01c1 PASS existing D07f transactional mechanism edit, preview, replacement, removal, invalid edits and immutable source');
}
