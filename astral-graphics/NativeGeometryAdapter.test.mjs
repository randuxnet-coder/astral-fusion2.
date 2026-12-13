import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAstralGeometryData,
  buildAstralPartGeometry,
  triangulateAstralFace,
} from "./NativeGeometryAdapter.mjs";

const triangle = {
  sourceId: "dragon-instance-spine",
  libraryModel: "astral-dragon-d01",
  name: "Spine",
  shape: "cylinder",
  color: "#63c5a6",
  points: [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
  edges: [[0, 1], [1, 2], [2, 0]],
  skin: { kind: "solid", faces: [[0, 1, 2]] },
};

test("keeps Astral XYZ coordinates, source identity and winding", () => {
  const data = buildAstralPartGeometry(triangle);
  assert.equal(data.sourceId, triangle.sourceId);
  assert.equal(data.libraryModel, triangle.libraryModel);
  assert.deepEqual(data.positions, [0, 0, 0, 1, 0, 0, 0, 1, 0]);
  assert.deepEqual(data.indices, [0, 1, 2]);
  assert.deepEqual(data.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  assert.equal(data.uvs.length, 6);
  assert.ok(data.uvs.every(value => Number.isFinite(value) && value >= 0 && value <= 1));
  assert.equal(data.triangleCount, 1);
  assert.equal(data.lineCount, 3);
  assert.equal(data.solid, true);
});

test("triangulates a convex quad into two source-winding triangles", () => {
  const points = [[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]];
  assert.deepEqual(triangulateAstralFace(points, [0, 1, 2, 3]), [
    [3, 0, 1],
    [1, 2, 3],
  ]);
});

test("ear-clips a concave polygon without covering its notch", () => {
  const points = [[0, 0, 0], [2, 0, 0], [1, 1, 0], [2, 2, 0], [0, 2, 0]];
  const triangles = triangulateAstralFace(points, [0, 1, 2, 3, 4]);
  assert.equal(triangles.length, 3);
  assert.ok(triangles.every(t => t.length === 3));
});

test("supports edge-only Astral parts without inventing solid faces", () => {
  const data = buildAstralPartGeometry({
    ...triangle,
    sourceId: "dragon-instance-wire",
    points: [[0, 0, 0], [0, 1, 0]],
    edges: [[0, 1]],
    skin: undefined,
  });
  assert.equal(data.solid, false);
  assert.deepEqual(data.indices, []);
  assert.deepEqual(data.normals, []);
  assert.deepEqual(data.lineIndices, [0, 1]);
});

test("rejects invalid coordinates, edges, faces and duplicate source IDs", () => {
  assert.throws(() => buildAstralPartGeometry({
    ...triangle, points: [[0, 0, NaN], [1, 0, 0]],
  }), /invalid XYZ vertex/);
  assert.throws(() => buildAstralPartGeometry({
    ...triangle, edges: [[0, 9]],
  }), /invalid edge/);
  assert.throws(() => buildAstralPartGeometry({
    ...triangle, skin: { faces: [[0, 1, 9]] },
  }), /outside the vertex array/);
  assert.throws(() => buildAstralGeometryData([triangle, triangle]), /duplicate sourceId/);
});

test("does not mutate the native source geometry", () => {
  const before = structuredClone(triangle);
  buildAstralPartGeometry(triangle);
  assert.deepEqual(triangle, before);
});


test("planar UV mode expands textured faces without changing source XYZ", () => {
  const part = {
    ...triangle,
    sourceId: "senatintori:ground-test",
    points: [[0, 0, 0], [2, 0, 0], [2, 0, 1], [0, 0, 1]],
    edges: [],
    skin: { kind: "solid", faces: [[0, 1, 2, 3]] },
    uvMode: "planar",
  };
  const data = buildAstralPartGeometry(part);
  assert.equal(data.triangleCount, 2);
  assert.equal(data.vertexCount, 4);
  assert.equal(data.sourceVertexCount, 4);
  assert.equal(data.positions.length, 12);
  assert.equal(data.normals.length, 12);
  assert.equal(data.uvs.length, 8);
  assert.deepEqual(data.indices, [0, 1, 2, 2, 3, 0]);
  assert.ok(data.uvs.every(value => Number.isFinite(value) && value >= 0 && value <= 1));
  assert.deepEqual(part.points[1], [2, 0, 0]);
});


test("planar architectural faces keep flat normals instead of smoothing across wall edges", () => {
  const part = {
    ...triangle,
    sourceId: "senatintori:building-cube",
    points: [
      [0, 0, 0], [2, 0, 0], [2, 3, 0], [0, 3, 0],
      [0, 0, 1], [2, 0, 1], [2, 3, 1], [0, 3, 1],
    ],
    edges: [],
    skin: { faces: [[0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5], [0, 3, 2, 1], [4, 5, 6, 7]] },
    uvMode: "planar",
  };
  const data = buildAstralPartGeometry(part);
  assert.equal(data.triangleCount, 12);
  assert.equal(data.vertexCount, 24, "six hard-edged quad faces should keep four vertices each");
  const faceNormals = new Set();
  for (let offset = 0; offset < data.indices.length; offset += 3) {
    const triangleIndices = data.indices.slice(offset, offset + 3);
    const n = data.normals.slice(triangleIndices[0] * 3, triangleIndices[0] * 3 + 3);
    for (const index of triangleIndices) {
      assert.deepEqual(data.normals.slice(index * 3, index * 3 + 3), n);
    }
    faceNormals.add(n.join(","));
  }
  assert.equal(faceNormals.size, 6, "each cube face must retain its own flat normal");
  for (const value of data.normals) assert.ok(Math.abs(value) < 1e-8 || Math.abs(value) > 0.99);
});


test("architectural building and fill-block parts automatically use face-projected UVs", () => {
  for (const kind of ["building", "fill-block"]) {
    const part = {
      ...triangle,
      sourceId: `senatintori:${kind}-auto-planar`,
      kind,
      points: [
        [0, 0, 0], [8, 0, 0], [8, 12, 0], [0, 12, 0],
        [0, 0, 5], [8, 0, 5], [8, 12, 5], [0, 12, 5],
      ],
      edges: [],
      skin: { kind: "solid", faces: [[0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5], [0, 3, 2, 1], [4, 5, 6, 7]] },
      uvMode: undefined,
    };
    const data = buildAstralPartGeometry(part);
    assert.equal(data.vertexCount, 24);
    assert.equal(data.indices.length, 36);
    assert.equal(data.triangleCount, 12);
    assert.equal(data.uvs.length, data.vertexCount * 2);
    assert.ok(data.uvs.every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    assert.equal(data.normals.length, data.vertexCount * 3);
  }
});


test("vertical facade UV maps bottom/top and wall edges to deterministic world coordinates", () => {
  const part = {
    ...triangle,
    sourceId: "senatintori:building-uv-world-map",
    kind: "building",
    points: [
      [0, 0, 0], [8, 0, 0], [8, 12, 0], [0, 12, 0],
      [0, 0, 5], [8, 0, 5], [8, 12, 5], [0, 12, 5],
    ],
    edges: [],
    skin: { faces: [
      [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5],
      [0, 3, 2, 1], [4, 5, 6, 7],
    ] },
  };
  const data = buildAstralPartGeometry(part);
  const projected = new Map();
  for (let i = 0; i < data.vertexCount; i++) {
    const p = data.positions.slice(i * 3, i * 3 + 3);
    const n = data.normals.slice(i * 3, i * 3 + 3);
    if (Math.abs(n[1]) > 0.25) continue;
    const uv = data.uvs.slice(i * 2, i * 2 + 2);
    projected.set(p.join(","), uv);
  }
  // The shared vertical V range is the full source-part height.
  for (const [point, expectedV] of [
    ["0,0,0", 0], ["8,0,5", 0], ["0,12,0", 1], ["8,12,5", 1],
  ]) {
    const uv = projected.get(point);
    assert.ok(uv, `missing projected wall vertex ${point}`);
    assert.ok(Math.abs(uv[1] - expectedV) < 1e-10,
      `unexpected V for ${point}: ${uv[1]}`);
  }
  // The four wall directions each span the full normalized U range.
  const sides = new Map();
  for (let i = 0; i < data.vertexCount; i++) {
    const n = data.normals.slice(i * 3, i * 3 + 3);
    if (Math.abs(n[1]) > 0.25) continue;
    const key = Math.abs(n[0]) > 0.9 ? (n[0] > 0 ? "+x" : "-x") : (n[2] > 0 ? "+z" : "-z");
    const u = data.uvs[i * 2];
    const range = sides.get(key) || [Infinity, -Infinity];
    range[0] = Math.min(range[0], u);
    range[1] = Math.max(range[1], u);
    sides.set(key, range);
  }
  assert.equal(sides.size, 4);
  for (const [side, [min, max]] of sides) {
    assert.ok(Math.abs(min) < 1e-10, `${side} U minimum is ${min}`);
    assert.ok(Math.abs(max - 1) < 1e-10, `${side} U maximum is ${max}`);
  }
});


test("all four vertical facade directions keep windows upright and viewer-left-to-right", () => {
  const part = {
    ...triangle,
    sourceId: "senatintori:building-four-sides",
    kind: "building",
    points: [
      [0, 0, 0], [8, 0, 0], [8, 12, 0], [0, 12, 0],
      [0, 0, 5], [8, 0, 5], [8, 12, 5], [0, 12, 5],
    ],
    edges: [],
    skin: { kind: "solid", faces: [
      [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5],
      [0, 3, 2, 1], [4, 5, 6, 7],
    ] },
  };
  const data = buildAstralPartGeometry(part);
  const values = new Map();
  for (let i = 0; i < data.vertexCount; i++) {
    const p = data.positions.slice(i * 3, i * 3 + 3);
    const n = data.normals.slice(i * 3, i * 3 + 3);
    if (Math.abs(n[1]) > 0.25) continue;
    const u = data.uvs[i * 2];
    const side = Math.abs(n[0]) > 0.9 ? (n[0] > 0 ? "+x" : "-x") : (n[2] > 0 ? "+z" : "-z");
    const key = side + ":" + p.join(",");
    values.set(key, u);
  }
  const u = (side, point) => values.get(side + ":" + point.join(","));
  // Looking outward at each wall, U=0 is the viewer's left edge and U=1 right.
  assert.ok(u("+z", [0, 0, 5]) < u("+z", [8, 0, 5]));
  assert.ok(u("-z", [8, 0, 0]) < u("-z", [0, 0, 0]));
  assert.ok(u("+x", [8, 0, 5]) < u("+x", [8, 0, 0]));
  assert.ok(u("-x", [0, 0, 0]) < u("-x", [0, 0, 5]));
  for (const value of values.values()) assert.ok(value >= 0 && value <= 1);
});
