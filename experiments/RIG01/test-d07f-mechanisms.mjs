import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyD07fMechanisms(source){
 const window={};vm.runInNewContext(source,{window});
 const engine=window.AstralJointD07f;
 const parts=[{sourceId:'motor',jointRig:{id:'m',parent:null,pivotIndex:0,slideLimits:{x:[-2,2]}},points:[[0,0,0],[1,0,0]]},{sourceId:'blade',jointRig:{id:'b',parent:'m',pivotIndex:0},points:[[1,0,0],[2,0,0]]},{sourceId:'other',jointRig:{id:'o',parent:null,pivotIndex:0},points:[[8,0,0],[9,0,0]]}];
 const baseline=JSON.stringify(parts),fresh=()=>JSON.parse(baseline);
 const spin={partId:'motor',kind:'spin',axis:'z',rate:90},slide={partId:'motor',kind:'slide',axis:'x',keys:[{t:0,distance:0},{t:2,distance:4}]};
 const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-8,JSON.stringify([a,b])));
 let work=fresh(),r=engine.pose(work,{mechanismTracks:[spin,slide]},1);assert.ok(r.ok,r.reason);assert.equal(r.animated,2);near(work[1].points[1],[0,4,0]);near(work[2].points[1],[9,0,0]);
 const end=JSON.stringify(work);work=fresh();engine.pose(work,{mechanismTracks:[slide,spin]},1);assert.equal(JSON.stringify(work),end);
 work=fresh();engine.pose(work,{mechanismTracks:[spin,slide]},5);near(work[1].points[1],[0,4,0]);
 work=fresh();engine.pose(work,{mechanismTracks:[{...spin,stop:1},{...slide,space:'baseline'}]},10);near(work[1].points[1],[2,2,0]);
 work=fresh();engine.pose(work,{mechanismTracks:[spin,slide]},0);assert.equal(JSON.stringify(work),baseline);
 work=fresh();r=engine.pose(work,{jointTracks:[{partId:'motor',axis:'z',keys:[{t:0,deg:0},{t:2,deg:90}]}],mechanismTracks:[slide]},2);assert.ok(r.ok);near(work[1].points[1],[0,4,0]);
 for(const entry of [{mechanismTracks:[spin,spin]},{mechanismTracks:[{...slide,keys:[{t:0,distance:0},{t:0,distance:1}]}]},{mechanismTracks:[{...spin,partId:'missing'}]},{jointTracks:[{partId:'motor',axis:'z',keys:[{t:0,deg:0},{t:2,deg:90}]}],mechanismTracks:[spin]}]){
  work=fresh();r=engine.pose(work,entry,1);assert.equal(r.ok,false);assert.equal(JSON.stringify(work),baseline);
 }
 const legacy=[{sourceId:'legacy',points:[[0,0,0],[2,0,0]]}],old=JSON.stringify(legacy);r=engine.pose(legacy,{mechanismTracks:[{...spin,partId:'legacy'}]},1);assert.equal(r.ok,false);assert.equal(JSON.stringify(legacy),old);
 console.log('RIG01b2 D07f adapter PASS spin and slide on shared time, mixed legacy keys, deterministic seek, invalid channel atomicity');
}
