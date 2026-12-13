const EPSILON = 1e-12;

function fail(message) {
  throw new TypeError(`Astral geometry: ${message}`);
}

function cross2(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) -
    (b[1] - a[1]) * (c[0] - a[0]);
}

function projectFace(points, face) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < face.length; i++) {
    const a = points[face[i]];
    const b = points[face[(i + 1) % face.length]];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const magnitude = Math.hypot(nx, ny, nz);
  if (magnitude < EPSILON) fail("face is degenerate");
  const axis = Math.abs(nx) >= Math.abs(ny) && Math.abs(nx) >= Math.abs(nz)
    ? 0 : Math.abs(ny) >= Math.abs(nz) ? 1 : 2;
  return face.map(index => {
    const p = points[index];
    return axis === 0 ? [p[1], p[2]] : axis === 1 ? [p[0], p[2]] : [p[0], p[1]];
  });
}

function pointInTriangle(p, a, b, c, orientation) {
  const e = EPSILON * 10;
  return cross2(a, b, p) * orientation >= -e &&
    cross2(b, c, p) * orientation >= -e &&
    cross2(c, a, p) * orientation >= -e;
}

/** Deterministic ear clipping; returned triangles preserve the source winding. */
export function triangulateAstralFace(points, face) {
  if (!Array.isArray(face) || face.length < 3) fail("face needs at least three indices");
  if (face.some(i => !Number.isInteger(i) || i < 0 || i >= points.length)) {
    fail("face index is outside the vertex array");
  }
  if (new Set(face).size !== face.length) fail("face repeats a vertex index");
  if (face.length === 3) {
    const [a, b, c] = face.map(i => points[i]);
    const area2 = Math.hypot(
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    );
    if (area2 < EPSILON) fail("triangle is degenerate");
    return [[face[0], face[1], face[2]]];
  }

  const projected = projectFace(points, face);
  let area = 0;
  for (let i = 0; i < projected.length; i++) {
    const a = projected[i], b = projected[(i + 1) % projected.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  if (Math.abs(area) < EPSILON) fail("polygon has zero projected area");
  const orientation = Math.sign(area);
  const remaining = face.map((_, i) => i);
  const triangles = [];
  let guard = face.length * face.length;

  while (remaining.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < remaining.length; i++) {
      const prev = remaining[(i + remaining.length - 1) % remaining.length];
      const curr = remaining[i];
      const next = remaining[(i + 1) % remaining.length];
      const a = projected[prev], b = projected[curr], c = projected[next];
      if (cross2(a, b, c) * orientation <= EPSILON) continue;
      let contains = false;
      for (const candidate of remaining) {
        if (candidate === prev || candidate === curr || candidate === next) continue;
        if (pointInTriangle(projected[candidate], a, b, c, orientation)) {
          contains = true;
          break;
        }
      }
      if (contains) continue;
      triangles.push([face[prev], face[curr], face[next]]);
      remaining.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) fail("polygon is self-intersecting or cannot be triangulated");
  }
  if (remaining.length !== 3) fail("polygon triangulation did not converge");
  triangles.push(remaining.map(i => face[i]));
  return triangles;
}

function computeNormals(points, triangles) {
  const normals = points.map(() => [0, 0, 0]);
  for (const [ia, ib, ic] of triangles) {
    const a = points[ia], b = points[ib], c = points[ic];
    const ab = b.map((v, i) => v - a[i]);
    const ac = c.map((v, i) => v - a[i]);
    const n = [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0],
    ];
    if (Math.hypot(...n) < EPSILON) fail("triangulation produced a degenerate triangle");
    for (const index of [ia, ib, ic]) {
      normals[index] = normals[index].map((v, i) => v + n[i]);
    }
  }
  return normals.flatMap(n => {
    const length = Math.hypot(...n);
    return length < EPSILON ? [0, 1, 0] : n.map(v => v / length);
  });
}

function computeSphericalUvs(points) {
  const minimum = [0, 1, 2].map(axis => Math.min(...points.map(point => point[axis])));
  const maximum = [0, 1, 2].map(axis => Math.max(...points.map(point => point[axis])));
  const center = minimum.map((value, axis) => (value + maximum[axis]) * 0.5);
  const radius = Math.max(...maximum.map((value, axis) => (value - minimum[axis]) * 0.5), EPSILON);
  return points.flatMap(point => {
    const x = (point[0] - center[0]) / radius;
    const y = (point[1] - center[1]) / radius;
    const z = (point[2] - center[2]) / radius;
    const length = Math.hypot(x, y, z);
    if (length < EPSILON) return [0.5, 0.5];
    const nx = x / length, ny = Math.max(-1, Math.min(1, y / length)), nz = z / length;
    const u = ((Math.atan2(nz, nx) / (Math.PI * 2)) + 1) % 1;
    const v = Math.acos(ny) / Math.PI;
    return [u, v];
  });
}

function computePlanarFaceGeometry(points, triangles, sourceNormals) {
  const minimum = [0, 1, 2].map(axis => Math.min(...points.map(point => point[axis])));
  const maximum = [0, 1, 2].map(axis => Math.max(...points.map(point => point[axis])));
  const span = maximum.map((value, axis) => Math.max(value - minimum[axis], EPSILON));
  const verticalSpan = Math.max(maximum[1] - minimum[1], EPSILON);
  const positions = [], normals = [], uvs = [], indices = [];
  const horizontalProjectionRanges = new Map();
  for (const triangle of triangles) {
    const a = points[triangle[0]], b = points[triangle[1]], c = points[triangle[2]];
    const ab = b.map((value, axis) => value - a[axis]);
    const ac = c.map((value, axis) => value - a[axis]);
    const n = [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0],
    ];
    const faceLength = Math.hypot(...n) || 1;
    const unit = n.map(value => {
      const normalized = value / faceLength;
      return Math.abs(normalized) < 1e-12 ? 0 : normalized;
    });
    const absolute = n.map(Math.abs);
    const dominant = absolute[0] >= absolute[1] && absolute[0] >= absolute[2]
      ? 0 : absolute[1] >= absolute[2] ? 1 : 2;
    // On vertical walls, orient U as the viewer's left-to-right direction
    // when looking at the outward face. This keeps every facade upright and
    // consistently readable around the whole building.
    const vertical = Math.abs(unit[1]) < 0.25;
    const right = vertical ? [unit[2], 0, -unit[0]] : null;
    let uMin, uMax;
    if (vertical) {
      const orientationKey = right.map(value => Math.round(value * 1e4)).join(",");
      let range = horizontalProjectionRanges.get(orientationKey);
      if (!range) {
        let low = Infinity, high = -Infinity;
        for (const point of points) {
          const value = point[0] * right[0] + point[2] * right[2];
          low = Math.min(low, value);
          high = Math.max(high, value);
        }
        range = [low, high];
        horizontalProjectionRanges.set(orientationKey, range);
      }
      [uMin, uMax] = range;
    } else {
      const uAxis = dominant === 0 ? 2 : 0;
      uMin = minimum[uAxis];
      uMax = maximum[uAxis];
    }
    const uSpan = Math.max(uMax - uMin, EPSILON);
    const axes = dominant === 0 ? [2, 1] : dominant === 1 ? [0, 2] : [0, 1];
    for (const sourceIndex of triangle) {
      const point = points[sourceIndex];
      positions.push(point[0], point[1], point[2]);
      normals.push(...unit);
      if (vertical) {
        const u = (point[0] * right[0] + point[2] * right[2] - uMin) / uSpan;
        uvs.push(u, (point[1] - minimum[1]) / verticalSpan);
      } else {
        const uAxis = axes[0], vAxis = axes[1];
        uvs.push(
          (point[uAxis] - minimum[uAxis]) / span[uAxis],
          (point[vAxis] - minimum[vAxis]) / span[vAxis],
        );
      }
      indices.push(indices.length);
    }
  }
  return { positions, normals, uvs, indices };
}

function validatePart(part) {
  if (!part || typeof part !== "object") fail("part must be an object");
  if (typeof part.sourceId !== "string" || !part.sourceId.trim()) fail("part sourceId is required");
  if (typeof part.libraryModel !== "string" || !part.libraryModel.trim()) fail("part libraryModel is required");
  if (!Array.isArray(part.points) || part.points.length < 2 || part.points.length > 10000) {
    fail("part points must contain 2–10000 XYZ vertices");
  }
  if (!part.points.every(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite))) {
    fail("part contains an invalid XYZ vertex");
  }
  if (part.edges !== undefined && (!Array.isArray(part.edges) ||
      part.edges.some(e => !Array.isArray(e) || e.length !== 2 ||
        e.some(i => !Number.isInteger(i) || i < 0 || i >= part.points.length) || e[0] === e[1]))) {
    fail("part contains an invalid edge index");
  }
  if (part.skin?.faces !== undefined && !Array.isArray(part.skin.faces)) {
    fail("skin.faces must be an array");
  }
}

function deduplicatePlanarVertices(positions, normals, uvs, indices) {
  const lookup = new Map();
  const compactPositions = [], compactNormals = [], compactUvs = [], compactIndices = [];
  for (const sourceIndex of indices) {
    const p = sourceIndex * 3, t = sourceIndex * 2;
    const px = positions[p], py = positions[p + 1], pz = positions[p + 2];
    const nx = normals[p], ny = normals[p + 1], nz = normals[p + 2];
    const u = uvs[t], v = uvs[t + 1];
    // Keep hard edges and texture seams: reuse only a complete identical
    // position/normal/UV tuple within this source part.
    const key = `${px},${py},${pz}|${nx},${ny},${nz}|${u},${v}`;
    let targetIndex = lookup.get(key);
    if (targetIndex === undefined) {
      targetIndex = compactPositions.length / 3;
      lookup.set(key, targetIndex);
      compactPositions.push(px, py, pz);
      compactNormals.push(nx, ny, nz);
      compactUvs.push(u, v);
    }
    compactIndices.push(targetIndex);
  }
  return {
    positions: compactPositions,
    normals: compactNormals,
    uvs: compactUvs,
    indices: compactIndices,
  };
}

export function buildAstralPartGeometry(part) {
  validatePart(part);
  const faces = part.skin?.faces || [];
  const triangles = faces.flatMap(face => triangulateAstralFace(part.points, face));
  const lineIndices = (part.edges || []).flat();
  const sourceNormals = triangles.length ? computeNormals(part.points, triangles) : [];
  // Architectural solids need face-projected UVs even when the source map
  // does not explicitly opt in. Spherical UVs collapse long wall faces and
  // make facade windows disappear or smear at building scale.
  const architectural = part.kind === "building" || part.kind === "fill-block";
  const planar = (part.uvMode === "planar" || architectural) && triangles.length > 0;
  const planarData = planar
    ? computePlanarFaceGeometry(part.points, triangles, sourceNormals)
    : null;
  let positions = planar ? planarData.positions : part.points.flatMap(p => p.slice());
  let uvs = planar ? planarData.uvs : computeSphericalUvs(part.points);
  let indices = planar ? planarData.indices : triangles.flat();
  let normals = planar ? planarData.normals : sourceNormals;
  if (planar) {
    ({ positions, normals, uvs, indices } =
      deduplicatePlanarVertices(positions, normals, uvs, indices));
  }
  return Object.freeze({
    sourceId: part.sourceId,
    libraryModel: part.libraryModel,
    name: String(part.name || part.sourceId),
    shape: String(part.shape || "polyline"),
    color: /^#[0-9a-f]{6}$/i.test(part.color || "") ? part.color : "#c8d2dc",
    positions,
    uvs,
    indices,
    normals,
    lineIndices,
    vertexCount: positions.length / 3,
    sourceVertexCount: part.points.length,
    triangleCount: triangles.length,
    lineCount: lineIndices.length / 2,
    solid: triangles.length > 0,
  });
}

export function buildAstralGeometryData(parts) {
  if (!Array.isArray(parts)) fail("parts must be an array");
  const ids = new Set();
  return parts.map(part => {
    const data = buildAstralPartGeometry(part);
    if (ids.has(data.sourceId)) fail(`duplicate sourceId: ${data.sourceId}`);
    ids.add(data.sourceId);
    return data;
  });
}
