import test from "node:test";
import assert from "node:assert/strict";
import {PUPU_HYBRID_BOUNDS,worldToMap,mapToWorld,nearestCarrotHint,sampleTerrainProjection,resolveTargetDirection} from "./pupu-hybrid-companion01.mjs";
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

test("map target produces a normalized real movement direction and stops at arrival",()=>{const d=resolveTargetDirection({x:0,z:0},{x:3,z:4});assert.ok(Math.abs(d.x-.6)<1e-9);assert.ok(Math.abs(d.z-.8)<1e-9);assert.equal(resolveTargetDirection({x:3,z:4},{x:3.2,z:4.1}),null);assert.equal(resolveTargetDirection({x:0,z:0},null),null);});

import {readPupuCompanionPreferences,writePupuCompanionPreferences,PUPU_COMPANION_STORAGE_KEY} from "./pupu-hybrid-companion01.mjs";
test("companion preferences persist corner, size, minimized and open state",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(writePupuCompanionPreferences(storage,{corner:3,width:180,height:210,minimized:true,open:false}),true);
 assert.equal(data.has(PUPU_COMPANION_STORAGE_KEY),true);
 assert.deepEqual(readPupuCompanionPreferences(storage),{corner:3,width:180,height:210,minimized:true,open:false});
});
test("companion preferences reject malformed storage and clamp dimensions",()=>{
 const data=new Map([[PUPU_COMPANION_STORAGE_KEY,JSON.stringify({corner:9,width:9999,height:2,minimized:"yes",open:"no"})]]);
 const prefs=readPupuCompanionPreferences({getItem:k=>data.get(k)});
 assert.deepEqual(prefs,{corner:0,width:720,height:140,minimized:false,open:true});
 assert.deepEqual(readPupuCompanionPreferences({getItem:()=>"{bad"}),{corner:0,width:null,height:null,minimized:false,open:true});
});
