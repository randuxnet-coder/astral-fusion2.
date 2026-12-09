import test from "node:test";
import assert from "node:assert/strict";
import { createPupuSharedAnimationEvaluator, createPupuSharedAnimationPacket } from "./pupu-shared-animation-adapter.mjs";

const sourcePacket = () => ({
  meshParts: [{ id: "body", materialId: "fur", vertices: [[0, 0, 0]], normals: [[0, 1, 0]], triangles: [[0, 0, 0]], skinWeights: [] }],
  rig: { joints: [{ id: "root" }] },
  animationBindings: []
});

test("Pupu adapter preserves the authored model and exposes both existing animation clips", () => {
  const packet = createPupuSharedAnimationPacket(sourcePacket());
  assert.equal(packet.characterId, "astral-pupu");
  assert.deepEqual(packet.animationClips.map(clip => clip.id), ["PUPU-ANIM-01", "PUPU-ANIM-22"]);
  assert.equal(packet.meshParts[0].materialId, "fur");
});

test("Pupu adapter delegates pose evaluation and mesh deformation to the existing rig API", () => {
  let received = null;
  const meshApi = {
    buildSkinMatrices(joints, channels) { received = { joints, channels }; return new Map([["root", [1]]]); },
    deform(parts, matrices) { return { meshParts: parts.map(part => ({ ...part, vertices: [[1, 2, 3]], normals: [[0, 1, 0]] })) }; }
  };
  const packet = createPupuSharedAnimationPacket(sourcePacket());
  const evaluator = createPupuSharedAnimationEvaluator(meshApi);
  const channels = { "body-bounce": 0.2 };
  const result = evaluator(packet, "PUPU-ANIM-01", 42, channels);
  assert.equal(received.channels, channels);
  assert.deepEqual(result.meshParts[0].vertices, [[1, 2, 3]]);
  assert.equal(result.pose.clipId, "PUPU-ANIM-01");
});

test("Pupu adapter rejects unknown clips and malformed rigs", () => {
  const evaluator = createPupuSharedAnimationEvaluator({
    buildSkinMatrices: () => new Map(),
    deform: () => ({ meshParts: [] })
  });
  assert.throws(() => evaluator(createPupuSharedAnimationPacket(sourcePacket()), "fox-run", 0), /clip-unknown/);
  assert.throws(() => createPupuSharedAnimationPacket({ meshParts: [] }), /packet-invalid/);
});
