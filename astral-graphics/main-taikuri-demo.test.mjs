/* Taikurin pelattava 3D-esikatselu — logiikan testit (2026-12-18).
   Puhdas logiikka (astral-graphics/taikuri-logic01.mjs): kvaterniot,
   pallo/viivakehykset, taikurin rakentaminen mallimoduuleista,
   hattutempun vaiheet ja liike. Mallitiedostot ladataan vm-hiekkalaatikkoon
   kuten magician-humanoid.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  quaternionFromBasis,
  quaternionFromYTo,
  sphereFrame,
  lineFrame,
  cloneParts,
  buildWizard,
  hatOnHeadOffset,
  hatSolids,
  trickMix,
  moveWizard,
} from './taikuri-logic01.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const boardDir = path.resolve(dir, '..', 'board-source', 'board', 'liitutaulu');

function loadModel() {
  const el = () => ({
    style: {}, classList: { add() {} }, dataset: {},
    setAttribute() {}, append() {}, appendChild() {}, addEventListener() {},
    querySelector() { return null; },
  });
  const sandbox = {
    console,
    crypto: { randomUUID: () => 'test-uuid' },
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
  for (const file of ['attachment-d08a.js', 'd16zb-magician-model.js', 'd16v-magician.js', 'd16w-finger-joints.js', 'city-d06.js']) {
    vm.runInContext(readFileSync(path.join(boardDir, file), 'utf8'), sandbox, { filename: file });
  }
  return sandbox;
}
const { AstralAttachmentD08a, AstralMagicianModelD16ZB, AstralMagicianHandsD16W, AstralCity } = loadModel();

/** Ovaalin pisteet kuten mallin oval(): 3 rengasta (xy, xz, yz). */
function ovalPoints(c, r, n = 12) {
  const pts = [];
  for (const plane of [0, 1, 2]) {
    for (let j = 0; j < n; j++) {
      const t = 2 * Math.PI * j / n, cs = Math.cos(t), sn = Math.sin(t);
      pts.push(plane === 0 ? [c[0] + r[0] * cs, c[1] + r[1] * sn, c[2]]
        : plane === 1 ? [c[0] + r[0] * cs, c[1], c[2] + r[2] * sn]
        : [c[0], c[1] + r[1] * cs, c[2] + r[2] * sn]);
    }
  }
  return pts;
}
const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
const closeVec = (a, b, eps = 1e-6) => a.length === b.length && a.every((v, i) => close(v, b[i], eps));

test('quaternionFromBasis: identiteetti ja 90° kierto Y:n ympäri', () => {
  assert.ok(closeVec(quaternionFromBasis([1, 0, 0], [0, 1, 0], [0, 0, 1]), [0, 0, 0, 1]));
  const q = quaternionFromBasis([0, 0, -1], [0, 1, 0], [1, 0, 0]);
  assert.ok(closeVec(q, [0, Math.SQRT1_2, 0, Math.SQRT1_2]), `90° Y: ${q}`);
});

test('quaternionFromYTo: +Y pysyy, +Y -> +X kiertää Z:n ympäri', () => {
  assert.ok(closeVec(quaternionFromYTo([0, 1, 0]), [0, 0, 0, 1]));
  const q = quaternionFromYTo([1, 0, 0]);
  assert.ok(closeVec(q, [0, 0, -Math.SQRT1_2, Math.SQRT1_2]), `+Y->+X: ${q}`);
});

test('sphereFrame: 36 pisteen ovaali ja kierretty ovaali', () => {
  const c = [1, 2, 3], r = [.2, .3, .15];
  const f = sphereFrame(ovalPoints(c, r, 12));
  assert.ok(closeVec(f.center, c), `centre ${f.center}`);
  assert.ok(closeVec(f.radii, r), `radii ${f.radii}`);
  assert.ok(closeVec(f.quat, [0, 0, 0, 1]), `quat ${f.quat}`);
  // Kierretty 90° Y:n ympäri keskustan ympäri: säteet samat, kvaternio kääntyy.
  const rot = (p) => [c[0] + (p[2] - c[2]), p[1], c[2] - (p[0] - c[0])];
  const f2 = sphereFrame(ovalPoints(c, r, 12).map(rot));
  assert.ok(closeVec(f2.radii, r), `rotated radii ${f2.radii}`);
  assert.ok(closeVec(f2.quat, [0, Math.SQRT1_2, 0, Math.SQRT1_2]), `rotated quat ${f2.quat}`);
});

test('sphereFrame: 48 pisteen pupun ovaali', () => {
  const c = [0, 0, 0], r = [.43, .56, .27];
  const f = sphereFrame(ovalPoints(c, r, 16));
  assert.ok(closeVec(f.center, c));
  assert.ok(closeVec(f.radii, r), `rabbit radii ${f.radii}`);
});

test('lineFrame: sauvan keskipiste, suunta ja pituus', () => {
  const f = lineFrame([[-.32, .74, .23], [.32, .92, .23]]);
  assert.ok(closeVec(f.mid, [0, .83, .23]));
  assert.ok(closeVec(f.dir, [.963, .271, 0], 1e-3), `dir ${f.dir}`);
  assert.ok(close(f.length, .665, 1e-3), `length ${f.length}`);
});

test('buildWizard: 105 osaa, hattu 9 osaa, pupu 25 osaa, hattu pään päällä', () => {
  const model = { A08a: AstralAttachmentD08a, D16ZB: AstralMagicianModelD16ZB, D16W: AstralMagicianHandsD16W, City: AstralCity };
  const { wizard, hat, rabbit } = buildWizard(model);
  assert.equal(wizard.length, 105, `wizard parts ${wizard.length}`);
  assert.equal(hat.length, 9, `hat parts ${hat.length}`);
  assert.equal(rabbit.length, 25, `rabbit parts ${rabbit.length}`);
  for (const parts of [wizard, hat, rabbit]) {
    assert.ok(parts.every((p) => p.points.every((v) => v.every(Number.isFinite))), 'all points finite');
  }
  const off = hatOnHeadOffset(wizard, hat);
  assert.ok(closeVec(off, [0, 1.63, 0]), `hat offset ${off}`);
  const wand = wizard.find((p) => p.name === 'Taikurin sauva');
  assert.ok(wand.points.every((p) => p[1] > .6 && p[1] < 1.0 && p[2] > .2), 'wand at the waist');
});

test('hatSolids: kiinteä hattu renkaiden säteistä (lieri, kruunu, nauha)', () => {
  const model = { A08a: AstralAttachmentD08a, D16ZB: AstralMagicianModelD16ZB, D16W: AstralMagicianHandsD16W, City: AstralCity };
  const { hat } = buildWizard(model);
  const solids = hatSolids(hat);
  assert.equal(solids.length, 3, 'brim + crown + band');
  const [brim, crown, band] = solids;
  assert.ok(close(brim.radius, .23), `brim radius ${brim.radius}`);
  assert.ok(close(brim.height, .012), `brim height ${brim.height}`);
  assert.ok(close(crown.radius, .145), `crown radius ${crown.radius}`);
  assert.ok(close(crown.height, .26), `crown height ${crown.height}`);
  assert.ok(close(crown.center[1], .19), `crown center y ${crown.center[1]}`);
  assert.ok(close(band.radius, .151), `band radius ${band.radius}`);
  assert.ok(close(band.center[1], .12), `band y ${band.center[1]}`);
  assert.equal(brim.color, '#273245');
  assert.equal(crown.color, '#212e43');
  assert.equal(band.color, '#9d3049');
});

test('trickMix: vaiheet etenevät 0 -> 3.5 s', () => {
  const m0 = trickMix(0);
  assert.ok(m0.armUp === 0 && m0.hatToHand === 0 && m0.rabbitOut === 0 && !m0.done);
  assert.ok(close(trickMix(0.8).armUp, 1), 'arm up by 0.8 s');
  assert.ok(close(trickMix(0.8).hatToHand, 1), 'hat in hand by 0.8 s');
  assert.ok(close(trickMix(1.6).rabbitOut, 1), 'rabbit out by 1.6 s');
  assert.ok(close(trickMix(2.6).rabbitHop, 1), 'rabbit hopped by 2.6 s');
  const m = trickMix(3.5);
  assert.ok(close(m.hatBack, 1) && m.done, 'hat back and done at 3.5 s');
});

test('moveWizard: eteen, sivulle, paikallaan', () => {
  const s0 = { x: 0, z: 0, yaw: 0, moving: false };
  const still = moveWizard(s0, { x: 0, z: 0 }, 1);
  assert.equal(still.moving, false);
  assert.equal(still.x, 0);
  const fwd = moveWizard(s0, { x: 0, z: 1 }, 1);
  assert.ok(close(fwd.z, 2.2), `forward z ${fwd.z}`);
  assert.ok(close(fwd.yaw, 0), `forward yaw ${fwd.yaw}`);
  assert.equal(fwd.moving, true);
  const side = moveWizard(s0, { x: 1, z: 0 }, 1);
  assert.ok(close(side.x, 2.2), `side x ${side.x}`);
  assert.ok(close(side.yaw, Math.PI / 2), `side yaw ${side.yaw}`);
});

test('cloneParts: kopio ei jaa pisteitä alkuperäisen kanssa', () => {
  const model = { A08a: AstralAttachmentD08a, D16ZB: AstralMagicianModelD16ZB, D16W: AstralMagicianHandsD16W, City: AstralCity };
  const { wizard } = buildWizard(model);
  const copy = cloneParts(wizard);
  copy[0].points[0][0] += 1;
  assert.notEqual(copy[0].points[0][0], wizard[0].points[0][0]);
});

test('taikuri-demo: demo käyttää logiikkaa ja Babylonia, HTML:ssä mallitiedostot', () => {
  const demo = readFileSync(path.join(dir, 'main-taikuri-demo.mjs'), 'utf8');
  assert.ok(demo.includes('taikuri-logic01.mjs'), 'demo imports the logic module');
  assert.ok(demo.includes('BabylonRuntime.mjs'), 'demo imports BabylonRuntime');
  assert.ok(demo.includes('buildWizard'), 'demo builds the wizard from the model');
  const htmlPath = path.join(dir, '..', 'experiments', 'astral-graphics-chase01', 'taikuri.html');
  assert.ok(existsSync(htmlPath), 'taikuri.html exists');
  const html = readFileSync(htmlPath, 'utf8');
  for (const f of ['attachment-d08a.js', 'd16zb-magician-model.js', 'd16v-magician.js', 'd16w-finger-joints.js', 'city-d06.js']) {
    assert.ok(html.includes(f), `HTML loads ${f}`);
  }
  assert.ok(html.includes('taikuri-demo.mjs'), 'HTML loads the demo bundle');
  assert.ok(html.includes('waveBtn') && html.includes('trickBtn'), 'HTML has wave + trick buttons');
});
