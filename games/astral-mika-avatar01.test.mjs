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
  MIKA_COLORS, HEAD_OPACITY, partOpacity,
} from './astral-mika-avatar01.mjs';
import { renderMika, encodePng, mikaTriangles } from '../experiments/astral-avatar-mika01/render-mika-png.mjs';

const centerOf = (pts) => [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);
const approx = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const approxVec = (a, b, tol = 1e-6) => a.length === b.length && a.every((v, i) => approx(v, b[i], tol));
// Decode a PNG this renderer wrote (filter 0 rows) into a pixel reader.
const decodePng = (png, size) => {
  let idat = Buffer.alloc(0);
  let off = 8;
  while (off < png.length) {
    const len = png.readUInt32BE(off);
    const type = png.toString('ascii', off + 4, off + 8);
    if (type === 'IDAT') idat = Buffer.concat([idat, png.subarray(off + 8, off + 8 + len)]);
    off += 12 + len;
  }
  const raw = inflateSync(idat);
  const px = (x, y) => {
    const idx = y * (1 + size * 4) + 1 + x * 4;
    return [raw[idx], raw[idx + 1], raw[idx + 2], raw[idx + 3]];
  };
  return { raw, px };
};

test('Mika avatar: 41 parts, all signature features present', () => {
  const parts = mikaAvatarParts();
  assert.equal(parts.length, 41);
  for (const name of [
    'Mikan vartalo', 'Mikan paidan helma', 'Mikan lantio', 'Mikan hartiat',
    'Mikan olkain vasen', 'Mikan olkain oikea', 'Mikan kaula',
    'Mikan pää', 'Mikan nenä', 'Mikan korva vasen', 'Mikan korva oikea',
    'Mikan hiukset päälaella', 'Mikan hiukset sivut vasen', 'Mikan hiukset sivut oikea', 'Mikan hiukset takana',
    'Mikan viikset vasen', 'Mikan viikset oikea',
    'Mikan poskiparta vasen', 'Mikan poskiparta oikea', 'Mikan leukaparta',
    'Mikan lippiksen kupu', 'Mikan lippiksen lippa', 'Mikan lippiksen nappi', 'Mikan lippiksen nauha',
    'Mikan aurinkolasit vasen', 'Mikan aurinkolasit oikea',
    'Mikan aurinkolasien silta', 'Mikan aurinkolasien sankka vasen', 'Mikan aurinkolasien sankka oikea',
    'Oikea olkavarsi', 'Oikea kyynärvarsi', 'Oikea kämmen',
    'Vasen olkavarsi', 'Vasen kyynärvarsi', 'Vasen kämmen',
    'Oikea reisi', 'Oikea sääri', 'Oikea kenkä',
    'Vasen reisi', 'Vasen sääri', 'Vasen kenkä',
  ]) assert.ok(parts.some((p) => p.name === name), `missing ${name}`);
  // No dreadlocks: the v1 curl-balls are gone.
  assert.equal(parts.filter((p) => p.name.startsWith('Mikan kihara ')).length, 0, 'no curl-balls');
  // All points finite, all colours hex, all sourceIds unique.
  assert.deepEqual(validate(parts), []);
  const desc = describe(parts);
  assert.equal(desc.parts, 41);
  assert.equal(desc.points, 928); // 22 ovals x 36 + 52 line points + 84 face points (shoulders + 2 lenses + chin cone)
  // All 11 puppet joints covered.
  assert.equal(desc.puppetJointsCovered, 11);
  assert.equal(desc.joints.length, 11); // no props in this figure
});

test('Short hair: dark, close to the head, no dreadlocks', () => {
  const parts = mikaAvatarParts();
  const hair = parts.filter((p) => p.name.startsWith('Mikan hiukset'));
  // Exactly 4 hair parts: crown/back mass, left + right side hair, back hair.
  assert.equal(hair.length, 4, `hair parts ${hair.map((p) => p.name)}`);
  for (const h of hair) {
    assert.equal(h.color, MIKA_COLORS.hair, `${h.name} colour`);
    assert.equal(h.joint, 'head');
    assert.equal(h.points.length, 36, `${h.name} oval points`);
  }
  // No shoulder-length hair: nothing below y 1.48 (v1 curls reached 1.43).
  const ys = hair.flatMap((p) => p.points.map((q) => q[1]));
  assert.ok(Math.min(...ys) > 1.48, `lowest hair y ${Math.min(...ys)}`);
  // No hair on the forehead/temples: nothing high on the front of the
  // head (receded hairline — bare skin in front, like the selfie).
  const frontHigh = hair.flatMap((p) => p.points).filter((q) => q[1] > 1.70 && q[2] > 0.08);
  assert.equal(frontHigh.length, 0, `hair on the forehead ${frontHigh.length} points`);
  // Side hair exists, close to the head above the ears.
  for (const side of ['vasen', 'oikea']) {
    const s = parts.find((p) => p.name === `Mikan hiukset sivut ${side}`);
    assert.ok(Math.abs(centerOf(s.points)[0]) > 0.12, `${side} side hair x ${centerOf(s.points)[0]}`);
    assert.ok(centerOf(s.points)[1] > 1.60 && centerOf(s.points)[1] < 1.72, `${side} side hair y ${centerOf(s.points)[1]}`);
  }
  // Back hair exists behind the head.
  const back = parts.find((p) => p.name === 'Mikan hiukset takana');
  assert.ok(centerOf(back.points)[2] < -0.05, 'back hair behind head');
});

test('Full beard: mustache + cheek beard + grey chin beard, smile stays visible', () => {
  const parts = mikaAvatarParts();
  const byName = (n) => parts.find((p) => p.name === n);
  // Mustache: two brown ovals under the nose, above the smile.
  for (const side of ['vasen', 'oikea']) {
    const m = byName(`Mikan viikset ${side}`);
    assert.equal(m.color, MIKA_COLORS.beard, `${side} mustache colour`);
    assert.equal(m.joint, 'head');
    const c = centerOf(m.points);
    assert.ok(Math.abs(c[0]) > 0.02 && Math.abs(c[0]) < 0.05, `${side} mustache x ${c[0]}`);
    assert.ok(c[1] > 1.61 && c[1] < 1.64, `${side} mustache y ${c[1]}`);
  }
  // Cheek beard: two brown ovals along the jaw, ears to chin.
  for (const side of ['vasen', 'oikea']) {
    const ch = byName(`Mikan poskiparta ${side}`);
    assert.equal(ch.color, MIKA_COLORS.beard, `${side} cheek beard colour`);
    assert.ok(Math.abs(centerOf(ch.points)[0]) > 0.10, `${side} cheek beard on the jaw`);
    const ys = ch.points.map((q) => q[1]);
    assert.ok(Math.min(...ys) < 1.56 && Math.max(...ys) > 1.64, `${side} cheek beard spans jaw`);
  }
  // Chin beard: a pointed cone below the mouth (magician v2 lesson — a
  // cone, not a flat ellipsoid on the mouth, so it never reads as teeth),
  // grey like Mika's real chin beard.
  const chin = byName('Mikan leukaparta');
  assert.equal(chin.color, MIKA_COLORS.beardGrey, 'chin beard is grey');
  assert.equal(chin.skin?.layout, 'faces', 'chin beard is a solid cone');
  const chinYs = chin.points.map((q) => q[1]);
  assert.ok(Math.max(...chinYs) < 1.60, `chin beard top ${Math.max(...chinYs)} below the smile`);
  assert.ok(Math.min(...chinYs) < 1.54, `chin beard reaches the chin ${Math.min(...chinYs)}`);
  // The smile stays visible: mustache bottom is above the smile top
  // (~1.613) and the chin cone top is below the smile bottom (~1.596).
  const mustacheMinY = Math.min(...['vasen', 'oikea'].flatMap((s) => byName(`Mikan viikset ${s}`).points.map((q) => q[1])));
  assert.ok(mustacheMinY > 1.613, `mustache bottom ${mustacheMinY} above smile top`);
  assert.ok(Math.max(...chinYs) < 1.596, `chin top ${Math.max(...chinYs)} below smile bottom`);
  // Beard colours are recorded.
  assert.equal(MIKA_COLORS.beard, '#6f5f52');
  assert.equal(MIKA_COLORS.beardGrey, '#8a8078');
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

test('Translucent head: only the head has alpha < 1 (board face.a contract)', () => {
  const parts = mikaAvatarParts();
  assert.equal(HEAD_OPACITY, 0.5);
  const head = parts.find((p) => p.name === 'Mikan pää');
  assert.equal(partOpacity(head), 0.5, 'head opacity');
  const desc = describe(parts);
  assert.deepEqual(desc.translucentParts, [{ name: 'Mikan pää', opacity: 0.5 }]);
  for (const p of parts) {
    if (p.name !== 'Mikan pää') assert.equal(partOpacity(p), 1, `${p.name} is opaque`);
  }
  assert.deepEqual(validate(parts), []);
  // Triangles carry the board's alpha contract: the head ellipsoid is
  // 12 longitudes x 8 latitudes x 2 = 192 triangles at a = 0.5, and
  // every other triangle is opaque (a = 1).
  const tris = mikaTriangles(parts);
  const headTris = tris.filter((t) => t.a === 0.5);
  assert.equal(headTris.length, 192, `head triangles ${headTris.length}`);
  assert.ok(tris.every((t) => Number.isFinite(t.a) && t.a >= 0 && t.a <= 1), 'all triangles have a valid alpha');
  assert.ok(tris.every((t) => t.a === 0.5 || t.a === 1), 'only head triangles are translucent');
});

test('PNG encoder: valid signature and IHDR', () => {
  const rgba = new Uint8Array(4 * 4 * 4).fill(0);
  const png = encodePng(4, 4, rgba);
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(png.readUInt32BE(16), 4); // width
  assert.equal(png.readUInt32BE(20), 4); // height
  // Alpha round-trips: a half-transparent pixel keeps its alpha, and an
  // opaque pixel keeps its colour (the encoder is RGBA, colour type 6).
  const rgba2 = new Uint8Array(4 * 4 * 4).fill(0);
  rgba2[3] = 128;
  rgba2[4] = 10; rgba2[5] = 20; rgba2[6] = 30; rgba2[7] = 200;
  const png2 = encodePng(4, 4, rgba2);
  const { px } = decodePng(png2, 4);
  assert.deepEqual(px(0, 0), [0, 0, 0, 128]);
  assert.deepEqual(px(1, 0), [10, 20, 30, 200]);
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

test('render: translucent head — see-through pixels exist, opaque parts stay solid', () => {
  // At 256px the head is ~40x47px; most of the face sits over the opaque
  // hair mass behind it, so the composite there is opaque (but darker —
  // the hair shows through the translucent skin). Genuinely
  // half-transparent pixels are the face areas over the head interior
  // and the background (measured: 69 translucent, 14 translucent skin).
  const small = renderMika({ size: 256 });
  assert.ok(small.translucent > 20, `translucent pixels ${small.translucent}`);
  assert.ok(small.opaque > 256 * 256 * 0.10, `opaque pixels ${small.opaque}`);
  const { px } = decodePng(small.png, 256);
  const isSkin = ([r, g, b]) => r > 170 && g > 125 && g < 225 && b > 95 && b < 205;
  const isDark = ([r, g, b]) => r < 75 && g < 65 && b < 65;
  let skinTranslucent = 0, skinOpaque = 0, darkOpaque = 0;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const [r, g, b, a] = px(x, y);
      if (a === 0) continue;
      if (isSkin([r, g, b]) && a > 0 && a < 255) skinTranslucent++;
      if (isSkin([r, g, b]) && a === 255) skinOpaque++;
      if (isDark([r, g, b]) && a === 255) darkOpaque++;
    }
  }
  assert.ok(skinTranslucent > 5, `translucent skin pixels ${skinTranslucent} (see-through head)`);
  assert.ok(skinOpaque > 100, `opaque skin pixels ${skinOpaque} (nose, ears, arms)`);
  assert.ok(darkOpaque > 100, `opaque dark pixels ${darkOpaque} (sunglasses, beard, hair)`);
});
