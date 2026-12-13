import assert from "node:assert/strict";
import test from "node:test";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import { buildAstralPartGeometry } from "./NativeGeometryAdapter.mjs";

function edgeKey(a, b) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function signedSixVolume(geometry) {
  let volume = 0;
  for (let i = 0; i < geometry.indices.length; i += 3) {
    const read = index => geometry.positions.slice(index * 3, index * 3 + 3);
    const [a, b, c] = [
      read(geometry.indices[i]),
      read(geometry.indices[i + 1]),
      read(geometry.indices[i + 2]),
    ];
    volume +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) +
      a[1] * (b[2] * c[0] - b[0] * c[2]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return volume;
}

test("all architectural solids have closed, consistently outward-wound topology", () => {
  const world = createSenatintori({});
  const parts = world.geometryParts().filter(part =>
    part.kind === "building" || part.kind === "fill-block"
  );

  assert.equal(parts.length, 256, "architectural source-part inventory changed; audit the expected set");

  for (const part of parts) {
    const edgeUse = new Map();
    for (const face of part.skin?.faces || []) {
      for (let i = 0; i < face.length; i++) {
        const a = face[i], b = face[(i + 1) % face.length];
        const key = edgeKey(a, b);
        const entry = edgeUse.get(key) || { count: 0, direction: 0 };
        entry.count += 1;
        entry.direction += a < b ? 1 : -1;
        edgeUse.set(key, entry);
      }
    }

    assert.ok(edgeUse.size > 0, `${part.sourceId}: no polygon faces`);
    for (const [edge, use] of edgeUse) {
      assert.equal(use.count, 2, `${part.sourceId}: edge ${edge} must belong to exactly two faces`);
      assert.equal(use.direction, 0, `${part.sourceId}: edge ${edge} must have opposite face winding`);
    }

    const geometry = buildAstralPartGeometry(part);
    assert.ok(geometry.triangleCount > 0, `${part.sourceId}: no rendered triangles`);
    const volume = signedSixVolume(geometry);
    assert.ok(volume > 1e-8, `${part.sourceId}: expected outward winding; signed volume=${volume / 6}`);
  }
});
