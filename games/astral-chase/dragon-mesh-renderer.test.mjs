import test from "node:test";
import assert from "node:assert/strict";
import { buildDragonMeshData } from "./dragon-mesh-renderer.mjs";

test("dragon mesh triangulates native polygons and computes normals", () => {
  const result = buildDragonMeshData({
    points:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],
    faces:[[0,1,2,3]]
  });
  assert.equal(result.ok,true);
  assert.equal(result.triangles,2);
  assert.equal(result.vertices.length,36);
  assert.equal(result.indices.length,6);
  assert.deepEqual(Array.from(result.vertices.slice(3,6)),[0,0,1]);
});

test("dragon mesh rejects out-of-range surface indices", () => {
  const result = buildDragonMeshData({
    points:[[0,0,0],[1,0,0],[0,1,0]],
    faces:[[0,1,8]]
  });
  assert.equal(result.ok,false);
  assert.deepEqual(result.errors,["mesh-face-index-invalid"]);
});

test("dragon mesh rejects degenerate triangles", () => {
  const result = buildDragonMeshData({
    points:[[0,0,0],[1,0,0],[2,0,0]],
    faces:[[0,1,2]]
  });
  assert.equal(result.ok,false);
  assert.deepEqual(result.errors,["mesh-has-no-valid-triangles"]);
});
