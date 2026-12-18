/* Astral D16V/D16ZB — humanoid magician test (2026-12-17).
   Loads the browser IIFEs in a vm sandbox (no DOM) and checks the remodel:
   neck (visible band between collar and chin), smaller head + chin, shaped
   torso, volumetric arms/legs, the purple cloak with gold suns and chain
   after Kit's magician avatar, and that the D16ZB costume/face details
   still sit on the new head/body surfaces and the D16V gestures still
   move the arms rigidly around the shoulder. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
function loadAll() {
  const el = () => ({
    style: {}, classList: { add() {} }, dataset: {},
    setAttribute() {}, append() {}, appendChild() {}, addEventListener() {},
    querySelector() { return null; },
  });
  const sandbox = {
    console,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    CustomEvent: class { constructor(type, opts = {}) { this.type = type; this.detail = opts.detail; } },
    document: {
      documentElement: { lang: 'fi' },
      readyState: 'complete',
      getElementById: () => null,
      createElement: el,
      addEventListener() {},
      dispatchEvent() {},
      querySelector: () => null,
      head: { append() {} },
      body: {},
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of ['attachment-d08a.js', 'd16zb-magician-model.js', 'd16v-magician.js', 'd16w-finger-joints.js']) {
    vm.runInContext(readFileSync(path.join(dir, file), 'utf8'), sandbox, { filename: file });
  }
  // rider01f3.js mounts the wizard onto the dragon; its part-count tripwire
  // (base + D16ZB extras + fingers) broke the full build once, so guard it here.
  vm.runInContext(readFileSync(path.join(dir, '..', '..', '..', 'rider01f3.js'), 'utf8'), sandbox, { filename: 'rider01f3.js' });
  // human-joints01d6.js bends the knee: the leg skeleton line gets a knee
  // point, the calf follows the ankle around it.
  vm.runInContext(readFileSync(path.join(dir, '..', '..', '..', 'human-joints01d6.js'), 'utf8'), sandbox, { filename: 'human-joints01d6.js' });
  return sandbox;
}
const { AstralAttachmentD08a, AstralMagicianModelD16ZB, AstralMagicianD16V, AstralMagicianHandsD16W, AstralRider01f3, AstralHumanJoints01d6 } = loadAll();
const clone = (parts) => JSON.parse(JSON.stringify(parts));
const centre = (p) => p.points.reduce((s, v) => s.map((n, i) => n + v[i] / p.points.length), [0, 0, 0]);
const byName = (parts, name) => parts.find((p) => p.name === name);
const finite = (parts) => parts.every((p) => p.points.every((v) => v.every(Number.isFinite)));

test('base model: humanoid parts, skeleton lines stay for the joints', () => {
  const base = AstralAttachmentD08a.magician();
  for (const name of ['Taikurin kaula', 'Taikurin leuka', 'Taikurin rinta', 'Taikurin hartiat',
    'Taikurin vyötärö', 'Taikurin lantio', 'Oikea olkavarsi', 'Oikea kyynärpää',
    'Oikea kyynärvarsi', 'Vasen kyynärpää', 'Oikea reisi', 'Oikea sääri', 'Vasen reisi', 'Vasen sääri',
    'Taikurin viitta selkä', 'Taikurin viitta hartia oikea', 'Taikurin viitta hartia vasen',
    'Taikurin viitta helma', 'Taikurin viitta aurinko oikea', 'Taikurin viitta aurinko vasen',
    'Taikurin viitta auringonsäteet oikea', 'Taikurin viitta auringonsäteet vasen',
    'Taikurin viitta ketju', 'Taikurin viitta solki oikea', 'Taikurin viitta solki vasen',
    'Taikurin viitta soljen kehys', 'Taikurin viitta solki keskellä']) {
    assert.ok(byName(base, name), `missing ${name}`);
  }
  for (const name of ['Oikea jalka', 'Vasen jalka']) {
    const p = byName(base, name);
    assert.ok(p, `${name} skeleton line stays for the joint system`);
    assert.equal(p.points.length, 2, 'leg skeleton is hip->ankle');
    assert.equal(p.shape, 'line', 'skeleton stays a line, the volumes carry the look');
  }
  assert.equal(byName(base, 'Oikea olkavarsi').shape, 'sphere', 'upper arm is volumetric now');
  assert.equal(byName(base, 'Oikea kyynärvarsi').shape, 'sphere', 'forearm is volumetric now');
  assert.ok(finite(base));
});

test('proportions: head ~21% of height, neck bridges head and collar', () => {
  const base = AstralAttachmentD08a.magician();
  const ys = base.flatMap((p) => p.points.map((v) => v[1]));
  const total = Math.max(...ys) - Math.min(...ys);
  assert.ok(Math.abs(total - 1.7) < 0.02, `total height ${total}`);
  const head = byName(base, 'Taikurin pää');
  const headH = Math.max(...head.points.map((v) => v[1])) - Math.min(...head.points.map((v) => v[1]));
  assert.ok(headH / total < 0.24, `head ratio ${headH / total}`);
  assert.ok(headH / total > 0.19, `head ratio ${headH / total}`);
  const neck = byName(base, 'Taikurin kaula'), collar = byName(base, 'Taikurin kaulus');
  const neckTop = Math.max(...neck.points.map((v) => v[1])), neckBottom = Math.min(...neck.points.map((v) => v[1]));
  const headBottom = Math.min(...head.points.map((v) => v[1])), collarTop = Math.max(...collar.points.map((v) => v[1]));
  assert.ok(neckTop > headBottom && neckBottom < collarTop, 'neck overlaps head and collar');
  // Neck visible: the collar used to be a wide disc up to y 1.34 that
  // swallowed the neck (browser check 17.12.). Now the collar top sits
  // below the chin, so a skin band shows between them, and the neck
  // spans that gap.
  const chinBottom = Math.min(...byName(base, 'Taikurin leuka').points.map((v) => v[1]));
  assert.ok(collarTop < chinBottom, `neck gap ${collarTop}..${chinBottom}`);
  assert.ok(chinBottom - collarTop > 0.02, 'neck band at least 2 cm');
  assert.ok(neckBottom <= collarTop && neckTop >= chinBottom, 'neck covers the gap');
  const chin = byName(base, 'Taikurin leuka'), hc = centre(head), cc = centre(chin);
  assert.ok(cc[1] < hc[1] && cc[2] > 0, 'chin below head centre, in front');
  const shoulders = byName(base, 'Taikurin hartiat'), waist = byName(base, 'Taikurin vyötärö');
  const half = (p) => Math.max(...p.points.map((v) => Math.abs(v[0])));
  assert.ok(half(shoulders) > half(waist), 'shoulders wider than waist');
  const thigh = byName(base, 'Oikea reisi'), calf = byName(base, 'Oikea sääri');
  assert.ok(Math.min(...thigh.points.map((v) => v[1])) < 0.22 && Math.max(...calf.points.map((v) => v[1])) > 0.18, 'thigh and calf meet at the knee');
});

test('D16ZB contract: head/body still 36-point ovals, details scale onto them', () => {
  const base = AstralAttachmentD08a.magician();
  assert.equal(byName(base, 'Taikurin pää').points.length, 36);
  assert.equal(byName(base, 'Taikurin vartalo').points.length, 36);
  const full = AstralMagicianModelD16ZB.makeParts(base);
  assert.ok(full.length > base.length, 'details added');
  assert.equal(full.filter((p) => p.name?.includes('housunlahje')).length, 0, 'trouser tubes removed, base legs carry pants');
  assert.ok(byName(full, 'Taikurin kasvo silmä vasen · D16ZB'), 'left eye present');
  assert.ok(byName(full, 'Taikurin puku rusetti vasen · D16ZB'), 'bow tie present');
  assert.ok(finite(full));
  const head = byName(full, 'Taikurin pää'), hc = centre(head);
  const headFront = hc[2] + Math.hypot(...head.points[15].map((v, i) => v - hc[i]));
  const eye = byName(full, 'Taikurin kasvo silmä vasen · D16ZB'), ec = centre(eye);
  assert.ok(Math.abs(ec[2] - headFront) < 0.03, `eye sits on face, z ${ec[2]} vs front ${headFront}`);
  const tris = AstralMagicianModelD16ZB.polygons(full);
  assert.ok(tris.length > 100, `${tris.length} costume triangles`);
  assert.ok(tris.every((t) => t.v.every((v) => v.every(Number.isFinite))));
});

test('D16V pose: wave swings the volumetric arm rigidly, bow turns head + chin', () => {
  const base = AstralMagicianModelD16ZB.makeParts(AstralAttachmentD08a.magician());
  const waved = clone(base);
  assert.equal(AstralMagicianD16V.pose(waved, { clip: 'wave' }, 1.0), true);
  const palmBefore = centre(byName(base, 'Oikea kämmen')), palmAfter = centre(byName(waved, 'Oikea kämmen'));
  assert.ok(Math.hypot(...palmAfter.map((v, i) => v - palmBefore[i])) > 0.05, 'right palm moves on wave');
  const elbowBallBefore = centre(byName(base, 'Oikea kyynärpää')), elbowBallAfter = centre(byName(waved, 'Oikea kyynärpää'));
  assert.ok(Math.hypot(...elbowBallAfter.map((v, i) => v - elbowBallBefore[i])) > 0.01, 'elbow ball travels with the arm');
  // Rigid rotation: a point of the upper-arm oval keeps its distance to the
  // shoulder pivot (mirror of the elbow joint across the upper-arm centre).
  const torso = byName(base, 'Taikurin vartalo'), tc = centre(torso);
  const arm = byName(base, 'Oikea olkavarsi');
  const elbowJoint = centre(byName(base, 'Oikea kyynärpää'));
  const upperCentre = centre(arm);
  const pivot = upperCentre.map((v, i) => 2 * v - elbowJoint[i]);
  const armAfter = byName(waved, 'Oikea olkavarsi');
  for (let i = 0; i < arm.points.length; i += 7) {
    const d0 = Math.hypot(...arm.points[i].map((v, k) => v - pivot[k]));
    const d1 = Math.hypot(...armAfter.points[i].map((v, k) => v - pivot[k]));
    assert.ok(Math.abs(d0 - d1) < 1e-6, 'arm rotates rigidly around the shoulder');
  }
  const bowed = clone(base);
  assert.equal(AstralMagicianD16V.pose(bowed, { clip: 'bow' }, 0.8), true);
  const chinBefore = centre(byName(base, 'Taikurin leuka')), chinAfter = centre(byName(bowed, 'Taikurin leuka'));
  assert.ok(Math.hypot(...chinAfter.map((v, i) => v - chinBefore[i])) > 0.001, 'chin turns with the head');
  const neckBefore = centre(byName(base, 'Taikurin kaula')), neckAfter = centre(byName(bowed, 'Taikurin kaula'));
  assert.deepEqual(neckAfter, neckBefore, 'neck stays when the head bows');
});

test('playable defaults: wand rests at the waist, wave draws it into the hand', () => {
  const base = AstralMagicianModelD16ZB.makeParts(AstralAttachmentD08a.magician());
  const wand = byName(base, 'Taikurin sauva');
  assert.ok(wand?.points?.length === 2, 'wand is a 2-point line');
  const palm = centre(byName(base, 'Oikea kämmen'));
  assert.ok(wand.points.every(p => p[1] > .6 && p[1] < 1.0 && p[2] > .2), 'wand lies across the waist front');
  assert.ok(Math.hypot(...wand.points[0].map((v, i) => v - palm[i])) > .5, 'wand is not in the hand by default');
  const len0 = Math.hypot(...wand.points[1].map((v, i) => v - wand.points[0][i]));
  const waved = clone(base);
  assert.equal(AstralMagicianD16V.pose(waved, { clip: 'wave' }, 1.0), true);
  const wandAfter = byName(waved, 'Taikurin sauva'), palmAfter = centre(byName(waved, 'Oikea kämmen'));
  const len1 = Math.hypot(...wandAfter.points[1].map((v, i) => v - wandAfter.points[0][i]));
  assert.ok(Math.abs(len1 - len0) < 1e-6, 'wand keeps its length when drawn');
  assert.ok(Math.hypot(...wandAfter.points[0].map((v, i) => v - palmAfter[i])) < .05, 'wand starts in the palm on wave');
  const pointed = clone(base);
  assert.equal(AstralMagicianD16V.pose(pointed, { clip: 'point' }, 1.0), true);
  const wp = byName(pointed, 'Taikurin sauva').points;
  assert.equal(wp.length, wand.points.length, 'wand still has 2 points');
  assert.ok(wp.every((p, i) => p.every((v, j) => Math.abs(v - wand.points[i][j]) < 1e-9)), 'wand stays at the waist on point');
});

test('playable defaults: hat brim sits on the head top', () => {
  const base = AstralAttachmentD08a.magician();
  const headTop = Math.max(...byName(base, 'Taikurin pää').points.map(p => p[1]));
  const brim = AstralAttachmentD08a.hat().find(p => p.name === 'Hatun lieri');
  const brimY = brim.points.reduce((s, p) => s + p[1], 0) / brim.points.length;
  assert.ok(Math.abs(headTop - 1.69) < 1e-6, `head top ${headTop}`);
  assert.ok(Math.abs(brimY - .06) < 1e-6, `brim y ${brimY}`);
  assert.ok(Math.abs((headTop - brimY) - 1.63) < 1e-6, 'hat origin sits 1.63 above the magician origin');
});

test('D16V polygons + D16W fingers derive from the new palms', () => {
  const full = AstralMagicianModelD16ZB.makeParts(AstralAttachmentD08a.magician());
  const tris = AstralMagicianD16V.polygons(full);
  assert.ok(tris.length > 100, `${tris.length} preview triangles`);
  const fingers = AstralMagicianHandsD16W.fingers(full);
  assert.equal(fingers.length, 30, '2 hands x 5 fingers x 3 joints');
  assert.ok(fingers.every((p) => p.points.length === 2 && p.points.every((v) => v.every(Number.isFinite))));
  const fingerTris = AstralMagicianHandsD16W.polygons(fingers);
  assert.ok(fingerTris.length > 0, 'finger polygons render');
});

test('cloak: purple drape behind the torso, gold suns on the back, chain on the chest', () => {
  const base = AstralAttachmentD08a.magician();
  const cloak = base.filter((p) => p.name.includes('viitta'));
  assert.equal(cloak.length, 13, 'drape + 2 wings + hem + 2 suns + 2 ray sets + chain + 2 end gems + setting + centre gem');
  assert.equal(base.length, 40, '27 humanoid + 13 cloak');
  const drape = byName(base, 'Taikurin viitta selkä'), dc = centre(drape);
  const torso = byName(base, 'Taikurin vartalo'), tc = centre(torso);
  assert.ok(dc[2] < tc[2], 'drape sits behind the torso');
  assert.ok(Math.max(...drape.points.map((v) => v[1])) > 1.2, 'drape reaches the shoulders');
  assert.ok(Math.min(...drape.points.map((v) => v[1])) < 0.65, 'drape reaches the hips');
  const half = (p) => Math.max(...p.points.map((v) => Math.abs(v[0])));
  assert.ok(half(drape) > half(torso), 'drape flares wider than the torso');
  assert.equal(drape.color, '#2a1650', 'cloak is much darker than the robe, so the back reads as a separate layer');
  const hem = byName(base, 'Taikurin viitta helma');
  assert.equal(hem.color, '#e7bd6b', 'hem is gold');
  assert.ok(Math.abs(centre(hem)[1] - Math.min(...drape.points.map((v) => v[1]))) < 0.08, 'hem follows the drape bottom edge');
  for (const side of ['oikea', 'vasen']) {
    const sun = byName(base, `Taikurin viitta aurinko ${side}`);
    const sc = centre(sun);
    // V1.2: suns sit on the back of the drape (large discs facing
    // backwards), not flat on the shoulder wings — V1.1 read as epaulettes.
    assert.ok(sc[2] < -0.28, `sun sits on the back of the drape, z ${sc[2].toFixed(2)}`);
    assert.ok(sc[1] > 0.9 && sc[1] < 1.15, 'sun sits on the upper back');
    assert.ok(Math.max(...sun.points.map((v) => v[0])) - Math.min(...sun.points.map((v) => v[0])) > 0.14, 'sun disc is large enough to read as a sun');
    const rays = byName(base, `Taikurin viitta auringonsäteet ${side}`);
    assert.equal(rays.shape, 'line', 'sun rays are lines');
    assert.ok(rays.points.length >= 7, 'rays reach all four directions');
    assert.ok(rays.points.every((v) => v[2] < -0.3), 'rays lie on the back of the drape');
  }
  // Chain hugs the chest: every chain point stays close to the chest
  // ellipsoid surface (within 6 cm), so it does not float in the air.
  const chain = byName(base, 'Taikurin viitta ketju');
  const chest = byName(base, 'Taikurin rinta'), cc = centre(chest);
  const cr = [0.235, 0.15, 0.225];
  for (const q of chain.points) {
    const d = Math.hypot(...q.map((v, i) => (v - cc[i]) / cr[i]));
    assert.ok(d > 0.85 && d < 1.3, `chain point on the chest, normalised distance ${d.toFixed(2)}`);
  }
  const gem = byName(base, 'Taikurin viitta solki keskellä');
  assert.equal(gem.color, '#2f6fb2', 'centre gem is blue');
  assert.ok(centre(gem)[1] > 1.05, 'centre gem sits above the top button');
  assert.ok(finite(base));
});

test('back hair: the back of the head is covered, not bare skin', () => {
  const base = AstralAttachmentD08a.magician();
  const full = AstralMagicianModelD16ZB.makeParts(base);
  const back = byName(full, 'Taikurin hius taka · D16ZB');
  assert.ok(back, 'back hair part exists');
  const head = byName(base, 'Taikurin pää');
  const headC = centre(head);
  const backC = centre(back);
  // Behind the head centre, below the crown hair, above the neck.
  assert.ok(backC[2] < headC[2] - .05, `back hair behind the head centre: ${backC[2]} vs ${headC[2]}`);
  assert.ok(backC[1] < headC[1] + .05 && backC[1] > headC[1] - .1, `back hair at the lower back: ${backC[1]} vs ${headC[1]}`);
  // It pokes out well behind the head's back surface (head back z ≈ -0.145)
  // — the V1.2 oval poked out only ~0.017 m and read as a small patch.
  const backMinZ = Math.min(...back.points.map((p) => p[2]));
  assert.ok(backMinZ < -.18, `back hair reaches well behind the head surface: ${backMinZ}`);
  // And it is wide at the head surface: points behind the surface span
  // most of the head's width, so from behind the head reads as hair.
  const behind = back.points.filter((p) => p[2] < -.12);
  const behindMinX = Math.min(...behind.map((p) => p[0]));
  const behindMaxX = Math.max(...behind.map((p) => p[0]));
  const behindMaxY = Math.max(...behind.map((p) => p[1]));
  assert.ok(behindMinX < -.11 && behindMaxX > .11, `back hair is wide at the head surface: ${behindMinX}..${behindMaxX}`);
  assert.ok(behindMaxY > 1.6, `back hair is tall at the head surface: ${behindMaxY}`);
  // It reaches up to the hat brim (head top ≈ 1.69) — a shorter drape
  // left a horizontal bare skin band on the upper back under the hat.
  const backMaxY = Math.max(...back.points.map((p) => p[1]));
  assert.ok(backMaxY > 1.65, `back hair reaches the hat brim: ${backMaxY}`);
  // It turns with the head (D16V bow rotates the hair details around
  // the head centre; spin is in the XY plane, so check the points, not
  // the centre — the back hair sits mostly behind the pivot).
  const bowed = clone(full);
  assert.equal(AstralMagicianD16V.pose(bowed, { clip: 'bow' }, 0.8), true);
  const backAfter = byName(bowed, 'Taikurin hius taka · D16ZB');
  const moved = Math.max(...back.points.map((p, i) => Math.hypot(...p.map((v, j) => v - backAfter.points[i][j]))));
  assert.ok(moved > .005, `back hair moves when the head bows (max ${moved})`);
});

test('rider composition: base + costume + fingers = 105 parts, unique sourceIds', () => {
  const wizard = AstralRider01f3.wizardParts(
    AstralAttachmentD08a, AstralMagicianModelD16ZB, AstralMagicianHandsD16W, { fit: () => null }, 'wizard');
  assert.equal(wizard.length, 105, '40 base + 35 costume + 30 fingers');
  assert.equal(new Set(wizard.map((p) => p.sourceId)).size, 105);
  assert.ok(wizard.every((p) => p.points.every((q) => q.length === 3 && q.every(Number.isFinite))));
  assert.ok(wizard.some((p) => p.name === 'Taikurin pää'), 'head present for the dragon mount');
  assert.equal(wizard.filter((p) => /^(Oikea|Vasen) kenkä$/.test(p.name)).length, 2, 'two shoes for the mount plan');
});

test('board capacity: the 02cz-3d.js upgrade caps fit the wizard (fingers regression)', () => {
  // The fingers vanished in V1.1: the cloak grew the base 27 -> 40 parts,
  // so the actor reached 74 parts after D16ZB and the D16W upgrade
  // (74 + 30 fingers) hit the old 100-part cap and was rejected.
  // The caps must stay above the wizard size, or the fingers disappear
  // again with no visible error.
  const wizard = AstralRider01f3.wizardParts(
    AstralAttachmentD08a, AstralMagicianModelD16ZB, AstralMagicianHandsD16W, { fit: () => null }, 'wizard');
  const src = readFileSync(path.join(dir, '02cz-3d.js'), 'utf8');
  const d16wCap = Number(src.match(/e\.indices\.length\+30>(\d+)/)?.[1]);
  assert.ok(Number.isFinite(d16wCap) && d16wCap >= wizard.length,
    `D16W cap ${d16wCap} must fit the wizard (${wizard.length} parts)`);
  const slices = [...src.matchAll(/indices\.slice\(0,(\d+)\)/g)].map((m) => Number(m[1]));
  assert.ok(slices.length > 0 && slices.every((n) => n >= wizard.length),
    `part-list slices ${slices} must list all ${wizard.length} parts`);
  const d16zbCap = Number(src.match(/e\.indices\.length\+extras\.length>(\d+)/)?.[1]);
  const base = AstralAttachmentD08a.magician();
  const costume = AstralMagicianModelD16ZB.makeParts(base).length - base.length;
  assert.ok(Number.isFinite(d16zbCap) && d16zbCap >= base.length + costume,
    `D16ZB cap ${d16zbCap} must fit base + costume (${base.length + costume})`);
});

test('human joints: knee bend moves calf + shoe, thigh stays; animationBase restores', () => {
  const wizard = AstralRider01f3.wizardParts(
    AstralAttachmentD08a, AstralMagicianModelD16ZB, AstralMagicianHandsD16W, { fit: () => null }, 'wizard');
  const H = AstralHumanJoints01d6;
  const up = H.upgrade(wizard);
  assert.equal(up.length, 2, 'two knees inserted');
  assert.ok(H.commit(up));
  assert.ok(H.inspect(wizard).ready);
  assert.equal(byName(wizard, 'Oikea jalka').points.length, 3, 'knee point inserted');
  // Rodrigues rotation, same convention as n3Rodrigues: rotate(point, pivot, axis, radians).
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const mul = (a, k) => a.map((v) => v * k);
  const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rotate = (q, pivot, axis, rad) => {
    const v = sub(q, pivot), c = Math.cos(rad), s = Math.sin(rad);
    return add(pivot, add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c))));
  };
  const before = clone(wizard);
  const calfBefore = centre(byName(wizard, 'Oikea sääri'));
  const thighBefore = centre(byName(wizard, 'Oikea reisi'));
  const plan = H.plan(wizard, 'Oikea', 'bend', 30, rotate);
  assert.ok(plan, 'bend planned');
  assert.ok(plan.some((c) => c.p.name === 'Oikea sääri'), 'calf follows the knee');
  assert.ok(H.commit(plan));
  const calfAfter = centre(byName(wizard, 'Oikea sääri'));
  const thighAfter = centre(byName(wizard, 'Oikea reisi'));
  assert.ok(Math.hypot(...calfAfter.map((v, i) => v - calfBefore[i])) > 0.01, 'calf moved with the bend');
  assert.deepEqual(thighAfter, thighBefore, 'thigh stays on the hip-knee line');
  assert.ok(H.commit(H.plan(wizard, 'Oikea', 'bend', -30, rotate)), 'undo planned');
  for (let i = 0; i < wizard.length; i++) for (let j = 0; j < wizard[i].points.length; j++) {
    assert.ok(Math.hypot(...wizard[i].points[j].map((v, k) => v - before[i].points[j][k])) < 1e-7, 'bend undoes exactly');
  }
  const straight = H.animationBase(wizard);
  assert.equal(byName(straight, 'Oikea jalka').points.length, 2, 'leg straight again');
  const calfStraight = centre(byName(straight, 'Oikea sääri'));
  assert.ok(Math.hypot(...calfStraight.map((v, i) => v - calfBefore[i])) < 1e-6, 'calf back to standing pose');
});
