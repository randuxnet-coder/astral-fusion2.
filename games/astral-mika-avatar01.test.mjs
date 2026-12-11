// Tests for Mika's Astral-built avatar (games/astral-mika-avatar01.mjs).
//
// Run: node --test games/astral-mika-avatar01.test.mjs
// These tests are pure node — they verify the parts, the signature
// features from Mika's Meta avatar screenshot and the static render,
// without the browser or the live board.

import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import {
  mikaAvatarParts, describe, validate, defaultPose, PUPPET_JOINT_IDS,
  MIKA_COLORS,
} from './astral-mika-avatar01.mjs';
import { renderMika, encodePng } from '../experiments/astral-avatar-mika01/render-mika-png.mjs';

const centerOf = (pts) => [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);
const approx = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const approxVec = (a, b, tol = 1e-6) => a.length === b.length && a.every((v, i) => approx(v, b[i], tol));

test('Mika avatar: 51 parts, all signature features present', () => {
  const parts = mikaAvatarParts();
  assert.equal(parts.length, 51);
  for (const name of [
    'Mikan vartalo', 'Mikan paidan helma', 'Mikan lantio', 'Mikan hartiat',
    'Mikan olkain vasen', 'Mikan olkain oikea', 'Mikan kaula',
    'Mikan pää', 'Mikan nenä', 'Mikan korva vasen', 'Mikan korva oikea',
    'Mikan hiukset takaosa',
    'Mikan lippiksen kupu', 'Mikan lippiksen lippa', 'Mikan lippiksen nappi', 'Mikan lippiksen nauha',
    'Mikan aurinkolasit vasen', 'Mikan aurinkolasit oikea',
    'Mikan aurinkolasien silta', 'Mikan aurinkolasien sankka vasen', 'Mikan aurinkolasien sankka oikea',
    'Oikea olkavarsi', 'Oikea kyynärvarsi', 'Oikea kämmen',
    'Vasen olkavarsi', 'Vasen kyynärvarsi', 'Vasen kämmen',
    'Oikea reisi', 'Oikea sääri', 'Oikea kenkä',
    'Vasen reisi', 'Vasen sääri', 'Vasen kenkä',
  ]) assert.ok(parts.some((p) => p.name === name), `missing ${name}`);
  // 18 curls, all named and numbered.
  const curls = parts.filter((p) => p.name.startsWith('Mikan kihara '));
  assert.equal(curls.length, 18);
  // All points finite, all colours hex, all sourceIds unique.
  assert.deepEqual(validate(parts), []);
  const desc = describe(parts);
  assert.equal(desc.parts, 51);
  assert.equal(desc.points, 1299); // 33 ovals x 36 + 52 line points + 59 face points
  // All 11 puppet joints covered.
  assert.equal(desc.puppetJointsCovered, 11);
  assert.equal(desc.joints.length, 11); // no props in this figure
});

test('Curly hair: dark, shoulder-length, around the sides and back', () => {
  const parts = mikaAvatarParts();
  const curls = parts.filter((p) => p.name.startsWith('Mikan kihara '));
  for (const c of curls) {
    assert.equal(c.color, MIKA_COLORS.hair, `${c.name} colour`);
    assert.equal(c.joint, 'head');
    assert.equal(c.points.length, 36, `${c.name} oval points`);
  }
  // Curls reach down to shoulder height (y ~1.43) and sit outside the
  // head surface (head x radius 0.13, back surface z -0.115).
  const ys = curls.flatMap((p) => p.points.map((q) => q[1]));
  assert.ok(Math.min(...ys) < 1.45, `lowest curl y ${Math.min(...ys)}`);
  assert.ok(Math.max(...ys) > 1.75, `highest curl y ${Math.max(...ys)}`);
  const left = curls.filter((p) => centerOf(p.points)[0] < -0.12);
  const right = curls.filter((p) => centerOf(p.points)[0] > 0.12);
  const back = curls.filter((p) => centerOf(p.points)[2] < -0.10);
  assert.ok(left.length >= 4, `left curls ${left.length}`);
  assert.ok(right.length >= 4, `right curls ${right.length}`);
  assert.ok(back.length >= 6, `back curls ${back.length}`);
  // The hair mass behind the head is dark and behind the head centre.
  const mass = parts.find((p) => p.name === 'Mikan hiukset takaosa');
  assert.equal(mass.color, MIKA_COLORS.hair);
  assert.ok(centerOf(mass.points)[2] < 0, 'hair mass behind head');
});

test('White cap: dome + forward brim + button + band, on the head top', () => {
  const parts = mikaAvatarParts();
  const byName = (n) => parts.find((p) => p.name === n);
  const dome = byName('Mikan lippiksen kupu');
  const brim = byName('Mikan lippiksen lippa');
  const button = byName('Mikan lippiksen nappi');
  const band = byName('Mikan lippiksen nauha');
  assert.equal(dome.color, '#e9e9e9');
  assert.equal(brim.color, '#e9e9e9');
  assert.equal(button.color, '#d8d8d8');
  assert.equal(band.color, '#c9c9c9');
  // Dome sits on the head top (head top y = 1.68 + 0.155 = 1.835).
  const head = byName('Mikan pää');
  const headTop = Math.max(...head.points.map((q) => q[1]));
  assert.ok(approx(headTop, 1.835, 0.01), `head top ${headTop}`);
  const domeYs = dome.points.map((q) => q[1]);
  assert.ok(Math.min(...domeYs) < headTop + 0.02, 'dome bottom near head top');
  assert.ok(Math.max(...domeYs) > 1.90, `dome top ${Math.max(...domeYs)}`);
  // Brim sticks forward (+Z) past the forehead and is thin.
  const brimZ = brim.points.map((q) => q[2]);
  assert.ok(Math.max(...brimZ) > 0.18, `brim front z ${Math.max(...brimZ)}`);
  const brimY = brim.points.map((q) => q[1]);
  assert.ok(Math.max(...brimY) - Math.min(...brimY) < 0.05, 'brim is flat');
  // Button sits on the dome top.
  assert.ok(centerOf(button.points)[1] > 1.91, 'button on dome top');
});

test('Sunglasses: two filled dark lens discs + bridge + temples to the ears', () => {
  const parts = mikaAvatarParts();
  const byName = (n) => parts.find((p) => p.name === n);
  for (const side of ['vasen', 'oikea']) {
    const lens = byName(`Mikan aurinkolasit ${side}`);
    assert.equal(lens.color, MIKA_COLORS.glasses);
    assert.ok(lens.skin?.layout === 'faces', `${side} lens is a filled disc`);
    assert.equal(lens.skin.faces.length, 16, `${side} lens fan faces`);
    // Lens centre is at eye height, just proud of the face (z 0.118 —
    // the head surface bulges to ~0.113 at the nose bridge, so 0.108
    // buried the inner quarter of each lens).
    const c = centerOf(lens.points);
    assert.ok(approx(c[1], 1.70, 0.01), `${side} lens y ${c[1]}`);
    assert.ok(approx(c[2], 0.118, 0.02), `${side} lens z ${c[2]}`);
    assert.ok(Math.abs(c[0]) > 0.04 && Math.abs(c[0]) < 0.07, `${side} lens x ${c[0]}`);
    const temple = byName(`Mikan aurinkolasien sankka ${side}`);
    assert.equal(temple.color, MIKA_COLORS.glasses);
    // Temple reaches the ear (ear x ±0.128).
    const endX = Math.max(...temple.points.map((q) => Math.abs(q[0])));
    assert.ok(endX > 0.12, `temple reaches ear ${endX}`);
  }
  const bridge = byName('Mikan aurinkolasien silta');
  assert.equal(bridge.color, MIKA_COLORS.glasses);
});

test('Sleeveless tank: dark violet torso, bare skin shoulders and arms', () => {
  const parts = mikaAvatarParts();
  const byName = (n) => parts.find((p) => p.name === n);
  const torso = byName('Mikan vartalo');
  assert.equal(torso.color, MIKA_COLORS.tank);
  // Shoulders and arms are skin, not tank colour — the top is sleeveless.
  assert.equal(byName('Mikan hartiat').color, MIKA_COLORS.skin);
  for (const n of ['Oikea olkavarsi', 'Oikea kyynärvarsi', 'Vasen olkavarsi', 'Vasen kyynärvarsi']) {
    assert.equal(byName(n).color, MIKA_COLORS.skin, `${n} is bare skin`);
  }
  // Straps over the shoulders are tank colour.
  assert.equal(byName('Mikan olkain vasen').color, MIKA_COLORS.tank);
  assert.equal(byName('Mikan olkain oikea').color, MIKA_COLORS.tank);
  // Jeans and shoes are dark, distinct from the tank.
  assert.equal(byName('Oikea reisi').color, MIKA_COLORS.jeans);
  assert.equal(byName('Oikea kenkä').color, MIKA_COLORS.shoes);
});

test('Mika avatar: human proportions', () => {
  const parts = mikaAvatarParts();
  const byName = (n) => parts.find((p) => p.name === n);
  const head = byName('Mikan pää');
  const headH = Math.max(...head.points.map((q) => q[1])) - Math.min(...head.points.map((q) => q[1]));
  const totalH = 1.93; // figure bounds y [0, ~1.93] (cap top)
  assert.ok(headH / totalH > 0.12 && headH / totalH < 0.18, `head/total ${headH / totalH}`);
  // Neck exists between the head bottom and the shoulders.
  const neck = byName('Mikan kaula');
  const headBottom = Math.min(...head.points.map((q) => q[1]));
  assert.ok(centerOf(neck.points)[1] < headBottom + 0.02, 'neck touches head');
  assert.ok(centerOf(neck.points)[1] > 1.45, 'neck above shoulders');
  // Shoulders are not wider than the torso.
  const shoulders = byName('Mikan hartiat');
  const torso = byName('Mikan vartalo');
  const shoulderW = Math.max(...shoulders.points.map((q) => Math.abs(q[0])));
  const torsoW = Math.max(...torso.points.map((q) => Math.abs(q[0])));
  assert.ok(shoulderW <= torsoW + 0.03, `shoulders ${shoulderW} vs torso ${torsoW}`);
  // Arms bend at the elbow and are thick tubes, not sticks.
  const distPointToLine = (p, a, b) => {
    const ab = b.map((v, i) => v - a[i]);
    const ap = p.map((v, i) => v - a[i]);
    const cross = [
      ab[1] * ap[2] - ab[2] * ap[1],
      ab[2] * ap[0] - ab[0] * ap[2],
      ab[0] * ap[1] - ab[1] * ap[0],
    ];
    return Math.hypot(...cross) / (Math.hypot(...ab) || 1);
  };
  for (const side of ['Oikea', 'Vasen']) {
    const upper = byName(`${side} olkavarsi`), fore = byName(`${side} kyynärvarsi`);
    const d = distPointToLine(upper.points[1], upper.points[0], fore.points[1]);
    assert.ok(d > 0.02, `${side} elbow bends ${d}`);
    assert.ok(upper.width >= 0.04 && fore.width >= 0.04, `${side} arm is thick, not a stick`);
    assert.ok(byName(`${side} reisi`) && byName(`${side} sääri`), `${side} leg has thigh + calf`);
  }
  // Figure bounds: shoes at y 0, cap top ~1.93.
  const desc = describe(parts);
  assert.ok(desc.bounds[1][0] < 0.02, `bottom y ${desc.bounds[1][0]}`);
  assert.ok(desc.bounds[1][1] > 1.90 && desc.bounds[1][1] < 1.96, `top y ${desc.bounds[1][1]}`);
});

test('defaultPose: one neutral entry per puppet joint', () => {
  const pose = defaultPose();
  assert.equal(pose.version, 1);
  assert.deepEqual(Object.keys(pose.joints).sort(), [...PUPPET_JOINT_IDS].sort());
  assert.ok(Object.values(pose.joints).every((j) => j.angle === 0 && j.depth === 0));
});

test('colours: dark violet tank, white cap, dark hair, dark glasses', () => {
  assert.equal(MIKA_COLORS.tank, '#452a63');
  assert.equal(MIKA_COLORS.cap, '#e9e9e9');
  assert.equal(MIKA_COLORS.hair, '#241a12');
  assert.equal(MIKA_COLORS.glasses, '#191919');
});

test('PNG encoder: valid signature and IHDR', () => {
  const rgba = new Uint8Array(4 * 4 * 4).fill(0);
  const png = encodePng(4, 4, rgba);
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(png.readUInt32BE(16), 4); // width
  assert.equal(png.readUInt32BE(20), 4); // height
});

test('render: 256px PNG, head + shoulders fill the frame, tank + cap + hair + skin visible', () => {
  const result = renderMika({ size: 256 });
  assert.deepEqual([...result.png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(result.triangles > 2000, `triangles ${result.triangles}`);
  // Head + shoulders framing: the figure fills a large part of the frame.
  assert.ok(result.opaque > 256 * 256 * 0.15, `opaque ${result.opaque}`);
  assert.ok(result.opaque < 256 * 256 * 0.9, 'not a full-frame blob');
  assert.ok(result.png.length > 2000, `png bytes ${result.png.length}`);
  // Decode the PNG and check the colour families are actually on screen.
  const small = renderMika({ size: 64 });
  let idat = Buffer.alloc(0);
  let off = 8;
  while (off < small.png.length) {
    const len = small.png.readUInt32BE(off);
    const type = small.png.toString('ascii', off + 4, off + 8);
    if (type === 'IDAT') idat = Buffer.concat([idat, small.png.subarray(off + 8, off + 8 + len)]);
    off += 12 + len;
  }
  const raw = inflateSync(idat);
  let purple = 0, white = 0, dark = 0, skin = 0;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const idx = y * (1 + 64 * 4) + 1 + x * 4;
      const [r, g, b, a] = [raw[idx], raw[idx + 1], raw[idx + 2], raw[idx + 3]];
      if (a === 0) continue;
      if (r > 25 && r < 120 && g > 15 && g < 90 && b > 55 && b < 170) purple++;
      if (r > 165 && g > 165 && b > 165) white++;
      if (r < 75 && g < 65 && b < 65) dark++;
      if (r > 170 && g > 125 && g < 225 && b > 95 && b < 205) skin++;
    }
  }
  assert.ok(purple > 30, `purple (tank) pixels ${purple}`);
  assert.ok(white > 10, `white (cap) pixels ${white}`);
  assert.ok(dark > 10, `dark (hair + glasses) pixels ${dark}`);
  assert.ok(skin > 10, `skin pixels ${skin}`);
});
