// games/astral-helsinki-senate-square01.test.mjs
// Unit tests for ASTRAL-HELSINKI-SENATE-SQUARE01.
// Pure geometry / query tests only: no DOM, WebGL, browser or device.
// Run: node --test astral-helsinki-senate-square01.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSenateSquare,
  PALETTE,
  LIGHTING,
  SENATE_SQUARE_LAYOUT as LAYOUT,
  ASTRAL_HELSINKI_SENATE_SQUARE_SCHEMA as SCHEMA,
} from './astral-helsinki-senate-square01.mjs';

const normalOf = (tri) => {
  const [a, b, c] = tri.v;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n);
  return n.map((x) => x / len);
};
const area2 = (tri) => {
  const [a, b, c] = tri.v;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  );
};
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('defaults: night variant, plan scale, schema', () => {
  const sq = createSenateSquare();
  assert.equal(sq.schema, SCHEMA);
  assert.equal(sq.variant, 'night');
  assert.equal(sq.scale, 1);
  assert.deepEqual(sq.extent.x, [-51, 51]);
  assert.deepEqual(sq.extent.z, [-54, 42]);
  assert.deepEqual(sq.extent.y, [-0.5, 27.5]);
  assert.deepEqual(sq.options, { variant: 'night', scale: 1, treeLights: 20, stalls: 12 });
});

test('determinism: same options produce identical polygons', () => {
  const a = createSenateSquare().polygons();
  const b = createSenateSquare().polygons();
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const c = createSenateSquare({ variant: 'day' }).polygons();
  assert.equal(a.length, c.length);
  assert.notEqual(JSON.stringify(a), JSON.stringify(c));
});

test('part counts match the plan (church 38, stalls 48, total 148)', () => {
  const sq = createSenateSquare();
  const d = sq.describe();
  assert.equal(d.parts, 148);
  assert.equal(d.kinds['church-body'], 1);
  assert.equal(d.kinds['church-column'], 6);
  assert.equal(d.kinds['church-fronton'], 1);
  assert.equal(d.kinds['church-drum'], 1);
  assert.equal(d.kinds['church-dome'], 1);
  assert.equal(d.kinds['church-finial'], 2);
  assert.equal(d.kinds['church-small-dome'], 8);
  assert.equal(d.kinds['church-wing'], 2);
  assert.equal(d.kinds['church-window'], 16);
  assert.equal(d.kinds['stall-body'], 12);
  assert.equal(d.kinds['stall-roof'], 12);
  assert.equal(d.kinds['stall-strip'], 12);
  assert.equal(d.kinds['stall-counter'], 12);
  assert.equal(d.kinds['tree-cone'], 3);
  assert.equal(d.kinds['tree-trunk'], 1);
  assert.equal(d.kinds['tree-star'], 1);
  assert.equal(d.kinds['tree-light'], 20);
  assert.equal(d.kinds['statue-pedestal'], 1);
  assert.equal(d.kinds['statue-column'], 1);
  assert.equal(d.kinds['statue-figure'], 2);
  assert.equal(d.kinds['lantern-post'], 6);
  assert.equal(d.kinds['lantern-lamp'], 6);
  assert.equal(d.kinds['bare-tree-trunk'], 4);
  assert.equal(d.kinds['bare-tree-branch'], 12);
  assert.equal(d.kinds['light-string'], 5);
  assert.equal(d.ground.faces, 80);
  assert.equal(d.obstacles, 3 + 6 + 12 + 1 + 1 + 6 + 4);
});

test('every triangle is valid: 3 finite vertices, non-degenerate, colours 0..1, inside extent', () => {
  const sq = createSenateSquare();
  const faces = sq.faces();
  assert.ok(faces.length > 1000, `expected >1000 triangles, got ${faces.length}`);
  for (const f of faces) {
    assert.equal(f.v.length, 3);
    for (const p of f.v) {
      assert.equal(p.length, 3);
      assert.ok(p.every(Number.isFinite), `non-finite vertex ${JSON.stringify(p)}`);
      assert.ok(p[0] >= -51 && p[0] <= 51, `x out of extent: ${p[0]}`);
      assert.ok(p[2] >= -54 && p[2] <= 42, `z out of extent: ${p[2]}`);
      assert.ok(p[1] >= -0.5 && p[1] <= 27.5, `y out of extent: ${p[1]}`);
    }
    assert.ok(area2(f) > 1e-9, `degenerate triangle ${JSON.stringify(f.v)}`);
    assert.equal(f.c.length, 3);
    assert.ok(f.c.every((v) => v >= 0 && v <= 1), `colour out of range: ${f.c}`);
  }
});

test('polygons() follows the D14B contract: only v/c (+a/unlit), no metadata', () => {
  const sq = createSenateSquare();
  const polys = sq.polygons();
  const faces = sq.faces();
  assert.equal(polys.length, faces.length);
  for (const p of polys) {
    const keys = Object.keys(p).sort();
    assert.ok(keys.includes('v') && keys.includes('c'), `polygon must have v and c: ${keys}`);
    assert.ok(keys.every((k) => ['v', 'c', 'a', 'unlit'].includes(k)), `unexpected polygon keys: ${keys}`);
    assert.equal(p.v.length, 3);
    assert.equal(p.c.length, 3);
  }
  // Emissive faces keep `unlit` through polygons().
  const winPoly = polys.find((p) => p.unlit && p.c[0] > 0.9 && p.c[1] > 0.7);
  assert.ok(winPoly, 'expected at least one unlit emissive polygon');
});

test('ground quads follow the D14B land() winding (right-hand normal -y)', () => {
  const sq = createSenateSquare();
  const flat = sq.faces().filter((f) => f.kind === 'ground' && f.v.every((p) => p[1] === 0) && f.v[0][2] >= -14 && f.v[0][2] <= 30);
  assert.ok(flat.length >= 2, 'expected flat-square ground triangles');
  for (const f of flat.slice(0, 4)) {
    const n = normalOf(f);
    assert.ok(approx(n[0], 0) && approx(n[1], -1) && approx(n[2], 0), `ground normal should be (0,-1,0), got ${n}`);
  }
});

test('solid primitives have outward normals', () => {
  const sq = createSenateSquare();
  const faces = sq.faces();
  const byKind = (kind) => faces.filter((f) => f.kind === kind);
  // Church body top (+y) and south face (+z).
  const body = byKind('church-body');
  assert.ok(body.some((f) => { const n = normalOf(f); return approx(n[1], 1); }), 'church body needs a +y top face');
  assert.ok(body.some((f) => { const n = normalOf(f); return approx(n[2], 1); }), 'church body needs a +z south face');
  assert.ok(body.some((f) => { const n = normalOf(f); return approx(n[2], -1); }), 'church body needs a -z north face');
  // A column side normal points radially outward (away from the column axis).
  const col = byKind('church-column').find((f) => {
    const mx = (f.v[0][0] + f.v[1][0] + f.v[2][0]) / 3;
    const mz = (f.v[0][2] + f.v[1][2] + f.v[2][2]) / 3;
    return Math.abs(mx - (-7.5)) < 1 && Math.abs(mz - (-31)) < 1
      && f.v.some((p) => p[1] === 4) && f.v.some((p) => p[1] === 13);
  });
  assert.ok(col, 'expected a column side triangle');
  const n = normalOf(col);
  const mid = [(col.v[0][0] + col.v[1][0] + col.v[2][0]) / 3, 0, (col.v[0][2] + col.v[1][2] + col.v[2][2]) / 3];
  const colX = -7.5; // first column axis
  const radial = [mid[0] - colX, 0, mid[2] - (-31)];
  const rl = Math.hypot(...radial);
  const dot = (n[0] * radial[0] + n[2] * radial[2]) / rl;
  assert.ok(dot > 0.9, `column side normal should point outward, dot=${dot}`);
  // Main dome normals point up-and-out.
  const dome = byKind('church-dome');
  assert.ok(dome.some((f) => { const nn = normalOf(f); return nn[1] > 0.5; }), 'dome needs upward normals');
});

test('heightAt: square, terrace, stairs, platform, street, frame, outside', () => {
  const sq = createSenateSquare();
  assert.equal(sq.heightAt(0, 0), 0); // flat square
  assert.equal(sq.heightAt(0, -28), 4); // terrace
  assert.equal(sq.heightAt(0, -40), 4); // north platform
  assert.equal(sq.heightAt(0, 32), 0); // south street
  assert.equal(sq.heightAt(0, 40), -0.5); // outer frame
  assert.equal(sq.heightAt(-30, -20), 0); // north ground strip beside stairs
  assert.equal(sq.heightAt(60, 0), null);
  assert.equal(sq.heightAt(0, 50), null);
  assert.equal(sq.heightAt(NaN, 0), null);
  assert.equal(sq.heightAt(0, Infinity), null);
  // Stairs: 10 steps, 0.4 each, top step 4.0 at the north edge.
  assert.equal(sq.heightAt(0, -23.5), 4.0);
  assert.equal(sq.heightAt(0, -22.5), 3.6);
  assert.equal(sq.heightAt(0, -20.5), 2.8);
  assert.equal(sq.heightAt(0, -14.5), 0.4);
  assert.equal(sq.heightAt(0, -24), 4); // terrace edge wins at the shared line
  assert.equal(sq.heightAt(0, -14), 0); // flat wins at the shared line
});

test('zoneAt: zones, walk classes and obstacle flag', () => {
  const sq = createSenateSquare();
  assert.deepEqual(sq.zoneAt(0, 0), { zone: 'square', height: 0, walk: 'walkable', obstacle: null });
  assert.deepEqual(sq.zoneAt(0, -28), { zone: 'terrace', height: 4, walk: 'walkable', obstacle: null });
  assert.deepEqual(sq.zoneAt(0, -20), { zone: 'stairs', height: 2.4, walk: 'stairs', obstacle: null });
  assert.deepEqual(sq.zoneAt(0, 40), { zone: 'frame', height: -0.5, walk: 'walkable', obstacle: null });
  assert.equal(sq.zoneAt(60, 0), null);
  const stall = sq.zoneAt(2, -3.25);
  assert.equal(stall.zone, 'square');
  assert.equal(stall.walk, 'blocked');
  assert.equal(stall.obstacle, 'stall:north-3');
});

test('obstacleAt / isBlocked: stalls, church, tree, statue, lanterns, columns', () => {
  const sq = createSenateSquare();
  assert.equal(sq.obstacleAt(2, -3.25).id, 'stall:north-3');
  assert.equal(sq.obstacleAt(0, 0), null); // aisle between stall rows
  assert.equal(sq.obstacleAt(0, -40).id, 'church:body');
  assert.equal(sq.obstacleAt(16, -40).id, 'church:wing-east');
  assert.equal(sq.obstacleAt(-7.5, -31).id, 'church:column-0');
  assert.equal(sq.obstacleAt(0, -8).id, 'tree:trunk');
  assert.equal(sq.obstacleAt(0, 12).id, 'statue:pedestal');
  assert.equal(sq.obstacleAt(20, 2).id, 'lantern:4');
  assert.equal(sq.obstacleAt(30, -8).id, 'bare-tree:7');
  assert.equal(sq.obstacleAt(NaN, 0), null);
  assert.ok(sq.isBlocked(2, -3.25));
  assert.ok(!sq.isBlocked(0, 0));
});

test('stepBlocked: one stair step is fine, cliff edges and obstacles block', () => {
  const sq = createSenateSquare();
  assert.equal(sq.stepBlocked(0, -13, 0, -14.5), false); // flat -> lowest step (0.4)
  assert.equal(sq.stepBlocked(0, -14.5, 0, -15.5), false); // step to step (0.4)
  assert.equal(sq.stepBlocked(0, -13, 0, -15.5), true); // flat -> 0.8 in one move
  assert.equal(sq.stepBlocked(16, -28, 14, -28), true); // flat -> terrace cliff (4.0)
  assert.equal(sq.stepBlocked(0, 0, 2, -3.25), true); // into a stall
  assert.equal(sq.stepBlocked(0, 0, 0, 1), false); // free move on the square
  assert.equal(sq.stepBlocked(0, 0, 60, 0), true); // outside the heightfield
});

test('church geometry matches the plan: body, columns, dome, windows', () => {
  const sq = createSenateSquare();
  const faces = sq.faces();
  const body = faces.filter((f) => f.kind === 'church-body');
  const xs = body.flatMap((f) => f.v.map((p) => p[0]));
  const ys = body.flatMap((f) => f.v.map((p) => p[1]));
  const zs = body.flatMap((f) => f.v.map((p) => p[2]));
  assert.equal(Math.min(...xs), -12);
  assert.equal(Math.max(...xs), 12);
  assert.equal(Math.min(...ys), 4);
  assert.equal(Math.max(...ys), 14);
  assert.equal(Math.min(...zs), -48);
  assert.equal(Math.max(...zs), -32);
  // Dome top reaches y = 26, finial ball top ~27.7.
  const dome = faces.filter((f) => f.kind === 'church-dome');
  assert.equal(Math.max(...dome.flatMap((f) => f.v.map((p) => p[1]))), 26);
  const finial = faces.filter((f) => f.kind === 'church-finial');
  const finialTop = Math.max(...finial.flatMap((f) => f.v.map((p) => p[1])));
  assert.ok(Math.abs(finialTop - 27.5) < 1e-9, `finial top should be 27.5, got ${finialTop}`);
  // Windows are emissive (unlit) at night.
  const wins = faces.filter((f) => f.kind === 'church-window');
  assert.equal(wins.length, 16 * 12); // 16 windows x 12 triangles per box
  assert.ok(wins.every((f) => f.unlit === true));
});

test('tree: 3 cones, star on top, 20 deterministic lights on the cones', () => {
  const sq = createSenateSquare();
  const faces = sq.faces();
  const lights = faces.filter((f) => f.kind === 'tree-light');
  assert.equal(lights.length, 20 * 36); // 20 spheres x 36 triangles
  for (const f of lights) {
    assert.ok(f.unlit === true);
    const cx = (f.v[0][0] + f.v[1][0] + f.v[2][0]) / 3;
    const cy = (f.v[0][1] + f.v[1][1] + f.v[2][1]) / 3;
    const cz = (f.v[0][2] + f.v[1][2] + f.v[2][2]) / 3;
    assert.ok(cy >= 1.3 && cy <= 10.7, `light y=${cy}`);
    assert.ok(Math.hypot(cx - 0, cz - (-8)) <= 2.7, 'light must sit on the cone surface');
  }
  const star = faces.filter((f) => f.kind === 'tree-star');
  assert.ok(Math.max(...star.flatMap((f) => f.v.map((p) => p[1]))) > 11.4);
});

test('day variant: same geometry counts, different palette, windows not emissive', () => {
  const night = createSenateSquare();
  const day = createSenateSquare({ variant: 'day' });
  assert.equal(day.faces().length, night.faces().length);
  assert.equal(day.describe().parts, night.describe().parts);
  const nightGround = night.faces().find((f) => f.kind === 'ground');
  const dayGround = day.faces().find((f) => f.kind === 'ground');
  assert.notDeepEqual(nightGround.c, dayGround.c);
  assert.ok(day.faces().filter((f) => f.kind === 'church-window').every((f) => !f.unlit));
  assert.equal(day.describe().lighting.hour, 12);
  assert.equal(night.describe().lighting.hour, 22);
  assert.equal(PALETTE.night.sky, '#0A0A18');
  assert.equal(PALETTE.day.sky, '#B8C4CC');
  assert.equal(LIGHTING.night.ambient, 0.28);
  assert.equal(LIGHTING.day.ambient, 0.46);
});

test('scale option scales geometry and queries', () => {
  const sq = createSenateSquare({ scale: 0.5 });
  assert.deepEqual(sq.extent.x, [-25.5, 25.5]);
  assert.equal(sq.heightAt(0, -14), 2); // terrace (plan -28) at half scale
  assert.equal(sq.heightAt(0, 0), 0);
  assert.equal(sq.heightAt(0, -7.25), 0.2); // lowest stair step at half scale
  assert.equal(sq.obstacleAt(1, -1.625).id, 'stall:north-3');
  assert.equal(sq.describe().parts, 148);
});

test('options: treeLights 0 removes the lights, stalls 8 drops the outer pair', () => {
  const noLights = createSenateSquare({ treeLights: 0 });
  assert.equal(noLights.describe().kinds['tree-light'], undefined);
  assert.equal(noLights.describe().parts, 128);
  const eight = createSenateSquare({ stalls: 8 });
  assert.equal(eight.describe().kinds['stall-body'], 8);
  assert.equal(eight.describe().parts, 132);
  assert.equal(eight.obstacleAt(-10, -3.25), null);
  assert.ok(eight.obstacleAt(-6, -3.25));
});

test('invalid options throw TypeError', () => {
  assert.throws(() => createSenateSquare({ variant: 'dusk' }), TypeError);
  assert.throws(() => createSenateSquare({ scale: 0 }), TypeError);
  assert.throws(() => createSenateSquare({ scale: -1 }), TypeError);
  assert.throws(() => createSenateSquare({ scale: NaN }), TypeError);
  assert.throws(() => createSenateSquare({ treeLights: -1 }), TypeError);
  assert.throws(() => createSenateSquare({ treeLights: 41 }), TypeError);
  assert.throws(() => createSenateSquare({ treeLights: 1.5 }), TypeError);
  assert.throws(() => createSenateSquare({ stalls: 10 }), TypeError);
  assert.throws(() => createSenateSquare(null), TypeError);
  assert.throws(() => createSenateSquare('night'), TypeError);
  assert.throws(() => createSenateSquare([]), TypeError);
});

test('describe() is JSON-serializable and consistent', () => {
  const sq = createSenateSquare();
  const d = sq.describe();
  assert.doesNotThrow(() => JSON.stringify(d));
  assert.equal(d.faces, sq.faces().length);
  assert.equal(d.faces, sq.polygons().length);
  const kindSum = Object.values(d.kinds).reduce((a, b) => a + b, 0);
  assert.equal(kindSum, d.parts);
  const faceSum = Object.values(d.facesByKind).reduce((a, b) => a + b, 0);
  assert.equal(faceSum, d.faces);
  assert.equal(d.obstacles, sq.obstacles().length);
  assert.equal(LAYOUT.stairs.steps, 10);
  assert.equal(LAYOUT.stairs.stepHeight, 0.4);
});
