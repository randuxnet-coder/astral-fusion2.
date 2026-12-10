// games/astral-helsinki-senate-square01.mjs
// ASTRAL-HELSINKI-SENATE-SQUARE01 — Senaatintori-esiasetus maisemakirjastoon.
// Pure XYZ data layer: night Christmas-market version (default), day variant
// with the same geometry. No DOM, WebGL, localStorage or network access.
// No external models, no textures: only primitive shapes (box, cylinder,
// cone, hemisphere, sphere, triangular prism) on a real heightfield,
// following ROADMAP §12 (Astral's own tools first).
//
// Coordinate system: Astral XYZ, Y-up, same as D14B (terrain-d14b.js):
//   x right (east), y up, z toward viewer (south). North is -z.
//   1 unit = 1 m (plan assumption, same as the rabbit size 1).
//   The cathedral is north (z < 0), the square opens south toward +z.
// Face shape matches the D14B polygons() contract used by the native
// Liitutaulu renderer (02cz-3d.js buildGeometry/draw):
//   { v: [[x,y,z],[x,y,z],[x,y,z]], c: [r,g,b] }  (colours 0..1)
//   optional `a` (opacity, default 1) and `unlit` (skip day/night shading,
//   used for emissive lights). Extra fields (kind, part, material) are
//   ignored by that renderer and kept for query/adapter use.
//
// Scale note (open integration decision, not guessed): the preset is built
// at plan scale — footprint x [-45, 45], z [-48, 30], church 23.5 high —
// which does NOT fit the D14B world extent (±5) or the Chase world (±10)
// directly. Loading it into either needs a scale adapter (e.g. scale 2/9
// into Chase, 1/9 into D14B). The module accepts a `scale` option so the
// caller owns that decision; the default is 1 (plan scale). See the .md doc.

const SCHEMA = 'astral.helsinki.senate-square.v1';

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

function fail(message) { throw new TypeError(`astral-helsinki-senate-square01: ${message}`); }

function hexToRgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) fail(`bad hex colour ${hex}`);
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// --- plan palette (§7 of the plan; hex in the doc, 0..1 RGB here) -----------
export const PALETTE = Object.freeze({
  night: Object.freeze({
    sky: '#0A0A18',
    ground: '#4A4540',
    church: '#E8E4DA',
    columns: '#F2EFE6',
    domes: '#7A8A6A',
    gold: '#C9A227',
    windows: '#FFD98A',
    windowsEmissive: true,
    stallRoof: '#5A5A5A',
    stallBodies: Object.freeze(['#C9A227', '#D98880', '#A8C3A0']),
    counter: '#6B4F2A',
    tree: '#1F4D2E',
    trunk: '#6B4F2A',
    statue: '#9A958C',
    bareTrunk: '#4A3A28',
    lightGold: '#FFD700',
    lightRed: '#FF6B6B',
    lightBlue: '#7FB3FF',
    lamp: '#FFF2CC',
  }),
  day: Object.freeze({
    sky: '#B8C4CC',
    ground: '#8A7F72',
    church: '#F5F2EA',
    columns: '#F5F2EA',
    domes: '#5A7A5A',
    gold: '#C9A227',
    windows: '#3A4A5A',
    windowsEmissive: false,
    stallRoof: '#FFFFFF',
    stallBodies: Object.freeze(['#E8C97A', '#D98880', '#A8C3A0']),
    counter: '#6B4F2A',
    tree: '#1F4D2E',
    trunk: '#6B4F2A',
    statue: '#9A958C',
    bareTrunk: '#4A3A28',
    lightGold: '#FFD700',
    lightRed: '#FF6B6B',
    lightBlue: '#7FB3FF',
    lamp: '#FFF2CC',
  }),
});

// Recommended D14I lighting for each variant, derived from the D14I
// lightAt() formula in daynight-d14i.js (ambient = .27 + .19*sunPower +
// .04*moonPower; night colour [.70,.79,1] when sunPower <= .05).
// Hour 22: altitude sin(pi*(22-6)/12) = -0.866 -> sunPower 0, moonPower .19,
// ambient .27 + .04*.19 = .2776. Hour 12: altitude 1 -> sunPower 1,
// ambient .46, colour [1,1,1]. These are recommendations, not a live call.
export const LIGHTING = Object.freeze({
  night: Object.freeze({ variant: 'night', hour: 22, isNight: true, ambient: 0.28, color: Object.freeze([0.7, 0.79, 1]) }),
  day: Object.freeze({ variant: 'day', hour: 12, isNight: false, ambient: 0.46, color: Object.freeze([1, 1, 1]) }),
});

// --- plan layout (plan units, 1 unit = 1 m; see module header) -------------
// Total footprint x [-45, 45], z [-48, 30]; outer frame to x [-51, 51],
// z [-54, 42] at y = -0.5. The plan's "90 x 60" is read as the whole square
// footprint; the flat part is 90 x 44 once stairs (10 deep) and terrace
// (8 deep) are counted inside it. Church body depth (16) does not fit the
// 8-deep terrace, so the body stands on a deeper north platform (y = +4)
// behind the terrace; the terrace is only its front platform.
const LAYOUT = Object.freeze({
  halfX: 45,
  frameHalfX: 51,
  frameZ: Object.freeze([-54, 42]),
  platform: Object.freeze({ x: [-22, 22], z: [-48, -32], y: 4 }),
  terrace: Object.freeze({ x: [-15, 15], z: [-32, -24], y: 4 }),
  stairs: Object.freeze({ x: [-15, 15], z: [-24, -14], steps: 10, stepHeight: 0.4 }),
  flatZ: Object.freeze([-14, 30]),
  streetZ: Object.freeze([30, 36]),
  frameY: -0.5,
  // Climbing rule (assumption): one stair step (0.4) is climbable, anything
  // over 0.5 (terrace/platform cliff edges) is not. The game must check
  // stepBlocked() when moving; heightAt() alone does not block.
  maxStep: 0.5,
});

export const DEFAULTS = Object.freeze({
  variant: 'night',
  scale: 1,
  treeLights: 20,
  stalls: 12,
});

function checkVariant(v) {
  if (v !== 'night' && v !== 'day') fail("variant must be 'night' or 'day'");
  return v;
}
function checkScale(v) {
  if (!isFiniteNumber(v) || v <= 0) fail('scale must be a finite number > 0');
  return v;
}
function checkTreeLights(v) {
  if (!Number.isInteger(v) || v < 0 || v > 40) fail('treeLights must be an integer 0..40');
  return v;
}
function checkStalls(v) {
  if (v !== 8 && v !== 12) fail('stalls must be 8 or 12');
  return v;
}

function normalizeOptions(options) {
  if (options === undefined) options = {};
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    fail('options must be an object or omitted');
  }
  return {
    variant: options.variant === undefined ? DEFAULTS.variant : checkVariant(options.variant),
    scale: options.scale === undefined ? DEFAULTS.scale : checkScale(options.scale),
    treeLights: options.treeLights === undefined ? DEFAULTS.treeLights : checkTreeLights(options.treeLights),
    stalls: options.stalls === undefined ? DEFAULTS.stalls : checkStalls(options.stalls),
  };
}

// --- primitive builders (pure, deterministic) -------------------------------
// Every face: { v: [[x,y,z] x3], c: [r,g,b], kind, part, material }
// plus `unlit: true` for emissive faces. `polygons()` strips kind/part/
// material but keeps `a` and `unlit` (both are renderer-relevant).
//
// Winding: solid primitives use outward normals (right-hand rule), verified
// by the tests. Ground quads are the exception: they follow D14B land()
// exactly — triangles (a,b,c),(b,d,c) with a=(x0,z0), b=(x1,z0), c=(x0,z1),
// d=(x1,z1), whose right-hand normal is -y. The renderer is double-sided
// (no CULL_FACE in 02cz-3d.js) and day/night shading uses |diffuse|, so
// both conventions render identically; the split is documented, not hidden.

function face(a, b, c, color, kind, part, material, unlit) {
  const f = { v: [a, b, c], c: color.slice(), kind, part, material };
  if (unlit) f.unlit = true;
  return Object.freeze(f);
}

// Single triangle (a, b, c), oriented so its normal points along refDir.
function triToward(a, b, c, refDir, color, kind, part, material, unlit) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const dot = nx * refDir[0] + ny * refDir[1] + nz * refDir[2];
  return dot >= 0
    ? face(a, b, c, color, kind, part, material, unlit)
    : face(a, c, b, color, kind, part, material, unlit);
}

// Quad p0..p3 (in order around the face), oriented so its normal points
// along refDir (an outward reference direction). Returns 2 triangles.
function quadToward(p0, p1, p2, p3, refDir, color, kind, part, material, unlit) {
  const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
  const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const dot = nx * refDir[0] + ny * refDir[1] + nz * refDir[2];
  if (dot >= 0) {
    return [
      face(p0, p1, p2, color, kind, part, material, unlit),
      face(p0, p2, p3, color, kind, part, material, unlit),
    ];
  }
  return [
    face(p0, p2, p1, color, kind, part, material, unlit),
    face(p0, p3, p2, color, kind, part, material, unlit),
  ];
}

// Axis-aligned box. min/max are [x, y, z] corners.
function box(min, max, color, kind, part, material, unlit) {
  const [x0, y0, z0] = min, [x1, y1, z1] = max;
  const out = [];
  // Top (+y), bottom (-y), south (+z), north (-z), east (+x), west (-x).
  out.push(...quadToward([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], color, kind, part, material, unlit));
  out.push(...quadToward([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], color, kind, part, material, unlit));
  out.push(...quadToward([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], color, kind, part, material, unlit));
  out.push(...quadToward([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], color, kind, part, material, unlit));
  out.push(...quadToward([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], color, kind, part, material, unlit));
  out.push(...quadToward([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], color, kind, part, material, unlit));
  return out;
}

// General cylinder between points a and b (axis a -> b), radius r.
function cylinderBetween(a, b, r, segments, color, kind, part, material, unlit) {
  const axis = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(...axis);
  if (len < 1e-9) fail('cylinderBetween: a and b must differ');
  const w = axis.map((v) => v / len);
  // Orthonormal basis (u, v, w), right-handed: u x v = w.
  const helper = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [w[1] * helper[2] - w[2] * helper[1], w[2] * helper[0] - w[0] * helper[2], w[0] * helper[1] - w[1] * helper[0]];
  const ul = Math.hypot(...u);
  u = u.map((v) => v / ul);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (centre, k) => {
    const t = (k * Math.PI * 2) / segments;
    const ct = Math.cos(t), st = Math.sin(t);
    return [
      centre[0] + r * (ct * u[0] + st * v[0]),
      centre[1] + r * (ct * u[1] + st * v[1]),
      centre[2] + r * (ct * u[2] + st * v[2]),
    ];
  };
  const out = [];
  for (let k = 0; k < segments; k++) {
    const tm = ((k + 0.5) * Math.PI * 2) / segments;
    const ref = [Math.cos(tm) * u[0] + Math.sin(tm) * v[0], Math.cos(tm) * u[1] + Math.sin(tm) * v[1], Math.cos(tm) * u[2] + Math.sin(tm) * v[2]];
    out.push(...quadToward(ring(a, k), ring(a, k + 1), ring(b, k + 1), ring(b, k), ref, color, kind, part, material, unlit));
  }
  // Caps: fan around each end centre, oriented along +-axis.
  const cap = (centre, dir) => {
    for (let k = 0; k < segments; k++) {
      const p0 = ring(centre, k), p1 = ring(centre, k + 1);
      out.push(triToward(p0, p1, centre, dir, color, kind, part, material, unlit));
    }
  };
  cap(b, w);
  cap(a, [-w[0], -w[1], -w[2]]);
  return out;
}

function cylinder(cx, cz, y0, y1, r, segments, color, kind, part, material, unlit) {
  return cylinderBetween([cx, y0, cz], [cx, y1, cz], r, segments, color, kind, part, material, unlit);
}

// Cone: apex (cx, y1, cz), base circle radius r at y0.
function cone(cx, cz, y0, y1, r, segments, color, kind, part, material, unlit) {
  const apex = [cx, y1, cz];
  const out = [];
  for (let k = 0; k < segments; k++) {
    const t0 = (k * Math.PI * 2) / segments, t1 = ((k + 1) * Math.PI * 2) / segments;
    const p0 = [cx + r * Math.cos(t0), y0, cz + r * Math.sin(t0)];
    const p1 = [cx + r * Math.cos(t1), y0, cz + r * Math.sin(t1)];
    // Side triangle (apex, p1, p0): right-hand normal points radially
    // outward and up, matching the cone slope.
    out.push(face(apex, p1, p0, color, kind, part, material, unlit));
  }
  // Bottom cap fan (facing down).
  const centre = [cx, y0, cz];
  for (let k = 0; k < segments; k++) {
    const t0 = (k * Math.PI * 2) / segments, t1 = ((k + 1) * Math.PI * 2) / segments;
    const p0 = [cx + r * Math.cos(t0), y0, cz + r * Math.sin(t0)];
    const p1 = [cx + r * Math.cos(t1), y0, cz + r * Math.sin(t1)];
    out.push(triToward(p0, p1, centre, [0, -1, 0], color, kind, part, material, unlit));
  }
  return out;
}

// Hemisphere: dome over centre (cx, cy, cz), radius r, open at the equator.
function hemisphere(cx, cy, cz, r, lon, lat, color, kind, part, material, unlit) {
  const out = [];
  const point = (j, k) => {
    const phi = (j / lat) * (Math.PI / 2);
    const t = (k * Math.PI * 2) / lon;
    const R = r * Math.sin(phi);
    return [cx + R * Math.cos(t), cy + r * Math.cos(phi), cz + R * Math.sin(t)];
  };
  for (let j = 0; j < lat; j++) {
    for (let k = 0; k < lon; k++) {
      if (j === 0) {
        // Pole: single triangle (apex, ring1 k+1, ring1 k).
        const apex = point(0, 0);
        out.push(face(apex, point(1, k + 1), point(1, k), color, kind, part, material, unlit));
      } else {
        const tm = ((k + 0.5) * Math.PI * 2) / lon;
        const phiMid = ((j + 0.5) / lat) * (Math.PI / 2);
        const ref = [Math.sin(phiMid) * Math.cos(tm), Math.cos(phiMid), Math.sin(phiMid) * Math.sin(tm)];
        out.push(...quadToward(point(j + 1, k + 1), point(j + 1, k), point(j, k), point(j, k + 1), ref, color, kind, part, material, unlit));
      }
    }
  }
  return out;
}

// Small sphere (lamps, tree lights, finial ball). lon x lat segments.
function sphere(cx, cy, cz, r, lon, lat, color, kind, part, material, unlit) {
  const out = [];
  const point = (j, k) => {
    const phi = (j / lat) * Math.PI;
    const t = (k * Math.PI * 2) / lon;
    const R = r * Math.sin(phi);
    return [cx + R * Math.cos(t), cy + r * Math.cos(phi), cz + R * Math.sin(t)];
  };
  const top = point(0, 0), bottom = point(lat, 0);
  for (let j = 0; j < lat; j++) {
    for (let k = 0; k < lon; k++) {
      const tm = ((k + 0.5) * Math.PI * 2) / lon;
      const phiMid = ((j + 0.5) / lat) * Math.PI;
      const ref = [Math.sin(phiMid) * Math.cos(tm), Math.cos(phiMid), Math.sin(phiMid) * Math.sin(tm)];
      if (j === 0) {
        out.push(face(top, point(1, k + 1), point(1, k), color, kind, part, material, unlit));
      } else if (j === lat - 1) {
        out.push(face(point(j, k), point(j, k + 1), bottom, color, kind, part, material, unlit));
      } else {
        out.push(...quadToward(point(j + 1, k + 1), point(j + 1, k), point(j, k), point(j, k + 1), ref, color, kind, part, material, unlit));
      }
    }
  }
  return out;
}

// Triangular prism: triangle (p0, p1, p2) extruded by vector e.
// Used for the church fronton (triangle in the xy-plane, extruded along z)
// and stall roofs (triangle in the zy-plane, extruded along x).
function prism(p0, p1, p2, e, color, kind, part, material, unlit) {
  const out = [];
  const centroid = [
    (p0[0] + p1[0] + p2[0]) / 3,
    (p0[1] + p1[1] + p2[1]) / 3,
    (p0[2] + p1[2] + p2[2]) / 3,
  ];
  const add = (v) => [v[0] + e[0], v[1] + e[1], v[2] + e[2]];
  const q0 = add(p0), q1 = add(p1), q2 = add(p2);
  // Side quads: outward = away from the centroid, in the triangle plane.
  for (const [a, b, qa, qb] of [[p0, p1, q0, q1], [p1, p2, q1, q2], [p2, p0, q2, q0]]) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const ref = [mid[0] - centroid[0], mid[1] - centroid[1], mid[2] - centroid[2]];
    out.push(...quadToward(a, b, qb, qa, ref, color, kind, part, material, unlit));
  }
  // End caps (normal along +-e).
  const capNormal = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  const n0 = capNormal(p0, p1, p2);
  const d0 = n0[0] * e[0] + n0[1] * e[1] + n0[2] * e[2];
  if (d0 >= 0) {
    out.push(face(p0, p2, p1, color, kind, part, material, unlit));
    out.push(face(q0, q1, q2, color, kind, part, material, unlit));
  } else {
    out.push(face(p0, p1, p2, color, kind, part, material, unlit));
    out.push(face(q0, q2, q1, color, kind, part, material, unlit));
  }
  return out;
}

// Ground quad in the exact D14B land() pattern: triangles (a,b,c),(b,d,c)
// with a=(x0,z0), b=(x1,z0), c=(x0,z1), d=(x1,z1) at height y.
function groundQuad(x0, z0, x1, z1, y, color, kind, part) {
  const a = [x0, y, z0], b = [x1, y, z0], c = [x0, y, z1], d = [x1, y, z1];
  return [
    face(a, b, c, color, kind, part, 'ground'),
    face(b, d, c, color, kind, part, 'ground'),
  ];
}

// --- plan-space heightfield (authoritative; polygons() must match it) -----
function planHeightAt(x, z) {
  const L = LAYOUT;
  if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
  if (x >= L.platform.x[0] && x <= L.platform.x[1] && z >= L.platform.z[0] && z <= L.platform.z[1]) return L.platform.y;
  if (x >= L.terrace.x[0] && x <= L.terrace.x[1] && z >= L.terrace.z[0] && z <= L.terrace.z[1]) return L.terrace.y;
  if (x >= L.stairs.x[0] && x <= L.stairs.x[1] && z > L.stairs.z[0] && z < L.stairs.z[1]) {
    const step = Math.floor(z - L.stairs.z[0]); // 0 = top step (north)
    return +(L.platform.y - L.stairs.stepHeight * step).toFixed(5);
  }
  if (Math.abs(x) <= L.halfX && z >= L.platform.z[0] && z < L.stairs.z[1]) return 0; // north ground strips
  if (Math.abs(x) <= L.halfX && z >= L.stairs.z[1] && z <= L.flatZ[1]) return 0; // flat square + north strips
  if (Math.abs(x) <= L.halfX && z > L.flatZ[1] && z <= L.streetZ[1]) return 0; // south street
  if (Math.abs(x) <= L.frameHalfX && z >= L.frameZ[0] && z <= L.frameZ[1]) return L.frameY; // outer frame
  return null;
}

function planZoneAt(x, z) {
  const h = planHeightAt(x, z);
  if (h === null) return null;
  const L = LAYOUT;
  let zone = 'square';
  if (x >= L.platform.x[0] && x <= L.platform.x[1] && z >= L.platform.z[0] && z <= L.platform.z[1]) zone = 'platform';
  else if (x >= L.terrace.x[0] && x <= L.terrace.x[1] && z >= L.terrace.z[0] && z <= L.terrace.z[1]) zone = 'terrace';
  else if (x >= L.stairs.x[0] && x <= L.stairs.x[1] && z > L.stairs.z[0] && z < L.stairs.z[1]) zone = 'stairs';
  else if (Math.abs(x) <= L.halfX && z > L.flatZ[1] && z <= L.streetZ[1]) zone = 'street';
  else if (h === L.frameY) zone = 'frame';
  return { zone, height: h, walk: zone === 'stairs' ? 'stairs' : 'walkable' };
}

// --- builders ---------------------------------------------------------------

function buildGround(o, pal) {
  const L = LAYOUT;
  const ground = hexToRgb(pal.ground);
  const out = [];
  const gq = (x0, z0, x1, z1, y) => out.push(...groundQuad(x0, z0, x1, z1, y, ground, 'ground', 'ground'));
  // Flat square, south street, terrace, platform.
  gq(-L.halfX, L.stairs.z[1], L.halfX, L.flatZ[1], 0);
  gq(-L.halfX, L.flatZ[1], L.halfX, L.streetZ[1], 0);
  gq(L.terrace.x[0], L.terrace.z[0], L.terrace.x[1], L.terrace.z[1], L.terrace.y);
  gq(L.platform.x[0], L.platform.z[0], L.platform.x[1], L.platform.z[1], L.platform.y);
  // North ground strips beside platform / terrace / stairs.
  gq(-L.halfX, L.platform.z[0], L.platform.x[0], L.stairs.z[1], 0);
  gq(L.platform.x[1], L.platform.z[0], L.halfX, L.stairs.z[1], 0);
  gq(L.platform.x[0], L.terrace.z[0], L.terrace.x[0], L.stairs.z[1], 0);
  gq(L.terrace.x[1], L.terrace.z[0], L.platform.x[1], L.stairs.z[1], 0);
  // Outer frame ring at y = -0.5.
  gq(-L.frameHalfX, L.frameZ[0], L.frameHalfX, L.platform.z[0], L.frameY);
  gq(-L.frameHalfX, L.streetZ[1], L.frameHalfX, L.frameZ[1], L.frameY);
  gq(-L.frameHalfX, L.platform.z[0], -L.halfX, L.streetZ[1], L.frameY);
  gq(L.halfX, L.platform.z[0], L.frameHalfX, L.streetZ[1], L.frameY);
  // Stairs: 10 treads + 10 risers (9 between steps + 1 at the south edge).
  const S = L.stairs;
  for (let i = 0; i < S.steps; i++) {
    const z0 = S.z[0] + i, z1 = z0 + 1;
    const y = L.platform.y - S.stepHeight * i;
    gq(S.x[0], z0, S.x[1], z1, y);
    // Riser at the south edge of this step (down to the next step / flat).
    const yBelow = i === S.steps - 1 ? 0 : L.platform.y - S.stepHeight * (i + 1);
    const rz = z1;
    const a = [S.x[0], yBelow, rz], b = [S.x[1], yBelow, rz], c = [S.x[1], y, rz], d = [S.x[0], y, rz];
    out.push(...quadToward(a, b, c, d, [0, 0, 1], ground, 'ground', 'ground'));
  }
  // Stair side skirts (sloped triangles, x = +-15).
  for (const sx of [S.x[0], S.x[1]]) {
    const dir = sx < 0 ? [-1, 0, 0] : [1, 0, 0];
    out.push(triToward([sx, L.platform.y, S.z[0]], [sx, 0, S.z[1]], [sx, 0, S.z[0]], dir, ground, 'ground', 'ground'));
  }
  // Cliff skirts around the +4 regions (down to y = 0, or to the frame
  // level -0.5 on the north edge). Each skirt is a vertical quad along one
  // straight edge: (x0,z0)-(x1,z1) with z0 === z1 runs along x, otherwise
  // along z.
  const skirt = (x0, z0, x1, z1, yTop, yBottom, ref) => {
    if (z0 === z1) {
      out.push(...quadToward([x0, yBottom, z0], [x1, yBottom, z0], [x1, yTop, z0], [x0, yTop, z0], ref, ground, 'ground', 'ground'));
    } else {
      out.push(...quadToward([x0, yBottom, z0], [x0, yBottom, z1], [x0, yTop, z1], [x0, yTop, z0], ref, ground, 'ground', 'ground'));
    }
  };
  // Platform north edge (to frame level), east/west edges, south edge parts.
  skirt(L.platform.x[0], L.platform.z[0], L.platform.x[1], L.platform.z[0], 4, L.frameY, [0, 0, -1]);
  skirt(L.platform.x[1], L.platform.z[0], L.platform.x[1], L.platform.z[1], 4, 0, [1, 0, 0]);
  skirt(L.platform.x[0], L.platform.z[0], L.platform.x[0], L.platform.z[1], 4, 0, [-1, 0, 0]);
  skirt(L.platform.x[0], L.platform.z[1], L.terrace.x[0], L.platform.z[1], 4, 0, [0, 0, 1]);
  skirt(L.terrace.x[1], L.platform.z[1], L.platform.x[1], L.platform.z[1], 4, 0, [0, 0, 1]);
  // Terrace east/west edges.
  skirt(L.terrace.x[1], L.terrace.z[0], L.terrace.x[1], L.terrace.z[1], 4, 0, [1, 0, 0]);
  skirt(L.terrace.x[0], L.terrace.z[0], L.terrace.x[0], L.terrace.z[1], 4, 0, [-1, 0, 0]);
  void o;
  return out;
}

function buildChurch(o, pal) {
  const out = [];
  const church = hexToRgb(pal.church);
  const columns = hexToRgb(pal.columns);
  const domes = hexToRgb(pal.domes);
  const gold = hexToRgb(pal.gold);
  const windows = hexToRgb(pal.windows);
  const winUnlit = pal.windowsEmissive;
  const T = 4; // terrace top (absolute y)
  // Main body: box 24 x 10 x 16, x [-12,12], y [4,14], z [-48,-32].
  out.push({ id: 'church:body', kind: 'church-body', faces: box([-12, T, -48], [12, T + 10, -32], church, 'church-body', 'church:body', 'church') });
  // Side wings: 2 boxes 8 x 7 x 12, y [4,11], z [-46,-34].
  out.push({ id: 'church:wing-west', kind: 'church-wing', faces: box([-20, T, -46], [-12, T + 7, -34], church, 'church-wing', 'church:wing-west', 'church') });
  out.push({ id: 'church:wing-east', kind: 'church-wing', faces: box([12, T, -46], [20, T + 7, -34], church, 'church-wing', 'church:wing-east', 'church') });
  // Colonnade: 6 cylinders, diameter 1.0, height 9, on the terrace in
  // front of the facade (z = -31), spacing 3 (gap ~2x diameter, plan §4.2).
  for (let i = 0; i < 6; i++) {
    const x = -7.5 + i * 3;
    out.push({ id: `church:column-${i}`, kind: 'church-column', faces: cylinder(x, -31, T, T + 9, 0.5, 8, columns, 'church-column', `church:column-${i}`, 'church') });
  }
  // Fronton: triangular prism 24 wide x 3 high x 1 deep, y [14,17].
  out.push({
    id: 'church:fronton', kind: 'church-fronton',
    faces: prism([-12, T + 10, -32.5], [12, T + 10, -32.5], [0, T + 13, -32.5], [0, 0, 1], church, 'church-fronton', 'church:fronton', 'church'),
  });
  // Drum: cylinder diameter 8, height 5, y [17,22], centre z = -40.
  out.push({ id: 'church:drum', kind: 'church-drum', faces: cylinder(0, -40, T + 13, T + 18, 4, 16, church, 'church-drum', 'church:drum', 'church') });
  // Main dome: hemisphere diameter 8, y [22,26].
  out.push({ id: 'church:dome', kind: 'church-dome', faces: hemisphere(0, T + 18, -40, 4, 12, 6, domes, 'church-dome', 'church:dome', 'church') });
  // Finial: small cylinder + ball, y [26,27.5], golden.
  out.push({ id: 'church:finial-stem', kind: 'church-finial', faces: cylinder(0, -40, T + 22, T + 23.1, 0.3, 8, gold, 'church-finial', 'church:finial-stem', 'church') });
  out.push({ id: 'church:finial-ball', kind: 'church-finial', faces: sphere(0, T + 23.2, -40, 0.3, 6, 4, gold, 'church-finial', 'church:finial-ball', 'church') });
  // Four small domes at the corners: cylinder + hemisphere each,
  // diameter 3, total height 4, y [14,18].
  const corners = [[-9, -36], [9, -36], [-9, -44], [9, -44]];
  corners.forEach(([x, z], i) => {
    out.push({ id: `church:small-dome-${i}-drum`, kind: 'church-small-dome', faces: cylinder(x, z, T + 10, T + 12.5, 1.5, 8, church, 'church-small-dome', `church:small-dome-${i}-drum`, 'church') });
    out.push({ id: `church:small-dome-${i}-cup`, kind: 'church-small-dome', faces: hemisphere(x, T + 12.5, z, 1.5, 8, 4, domes, 'church-small-dome', `church:small-dome-${i}-cup`, 'church') });
  });
  // Windows: 16 flat lit boxes on the facade (z = -32), 2 rows x 8.
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      const x = -10.5 + col * 3;
      const y = T + 5.5 + row * 3;
      out.push({
        id: `church:window-${row}-${col}`, kind: 'church-window',
        faces: box([x - 0.5, y - 1, -32], [x + 0.5, y + 1, -31.9], windows, 'church-window', `church:window-${row}-${col}`, 'church-window', winUnlit),
      });
    }
  }
  void o;
  return out;
}

function buildStalls(o, pal) {
  const out = [];
  const roof = hexToRgb(pal.stallRoof);
  const strip = hexToRgb(pal.lightGold);
  const counter = hexToRgb(pal.counter);
  const bodies = pal.stallBodies.map(hexToRgb);
  // Two rows of 6 (or 4 with stalls: 8 — the outer pair is dropped):
  // north row z [-4.5,-2], south row z [2,4.5], aisle 4 wide between.
  const xs = o.stalls === 12 ? [-10, -6, -2, 2, 6, 10] : [-6, -2, 2, 6];
  let idx = 0;
  for (const [row, zc] of [['north', -3.25], ['south', 3.25]]) {
    for (const x of xs) {
      const body = bodies[idx % bodies.length];
      const z0 = zc - 1.25, z1 = zc + 1.25;
      const front = row === 'north' ? z1 : z0; // side facing the aisle
      const id = `stall:${row}-${idx}`;
      // Body 3 x 2.5 x 2.5.
      out.push({ id: `${id}-body`, kind: 'stall-body', faces: box([x - 1.5, 0, z0], [x + 1.5, 2.5, z1], body, 'stall-body', `${id}-body`, 'stall') });
      // Roof: triangular prism, 3.4 wide x 1 high x 2.9 deep, ridge along x.
      out.push({
        id: `${id}-roof`, kind: 'stall-roof',
        faces: prism([x - 1.7, 2.5, zc - 1.45], [x - 1.7, 2.5, zc + 1.45], [x - 1.7, 3.5, zc], [3.4, 0, 0], roof, 'stall-roof', `${id}-roof`, 'stall'),
      });
      // Light strip on the aisle-facing side (emissive at night).
      const sz0 = front - 0.05;
      const sz1 = sz0 + 0.1;
      out.push({
        id: `${id}-strip`, kind: 'stall-strip',
        faces: box([x - 1.5, 2.1, sz0], [x + 1.5, 2.25, sz1], strip, 'stall-strip', `${id}-strip`, 'stall-light', true),
      });
      // Counter at the front, y [0,1], 0.5 deep.
      const cz0 = row === 'north' ? front : front - 0.5;
      const cz1 = row === 'north' ? front + 0.5 : front;
      out.push({ id: `${id}-counter`, kind: 'stall-counter', faces: box([x - 1.5, 0, cz0], [x + 1.5, 1, cz1], counter, 'stall-counter', `${id}-counter`, 'stall') });
      idx++;
    }
  }
  return out;
}

function buildTree(o, pal) {
  const out = [];
  const green = hexToRgb(pal.tree);
  const trunk = hexToRgb(pal.trunk);
  const gold = hexToRgb(pal.lightGold);
  const red = hexToRgb(pal.lightRed);
  const blue = hexToRgb(pal.lightBlue);
  const [tx, tz] = [0, -8];
  out.push({ id: 'tree:trunk', kind: 'tree-trunk', faces: cylinder(tx, tz, 0, 1, 0.2, 8, trunk, 'tree-trunk', 'tree:trunk', 'tree') });
  // Three stacked cones: base d=5 y [1,5], d=3.5 y [4.5,8], d=2 y [7.5,11].
  out.push({ id: 'tree:cone-0', kind: 'tree-cone', faces: cone(tx, tz, 1, 5, 2.5, 12, green, 'tree-cone', 'tree:cone-0', 'tree') });
  out.push({ id: 'tree:cone-1', kind: 'tree-cone', faces: cone(tx, tz, 4.5, 8, 1.75, 12, green, 'tree-cone', 'tree:cone-1', 'tree') });
  out.push({ id: 'tree:cone-2', kind: 'tree-cone', faces: cone(tx, tz, 7.5, 11, 1, 12, green, 'tree-cone', 'tree:cone-2', 'tree') });
  // Star on top (golden ball, emissive at night).
  out.push({ id: 'tree:star', kind: 'tree-star', faces: sphere(tx, 11.3, tz, 0.25, 6, 4, gold, 'tree-star', 'tree:star', 'tree-light', true) });
  // Lights: deterministic golden-angle spiral on the cone surfaces.
  const lightColors = [gold, red, blue];
  const coneRadiusAt = (y) => {
    if (y >= 7.5 && y <= 11) return 1 * (11 - y) / 3.5;
    if (y >= 4.5 && y <= 8) return 1.75 * (8 - y) / 3.5;
    if (y >= 1 && y <= 5) return 2.5 * (5 - y) / 4;
    return 0;
  };
  for (let i = 0; i < o.treeLights; i++) {
    const t = o.treeLights === 1 ? 0.5 : i / (o.treeLights - 1);
    const y = 1.5 + t * 9; // 1.5 .. 10.5
    const r = Math.max(0.12, coneRadiusAt(y));
    const a = i * 2.39996; // golden angle
    const x = tx + r * Math.cos(a), z = tz + r * Math.sin(a);
    out.push({
      id: `tree:light-${i}`, kind: 'tree-light',
      faces: sphere(x, y, z, 0.15, 6, 4, lightColors[i % 3], 'tree-light', `tree:light-${i}`, 'tree-light', true),
    });
  }
  return out;
}

function buildStatue(o, pal) {
  const stone = hexToRgb(pal.statue);
  void o;
  return [
    { id: 'statue:pedestal', kind: 'statue-pedestal', faces: box([-1.2, 0, 10.8], [1.2, 1.2, 13.2], stone, 'statue-pedestal', 'statue:pedestal', 'statue') },
    { id: 'statue:column', kind: 'statue-column', faces: cylinder(0, 12, 1.2, 5.2, 0.5, 8, stone, 'statue-column', 'statue:column', 'statue') },
    { id: 'statue:figure-body', kind: 'statue-figure', faces: box([-0.4, 5.2, 11.75], [0.4, 6.8, 12.25], stone, 'statue-figure', 'statue:figure-body', 'statue') },
    { id: 'statue:figure-head', kind: 'statue-figure', faces: box([-0.25, 6.8, 11.75], [0.25, 7.3, 12.25], stone, 'statue-figure', 'statue:figure-head', 'statue') },
  ];
}

function buildLanterns(o, pal) {
  const out = [];
  const lamp = hexToRgb(pal.lamp);
  const post = hexToRgb(pal.bareTrunk);
  void o;
  // 6 lanterns: x = +-20, z = -8, 2, 12. Post 4.5 high, lamp ball on top.
  let i = 0;
  for (const x of [-20, 20]) {
    for (const z of [-8, 2, 12]) {
      out.push({ id: `lantern:${i}-post`, kind: 'lantern-post', faces: cylinder(x, z, 0, 4.5, 0.12, 8, post, 'lantern-post', `lantern:${i}-post`, 'lantern') });
      out.push({ id: `lantern:${i}-lamp`, kind: 'lantern-lamp', faces: sphere(x, 4.7, z, 0.3, 6, 4, lamp, 'lantern-lamp', `lantern:${i}-lamp`, 'lantern-light', true) });
      i++;
    }
  }
  return out;
}

function buildBareTrees(o, pal) {
  const out = [];
  const trunk = hexToRgb(pal.bareTrunk);
  void o;
  // 4 bare winter trees: trunk + 3 tilted branches each.
  const spots = [[-30, -8], [30, -8], [-30, 16], [30, 16]];
  spots.forEach(([x, z], i) => {
    out.push({ id: `bare-tree:${i}-trunk`, kind: 'bare-tree-trunk', faces: cylinder(x, z, 0, 2.5, 0.15, 8, trunk, 'bare-tree-trunk', `bare-tree:${i}-trunk`, 'bare-tree') });
    const tips = [
      [x + 0.9, 4.1, z + 0.4], [x - 0.7, 3.8, z + 0.7], [x + 0.2, 4.4, z - 0.8],
    ];
    tips.forEach((tip, j) => {
      out.push({
        id: `bare-tree:${i}-branch-${j}`, kind: 'bare-tree-branch',
        faces: cylinderBetween([x, 2.2, z], tip, 0.06, 6, trunk, 'bare-tree-branch', `bare-tree:${i}-branch-${j}`, 'bare-tree'),
      });
    });
  });
  return out;
}

function buildLightStrings(o, pal) {
  const gold = hexToRgb(pal.lightGold);
  void o;
  // 5 strings across the square between the lantern rows (x -20..20),
  // at y = 4.5 (lantern-top height). z = -6, 0, 6, 18, 24: z = 12 is
  // skipped so the string does not cut through the statue (top y 7.3).
  // Stall roofs reach y 3.5, so y 4.5 clears them.
  return [-6, 0, 6, 18, 24].map((z, i) => ({
    id: `light-string:${i}`, kind: 'light-string',
    faces: box([-20, 4.46, z - 0.04], [20, 4.54, z + 0.04], gold, 'light-string', `light-string:${i}`, 'stall-light', true),
  }));
}

// --- obstacles (plan space; collision data, not rendering) ------------------
function planObstacles(o) {
  const out = [];
  out.push({ id: 'church:body', kind: 'aabb', x: [-12, 12], z: [-48, -32] });
  out.push({ id: 'church:wing-west', kind: 'aabb', x: [-20, -12], z: [-46, -34] });
  out.push({ id: 'church:wing-east', kind: 'aabb', x: [12, 20], z: [-46, -34] });
  for (let i = 0; i < 6; i++) {
    out.push({ id: `church:column-${i}`, kind: 'circle', center: [-7.5 + i * 3, -31], r: 0.6 });
  }
  const xs = o.stalls === 12 ? [-10, -6, -2, 2, 6, 10] : [-6, -2, 2, 6];
  let idx = 0;
  for (const [row, z0, z1] of [['north', -4.5, -1.5], ['south', 1.5, 4.5]]) {
    for (const x of xs) {
      out.push({ id: `stall:${row}-${idx}`, kind: 'aabb', x: [x - 1.5, x + 1.5], z: [z0, z1] });
      idx++;
    }
  }
  out.push({ id: 'tree:trunk', kind: 'circle', center: [0, -8], r: 0.35 });
  out.push({ id: 'statue:pedestal', kind: 'aabb', x: [-1.2, 1.2], z: [10.8, 13.2] });
  let i = 0;
  for (const x of [-20, 20]) {
    for (const z of [-8, 2, 12]) {
      out.push({ id: `lantern:${i}`, kind: 'circle', center: [x, z], r: 0.2 });
      i++;
    }
  }
  for (const [x, z] of [[-30, -8], [30, -8], [-30, 16], [30, 16]]) {
    out.push({ id: `bare-tree:${i}`, kind: 'circle', center: [x, z], r: 0.25 });
    i++;
  }
  return out;
}

function obstacleHit(obstacles, x, z) {
  for (const ob of obstacles) {
    if (ob.kind === 'aabb') {
      if (x >= ob.x[0] && x <= ob.x[1] && z >= ob.z[0] && z <= ob.z[1]) return ob;
    } else {
      if (Math.hypot(x - ob.center[0], z - ob.center[1]) <= ob.r) return ob;
    }
  }
  return null;
}

// --- factory -----------------------------------------------------------------
export function createSenateSquare(options) {
  const o = normalizeOptions(options);
  const pal = PALETTE[o.variant];
  const s = o.scale;
  const groundFaces = buildGround(o, pal);
  const partGroups = [
    ...buildChurch(o, pal),
    ...buildStalls(o, pal),
    ...buildTree(o, pal),
    ...buildStatue(o, pal),
    ...buildLanterns(o, pal),
    ...buildBareTrees(o, pal),
    ...buildLightStrings(o, pal),
  ];
  const allFaces = Object.freeze([
    ...groundFaces,
    ...partGroups.flatMap((g) => g.faces),
  ]);
  // Parts are the plan's objects (church, stalls, tree, ...); the ground
  // heightfield mesh is reported separately, not counted as a part.
  const parts = Object.freeze(partGroups.map((g) => ({ id: g.id, kind: g.kind, faces: g.faces.length })));
  const planObs = planObstacles(o);
  const obstacles = Object.freeze(planObs.map((ob) => {
    if (ob.kind === 'aabb') {
      return Object.freeze({ id: ob.id, kind: 'aabb', x: Object.freeze([ob.x[0] * s, ob.x[1] * s]), z: Object.freeze([ob.z[0] * s, ob.z[1] * s]) });
    }
    return Object.freeze({ id: ob.id, kind: 'circle', center: Object.freeze([ob.center[0] * s, ob.center[1] * s]), r: ob.r * s });
  }));
  const L = LAYOUT;
  const extent = Object.freeze({
    x: Object.freeze([L.frameHalfX * -s, L.frameHalfX * s]),
    z: Object.freeze([L.frameZ[0] * s, L.frameZ[1] * s]),
    y: Object.freeze([L.frameY * s, 27.5 * s]),
  });

  // Scaled wrappers: queries take world coordinates, geometry is plan
  // scale multiplied by `scale` at build time (vertices below are built
  // at plan scale and scaled here so faces()/polygons() are in world units).
  const scaledFaces = s === 1 ? allFaces : Object.freeze(allFaces.map((f) => Object.freeze({
    ...f,
    v: f.v.map((p) => [p[0] * s, p[1] * s, p[2] * s]),
  })));
  const scaledParts = parts;

  function heightAt(x, z) {
    if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
    const h = planHeightAt(x / s, z / s);
    return h === null ? null : +(h * s).toFixed(5);
  }
  function zoneAt(x, z) {
    if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
    const zn = planZoneAt(x / s, z / s);
    if (!zn) return null;
    const hit = obstacleHit(planObs, x / s, z / s);
    return {
      zone: zn.zone,
      height: +(zn.height * s).toFixed(5),
      walk: hit ? 'blocked' : zn.walk,
      obstacle: hit ? hit.id : null,
    };
  }
  function obstacleAt(x, z) {
    if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
    const hit = obstacleHit(planObs, x / s, z / s);
    return hit ? { ...hit } : null;
  }
  function isBlocked(x, z) {
    return obstacleAt(x, z) !== null;
  }
  // True when moving from (x0,z0) to (x1,z1) is not allowed: the target
  // holds an obstacle, is outside the heightfield, or the height jump
  // exceeds one stair step (LAYOUT.maxStep, 0.5).
  function stepBlocked(x0, z0, x1, z1) {
    const h0 = heightAt(x0, z0), h1 = heightAt(x1, z1);
    if (h0 === null || h1 === null) return true;
    if (Math.abs(h1 - h0) > LAYOUT.maxStep * s) return true;
    return isBlocked(x1, z1);
  }
  function faces() {
    return scaledFaces.slice();
  }
  // Plain D14B polygons() contract: { v, c } plus `a` / `unlit` when set.
  // Metadata (kind, part, material) is stripped.
  function polygons() {
    return scaledFaces.map((f) => {
      const p = { v: f.v.map((pt) => pt.slice()), c: f.c.slice() };
      if (f.a !== undefined) p.a = f.a;
      if (f.unlit) p.unlit = true;
      return p;
    });
  }
  function describe() {
    const kinds = {};
    for (const p of scaledParts) kinds[p.kind] = (kinds[p.kind] || 0) + 1;
    const byKindFaces = {};
    for (const f of scaledFaces) byKindFaces[f.kind] = (byKindFaces[f.kind] || 0) + 1;
    return {
      schema: SCHEMA,
      variant: o.variant,
      scale: o.scale,
      faces: scaledFaces.length,
      parts: scaledParts.length,
      kinds,
      facesByKind: byKindFaces,
      ground: { faces: groundFaces.length },
      extent: { x: extent.x.slice(), z: extent.z.slice(), y: extent.y.slice() },
      palette: { ...pal },
      lighting: { ...LIGHTING[o.variant] },
      obstacles: obstacles.length,
      treeLights: o.treeLights,
      stalls: o.stalls,
    };
  }

  return Object.freeze({
    schema: SCHEMA,
    variant: o.variant,
    scale: o.scale,
    extent,
    options: Object.freeze({ ...o }),
    faces,
    polygons,
    heightAt,
    zoneAt,
    obstacleAt,
    isBlocked,
    stepBlocked,
    obstacles: () => obstacles.slice(),
    describe,
  });
}

export const ASTRAL_HELSINKI_SENATE_SQUARE_SCHEMA = SCHEMA;
export const SENATE_SQUARE_LAYOUT = LAYOUT;
