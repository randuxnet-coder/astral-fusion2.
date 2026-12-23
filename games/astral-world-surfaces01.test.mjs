// games/astral-world-surfaces01.test.mjs
// ASTRAL-WORLD-SURFACES01 — unit tests. Pure Node, no DOM/WebGL/network.
// Run: node --test games/astral-world-surfaces01.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorldSurfaces, DEFAULTS, MATERIALS,
  SURFACE_TYPES, WALK_CLASSES, TOUCH_CLASSES,
} from './astral-world-surfaces01.mjs';

const area = (f) => {
  const [a, b, c] = f.v;
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  return Math.hypot(cx, cy, cz) / 2;
};
const allFinite = (f) => f.v.flat().every(Number.isFinite) && f.c.every(Number.isFinite);

test('determinism: same options produce identical faces', () => {
  const a = createWorldSurfaces();
  const b = createWorldSurfaces();
  assert.deepEqual(JSON.stringify(a.faces()), JSON.stringify(b.faces()));
  const c = createWorldSurfaces({ water: { center: [1, 1], rx: 0.8, rz: 0.6, y: -0.5 } });
  const d = createWorldSurfaces({ water: { center: [1, 1], rx: 0.8, rz: 0.6, y: -0.5 } });
  assert.deepEqual(JSON.stringify(c.faces()), JSON.stringify(d.faces()));
  assert.notEqual(JSON.stringify(a.faces()), JSON.stringify(c.faces()));
});

test('defaults: faces exist, every triangle is valid, no NaN/Infinity', () => {
  const s = createWorldSurfaces();
  const faces = s.faces();
  assert.ok(faces.length > 100, `expected >100 faces, got ${faces.length}`);
  for (const f of faces) {
    assert.equal(f.v.length, 3, 'triangle must have 3 vertices');
    assert.ok(allFinite(f), 'all coordinates and colours must be finite');
    assert.ok(area(f) > 1e-9, `degenerate triangle, area ${area(f)}`);
    assert.equal(f.c.length, 3);
    for (const ch of f.c) assert.ok(ch >= 0 && ch <= 1, `colour channel ${ch} out of [0,1]`);
    if (f.a !== undefined) assert.ok(f.a > 0 && f.a <= 1, `opacity ${f.a} out of (0,1]`);
    assert.ok(SURFACE_TYPES.includes(f.surface), `unknown surface ${f.surface}`);
  }
});

test('bounds: queries outside the world or with bad input return null', () => {
  const s = createWorldSurfaces();
  assert.equal(s.surfaceAt(6, 0), null);
  assert.equal(s.surfaceAt(0, -6), null);
  assert.equal(s.surfaceAt(5.01, 0), null);
  assert.equal(s.surfaceAt(NaN, 0), null);
  assert.equal(s.surfaceAt(0, Infinity), null);
  assert.equal(s.surfaceAt('x', 0), null);
  assert.equal(s.heightAt(6, 6), null);
  assert.equal(s.normalAt(NaN, NaN), null);
  assert.equal(s.classify(100, 100), null);
});

test('water: deep centre, shallow rim, walkable shore', () => {
  const s = createWorldSurfaces();
  const [cx, cz] = DEFAULTS.water.center;
  const deep = s.surfaceAt(cx, cz);
  assert.equal(deep.type, 'water');
  assert.equal(deep.kind, 'water-deep');
  assert.equal(deep.depth, 'deep');
  assert.equal(deep.height, DEFAULTS.water.y);
  assert.deepEqual(deep.normal, [0, 1, 0]);
  assert.equal(deep.walk, 'swim');
  assert.equal(deep.touch, 'water');
  // 80% of the way to the edge: shallow.
  const shallow = s.surfaceAt(cx + DEFAULTS.water.rx * 0.8, cz);
  assert.equal(shallow.kind, 'water-shallow');
  assert.equal(shallow.depth, 'shallow');
  // Shore ring: just outside the water edge.
  const shore = s.surfaceAt(cx + DEFAULTS.water.rx + DEFAULTS.water.shoreWidth * 0.5, cz);
  assert.equal(shore.kind, 'shore');
  assert.equal(shore.walk, 'walkable');
  assert.equal(shore.touch, 'none');
  assert.equal(shore.height, DEFAULTS.water.y + 0.02);
});

test('lava: dangerous centre, hot crust edge', () => {
  const s = createWorldSurfaces();
  const [cx, cz] = DEFAULTS.lava.center;
  const lava = s.surfaceAt(cx, cz);
  assert.equal(lava.type, 'lava');
  assert.equal(lava.kind, 'lava');
  assert.equal(lava.walk, 'hazard');
  assert.equal(lava.touch, 'lava');
  assert.equal(lava.height, DEFAULTS.lava.y);
  const crust = s.surfaceAt(cx + DEFAULTS.lava.rx + DEFAULTS.lava.crustWidth * 0.5, cz);
  assert.equal(crust.kind, 'crust');
  assert.equal(crust.walk, 'hazard');
  assert.equal(crust.touch, 'lava');
});

test('waterfall: top, curtain and pool are continuous', () => {
  const s = createWorldSurfaces();
  const f = DEFAULTS.fall;
  const [cx, cz] = f.center;
  // Top strip is water at topY.
  const top = s.surfaceAt(cx, cz - f.topDepth / 2);
  assert.equal(top.kind, 'fall-top');
  assert.equal(top.height, f.topY);
  // Curtain strip is blocked, touch water, no single height.
  const curtain = s.surfaceAt(cx, cz);
  assert.equal(curtain.kind, 'fall-curtain');
  assert.equal(curtain.walk, 'blocked');
  assert.equal(curtain.touch, 'water');
  assert.equal(curtain.height, null);
  // Pool centre is water at bottomY.
  const pool = s.surfaceAt(cx, cz + 0.45);
  assert.equal(pool.kind, 'fall-pool');
  assert.equal(pool.height, f.bottomY);
  assert.equal(pool.touch, 'water');
  // Geometry continuity: curtain top row y == topY, bottom row y == bottomY == pool y.
  const curtainFaces = s.faces().filter((x) => x.kind === 'fall-curtain');
  assert.ok(curtainFaces.length > 0);
  const ys = curtainFaces.flatMap((x) => x.v.map((p) => p[1]));
  assert.equal(Math.max(...ys), f.topY);
  assert.equal(Math.min(...ys), f.bottomY);
  assert.equal(f.bottomY, s.heightAt(cx, cz + 0.45));
});

test('polygons(): plain D14B contract, no metadata leaks', () => {
  const s = createWorldSurfaces();
  const polys = s.polygons();
  assert.equal(polys.length, s.faces().length);
  for (const p of polys) {
    assert.equal(p.v.length, 3);
    assert.equal(p.c.length, 3);
    assert.ok(!('kind' in p) && !('surface' in p) && !('material' in p), 'polygons() must strip metadata');
    assert.ok(allFinite(p));
  }
});

test('ruleset: water walk class follows options, lava stays dangerous', () => {
  const s = createWorldSurfaces({ rules: { waterWalk: 'crossable', lavaWalk: 'blocked' } });
  const [cx, cz] = DEFAULTS.water.center;
  assert.equal(s.surfaceAt(cx, cz).walk, 'crossable');
  const [lx, lz] = DEFAULTS.lava.center;
  assert.equal(s.surfaceAt(lx, lz).walk, 'blocked');
  assert.equal(s.surfaceAt(lx, lz).touch, 'lava');
});

test('invalid input: bad options throw, empty input uses defaults', () => {
  assert.throws(() => createWorldSurfaces(null), TypeError);
  assert.throws(() => createWorldSurfaces([]), TypeError);
  assert.throws(() => createWorldSurfaces({ water: { rx: -1 } }), TypeError);
  assert.throws(() => createWorldSurfaces({ water: { center: [NaN, 0] } }), TypeError);
  assert.throws(() => createWorldSurfaces({ lava: { segments: 2 } }), TypeError);
  assert.throws(() => createWorldSurfaces({ fall: { topY: -1, bottomY: 0 } }), TypeError);
  assert.throws(() => createWorldSurfaces({ rules: { waterWalk: 'fly' } }), TypeError);
  assert.throws(() => createWorldSurfaces({ size: 0 }), TypeError);
  const d = createWorldSurfaces();
  assert.equal(d.schema, 'astral.world.surfaces.v1');
  assert.equal(d.size, 10);
  assert.doesNotThrow(() => createWorldSurfaces({}));
});

test('describe(): summary matches built geometry', () => {
  const s = createWorldSurfaces();
  const d = s.describe();
  assert.equal(d.schema, 'astral.world.surfaces.v1');
  assert.equal(d.faces, s.faces().length);
  assert.ok(d.kinds['water-deep'] > 0 && d.kinds.lava > 0 && d.kinds['fall-curtain'] > 0);
  assert.deepEqual(d.bounds, { x: [-5, 5], z: [-5, 5] });
});

test('materials: colours are plain RGB arrays, lava glows, water is translucent', () => {
  assert.deepEqual(MATERIALS.water.base, [0.21, 0.47, 0.69]);
  assert.ok(MATERIALS.lava.glow > 0, 'lava should carry glow material info');
  assert.equal(MATERIALS.lava.emissive[0], 1);
  assert.ok(MATERIALS.water.opacity < 1 && MATERIALS.water.opacity > 0);
  assert.ok(WALK_CLASSES.includes('swim') && TOUCH_CLASSES.includes('lava'));
});
