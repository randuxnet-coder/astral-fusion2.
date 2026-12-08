import test from "node:test";
import assert from "node:assert/strict";
import { animateDragonSharedMesh } from "./dragon-animation-runtime.mjs";

test("dragon animation deforms native mesh vertices and preserves topology", () => {
  const character = {
    ok: true,
    joints: [
      { id: "spine", parent: null, axis: [0, 0, 1], offset: [0, 0, 0], limit: 30 },
      { id: "humerusL", parent: "spine", axis: [1, 0, 0], offset: [0, 0, 0], limit: 65 }
    ],
    owners: [
      { part: "astral-dragon-01:spine", joint: "spine" },
      { part: "astral-dragon-01:wing-left", joint: "humerusL" }
    ],
    parts: [
      { id: "astral-dragon-01:spine", shape: "box", points: [[0,0,0],[1,0,0],[0,1,0]] },
      { id: "astral-dragon-01:wing-left", shape: "box", points: [[0,0,0],[1,0,0],[0,1,0]] }
    ]
  };
  const mesh = {
    ok: true,
    meshParts: [{
      id: "astral-dragon-01:wing-left",
      vertices: [[1,0,0],[2,0,0],[1,1,0]],
      normals: [[0,0,1],[0,0,1],[0,0,1]],
      triangles: [[0,1,2]],
      materialId: "dragon-material-1"
    }]
  };
  const frame = animateDragonSharedMesh(mesh, character, "dragon-move", 7.5);
  assert.equal(frame.meshParts.length, 1);
  assert.deepEqual(frame.meshParts[0].triangles, mesh.meshParts[0].triangles);
  assert.notDeepEqual(frame.meshParts[0].vertices, mesh.meshParts[0].vertices);
  assert.equal(frame.animation.jointCount, 2);
  assert.ok(frame.pose.joints.humerusL.rotation.every(Number.isFinite));
  assert.equal(frame.meshParts[0].materialId, "dragon-material-1");
});

test("idle dragon pose is deterministic for the same tick", () => {
  const character = {
    ok: true,
    joints: [{ id: "spine", parent: null, axis: [0,0,1], offset: [0,0,0], limit: 30 }],
    owners: [{ part: "astral-dragon-01:spine", joint: "spine" }],
    parts: [{ id: "astral-dragon-01:spine", shape: "box", points: [[0,0,0],[1,0,0],[0,1,0]] }]
  };
  const mesh = { ok: true, meshParts: [{ id: "astral-dragon-01:spine", vertices: [[0,0,0],[1,0,0],[0,1,0]], normals: [[0,0,1],[0,0,1],[0,0,1]], triangles: [[0,1,2]] }] };
  const a = animateDragonSharedMesh(mesh, character, "dragon-idle", 12);
  const b = animateDragonSharedMesh(mesh, character, "dragon-idle", 12);
  assert.deepEqual(a.meshParts[0].vertices, b.meshParts[0].vertices);
});
