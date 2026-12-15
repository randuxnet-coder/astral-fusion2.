import assert from "node:assert/strict";
import test from "node:test";
import {
  createBabylonAstralPart,
  createBabylonAstralParts,
} from "./BabylonAstralPartAdapter.mjs";

function mockBabylon() {
  const state = { meshes: [], lines: [], materials: [] };
  class Mesh {
    constructor(name, scene) { this.name = name; this.scene = scene; this.updates = []; state.meshes.push(this); }
    updateVerticesData(kind, data) { this.updates.push({ kind, data: data.slice() }); }
    dispose() { this.disposed = true; }
  }
  class VertexData {
    applyToMesh(mesh, updatable) { mesh.vertexData = this; mesh.updatable = updatable; }
  }
  class StandardMaterial {
    constructor(name) { this.name = name; state.materials.push(this); }
    dispose() { this.disposed = true; }
  }
  class Vector3 { constructor(x, y, z) { Object.assign(this, { x, y, z }); } }
  class Color3 { constructor(r, g, b) { Object.assign(this, { r, g, b }); } }
  const MeshBuilder = {
    CreateLineSystem(name, options, scene) {
      if (options.instance) {
        options.instance.lines = options.lines;
        return options.instance;
      }
      const mesh = { name, scene, lines: options.lines, dispose() { this.disposed = true; } };
      state.lines.push(mesh);
      return mesh;
    },
  };
  return { api: { Mesh, VertexData, StandardMaterial, Vector3, Color3, MeshBuilder }, state };
}

const part = {
  sourceId: "dragon-123-spine",
  libraryModel: "astral-dragon-d01",
  name: "Spine",
  shape: "polyline",
  color: "#63c5a6",
  points: [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
  edges: [[0, 1], [1, 2], [2, 0]],
  skin: { kind: "solid", faces: [[0, 1, 2]] },
};

test("mounts a solid Astral part as an updatable Babylon mesh", () => {
  const { api, state } = mockBabylon();
  const handle = createBabylonAstralPart({ Babylon: api, scene: {}, part });
  assert.equal(state.meshes.length, 1);
  assert.deepEqual(handle.mesh.vertexData.indices, [0, 1, 2]);
  assert.equal(handle.mesh.vertexData.uvs.length, 6);
  assert.equal(handle.mesh.updatable, true);
  assert.equal(handle.mesh.metadata.astral.sourceId, part.sourceId);
  handle.dispose();
  assert.equal(handle.mesh.disposed, true);
});

test("updates positions, normals and UVs without changing part identity", () => {
  const { api } = mockBabylon();
  const handle = createBabylonAstralPart({ Babylon: api, scene: {}, part });
  const moved = { ...part, points: part.points.map(([x, y, z]) => [x, y + 2, z]) };
  assert.equal(handle.update(moved), true);
  assert.deepEqual(handle.mesh.updates.map(x => x.kind), ["position", "normal", "uv"]);
  assert.throws(() => handle.update({ ...moved, sourceId: "different" }), /sourceId/);
  handle.dispose();
  assert.throws(() => handle.update(moved), /disposed/);
});

test("mounts edge-only parts as line systems", () => {
  const { api, state } = mockBabylon();
  const wire = {
    ...part, sourceId: "dragon-123-whisker",
    points: [[0, 0, 0], [0, 1, 0]],
    edges: [[0, 1]], skin: undefined,
  };
  const handle = createBabylonAstralPart({ Babylon: api, scene: {}, part: wire });
  assert.equal(state.lines.length, 1);
  assert.equal(handle.mesh, null);
  assert.equal(handle.lineMesh.lines.length, 1);
  handle.update({ ...wire, points: [[0, 0, 0], [0, 2, 0]] });
  assert.equal(handle.lineMesh.lines[0][1].y, 2);
  handle.dispose();
});

test("updates a whole model by stable sourceId and disposes all owned parts", () => {
  const { api, state } = mockBabylon();
  const second = { ...part, sourceId: "dragon-123-head" };
  const model = createBabylonAstralParts({ Babylon: api, scene: {}, parts: [part, second] });
  assert.equal(model.size, 2);
  assert.deepEqual(model.diagnostics(), {
    partCount: 2,
    solidMeshCount: 2,
    lineMeshCount: 0,
    vertexCount: 6,
    triangleCount: 2,
    edgeCount: 6,
  });
  const shifted = [part, second].map(p => ({
    ...p, points: p.points.map(([x, y, z]) => [x, y, z + 1]),
  }));
  assert.equal(model.update(shifted), true);
  assert.throws(() => model.update([part]), /set changed/);
  model.dispose();
  assert.equal(state.meshes.every(m => m.disposed), true);
});
