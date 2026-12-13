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

function inspectTopology(part) {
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
  const openEdges = [...edgeUse].filter(([, use]) => use.count !== 2 || use.direction !== 0);
  const geometry = buildAstralPartGeometry(part);
  const volume = signedSixVolume(geometry);
  return {
    sourceId: part.sourceId,
    closed: edgeUse.size > 0 && openEdges.length === 0,
    openEdgeCount: openEdges.length,
    triangleCount: geometry.triangleCount,
    signedVolume: volume / 6,
    outward: openEdges.length === 0 && volume > 1e-8,
  };
}

test("architectural topology audit inventories closed solids and open surfaces", () => {
  const world = createSenatintori({});
  const parts = world.geometryParts().filter(part =>
    part.kind === "building" || part.kind === "fill-block"
  );
  assert.equal(parts.length, 256, "architectural source-part inventory changed");

  const results = parts.map(inspectTopology);
  assert.ok(results.every(item => item.triangleCount > 0), "architectural part without rendered triangles");
  const closedOutward = results.filter(item => item.outward);
  const openOrInconsistent = results.filter(item => !item.outward);
  console.log("SENAATINTORI ARCHITECTURAL TOPOLOGY", JSON.stringify({
    total: results.length,
    closedOutward: closedOutward.length,
    openOrInconsistent: openOrInconsistent.length,
    openOrInconsistentParts: openOrInconsistent,
  }));
  assert.ok(closedOutward.length > 0, "audit found no closed outward-wound architectural solids");
});
