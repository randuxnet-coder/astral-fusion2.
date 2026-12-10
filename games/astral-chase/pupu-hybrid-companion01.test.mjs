import test from "node:test";
import assert from "node:assert/strict";
import {PUPU_HYBRID_BOUNDS,worldToMap,mapToWorld,navigationDirection,nearestCarrotHint,sampleTerrainProjection} from "./pupu-hybrid-companion01.mjs";
test("world/map projection round-trips the live game bounds",()=>{
 for(const p of [{x:-10,z:-10},{x:0,z:0},{x:10,z:10},{x:-2.5,z:7.25}]){
  const map=worldToMap(p);const back=mapToWorld(map);
  assert.ok(Math.abs(back.x-p.x)<1e-9);assert.ok(Math.abs(back.z-p.z)<1e-9);
 }
});
test("map taps clamp to the actual playable world, not a second grid",()=>{
 assert.deepEqual(mapToWorld({x:-2,y:3}),{x:-10,z:10});
 assert.equal(PUPU_HYBRID_BOUNDS.maxX,10);assert.equal(PUPU_HYBRID_BOUNDS.minZ,-10);
});
test("helper hint suggests the nearest uncollected carrot without changing player state",()=>{
 const player={x:0,z:0},before={...player};
 const hint=nearestCarrotHint(player,[{id:"far",x:8,z:0},{id:"near",x:1,z:-1,got:false},{id:"done",x:.1,z:0,got:true}]);
 assert.equal(hint.id,"near");assert.equal(hint.direction,"pohjoiseen itään");assert.ok(hint.distance>1.4&&hint.distance<1.5);
 assert.deepEqual(player,before);assert.match(hint.text,/Sinä ohjaat pupua/);
});
test("helper reports completion when no carrots remain",()=>{
 assert.equal(nearestCarrotHint({x:0,z:0},[{x:1,z:1,got:true}]).done,true);
});
test("top-down projection samples the supplied shared 3D height function",()=>{
 const seen=[];const samples=sampleTerrainProjection((x,z)=>{seen.push([x,z]);return x+z;},{columns:4,rows:3});
 assert.equal(samples.length,12);assert.deepEqual(seen[0],[-7.5,-6.666666666666667]);
 assert.equal(samples[0].height,samples[0].x+samples[0].z);
});

test("map destination produces a normalized movement command toward the selected point",()=>{
 const command=navigationDirection({x:0,z:0},{x:3,z:4});
 assert.equal(command.valid,true);assert.equal(command.arrived,false);
 assert.ok(Math.abs(command.x-.6)<1e-9);assert.ok(Math.abs(command.z-.8)<1e-9);
});
test("movement command slows near the destination and stops inside arrival radius",()=>{
 const far=navigationDirection({x:0,z:0},{x:1,z:0});
 const near=navigationDirection({x:0,z:0},{x:.5,z:0});
 const arrived=navigationDirection({x:0,z:0},{x:.2,z:0});
 assert.ok(far.x>near.x&&near.x>0);assert.equal(arrived.arrived,true);assert.equal(arrived.x,0);assert.equal(arrived.z,0);
});
test("invalid navigation input never emits a movement command",()=>{
 const command=navigationDirection({x:NaN,z:0},{x:2,z:2});
 assert.equal(command.valid,false);assert.equal(command.x,0);assert.equal(command.z,0);
});
