import assert from "node:assert/strict";
import test from "node:test";
import { createSenaatintoriBatches } from "./SenaatintoriBatchAdapter.mjs";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import { createSenaatintoriSurfaceMaterials } from "./SenaatintoriSurfaceMaterials.mjs";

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


test("the south-middle building reaches the real batch adapter as facade and roof material groups", () => {
  const context = {
    clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    quadraticCurveTo() {}, closePath() {}, arc() {}, stroke() {}, fill() {},
  };
  class FakeDynamicTexture {
    constructor(name, size) { this.name = name; this.size = size; }
    getContext() { return context; }
    update() {}
    getSize() { return this.size; }
    dispose() {}
  }
  class FakeColor3 {
    constructor(r, g, b) { Object.assign(this, { r, g, b }); }
    scale(factor) { return new FakeColor3(this.r * factor, this.g * factor, this.b * factor); }
  }
  class FakeStandardMaterial {
    constructor(name) { this.name = name; }
    dispose() {}
  }
  const Babylon = {
    Mesh: FakeMesh,
    VertexData: FakeVertexData,
    DynamicTexture: FakeDynamicTexture,
    StandardMaterial: FakeStandardMaterial,
    Color3: FakeColor3,
    Texture: { BILINEAR_SAMPLINGMODE: 1, WRAP_ADDRESSMODE: 2 },
  };
  const world = createSenatintori({});
  const factory = createSenaatintoriSurfaceMaterials(Babylon, {}, world, { quality: "low" });
  const building = world.geometryParts({ chunks: ["etela"] })
    .find(part => part.sourceId === "senatintori:city:south:middle:body");
  assert.ok(building, "the target building must exist in the south chunk");

  const result = createSenaatintoriBatches({
    Babylon,
    scene: {},
    parts: [building],
    materialFor: (part, normal) => factory.materialFor(part, normal),
    chunkId: "etela",
  });
  const facadeBatch = result.meshes.find(mesh => mesh.material.diffuseTexture instanceof FakeDynamicTexture);
  const solidBatch = result.meshes.find(mesh => !mesh.material.diffuseTexture);
  assert.ok(facadeBatch, "vertical building faces must reach a textured facade batch");
  assert.ok(solidBatch, "horizontal roof/floor faces must remain in a separate solid batch");
  assert.equal(facadeBatch.metadata.astral.triangleCount, 8);
  assert.equal(solidBatch.metadata.astral.triangleCount, 4);
  assert.deepEqual(facadeBatch.metadata.astral.sourceIds, ["senatintori:city:south:middle:body"]);
  result.dispose();
  factory.dispose();
});
