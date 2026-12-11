// Tests for the Astral-built Kit magician (games/astral-kit-magician01.mjs).
//
// Run: node --test games/astral-kit-magician01.test.mjs
// These tests are pure node — they verify the parts, the D08a reproduction
// and the static render, without the browser or the live board.

import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import {
  d08aMagicianParts, d08aHatParts, kitWizardHatParts, attachHat,
  kitMagicianParts, describe, validate, defaultPose, PUPPET_JOINT_IDS,
  PALETTES,
} from './astral-kit-magician01.mjs';
import { renderMagician, encodePng } from '../experiments/astral-avatar-kit01/render-magician-png.mjs';

const centerOf = (pts) => [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);
const approx = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const approxVec = (a, b, tol = 1e-6) => a.length === b.length && a.every((v, i) => approx(v, b[i], tol));

test('D08a magician: 15 parts, exact names, centers, radii, colours', () => {
  const parts = d08aMagicianParts();
  assert.equal(parts.length, 15);
  const expected = [
    ['Taikurin vartalo', [0, 0.83, 0], [0.30, 0.48, 0.21], '#633ca0'], // D08a robe
    ['Taikurin pää', [0, 1.49, 0], [0.19, 0.22, 0.17], '#f7d6bc'],
    ['Taikurin nenä', [0, 1.47, 0.17], [0.045, 0.06, 0.045], '#f7d6bc'],
    ['Taikurin kaulus', [0, 1.27, 0], [0.27, 0.07, 0.20], '#271938'],
    ['Oikea olkavarsi', null, null, '#633ca0'],
    ['Oikea kyynärvarsi', null, null, '#633ca0'],
    ['Oikea kämmen', [0.66, 0.91, 0.10], [0.09, 0.10, 0.08], '#ffe5cb'],
    ['Vasen olkavarsi', null, null, '#633ca0'],
    ['Vasen kyynärvarsi', null, null, '#633ca0'],
    ['Vasen kämmen', [-0.65, 0.91, 0.10], [0.09, 0.10, 0.08], '#ffe5cb'],
    ['Oikea jalka', null, null, '#3e343b'],
    ['Vasen jalka', null, null, '#3e343b'],
    ['Oikea kenkä', [0.18, 0.06, 0.10], [0.12, 0.065, 0.20], '#3e343b'],
    ['Vasen kenkä', [-0.18, 0.06, 0.10], [0.12, 0.065, 0.20], '#3e343b'],
    ['Taikurin sauva', null, null, '#f7cf77'], // D08a staff gold
  ];
  for (const [name, center, radii, color] of expected) {
    const part = parts.find((p) => p.name === name);
    assert.ok(part, `missing part ${name}`);
    assert.equal(part.color, color, `${name} colour`);
    assert.equal(part.libraryModel, 'astral-kit-magician01');
    if (center) {
      assert.ok(approxVec(centerOf(part.points), center, 1e-6), `${name} centre`);
      const rs = [0, 3, 15].map((i) => Math.hypot(...part.points[i].map((v, k) => v - center[k])));
      assert.ok(approxVec(rs, [radii[0], radii[1], radii[2]], 1e-6), `${name} radii`);
    }
  }
  // Every oval is the 36-point D08a layout (AstralSkin faces limit: <=512).
  for (const part of parts) {
    if (part.shape === 'sphere') assert.equal(part.points.length, 36, `${part.name} oval points`);
    assert.ok(part.points.length <= 512, `${part.name} under the skin limit`);
  }
});

test('D08a hat: 9 parts in the local frame (y 0.06–0.32)', () => {
  const hat = d08aHatParts();
  assert.equal(hat.length, 9);
  const ys = hat.flatMap((p) => p.points.map((q) => q[1]));
  assert.ok(Math.min(...ys) >= 0.05 && Math.max(...ys) <= 0.33);
  assert.equal(hat.filter((p) => p.name.startsWith('Hatun kylki')).length, 4);
});

test('attachHat: the hat centre lands on the head socket + [0,.35,0]', () => {
  const magician = d08aMagicianParts();
  const attached = attachHat(magician, d08aHatParts());
  const ys = attached.flatMap((p) => p.points.map((q) => q[1]));
  // Head top is 1.49 + 0.22 = 1.71; the brim (local y 0.06) lands there.
  assert.ok(approx(Math.min(...ys), 1.71, 0.02), `brim y ${Math.min(...ys)}`);
  assert.ok(approx(Math.max(...ys), 1.97, 0.02), `top y ${Math.max(...ys)}`);
});

test('Kit magician v2: 50 parts, beard cone + glasses + wizard hat + table + star', () => {
  const parts = kitMagicianParts();
  assert.equal(parts.length, 50);
  for (const name of [
    'Taikurin vartalo', 'Taikurin kaapu', 'Taikurin vyö', 'Taikurin hartiat',
    'Taikurin kauluksen reuna', 'Taikurin kaula', 'Taikurin pää', 'Taikurin nenä',
    'Taikurin korva vasen', 'Taikurin korva oikea',
    'Taikurin hiukset vasen', 'Taikurin hiukset oikea', 'Taikurin hiukset taka',
    'Taikurin parta', 'Taikurin viikset',
    'Taikurin lasit vasen', 'Taikurin lasit oikea', 'Taikurin lasien silta',
    'Taikurin lasien sankka vasen', 'Taikurin lasien sankka oikea',
    'Taikurin kultahatun lieri', 'Taikurin kultahatun kartio', 'Taikurin kultahatun nauha',
    'Oikea olkavarsi', 'Oikea kyynärvarsi', 'Oikea kämmen',
    'Vasen olkavarsi', 'Vasen kyynärvarsi', 'Vasen kämmen',
    'Taikurin sauva', 'Taikurin sauvan pallo',
    'Oikea reisi', 'Oikea sääri', 'Oikea kenkä',
    'Vasen reisi', 'Vasen sääri', 'Vasen kenkä',
    'Taikurin pöytä', 'Taikurin malja',
    'Taikurin sauva pöydällä', 'Taikurin miekka', 'Taikurin kiekko',
    'Taikurin tähti',
  ]) assert.ok(parts.some((p) => p.name === name), `missing ${name}`);
  // No v1 pagoda-hat parts remain (stacked rings / solid crown).
  assert.equal(parts.filter((p) => p.name.includes('kultahatun kehä')).length, 0);
  assert.equal(parts.filter((p) => p.name.includes('kultahatun kruunu')).length, 0);
  assert.equal(parts.filter((p) => p.name.startsWith('Hatun ')).length, 0);
  // Wizard hat: exactly 3 parts — flat brim disc, tall cone, band.
  const hat = parts.filter((p) => p.name.startsWith('Taikurin kultahatun'));
  assert.equal(hat.length, 3);
  const brim = parts.find((p) => p.name === 'Taikurin kultahatun lieri');
  assert.ok(brim.skin.faces.length > 10, 'brim is a flat disc fan');
  const cone = parts.find((p) => p.name === 'Taikurin kultahatun kartio');
  assert.equal(cone.skin.faces.length, 36); // 12 side quads + 12 cap fans
  // Beard is a cone hanging below the mouth (mouth y ≈ 1.54), not a jaw plate.
  const beard = parts.find((p) => p.name === 'Taikurin parta');
  const beardYs = beard.points.map((q) => q[1]);
  assert.ok(Math.max(...beardYs) < 1.545, `beard top y ${Math.max(...beardYs)}`);
  assert.ok(Math.min(...beardYs) < 1.40, `beard point y ${Math.min(...beardYs)}`);
  // All points finite, all colours hex, all sourceIds unique.
  assert.deepEqual(validate(parts), []);
  const desc = describe(parts);
  assert.equal(desc.parts, 50);
  assert.equal(desc.points, 871);
  // All 11 puppet joints covered now (pelvis = robe skirt).
  assert.equal(desc.puppetJointsCovered, 11);
  assert.ok(desc.joints.includes('pelvis'));
  assert.equal(desc.joints.length, 12); // 11 joints + 'prop'
  // The table and the star sit in front of the magician (z > 0.3).
  const table = parts.find((p) => p.name === 'Taikurin pöytä');
  assert.ok(centerOf(table.points)[2] > 0.3);
  const star = parts.find((p) => p.name === 'Taikurin tähti');
  assert.ok(approxVec(centerOf(star.points), [0.05, 1.05, 0.48], 0.01));
  assert.equal(star.skin.faces.length, 10); // 5-point star fan
  // The disc lies flat on the table (all points at y 0.565).
  const disc = parts.find((p) => p.name === 'Taikurin kiekko');
  assert.ok(disc.points.every((q) => approx(q[1], 0.565, 1e-9)));
});

test('Kit magician v2: human proportions', () => {
  const parts = kitMagicianParts();
  const byName = (n) => parts.find((p) => p.name === n);
  const head = byName('Taikurin pää');
  const headH = Math.max(...head.points.map((q) => q[1])) - Math.min(...head.points.map((q) => q[1]));
  const totalH = 2.10; // figure bounds y [0, 2.10]
  assert.ok(headH / totalH > 0.12 && headH / totalH < 0.18, `head/total ${headH / totalH}`);
  // Neck exists between the head bottom and the shoulders.
  const neck = byName('Taikurin kaula');
  const headBottom = Math.min(...head.points.map((q) => q[1]));
  assert.ok(centerOf(neck.points)[1] < headBottom + 0.02, 'neck touches head');
  assert.ok(centerOf(neck.points)[1] > 1.40, 'neck above shoulders');
  // Shoulders are not wider than the torso; the waist (belt) is narrower
  // than the chest.
  const shoulders = byName('Taikurin hartiat');
  const torso = byName('Taikurin vartalo');
  const shoulderW = Math.max(...shoulders.points.map((q) => Math.abs(q[0])));
  const torsoW = Math.max(...torso.points.map((q) => Math.abs(q[0])));
  assert.ok(shoulderW <= torsoW + 0.03, `shoulders ${shoulderW} vs torso ${torsoW}`);
  const belt = byName('Taikurin vyö');
  const beltR = Math.max(...belt.points.map((q) => Math.hypot(q[0], q[2])));
  assert.ok(beltR < torsoW, `belt ${beltR} < chest ${torsoW}`);
  // Arms bend at the elbow (elbow off the shoulder->wrist line) and are
  // thick tubes, not sticks.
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
  // Shoes peek under the robe hem (hem y 0.12).
  const shoe = byName('Oikea kenkä');
  assert.ok(Math.max(...shoe.points.map((q) => q[1])) < 0.12, 'shoe under hem');
  // Glasses are small rings around the eyes (v1 rings were radius 0.05).
  const glasses = byName('Taikurin lasit oikea');
  const gR = Math.max(...glasses.points.map((q) => Math.hypot(q[0] - 0.056, q[1] - 1.645)));
  assert.ok(gR < 0.04, `glasses radius ${gR}`);
  // Staff passes through the right palm.
  const staff = byName('Taikurin sauva');
  const palm = byName('Oikea kämmen');
  const pc = centerOf(palm.points);
  const t = (1.00 - staff.points[0][1]) / (staff.points[1][1] - staff.points[0][1]);
  const staffAtPalm = staff.points[0].map((v, i) => v + t * (staff.points[1][i] - v));
  assert.ok(Math.hypot(staffAtPalm[0] - pc[0], staffAtPalm[2] - pc[2]) < 0.06,
    `staff through palm, offset ${Math.hypot(staffAtPalm[0] - pc[0], staffAtPalm[2] - pc[2])}`);
});

test('kitWizardHatParts: brim + cone + band, absolute coordinates', () => {
  const hat = kitWizardHatParts();
  assert.equal(hat.length, 3);
  assert.ok(hat.every((p) => p.joint === 'head'));
  const ys = hat.flatMap((p) => p.points.map((q) => q[1]));
  // Brim sits on the head top (1.775); cone tip at 2.10.
  assert.ok(approx(Math.min(...ys), 1.775, 0.01), `brim y ${Math.min(...ys)}`);
  assert.ok(approx(Math.max(...ys), 2.10, 0.01), `tip y ${Math.max(...ys)}`);
});

test('defaultPose: one neutral entry per puppet joint', () => {
  const pose = defaultPose();
  assert.equal(pose.version, 1);
  assert.deepEqual(Object.keys(pose.joints).sort(), [...PUPPET_JOINT_IDS].sort());
  assert.ok(Object.values(pose.joints).every((j) => j.angle === 0 && j.depth === 0));
});

test('palettes: royal is Kit purple + gold', () => {
  assert.equal(PALETTES.royal.robe, '#59378b');
  assert.equal(PALETTES.royal.trim, '#e4bc67');
});

test('PNG encoder: valid signature and IHDR', () => {
  const rgba = new Uint8Array(4 * 4 * 4).fill(0);
  const png = encodePng(4, 4, rgba);
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(png.readUInt32BE(16), 4); // width
  assert.equal(png.readUInt32BE(20), 4); // height
});

test('render: 256px PNG, magician fills the frame, robe + gold + star visible', () => {
  const result = renderMagician({ size: 256 });
  assert.deepEqual([...result.png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(result.triangles > 2000, `triangles ${result.triangles}`);
  // v2 is slimmer than the v1 egg (opaque 14.1% at 256px vs 15%+), so the
  // lower bound is 0.12 — the figure must still fill a real part of the frame.
  assert.ok(result.opaque > 256 * 256 * 0.12, `opaque ${result.opaque}`);
  assert.ok(result.opaque < 256 * 256 * 0.9, 'not a full-frame blob');
  // Decode the IDAT payload by re-running the rasterizer indirectly: check
  // the PNG is non-trivial (compressed size reflects real content).
  assert.ok(result.png.length > 2000, `png bytes ${result.png.length}`);
  // Colour families in the rasterizer buffer are checked via a second small
  // render through the exported function with a probe: re-render at 64px and
  // inspect pixels by decoding the PNG with node:zlib.
  const small = renderMagician({ size: 64 });
  let idat = Buffer.alloc(0);
  let off = 8;
  while (off < small.png.length) {
    const len = small.png.readUInt32BE(off);
    const type = small.png.toString('ascii', off + 4, off + 8);
    if (type === 'IDAT') idat = Buffer.concat([idat, small.png.subarray(off + 8, off + 8 + len)]);
    off += 12 + len;
  }
  const raw = inflateSync(idat);
  let purple = 0, gold = 0, brightStar = 0, skin = 0;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const idx = y * (1 + 64 * 4) + 1 + x * 4;
      const [r, g, b, a] = [raw[idx], raw[idx + 1], raw[idx + 2], raw[idx + 3]];
      if (a === 0) continue;
      if (r > 40 && r < 160 && g > 25 && g < 110 && b > 90 && b < 200) purple++;
      if (r > 130 && g > 80 && g < 190 && b < 130) gold++;
      if (r > 120 && g < 110 && b > 160) brightStar++;
      if (r > 180 && g > 140 && g < 220 && b > 120 && b < 210) skin++;
    }
  }
  assert.ok(purple > 50, `purple pixels ${purple}`);
  assert.ok(gold > 10, `gold pixels ${gold}`);
  assert.ok(brightStar > 0, `star pixels ${brightStar}`);
  assert.ok(skin > 10, `skin pixels ${skin}`);
});
