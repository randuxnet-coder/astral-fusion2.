import assert from "node:assert/strict";
import test from "node:test";
import { buildSenaatintoriPreset } from "./SenaatintoriPreset.mjs";

function triangleAreaSquared(a, b, c) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cross = [
    ab[1] * ac[2] - ab[2] * ac[1],
    ab[2] * ac[0] - ab[0] * ac[2],
    ab[0] * ac[1] - ab[1] * ac[0],
  ];
  return cross.reduce((sum, value) => sum + value * value, 0);
}

function profilePart(part) {
  const points = part.points || [];
  const faces = part.skin?.faces || [];
  const uniquePoints = new Set(points.map(point => point.join(",")));
  let triangles = 0;
  let degenerateTriangles = 0;
  const triangleKeys = new Set();
  let duplicateTriangles = 0;
  for (const face of faces) {
    for (let i = 1; i < face.length - 1; i++) {
      const tri = [face[0], face[i], face[i + 1]];
      triangles++;
      const a = points[tri[0]], b = points[tri[1]], c = points[tri[2]];
      if (!a || !b || !c || triangleAreaSquared(a, b, c) <= 1e-18) degenerateTriangles++;
      const key = tri.slice().sort((x, y) => x - y).join(":");
      if (triangleKeys.has(key)) duplicateTriangles++;
      triangleKeys.add(key);
    }
  }
  return {
    id: part.sourceId,
    name: part.name,
    kind: part.kind || "unspecified",
    chunk: part.chunk || "unspecified",
    points: points.length,
    uniquePoints: uniquePoints.size,
    repeatedPoints: points.length - uniquePoints.size,
    faces: faces.length,
    triangles,
    edges: (part.edges || []).length,
    degenerateTriangles,
    duplicateTriangles,
  };
}

test("reports the generated map geometry cost without changing any geometry", () => {
  const scene = buildSenaatintoriPreset();
  const parts = scene.parts.map(profilePart);
  const byKind = {};
  for (const part of parts) {
    const row = byKind[part.kind] ||= {
      parts: 0, points: 0, faces: 0, triangles: 0, edges: 0,
      repeatedPoints: 0, degenerateTriangles: 0, duplicateTriangles: 0,
    };
    row.parts++;
    for (const key of ["points", "faces", "triangles", "edges", "repeatedPoints", "degenerateTriangles", "duplicateTriangles"]) {
      row[key] += part[key];
    }
  }
  const totals = parts.reduce((sum, part) => {
    for (const key of ["points", "faces", "triangles", "edges", "repeatedPoints", "degenerateTriangles", "duplicateTriangles"]) {
      sum[key] += part[key];
    }
    return sum;
  }, {
    parts: parts.length, points: 0, faces: 0, triangles: 0, edges: 0,
    repeatedPoints: 0, degenerateTriangles: 0, duplicateTriangles: 0,
  });
  const largest = [...parts]
    .sort((a, b) => b.triangles - a.triangles || b.points - a.points)
    .slice(0, 20)
    .map(({ id, kind, chunk, points, faces, triangles, edges, repeatedPoints, degenerateTriangles, duplicateTriangles }) =>
      ({ id, kind, chunk, points, faces, triangles, edges, repeatedPoints, degenerateTriangles, duplicateTriangles }));
  console.log("SENAATINTORI GENERATOR GEOMETRY PROFILE", JSON.stringify({
    schema: scene.schema,
    totals,
    byKind: Object.fromEntries(Object.entries(byKind).sort((a, b) => b[1].triangles - a[1].triangles)),
    largestParts: largest,
  }));
  assert.equal(totals.parts, scene.parts.length);
  assert.equal(totals.triangles, scene.counts.triangles);
  assert.equal(totals.degenerateTriangles, 0, "source geometry has no degenerate triangles");
});
