import test from "node:test";
import assert from "node:assert/strict";
import { auditFoxGallerySourcePacket, createCanonicalFoxLibraryPacket } from "./fox-gallery-audit.mjs";

test("canonical Fox source contains real XYZ parts, rig bindings and all materials", () => {
  const packet = createCanonicalFoxLibraryPacket();
  const result = auditFoxGallerySourcePacket(packet);
  assert.equal(result.ok, true, result.errors.join(","));
  assert.equal(result.parts, packet.strokes.length);
  assert.ok(result.rigJoints > 40);
  assert.equal(result.boundJoints, packet.strokes.length);
  assert.equal(result.materials, 6);
  assert.ok(result.points >= result.parts * 36);
  assert.ok(result.edges >= result.parts * 36);
});

test("Fox source audit refuses gallery registration while parts have guide rings but no triangle faces", () => {
  const result = auditFoxGallerySourcePacket(createCanonicalFoxLibraryPacket());
  assert.equal(result.registrationReady, false);
  assert.equal(result.sourceRepresentation, "editable-xyz-guide-rings");
  assert.equal(result.reason, "triangle-mesh-not-yet-generated-or-invalid");
  assert.equal(result.triangleParts, 0);
});

test("Fox source audit rejects broken part, rig binding and material data", () => {
  const packet = createCanonicalFoxLibraryPacket();
  packet.strokes[0].points[0][0] = Number.NaN;
  packet.strokes[1].jointName = "missing-joint";
  packet.strokes[2].material = "unknown-material";
  const result = auditFoxGallerySourcePacket(packet);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("part-points-invalid"));
  assert.ok(result.errors.includes("joint-binding-invalid"));
  assert.ok(result.errors.includes("part-material-invalid"));
});
