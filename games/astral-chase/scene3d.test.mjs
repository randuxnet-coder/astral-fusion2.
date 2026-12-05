import assert from "node:assert/strict";
import {buildCubeVertices,buildSphereVertices,buildSphereUVs,buildConeVertices} from "./scene3d.mjs";
const cube=buildCubeVertices();
const sphere=buildSphereVertices();
const cone=buildConeVertices();\nconst uv=buildSphereUVs();
assert.equal(cube.length/3,36,"cube must contain 12 complete triangles");
assert.equal(cube.length%9,0,"cube triangles must have complete xyz coordinates");
assert.equal(sphere.length/3,12*16*6,"sphere triangle count");\nassert.equal(uv.length/2,sphere.length/3,"sphere UV coordinates must match every vertex");\nassert.ok([...uv].every(v=>Number.isFinite(v)&&v>=0&&v<=1),"sphere UV coordinates must be finite and normalized");
assert.equal(cone.length/3,16*6,"cone triangle count");
for(const [name,data] of [["cube",cube],["sphere",sphere],["cone",cone]]){
  assert.ok([...data].every(Number.isFinite),name+" geometry must contain finite coordinates");
}
console.log("Astral Chase 3D primitive geometry tests passed");
