import assert from "node:assert/strict";
import test from "node:test";
import { createSenaatintoriBatches } from "./SenaatintoriBatchAdapter.mjs";

class FakeMesh {
  constructor(name, scene) { this.name = name; this.scene = scene; this.metadata = {}; this.disposed = false; }
  dispose() { this.disposed = true; }
}
class FakeVertexData {
  applyToMesh(mesh) { mesh.vertexData = this; }
}
const material = { id: "stone" };
const part = (sourceId, x) => ({
  sourceId,
  libraryModel: "astral.world.senatintori.v1",
  name: sourceId,
  shape: "mesh",
  color: "#888888",
  points: [[x, 0, 0], [x + 1, 0, 0], [x, 1, 0]],
  edges: [],
  skin: { kind: "solid", faces: [[0, 1, 2]] },
});

test("static parts with the same material become one render batch", () => {
  const scene = {};
  const result = createSenaatintoriBatches({
    Babylon: { Mesh: FakeMesh, VertexData: FakeVertexData },
    scene,
    parts: [part("senatintori:a", 0), part("senatintori:b", 2)],
    materialFor: () => material,
    chunkId: "plaza",
  });
  assert.equal(result.meshes.length, 1);
  assert.equal(result.diagnostics.partCount, 2);
  assert.equal(result.diagnostics.batchCount, 1);
  assert.equal(result.diagnostics.triangleCount, 2);
  assert.equal(result.meshes[0].vertexData.positions.length, 18);
  assert.deepEqual(result.meshes[0].metadata.astral.sourceIds, ["senatintori:a", "senatintori:b"]);
  result.dispose();
  assert.equal(result.meshes[0].disposed, true);
});

test("different materials remain separate batches", () => {
  const result = createSenaatintoriBatches({
    Babylon: { Mesh: FakeMesh, VertexData: FakeVertexData },
    scene: {},
    parts: [part("senatintori:a", 0), part("senatintori:b", 2)],
    materialFor: p => p.sourceId.endsWith(":a") ? { id: "a" } : { id: "b" },
  });
  assert.equal(result.meshes.length, 2);
  assert.equal(result.diagnostics.partCount, 2);
  assert.equal(result.diagnostics.triangleCount, 2);
});


test("building front and side faces can use different material batches", () => {
  const front = { id: "front" }, side = { id: "side" };
  const building = {
    sourceId: "senatintori:building:west",
    libraryModel: "astral.world.senatintori.v1",
    name: "building:west",
    shape: "mesh",
    kind: "building",
    color: "#d8b45c",
    bounds: { min: [0, 0, 0], max: [1, 1, 1] },
    points: [
      [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
      [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
    ],
    edges: [],
    skin: { kind: "solid", faces: [[0, 1, 2, 3], [4, 7, 6, 5]] },
    uvMode: "planar",
  };
  const result = createSenaatintoriBatches({
    Babylon: { Mesh: FakeMesh, VertexData: FakeVertexData },
    scene: {},
    parts: [building],
    materialFor: (_part, normal) => normal[2] > 0 ? front : side,
    chunkId: "facade",
  });
  assert.equal(result.meshes.length, 2);
  assert.equal(result.diagnostics.partCount, 1);
  assert.equal(result.diagnostics.triangleCount, 4);
  assert.ok(result.meshes.every(mesh => mesh.metadata.astral.sourceIds.includes("senatintori:building:west")));
});
