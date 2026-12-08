import test from "node:test";
import assert from "node:assert/strict";
import { createCanonicalFoxLibraryPacket, auditFoxGallerySourcePacket } from "./fox-gallery-audit.mjs";
import { triangulateFoxLibraryPacket } from "./fox-gallery-mesh.mjs";
import { buildFoxSharedCharacterPacket } from "./fox-shared-character-adapter.mjs";
import * as runtime from "./shared-character-animation-runtime.mjs";
import { createSharedAnimationDriver } from "./shared-character-animation-bridge.mjs";
import { validateSharedCharacterPacket } from "./shared-character-contract.mjs";

test("Fox source becomes a complete editable multi-part triangle mesh", () => {
  const source = createCanonicalFoxLibraryPacket();
  const audit = auditFoxGallerySourcePacket(source);
  assert.equal(audit.ok, true, audit.errors.join(","));
  assert.equal(audit.registrationReady, false);\n  assert.equal(audit.sourceRepresentation, "editable-xyz-guide-rings");
  assert.ok(audit.parts >= 40, `expected a full fox rig, received ${audit.parts} parts`);

  const generated = triangulateFoxLibraryPacket(source, { latitudes: 9, longitudes: 10 });
  assert.equal(generated.meshBuild.parts, source.strokes.length);
  assert.equal(generated.meshBuild.triangleParts, source.strokes.length);
  assert.ok(generated.meshBuild.vertexCount >= source.strokes.length * 100);
  assert.ok(generated.meshBuild.triangleCount >= source.strokes.length * 100);

  for (const part of generated.strokes) {
    assert.ok(part.surfaceVertices.length >= 100, part.jointName);
    assert.ok(part.triangles.length >= 100, part.jointName);
    assert.equal(part.normals.length, part.surfaceVertices.length, part.jointName);
    assert.equal(part.uvs.length, part.surfaceVertices.length, part.jointName);
    assert.ok(part.triangles.every(face => face.length === 3 && face.every(i => Number.isInteger(i) && i >= 0 && i < part.surfaceVertices.length)), part.jointName);
  }
});

test("Fox shared packet keeps its full articulated rig, materials and per-vertex skinning", () => {
  const source = createCanonicalFoxLibraryPacket();
  const built = buildFoxSharedCharacterPacket(source);
  assert.equal(built.validation.ok, true, built.validation.errors.join(","));
  assert.equal(built.sourceAudit.ok, true);\n  assert.equal(built.meshBuild.triangleParts, source.strokes.length);
  assert.equal(built.packet.characterId, "astral-kettu");
  assert.ok(built.packet.rig.joints.length >= 40);
  assert.equal(built.packet.meshParts.length, source.strokes.length);
  assert.ok(built.packet.materials.length >= 6);
  assert.ok(built.packet.animationClips.some(clip => clip.id === "fox-idle"));
  assert.ok(built.packet.animationClips.some(clip => clip.id === "fox-walk"));
  assert.ok(built.packet.animationClips.some(clip => clip.id === "fox-run"));

  for (const part of built.packet.meshParts) {
    assert.ok(part.vertices.length >= 100, part.id);
    assert.ok(part.triangles.length >= 100, part.id);
    assert.equal(part.skinWeights.length, part.vertices.length, part.id);
    assert.ok(part.skinWeights.every(weights =>
      weights.length > 0 &&
      Math.abs(weights.reduce((sum, item) => sum + item.weight, 0) - 1) < 1e-4 &&
      weights.every(item => Number.isFinite(item.weight) && item.weight >= 0)
    ), part.id);
  }
});

test("Fox walk animation deforms real mesh vertices and preserves topology", () => {
  const { packet } = buildFoxSharedCharacterPacket(createCanonicalFoxLibraryPacket());
  assert.equal(validateSharedCharacterPacket(packet).ok, true);
  const idle = runtime.evaluateSharedCharacterAnimation(packet, "fox-idle", 0);
  const walkStart = runtime.evaluateSharedCharacterAnimation(packet, "fox-walk", 0);
  const walkLater = runtime.evaluateSharedCharacterAnimation(packet, "fox-walk", 30);
  assert.equal(idle.meshParts.length, packet.meshParts.length);
  assert.equal(walkLater.meshParts.length, packet.meshParts.length);

  let displacement = 0;
  for (let partIndex = 0; partIndex < packet.meshParts.length; partIndex++) {
    const source = packet.meshParts[partIndex];
    const start = walkStart.meshParts[partIndex];
    const later = walkLater.meshParts[partIndex];
    assert.equal(start.triangles.length, source.triangles.length, source.id);
    assert.equal(later.triangles.length, source.triangles.length, source.id);
    assert.equal(later.vertices.length, source.vertices.length, source.id);
    assert.ok(later.vertices.every(point => point.length === 3 && point.every(Number.isFinite)), source.id);
    assert.ok(later.normals.every(normal => normal.length === 3 && normal.every(Number.isFinite)), source.id);
    for (let i = 0; i < start.vertices.length; i++) {
      displacement += Math.hypot(
        later.vertices[i][0] - start.vertices[i][0],
        later.vertices[i][1] - start.vertices[i][1],
        later.vertices[i][2] - start.vertices[i][2]
      );
    }
  }
  assert.ok(displacement > 0.01, `fox walk did not deform the mesh: ${displacement}`);
});

test("Fox registers and publishes a validated renderer-neutral animation frame", () => {
  const { packet } = buildFoxSharedCharacterPacket(createCanonicalFoxLibraryPacket());
  const driver = createSharedAnimationDriver(runtime, { maxHz: 30 });
  assert.equal(driver.register(packet, value => ({ ok: validateSharedCharacterPacket(value).ok })).ok, true);
  const result = driver.update({
    characterId: "astral-kettu",
    clipId: "fox-walk",
    tick: 30,
    nowMs: 100,
    root: { position: [0, 0, 0], rotation: [0, 0, 0, 1], scale: [1, 1, 1] }
  });
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.skipped, false);
  assert.equal(result.frame.characterId, "astral-kettu");
  assert.ok(result.frame.vertexCount >= packet.meshParts.length * 100);
});
