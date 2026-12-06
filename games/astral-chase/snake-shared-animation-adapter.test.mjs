import test from "node:test";
import assert from "node:assert/strict";
import { buildSnakeSharedCharacterPacket } from "./snake-shared-animation-adapter.mjs";
import { evaluateSharedCharacterAnimation } from "./shared-character-animation-runtime.mjs";

test("snake adapter exports real triangle meshes and the complete articulated rig", () => {
  const packet = buildSnakeSharedCharacterPacket();
  assert.equal(packet.characterId, "astral-snake");
  assert.ok(packet.rig.joints.length >= 20);
  assert.ok(packet.meshParts.length >= 20);
  assert.ok(packet.meshParts.every(part => part.vertices.length > 100 && part.triangles.length > 100));
  assert.ok(packet.meshParts.every(part => part.skinWeights.every(weights => weights.length === 1 && weights[0].weight === 1)));
});

test("snake animation clips deform the same shared mesh through the common runtime", () => {
  const packet = buildSnakeSharedCharacterPacket();
  const idle = evaluateSharedCharacterAnimation(packet, "snake-idle", 0);
  const slither = evaluateSharedCharacterAnimation(packet, "snake-slither", 30);
  assert.equal(idle.meshParts.length, packet.meshParts.length);
  assert.equal(slither.meshParts.length, packet.meshParts.length);
  const idleBody = idle.meshParts.find(part => part.id === "snake-mesh-body_04");
  const movingBody = slither.meshParts.find(part => part.id === "snake-mesh-body_04");
  assert.notDeepEqual(movingBody.vertices, idleBody.vertices);
  assert.ok(movingBody.vertices.flat().every(Number.isFinite));
});

test("snake tunnel and alert clips remain valid shared animation states", () => {
  const packet = buildSnakeSharedCharacterPacket();
  for (const clip of ["snake-tunnel", "snake-alert"]) {
    const frame = evaluateSharedCharacterAnimation(packet, clip, 45);
    assert.ok(frame.pose.joints.root);
    assert.ok(frame.skinMatrices.size >= 20);
  }
});
