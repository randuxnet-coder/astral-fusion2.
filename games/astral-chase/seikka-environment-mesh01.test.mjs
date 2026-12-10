import test from "node:test";
import assert from "node:assert/strict";
import {createSeikkaEnvironmentMeshes} from "./seikka-environment-mesh01.mjs";
const flat=()=>0;
const validMesh=m=>m.vertices instanceof Float32Array&&m.indices instanceof Uint16Array&&m.vertices.length>0&&m.indices.length>0&&m.vertices.every(Number.isFinite);
test("water and lava are separate triangulated XYZ surfaces using authored navigation zones",()=>{
 const waterZones=[{type:"ellipse",x:-2,z:1,radiusX:1.2,radiusZ:.8}];
 const lavaZones=[{type:"capsule",a:{x:1,z:-1},b:{x:3,z:2},radius:.35}];
 const env=createSeikkaEnvironmentMeshes({terrainHeight:flat,waterZones,lavaZones});
 assert.equal(env.water.length,1);assert.equal(env.lava.length,1);
 assert.equal(env.water[0].walkable,false);assert.equal(env.lava[0].walkable,false);
 assert.equal(env.blockers.length,2);
 assert.ok(validMesh(env.water[0].mesh));assert.ok(validMesh(env.lava[0].mesh));
 assert.ok(env.water[0].mesh.vertices.some((v,i)=>i%6===1&&v>.03));
 assert.ok(env.lava[0].mesh.vertices.some((v,i)=>i%6===1&&v>.05));
});
test("side islands produce real raised geometry",()=>{
 const env=createSeikkaEnvironmentMeshes({terrainHeight:flat,islands:[{x:0,z:0,radiusX:2,radiusZ:1.5,rise:.8}]});
 assert.equal(env.islands.length,1);assert.ok(validMesh(env.islands[0].mesh));
 assert.ok([...env.islands[0].mesh.vertices].some((v,i)=>i%6===1&&v>.5));
});
test("stairs produce stepped XYZ meshes and bounded collision regions",()=>{
 const env=createSeikkaEnvironmentMeshes({terrainHeight:flat,stairs:[{from:{x:-2,z:0},to:{x:2,z:0},width:1,rise:.15}]});
 assert.equal(env.stairs.length,1);assert.ok(validMesh(env.stairs[0].mesh));
 assert.ok(env.stairBlockers.length>=2);
 assert.ok(env.stairs[0].blockers.every(b=>b.type==="box"&&b.maxY>0));
});
test("invalid terrain, water and stair inputs fail closed",()=>{
 assert.throws(()=>createSeikkaEnvironmentMeshes({}),/terrain-height-required/);
 assert.throws(()=>createSeikkaEnvironmentMeshes({terrainHeight:flat,waterZones:[{type:"unknown"}]}),/zone-invalid/);
 assert.throws(()=>createSeikkaEnvironmentMeshes({terrainHeight:flat,stairs:[{from:{x:0,z:0},to:{x:0,z:0}}]}),/stair-invalid/);
});
