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
    constructor(name, size) { this.name = name; this.size = size; this.updated = false; }
    getContext() { return context; }
    update() { this.updated = true; }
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
  class FakePBRMaterial {
    constructor(name) { this.name = name; }
    dispose() {}
  }
  const Babylon = {
    Mesh: FakeMesh,
    VertexData: FakeVertexData,
    DynamicTexture: FakeDynamicTexture,
    StandardMaterial: FakeStandardMaterial,
    PBRMaterial: FakePBRMaterial,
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
  const facadeBatch = result.meshes.find(mesh => mesh.material.albedoTexture instanceof FakeDynamicTexture);
  const solidBatch = result.meshes.find(mesh => !mesh.material.albedoTexture);
  assert.ok(facadeBatch, "vertical building faces must reach a PBR albedo-textured facade batch");
  assert.ok(solidBatch, "horizontal roof/floor faces must remain in a separate untextured batch");
  assert.equal(facadeBatch.metadata.astral.triangleCount, 8);
  assert.equal(solidBatch.metadata.astral.triangleCount, 4);
  assert.equal(facadeBatch.vertexData.positions.length / 3, 16,
    "identical position/normal/UV vertices must be reused without smoothing hard facade edges");
  assert.equal(solidBatch.vertexData.positions.length / 3, 8,
    "identical position/normal/UV vertices must be reused on horizontal faces");
  assert.ok(facadeBatch.material instanceof FakePBRMaterial);
  assert.ok(facadeBatch.material.albedoTexture.updated);
  assert.equal(facadeBatch.checkCollisions, false, "render-only facade batches must not block the free inspection camera");
  assert.equal(solidBatch.checkCollisions, false, "render-only building batches must not block the free inspection camera");
  const uValues = facadeBatch.vertexData.uvs.filter((_, index) => index % 2 === 0);
  const vValues = facadeBatch.vertexData.uvs.filter((_, index) => index % 2 === 1);
  assert.ok(Math.min(...uValues) <= 0.001 && Math.max(...uValues) >= 0.999,
    "target facade batch must cover the full horizontal texture range");
  assert.ok(Math.min(...vValues) <= 0.001 && Math.max(...vValues) >= 0.999,
    "target facade batch must cover the full vertical texture range");
  assert.deepEqual(facadeBatch.metadata.astral.sourceIds, ["senatintori:city:south:middle:body"]);
  result.dispose();
  factory.dispose();
});
