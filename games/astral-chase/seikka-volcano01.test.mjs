import test from "node:test";
import assert from "node:assert/strict";
import {buildSeikkaVolcano,buildSeikkaLavaFlow,createSeikkaEruption,sampleSeikkaEruption} from "./seikka-volcano01.mjs";
const flat=()=>0;
const validMesh=m=>m.vertices instanceof Float32Array&&m.indices instanceof Uint16Array&&m.vertices.length>0&&m.indices.length>0&&m.vertices.every(Number.isFinite)&&m.indices.every(i=>i<m.vertices.length/6);
test("volcano creates cone, crater rim, interior and an explicit vent",()=>{
 const v=buildSeikkaVolcano({x:2,z:-1,baseRadius:5,height:4,craterRadius:1.2,craterDepth:.7,terrainHeight:flat});
 assert.equal(v.schema,"astral.seikka.volcano.v1");assert.ok(validMesh(v.meshes.cone));assert.ok(validMesh(v.meshes.craterRim));assert.ok(validMesh(v.meshes.craterInterior));
 assert.equal(v.vent.x,2);assert.equal(v.vent.z,-1);assert.ok(v.vent.y>0);assert.equal(v.blocker.type,"volcano");assert.equal(v.hazard.type,"volcanic-heat");
});
test("lava flow has a raised surface, real side volume, heat cells and non-walkable blockers",()=>{
 const flow=buildSeikkaLavaFlow({path:[{x:0,z:0},{x:2,z:0},{x:3,z:2}],width:1,depth:.8,terrainHeight:flat});
 assert.equal(flow.schema,"astral.seikka.lava-flow.v1");assert.ok(validMesh(flow.surface));assert.ok(validMesh(flow.crust));
 assert.equal(flow.walkable,false);assert.ok(flow.hazards.length>=2);assert.ok(flow.blockers.every(b=>b.type==="lava-volume"&&b.maxY>b.minY));
 assert.ok([...flow.surface.vertices].some((v,i)=>i%6===1&&v>.05));
});
test("eruption phases progress deterministically and end in dormant state",()=>{
 const args={seed:42,vent:{x:1,y:5,z:2},warningMs:100,pressureMs:100,blastMs:100,flowMs:200,coolMs:300,projectileCount:8,flowPath:[{x:1,z:2},{x:2,z:3}]};
 const a=createSeikkaEruption(args),b=createSeikkaEruption(args);
 assert.deepEqual(a.projectiles,b.projectiles);assert.equal(a.totalMs,800);assert.equal(a.projectiles.length,8);
 assert.equal(sampleSeikkaEruption(a,0).phase,"warning");assert.equal(sampleSeikkaEruption(a,100).phase,"pressure");
 assert.equal(sampleSeikkaEruption(a,200).phase,"blast");assert.equal(sampleSeikkaEruption(a,300).phase,"flow");
 assert.equal(sampleSeikkaEruption(a,500).phase,"cooling");assert.equal(sampleSeikkaEruption(a,800).phase,"dormant");
 assert.ok(sampleSeikkaEruption(a,200).heatRadius>0);assert.ok(sampleSeikkaEruption(a,300).flowActive);
});
test("invalid geometry, flow and eruption parameters fail closed",()=>{
 assert.throws(()=>buildSeikkaVolcano({baseRadius:.2}),/volcano-settings-invalid/);
 assert.throws(()=>buildSeikkaLavaFlow({path:[{x:0,z:0}]}),/flow-path-invalid/);
 assert.throws(()=>createSeikkaEruption({warningMs:0}),/eruption-settings-invalid/);
 assert.throws(()=>sampleSeikkaEruption(null,0),/eruption-sample-invalid/);
});
