import assert from "node:assert/strict";
import {buildCubeVertices,buildSphereVertices,buildSphereUVs,buildConeVertices,buildCapsuleVertices,buildSphereNormals,buildRabbitBodyMesh} from "./scene3d.mjs";
const cube=buildCubeVertices();
const sphere=buildSphereVertices();
const cone=buildConeVertices();
const uv=buildSphereUVs();
assert.equal(cube.length/3,36,"cube must contain 12 complete triangles");
assert.equal(cube.length%9,0,"cube triangles must have complete xyz coordinates");
assert.equal(sphere.length/3,12*16*6,"sphere triangle count");
assert.equal(uv.length/2,sphere.length/3,"sphere UV coordinates must match every vertex");
assert.ok([...uv].every(v=>Number.isFinite(v)&&v>=0&&v<=1),"sphere UV coordinates must be finite and normalized");
assert.equal(cone.length/3,16*6,"cone triangle count");
const capsule=buildCapsuleVertices();
assert.equal(capsule.normals.length,capsule.vertices.length,"capsule limbs must have one smooth normal per vertex");
assert.ok([...capsule.normals,...buildSphereNormals()].every(Number.isFinite),"smooth primitive normals must be finite");
for(let i=0;i<capsule.normals.length;i+=3){const n=Math.hypot(capsule.normals[i],capsule.normals[i+1],capsule.normals[i+2]);assert.ok(n>.98&&n<1.02,"capsule normals must be normalized");}

const body=buildRabbitBodyMesh(24);
assert.equal(body.normals.length,body.vertices.length,"merged rabbit surface must have one smooth normal per vertex");
assert.ok([...body.normals].every(Number.isFinite),"surface normals must be finite");
for(let i=0;i<body.normals.length;i+=3){
 const n=Math.hypot(body.normals[i],body.normals[i+1],body.normals[i+2]);
 assert.ok(n>.98&&n<1.02,"surface normals must be normalized for stable lighting");
}
const rendererSource=(await import("node:fs")).readFileSync("games/astral-chase/scene3d.mjs","utf8");
assert.ok(rendererSource.includes("varying vec3 vNormal")&&rendererSource.includes("dot(n,normalize(vec3(-.4,.8,.5)))"),"3D renderer must shade continuous surfaces using their normals");

for(const [name,data] of [["cube",cube],["sphere",sphere],["cone",cone]]){
  assert.ok([...data].every(Number.isFinite),name+" geometry must contain finite coordinates");
}
console.log("Astral Chase 3D primitive geometry tests passed");
