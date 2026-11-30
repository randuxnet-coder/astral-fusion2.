import assert from 'node:assert/strict';
import vm from 'node:vm';
export function verifyD07fHierarchy(source){
 const window={};vm.runInNewContext(source,{window});
 const engine=window.AstralJointD07f;assert.equal(typeof engine.pose,'function');
 const parts=[{sourceId:'upper',jointRig:{id:'upper',parent:null,pivotIndex:0},points:[[0,0,0],[1,0,0]]},{sourceId:'lower',jointRig:{id:'lower',parent:'upper',pivotIndex:0,limits:{z:[-45,45]}},points:[[1,0,0],[2,0,0]]},{sourceId:'unrelated',jointRig:{id:'unrelated',parent:null,pivotIndex:0},points:[[8,0,0],[9,0,0]]}];
 const baseline=JSON.stringify(parts),fresh=()=>JSON.parse(baseline);
 const track=(partId,deg)=>({partId,axis:'z',keys:[{t:0,deg:0},{t:2,deg}]});
 const entry={jointTracks:[track('lower',90),track('upper',90)]};
 const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-8,JSON.stringify([a,b])));
 let work=fresh(),r=engine.pose(work,entry,2);assert.ok(r.ok);assert.equal(r.animated,2);
 near(work[0].points[1],[0,1,0]);near(work[1].points[0],[0,1,0]);near(work[1].points[1],[-Math.SQRT1_2,1+Math.SQRT1_2,0]);near(work[2].points[1],[9,0,0]);
 const end=JSON.stringify(work);work=fresh();engine.pose(work,entry,1);work=fresh();engine.pose(work,entry,2);assert.equal(JSON.stringify(work),end);
 work=fresh();engine.pose(work,entry,0);assert.equal(JSON.stringify(work),baseline);
 work=fresh();work[1].jointRig.parent='missing';const bad=JSON.stringify(work);r=engine.pose(work,entry,2);assert.equal(r.ok,false);assert.equal(JSON.stringify(work),bad);
 const legacy=[{sourceId:'legacy',points:[[0,0,0],[2,0,0]]}];r=engine.pose(legacy,{jointTracks:[track('legacy',90)]},2);assert.ok(r.ok);near(legacy[0].points[1],[1,1,0]);
 assert.equal(JSON.stringify(parts),baseline);
 console.log('RIG01a1 D07f generated adapter PASS: hierarchy, limit, seek, invalid graph atomicity, legacy fallback');
}
