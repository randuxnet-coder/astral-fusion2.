// games/astral-world-surfaces01.mjs
// ASTRAL-WORLD-SURFACES01 — pure XYZ surface layer: water, lava, waterfall.
// Data layer only. No DOM, WebGL, localStorage or network access.
// Deterministic: same options always produce the same faces.
// Coordinate system: Astral XYZ, Y-up, same as D14B (terrain-d14b.js):
//   x right, y up, z toward viewer; world extent [-size/2, +size/2] in x and z.
// Face shape matches the D14B polygons() contract used by the native
// Liitutaulu renderer (02cz-3d.js buildGeometry/draw):
//   { v: [[x,y,z],[x,y,z],[x,y,z]], c: [r,g,b] }  (colours 0..1)
//   optional `a` (opacity, default 1). Extra fields (kind, surface,
//   material) are ignored by that renderer and kept for query/adapter use.

const SCHEMA = 'astral.world.surfaces.v1';

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const SURFACE_TYPES = Object.freeze(['water', 'lava', 'fall']);
export const WALK_CLASSES = Object.freeze(['walkable', 'swim', 'crossable', 'hazard', 'blocked']);
export const TOUCH_CLASSES = Object.freeze(['none', 'water', 'lava']);

export const MATERIALS = Object.freeze({
  water: Object.freeze({ base: [0.21, 0.47, 0.69], shallow: [0.35, 0.62, 0.78], deep: [0.13, 0.34, 0.58], opacity: 0.88, emissive: [0, 0, 0], glow: 0 }),
  shore: Object.freeze({ base: [0.64, 0.59, 0.42], opacity: 1, emissive: [0, 0, 0], glow: 0 }),
  lava: Object.freeze({ base: [0.85, 0.22, 0.05], edge: [0.45, 0.08, 0.02], opacity: 1, emissive: [1, 0.35, 0.05], glow: 0.8 }),
  fall: Object.freeze({ base: [0.75, 0.88, 0.95], opacity: 0.75, emissive: [0, 0, 0], glow: 0.1 }),
});

// Defaults are placed to avoid the existing D14B lake (centre [3.3, 3.22],
// radii [1.22, 0.99]) and river band (x ≈ -3.55 ± 0.3, z -4.9..4.9).
// Placement against the real heightmap must still be validated at
// integration time with AstralTerrainD14B.sample() — see the .md doc.
export const DEFAULTS = Object.freeze({
  size: 10,
  water: Object.freeze({ center: [0.6, 3.6], rx: 1.0, rz: 0.8, y: -0.55, shoreWidth: 0.25, segments: 32 }),
  lava: Object.freeze({ center: [-2.2, -3.6], rx: 0.9, rz: 0.7, y: -0.45, crustWidth: 0.2, segments: 32 }),
  fall: Object.freeze({ center: [0.8, -1.2], width: 1.6, topY: 0.9, bottomY: -0.55, topDepth: 0.6, poolRx: 1.15, poolRz: 0.55, cols: 8, rows: 6, segments: 32 }),
  rules: Object.freeze({ waterWalk: 'swim', lavaWalk: 'hazard' }),
});

function fail(message) { throw new TypeError(`astral-world-surfaces01: ${message}`); }

function checkPoint(p, name) {
  if (!Array.isArray(p) || p.length !== 2 || !p.every(isFiniteNumber)) fail(`${name} must be [x, z] of finite numbers`);
  return [p[0], p[1]];
}
function checkPositive(v, name) {
  if (!isFiniteNumber(v) || v <= 0) fail(`${name} must be a finite number > 0`);
  return v;
}
function checkNonNegative(v, name) {
  if (!isFiniteNumber(v) || v < 0) fail(`${name} must be a finite number >= 0`);
  return v;
}
function checkInt(v, name, min) {
  if (!Number.isInteger(v) || v < min) fail(`${name} must be an integer >= ${min}`);
  return v;
}

function normalizeOptions(options) {
  if (options === undefined) options = {};
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    fail('options must be an object or omitted');
  }
  const d = DEFAULTS;
  const size = options.size === undefined ? d.size : checkPositive(options.size, 'size');
  const w = { ...d.water, ...(options.water || {}) };
  const l = { ...d.lava, ...(options.lava || {}) };
  const f = { ...d.fall, ...(options.fall || {}) };
  const r = { ...d.rules, ...(options.rules || {}) };
  const water = {
    center: checkPoint(w.center, 'water.center'),
    rx: checkPositive(w.rx, 'water.rx'),
    rz: checkPositive(w.rz, 'water.rz'),
    y: isFiniteNumber(w.y) ? w.y : fail('water.y must be a finite number'),
    shoreWidth: checkNonNegative(w.shoreWidth, 'water.shoreWidth'),
    segments: checkInt(w.segments, 'water.segments', 8),
  };
  const lava = {
    center: checkPoint(l.center, 'lava.center'),
    rx: checkPositive(l.rx, 'lava.rx'),
    rz: checkPositive(l.rz, 'lava.rz'),
    y: isFiniteNumber(l.y) ? l.y : fail('lava.y must be a finite number'),
    crustWidth: checkNonNegative(l.crustWidth, 'lava.crustWidth'),
    segments: checkInt(l.segments, 'lava.segments', 8),
  };
  const fall = {
    center: checkPoint(f.center, 'fall.center'),
    width: checkPositive(f.width, 'fall.width'),
    topY: isFiniteNumber(f.topY) ? f.topY : fail('fall.topY must be a finite number'),
    bottomY: isFiniteNumber(f.bottomY) ? f.bottomY : fail('fall.bottomY must be a finite number'),
    topDepth: checkNonNegative(f.topDepth, 'fall.topDepth'),
    poolRx: checkPositive(f.poolRx, 'fall.poolRx'),
    poolRz: checkPositive(f.poolRz, 'fall.poolRz'),
    cols: checkInt(f.cols, 'fall.cols', 2),
    rows: checkInt(f.rows, 'fall.rows', 1),
    segments: checkInt(f.segments, 'fall.segments', 8),
  };
  if (fall.topY <= fall.bottomY) fail('fall.topY must be greater than fall.bottomY');
  if (!WALK_CLASSES.includes(r.waterWalk) || !['swim', 'crossable'].includes(r.waterWalk)) {
    fail("rules.waterWalk must be 'swim' or 'crossable'");
  }
  if (!['hazard', 'blocked'].includes(r.lavaWalk)) fail("rules.lavaWalk must be 'hazard' or 'blocked'");
  // Keep every surface inside the world extent.
  const half = size / 2;
  for (const [name, cx, cz, ex, ez] of [
    ['water', water.center[0], water.center[1], water.rx + water.shoreWidth, water.rz + water.shoreWidth],
    ['lava', lava.center[0], lava.center[1], lava.rx + lava.crustWidth, lava.rz + lava.crustWidth],
    ['fall', fall.center[0], fall.center[1], Math.max(fall.width / 2, fall.poolRx), Math.max(fall.topDepth, fall.poolRz) + 0.45],
  ]) {
    if (Math.abs(cx) + ex > half || Math.abs(cz) + ez > half) {
      fail(`${name} does not fit inside world extent ±${half}`);
    }
  }
  return { size, water, lava, fall, rules: Object.freeze({ waterWalk: r.waterWalk, lavaWalk: r.lavaWalk }) };
}

// --- geometry builders (pure, deterministic) --------------------------------

function face(a, b, c, color, opacity, kind, surface, material) {
  const f = { v: [a, b, c], c: color.slice(), kind, surface, material };
  if (opacity !== undefined && opacity !== 1) f.a = opacity;
  return Object.freeze(f);
}

// Fan of triangles around a centre point. `kindOf` classifies each face by
// its centroid's normalised ellipse radius (0 at centre, 1 at the edge).
// `colorOf` returns a plain [r, g, b] array (0..1).
function ellipseFan(cx, cz, rx, rz, y, segments, colorOf, kindOf, surface, material, opacity) {
  const out = [];
  const centre = [cx, y, cz];
  const ring = (k) => {
    const t = (k * Math.PI * 2) / segments;
    return [cx + rx * Math.cos(t), y, cz + rz * Math.sin(t)];
  };
  for (let k = 0; k < segments; k++) {
    const p = ring(k), q = ring(k + 1);
    const mx = (centre[0] + p[0] + q[0]) / 3, mz = (centre[2] + p[2] + q[2]) / 3;
    const nr = Math.hypot((mx - cx) / rx, (mz - cz) / rz);
    out.push(face(centre, p, q, colorOf(nr), opacity, kindOf(nr), surface, material));
  }
  return out;
}

// Flat ring between two ellipses (inner radii r0, outer radii r1).
function ellipseRing(cx, cz, r0x, r0z, r1x, r1z, y, segments, color, opacity, kind, surface, material) {
  const out = [];
  const inner = (k) => {
    const t = (k * Math.PI * 2) / segments;
    return [cx + r0x * Math.cos(t), y, cz + r0z * Math.sin(t)];
  };
  const outer = (k) => {
    const t = (k * Math.PI * 2) / segments;
    return [cx + r1x * Math.cos(t), y, cz + r1z * Math.sin(t)];
  };
  for (let k = 0; k < segments; k++) {
    const a = inner(k), b = inner(k + 1), c = outer(k), d = outer(k + 1);
    out.push(face(a, b, c, color, opacity, kind, surface, material));
    out.push(face(b, d, c, color, opacity, kind, surface, material));
  }
  return out;
}

function buildWater(o) {
  const m = MATERIALS.water, shoreY = o.y + 0.02;
  // Inner disc (deep) + outer annulus (shallow): real geometry split,
  // not centroid classification — fan triangles span the whole radius.
  const faces = ellipseFan(
    o.center[0], o.center[1], o.rx * 0.55, o.rz * 0.55, o.y, o.segments,
    () => m.deep, () => 'water-deep', 'water', 'water', m.opacity,
  );
  faces.push(...ellipseRing(
    o.center[0], o.center[1],
    o.rx * 0.55, o.rz * 0.55, o.rx, o.rz,
    o.y, o.segments, m.shallow, m.opacity, 'water-shallow', 'water', 'water',
  ));
  if (o.shoreWidth > 0) {
    faces.push(...ellipseRing(
      o.center[0], o.center[1],
      o.rx, o.rz, o.rx + o.shoreWidth, o.rz + o.shoreWidth,
      shoreY, o.segments, MATERIALS.shore.base, 1, 'shore', 'water', 'shore',
    ));
  }
  return faces;
}

function buildLava(o) {
  const m = MATERIALS.lava;
  const faces = ellipseFan(
    o.center[0], o.center[1], o.rx, o.rz, o.y, o.segments,
    () => m.base, () => 'lava', 'lava', 'lava', m.opacity,
  );
  if (o.crustWidth > 0) {
    faces.push(...ellipseRing(
      o.center[0], o.center[1],
      o.rx, o.rz, o.rx + o.crustWidth, o.rz + o.crustWidth,
      o.y + 0.01, o.segments, m.edge, 1, 'crust', 'lava', 'lava',
    ));
  }
  return faces;
}

function buildFall(o) {
  const m = MATERIALS.fall;
  const faces = [];
  const x0 = o.center[0] - o.width / 2, x1 = o.center[0] + o.width / 2;
  const z0 = o.center[1];
  // (a) Top water strip: horizontal, behind the curtain edge.
  const t = o.topY;
  const s0 = [x0, t, z0 - o.topDepth], s1 = [x1, t, z0 - o.topDepth];
  const s2 = [x0, t, z0], s3 = [x1, t, z0];
  faces.push(face(s0, s1, s2, m.base, m.opacity, 'fall-top', 'fall', 'fall'));
  faces.push(face(s1, s3, s2, m.base, m.opacity, 'fall-top', 'fall', 'fall'));
  // (b) Vertical curtain: cols x rows grid of quads, deterministic ripple.
  const ripple = (col, row) => 0.03 * Math.sin(col * 1.3 + row * 0.9);
  const grid = [];
  for (let row = 0; row <= o.rows; row++) {
    // Snap the first and last rows exactly: floating-point drift in the
    // interpolation would otherwise break top/bottom continuity.
    const y = row === 0 ? o.topY : row === o.rows ? o.bottomY
      : o.topY + ((o.bottomY - o.topY) * row) / o.rows;
    const line = [];
    for (let col = 0; col <= o.cols; col++) {
      const x = x0 + ((x1 - x0) * col) / o.cols;
      line.push([x, y, z0 + ripple(col, row)]);
    }
    grid.push(line);
  }
  for (let row = 0; row < o.rows; row++) {
    for (let col = 0; col < o.cols; col++) {
      const a = grid[row][col], b = grid[row][col + 1];
      const c = grid[row + 1][col], d = grid[row + 1][col + 1];
      faces.push(face(a, b, c, m.base, m.opacity, 'fall-curtain', 'fall', 'fall'));
      faces.push(face(b, d, c, m.base, m.opacity, 'fall-curtain', 'fall', 'fall'));
    }
  }
  // (c) Lower pool: ellipse under the curtain base — inner disc deep,
  // outer annulus shallow (same real split as the water pond).
  const poolCx = o.center[0], poolCz = z0 + 0.45;
  const pool = ellipseFan(
    poolCx, poolCz, o.poolRx * 0.55, o.poolRz * 0.55, o.bottomY, o.segments,
    () => MATERIALS.water.deep,
    () => 'fall-pool', 'water', 'water', MATERIALS.water.opacity,
  );
  pool.push(...ellipseRing(
    poolCx, poolCz,
    o.poolRx * 0.55, o.poolRz * 0.55, o.poolRx, o.poolRz,
    o.bottomY, o.segments, MATERIALS.water.shallow, MATERIALS.water.opacity,
    'fall-pool', 'water', 'water',
  ));
  faces.push(...pool);
  return faces;
}

// --- queries -----------------------------------------------------------------

function ellipseRadius(cx, cz, rx, rz, x, z) {
  return Math.hypot((x - cx) / rx, (z - cz) / rz);
}

export function createWorldSurfaces(options) {
  const o = normalizeOptions(options);
  const half = o.size / 2;
  const waterFaces = buildWater(o.water);
  const lavaFaces = buildLava(o.lava);
  const fallFaces = buildFall(o.fall);
  const allFaces = Object.freeze([...waterFaces, ...lavaFaces, ...fallFaces]);

  const inBounds = (x, z) => isFiniteNumber(x) && isFiniteNumber(z) && Math.abs(x) <= half && Math.abs(z) <= half;

  function surfaceAt(x, z) {
    if (!inBounds(x, z)) return null;
    const w = o.water, l = o.lava, f = o.fall;
    // Priority: waterfall curtain (thin) first, then top strip, pool,
    // water pond, lava. Defaults do not overlap; order is documented.
    const fx0 = f.center[0] - f.width / 2, fx1 = f.center[0] + f.width / 2;
    if (x >= fx0 && x <= fx1 && Math.abs(z - f.center[1]) <= 0.06) {
      return { type: 'fall', kind: 'fall-curtain', height: null, normal: [0, 0, 1], walk: 'blocked', touch: 'water' };
    }
    if (x >= fx0 && x <= fx1 && z >= f.center[1] - f.topDepth && z <= f.center[1]) {
      return { type: 'fall', kind: 'fall-top', height: f.topY, normal: [0, 1, 0], walk: o.rules.waterWalk, touch: 'water' };
    }
    const poolR = ellipseRadius(f.center[0], f.center[1] + 0.45, f.poolRx, f.poolRz, x, z);
    if (poolR <= 1) {
      return { type: 'water', kind: 'fall-pool', height: f.bottomY, normal: [0, 1, 0], walk: o.rules.waterWalk, touch: 'water', depth: poolR < 0.55 ? 'deep' : 'shallow' };
    }
    const wR = ellipseRadius(w.center[0], w.center[1], w.rx, w.rz, x, z);
    const wOuter = ellipseRadius(w.center[0], w.center[1], w.rx + w.shoreWidth, w.rz + w.shoreWidth, x, z);
    if (wR <= 1) {
      return { type: 'water', kind: wR < 0.55 ? 'water-deep' : 'water-shallow', height: w.y, normal: [0, 1, 0], walk: o.rules.waterWalk, touch: 'water', depth: wR < 0.55 ? 'deep' : 'shallow' };
    }
    if (w.shoreWidth > 0 && wOuter <= 1) {
      return { type: 'water', kind: 'shore', height: w.y + 0.02, normal: [0, 1, 0], walk: 'walkable', touch: 'none' };
    }
    const lR = ellipseRadius(l.center[0], l.center[1], l.rx, l.rz, x, z);
    const lOuter = ellipseRadius(l.center[0], l.center[1], l.rx + l.crustWidth, l.rz + l.crustWidth, x, z);
    if (lR <= 1) {
      return { type: 'lava', kind: 'lava', height: l.y, normal: [0, 1, 0], walk: o.rules.lavaWalk, touch: 'lava' };
    }
    if (l.crustWidth > 0 && lOuter <= 1) {
      return { type: 'lava', kind: 'crust', height: l.y + 0.01, normal: [0, 1, 0], walk: o.rules.lavaWalk, touch: 'lava' };
    }
    return null;
  }

  function heightAt(x, z) {
    const s = surfaceAt(x, z);
    return s ? s.height : null;
  }
  function normalAt(x, z) {
    const s = surfaceAt(x, z);
    return s ? s.normal.slice() : null;
  }
  function classify(x, z) {
    const s = surfaceAt(x, z);
    return s ? { type: s.type, kind: s.kind, walk: s.walk, touch: s.touch } : null;
  }
  // Plain D14B polygons() contract: { v: [[x,y,z] x3], c: [r,g,b] },
  // plus `a` only when opacity < 1. Extra metadata is stripped.
  function polygons() {
    return allFaces.map((f) => {
      const p = { v: f.v.map((pt) => pt.slice()), c: f.c.slice() };
      if (f.a !== undefined) p.a = f.a;
      return p;
    });
  }
  function describe() {
    const counts = {};
    for (const f of allFaces) counts[f.kind] = (counts[f.kind] || 0) + 1;
    return {
      schema: SCHEMA,
      size: o.size,
      faces: allFaces.length,
      kinds: counts,
      bounds: { x: [-half, half], z: [-half, half] },
      water: { center: wCenter(), y: o.water.y },
      lava: { center: lCenter(), y: o.lava.y },
      fall: { center: fCenter(), topY: o.fall.topY, bottomY: o.fall.bottomY },
      rules: { ...o.rules },
    };
    function wCenter() { return o.water.center.slice(); }
    function lCenter() { return o.lava.center.slice(); }
    function fCenter() { return o.fall.center.slice(); }
  }

  return Object.freeze({
    schema: SCHEMA,
    size: o.size,
    options: Object.freeze(JSON.parse(JSON.stringify(o))),
    faces: () => allFaces.slice(),
    polygons,
    surfaceAt,
    heightAt,
    normalAt,
    classify,
    describe,
  });
}

export const ASTRAL_WORLD_SURFACES_SCHEMA = SCHEMA;
