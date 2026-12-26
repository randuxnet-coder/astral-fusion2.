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
  sitPose,
  walkPose,
  idlePose,
  gripFingers,
  climbStep,
  climbPose,
  isOnCranePlatform,
  isCabDoorNear,
  wrapAngle,
  slewStep,
  craneDoorAt,
  isCraneAligned,
  craneTopPointAt,
  CRANE_HOOK,
  CRANE_HOOK_SPEED_M_S,
  hookStep,
  hookLoadY,
  CAB_STICK_MAX_TILT_RAD,
  cabStickTilts,
  CRANE_LADDER,
  CRANE_PLATFORM,
  CRANE_CAB,
  CRANE_PIVOT,
  CRANE_SLEW_SPEED_RAD_S,
  CRANE_SLEW_ALIGN_RAD,
  CLIMB_SPEED_M_S,
  tramLocalToWorld,
  tramWorldYaw,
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

test('sitPose: reidet eteen, sääret alas, pää ylhäällä', () => {
  const model = { A08a: AstralAttachmentD08a, D16ZB: AstralMagicianModelD16ZB, D16W: AstralMagicianHandsD16W, City: AstralCity };
  const { wizard } = buildWizard(model);
  const centre = (p) => p.points.reduce((s, q) => s.map((v, i) => v + q[i] / p.points.length), [0, 0, 0]);
  const byName = (n) => wizard.find((p) => p.name === n);
  const hipBefore = byName('Oikea jalka').points[0]; // luurangan ylin piste = lonkka
  const hipY = hipBefore[1];
  sitPose(wizard);
  const thigh = centre(byName('Oikea reisi'));
  const shin = centre(byName('Oikea sääri'));
  const shoe = centre(byName('Oikea kenkä'));
  const head = centre(byName('Taikurin pää'));
  const hips = centre(byName('Taikurin lantio'));
  // Reisi eteen vaakaan: keskikohta lonkan edessä ja lonkan korkeudella.
  assert.ok(thigh[2] > hipBefore[2] + 0.1, `thigh forward: ${thigh[2]} vs hip ${hipBefore[2]}`);
  assert.ok(Math.abs(thigh[1] - hipY) < 0.08, `thigh at hip height: ${thigh[1]} vs ${hipY}`);
  // Sääri alas: keskikohta polven alla ja polven kohdalla z:ssa.
  assert.ok(shin[1] < thigh[1] - 0.05, `shin below the thigh: ${shin[1]} vs ${thigh[1]}`);
  assert.ok(Math.abs(shin[2] - thigh[2]) < 0.12, `shin under the knee: ${shin[2]} vs ${thigh[2]}`);
  // Kenkä polven alla, edessä; pää ja lantio paikoillaan.
  assert.ok(shoe[1] < thigh[1], `shoe below the seat: ${shoe[1]}`);
  assert.ok(shoe[2] > hipBefore[2], `shoe forward: ${shoe[2]}`);
  assert.ok(Math.abs(head[1] - 1.51) < 0.05, `head stays up: ${head[1]}`);
  assert.ok(Math.abs(hips[1] - 0.47) < 0.05, `hips stay on the seat: ${hips[1]}`);
  // Vasen jalka peilaa oikeaa.
  const thighL = centre(byName('Vasen reisi'));
  assert.ok(thighL[2] > 0.1 && Math.abs(thighL[1] - thigh[1]) < 0.05, 'left thigh mirrors the right');
});

test('walkPose: jalat vuorottelevat, askel skaalautuu vedon mukaan (2026-12-18)', () => {
  const model = { A08a: AstralAttachmentD08a, D16ZB: AstralMagicianModelD16ZB, D16W: AstralMagicianHandsD16W, City: AstralCity };
  const centre = (parts, n) => {
    const p = parts.find((q) => q.name === n);
    return p.points.reduce((s, q) => s.map((v, i) => v + q[i] / p.points.length), [0, 0, 0]);
  };
  const shoeZ = (parts, side) => centre(parts, side + ' kenkä')[2];
  // Vaihe π/2: oikea jalka edessä (reisi max edessä, polvi suora),
  // vasen takana; vaihe 3π/2: päinvastoin. (Vaihe 0 on ohitus, jossa
  // polvi on koukussa — kenkä on silloin takana, ei edessä.)
  const wFwd = buildWizard(model).wizard;
  walkPose(wFwd, Math.PI / 2, 1);
  const rF = shoeZ(wFwd, 'Oikea'), lF = shoeZ(wFwd, 'Vasen');
  assert.ok(rF > lF + 0.05, `phase π/2: right shoe forward (${rF}) vs left (${lF})`);
  const wBack = buildWizard(model).wizard;
  walkPose(wBack, 3 * Math.PI / 2, 1);
  const rB = shoeZ(wBack, 'Oikea'), lB = shoeZ(wBack, 'Vasen');
  assert.ok(lB > rB + 0.05, `phase 3π/2: left shoe forward (${lB}) vs right (${rB})`);
  // Täysi sykli (2π) palaa saman vaiheen asentoon (vaihe 0: polvi
  // koukussa, joten sykli ei käy läpi lepoasentoa — se on kävelylle
  // luonnollista, polvi ei ole koskaan täysin suora).
  const wFull = buildWizard(model).wizard;
  walkPose(wFull, 2 * Math.PI, 1);
  const wZero = buildWizard(model).wizard;
  walkPose(wZero, 0, 1);
  assert.ok(Math.abs(shoeZ(wFull, 'Oikea') - shoeZ(wZero, 'Oikea')) < 0.02, 'full cycle returns to phase 0');
  // Amplitudi 0 = ei liikettä; puoli amplitudia = puoli askelta.
  const wStill = buildWizard(model).wizard;
  const before = shoeZ(wStill, 'Oikea');
  walkPose(wStill, Math.PI / 2, 0);
  assert.ok(Math.abs(shoeZ(wStill, 'Oikea') - before) < 1e-9, 'amp 0 leaves the feet still');
  const wHalf = buildWizard(model).wizard;
  walkPose(wHalf, Math.PI / 2, 0.5);
  assert.ok(Math.abs(shoeZ(wHalf, 'Oikea') - before - (rF - before) / 2) < 0.02, 'amp 0.5 is half a step');
  // Kädet heiluvat vastatahtiin: oikea kämmen taakse, kun oikea jalka on edessä.
  const palmZ = (parts, side) => centre(parts, side + ' kämmen')[2];
  const p0 = buildWizard(model).wizard;
  walkPose(p0, Math.PI / 2, 1);
  assert.ok(palmZ(p0, 'Oikea') < palmZ(p0, 'Vasen'), `arms counter-swing: right palm ${palmZ(p0, 'Oikea')} vs left ${palmZ(p0, 'Vasen')}`);
});

test('climbStep + climbPose: tikkaat ylös, alas, ylä- ja alapäässä pysähdys (2026-12-18)', () => {
  // Mitat kirjastosta: tikkaat (152, 68.28), y 0.8–40.25, tasanne y 40.25.
  assert.equal(CRANE_LADDER.x, 152);
  assert.equal(CRANE_LADDER.z, 68.28);
  assert.equal(CRANE_LADDER.y0, 0.8);
  assert.equal(CRANE_LADDER.y1, 40.25);
  assert.equal(CRANE_PLATFORM.y, 40.25);
  assert.ok(isOnCranePlatform(151.5, 67.25), 'tasanne keskellä');
  assert.ok(!isOnCranePlatform(152, 69.5), 'mastin juuri ei ole tasannetta');
  assert.ok(!isOnCranePlatform(140, 67), 'tasanne ei ulotu länteen');
  // Ylös CLIMB_SPEED_M_S: 10 s kiivetään nopeuden mukainen matka; x/z pysyvät tikkailla.
  const s0 = { x: 152, z: 68.28, y: 0.8, climbPhase: 0, moving: false };
  const s1 = climbStep(s0, { up: 1 }, 10);
  assert.ok(close(s1.y, 0.8 + CLIMB_SPEED_M_S * 10), `10 s ylös (${CLIMB_SPEED_M_S} m/s): y ${s1.y}`);
  assert.equal(s1.x, 152);
  assert.equal(s1.z, 68.28);
  assert.ok(s1.moving);
  assert.ok(!s1.atTop && !s1.atBottom, 'keskellä ei ylhäällä eikä alhaalla');
  // Vaihe etenee kiivetyn matkan mukaan (yksi askelma 0,35 m = π).
  assert.ok(close(s1.climbPhase, (Math.PI / 0.35) * CLIMB_SPEED_M_S * 10), `climbPhase ${s1.climbPhase}`);
  // Yläpäässä pysähdytään ja atTop on tosi; alas sama alapäässä.
  const sTop = climbStep(s1, { up: 1 }, 30);
  assert.ok(close(sTop.y, 40.25), `yläpää: y ${sTop.y}`);
  assert.ok(sTop.atTop);
  // Alas 40 s: tikkaat ovat nyt 39,45 m pitkät (y 0,8–40,25),
  // joten 30 s ei enää riitä alapäähän asti.
  const sDown = climbStep(sTop, { up: -1 }, 40);
  assert.ok(close(sDown.y, 0.8), `alapää: y ${sDown.y}`);
  assert.ok(sDown.atBottom);
  // Ei syötettä = ei liikettä; nopeus on vakio.
  assert.equal(CLIMB_SPEED_M_S, 2.5);
  const sStill = climbStep(s1, { up: 0 }, 5);
  assert.ok(close(sStill.y, s1.y), 'up 0 ei liikuta');
  assert.ok(!sStill.moving);
  // Selaintarkistus 2026-12-18: lähtö maan tasolta (y 0,06) on
  // tikkaiden alapään (y0 0,8) alapuolella — ensimmäinen askel
  // ylös ei saa napsauttaa y:tä 0,8:aan eikä raportoida
  // atBottomia, muuten demo vaihtaa walk-tilaan heti.
  const g0 = { x: 152, z: 68.28, y: 0.06, climbPhase: 0, moving: false };
  const g1 = climbStep(g0, { up: 1 }, 0.5);
  assert.ok(close(g1.y, g0.y + CLIMB_SPEED_M_S * 0.5), `maasta ylös (${CLIMB_SPEED_M_S} m/s): y ${g1.y}`);
  assert.ok(!g1.atBottom && !g1.atTop, 'maasta ylös: ei päätepistettä');
  const g2 = climbStep(g1, { up: 1 }, 2);
  assert.ok(close(g2.y, g1.y + CLIMB_SPEED_M_S * 2), `maasta ylös 2,5 s (${CLIMB_SPEED_M_S} m/s): y ${g2.y}`);
  // Alas mentäessä alapäässä pysähdytään (vain laskiessa).
  const gDown = climbStep(g2, { up: -1 }, 30);
  assert.ok(close(gDown.y, 0.8), `alas alapäähän: y ${gDown.y}`);
  assert.ok(gDown.atBottom);
  // Kiipeämisasento: kädet kurkottavat ylös (kämmenet pään yläpuolella),
  // jalat astuvat vuorotellen (toinen kenkä korkeammalla kuin toinen).
  const model = { A08a: AstralAttachmentD08a, D16ZB: AstralMagicianModelD16ZB, D16W: AstralMagicianHandsD16W, City: AstralCity };
  const centre = (parts, n) => {
    const p = parts.find((q) => q.name === n);
    return p.points.reduce((s, q) => s.map((v, i) => v + q[i] / p.points.length), [0, 0, 0]);
  };
  const w = buildWizard(model).wizard;
  const headY = centre(w, 'Taikurin pää')[1];
  climbPose(w, Math.PI / 2);
  const rPalmY = centre(w, 'Oikea kämmen')[1], lPalmY = centre(w, 'Vasen kämmen')[1];
  assert.ok(Math.max(rPalmY, lPalmY) > headY, `toinen käsi pään yläpuolella (oikea ${rPalmY}, vasen ${lPalmY}, pää ${headY})`);
  assert.ok(Math.abs(rPalmY - lPalmY) > 0.05, `kädet eri korkeudella (${rPalmY} vs ${lPalmY})`);
  const rShoeY = centre(w, 'Oikea kenkä')[1], lShoeY = centre(w, 'Vasen kenkä')[1];
  assert.ok(Math.abs(rShoeY - lShoeY) > 0.02, `jalat eri korkeudella (${rShoeY} vs ${lShoeY})`);
});

test('idlePose: rento normaaliasento — kyynärvarret alas, ei laatikon kantoa (2026-12-19)', () => {
  // Mallin tallennetussa asennossa kyynärvarret osoittavat vaakaan
  // sivulle (kämmenet ±0,66 m) — edestä laatikon kantoa. Rento
  // asento laskee kämmenet alas vartalon viereen (y ~0,78).
  const model = { A08a: AstralAttachmentD08a, D16ZB: AstralMagicianModelD16ZB, D16W: AstralMagicianHandsD16W, City: AstralCity };
  const centre = (parts, n) => {
    const p = parts.find((q) => q.name === n);
    return p.points.reduce((s, q) => s.map((v, i) => v + q[i] / p.points.length), [0, 0, 0]);
  };
  const w = buildWizard(model).wizard;
  const upperBefore = centre(w, 'Oikea olkavarsi');
  const palmBefore = centre(w, 'Oikea kämmen');
  idlePose(w);
  // Olkavarsi ei liiku (vain kyynärvarsi + kämmen + kalvosin).
  assert.ok(closeVec(centre(w, 'Oikea olkavarsi'), upperBefore), 'olkavarsi paikallaan');
  const palm = centre(w, 'Oikea kämmen');
  assert.ok(palm[1] < 0.82 && palm[1] > 0.70, `kämmen roikkuu alas (y ${palm[1]}, oli ${palmBefore[1]})`);
  assert.ok(Math.abs(palm[0]) < Math.abs(palmBefore[0]), `kämmen lähempänä vartaloa (x ${palm[0]}, oli ${palmBefore[0]})`);
  assert.ok(palm[2] > palmBefore[2], `kämmen hieman edessä (z ${palm[2]}, oli ${palmBefore[2]})`);
  // Symmetrinen: vasen peilaa oikeaa.
  const lPalm = centre(w, 'Vasen kämmen');
  assert.ok(close(lPalm[1], palm[1], 0.01), `vasen kämmen samalla korkeudella (${lPalm[1]} vs ${palm[1]})`);
  assert.ok(close(lPalm[0], -palm[0], 0.01), `vasen kämmen peilaa (x ${lPalm[0]} vs ${palm[0]})`);
  // Sormet johdetaan posetetuista kämmenistä (kuten demot tekevät):
  // keskisormen kärki roikkuu rennon kämmenen alla.
  const fresh = AstralMagicianHandsD16W.fingers(w);
  const fingerStart = w.length - 30;
  for (let i = 0; i < fresh.length; i++) w[fingerStart + i] = fresh[i];
  const tip = w.find((p) => p.name === 'Taikurin Oikea keskisormi nivel 3 · D16W').points[1];
  assert.ok(tip[1] < palm[1], `sormen kärki kämmenen alla (y ${tip[1]} vs ${palm[1]})`);
  assert.ok(tip[1] > 0.55, `sormi ei roiku maahan (y ${tip[1]})`);
});

test('gripFingers: ote taivuttaa sormet (sauva/hattu/tikkaat), toinen käsi koskematon (2026-12-19)', () => {
  // D16W:n ote: nivel 1 16°, nivel 2 13°, nivel 3 9° — sormen
  // kärki koukistuu eteen (+Z) ja ylös (kohti kämmentä).
  const model = { A08a: AstralAttachmentD08a, D16ZB: AstralMagicianModelD16ZB, D16W: AstralMagicianHandsD16W, City: AstralCity };
  const tip = (parts, side) => parts.find((p) => p.name === `Taikurin ${side} keskisormi nivel 3 · D16W`).points[1];
  const plain = buildWizard(model).wizard;
  const tipBefore = tip(plain, 'Oikea');
  // Voimakkuus 0 = ei muutosta.
  const zero = gripFingers(cloneParts(plain), 'Oikea', 0);
  assert.ok(closeVec(tip(zero, 'Oikea'), tipBefore), 'ote 0 ei taivuta');
  // Täysi ote oikeaan käteen: kärki eteen ja ylös.
  const full = gripFingers(cloneParts(plain), 'Oikea', 1);
  const tipFull = tip(full, 'Oikea');
  assert.ok(tipFull[2] - tipBefore[2] > 0.01, `kärki koukistuu eteen (dz ${(tipFull[2] - tipBefore[2]).toFixed(3)})`);
  assert.ok(tipFull[1] - tipBefore[1] > 0.01, `kärki nousee kohti kämmentä (dy ${(tipFull[1] - tipBefore[1]).toFixed(3)})`);
  // Vasen käsi koskematon, kun ote on oikeassa.
  assert.ok(closeVec(tip(full, 'Vasen'), tip(plain, 'Vasen')), 'vasen käsi koskematon');
  // Puoliote on puolivälissä (monotoninen).
  const half = gripFingers(cloneParts(plain), 'Oikea', 0.5);
  const tipHalf = tip(half, 'Oikea');
  assert.ok(tipHalf[2] > tipBefore[2] && tipHalf[2] < tipFull[2], `puoliote puolivälissä (z ${tipHalf[2]})`);
  // Kaikki 5 sormea taipuvat, myös peukalo.
  const thumbBefore = plain.find((p) => p.name === 'Taikurin Oikea peukalo nivel 3 · D16W').points[1];
  const thumbFull = full.find((p) => p.name === 'Taikurin Oikea peukalo nivel 3 · D16W').points[1];
  assert.ok(Math.abs(thumbFull[2] - thumbBefore[2]) > 0.005, 'peukalokin taipuu');
});

test('CRANE_CAB: ovi tasanteella, istuin ohjaamossa kasvot itään, poistuminen tasanteelle (2026-12-18)', () => {
  // Ovi on tasanteen rajauksen sisällä (tasanteella seisten ovelle
  // pääsee) ja ohjaamon pohjoissivulla (z 68,03, ohjaamo z 68–71).
  assert.ok(isOnCranePlatform(CRANE_CAB.doorX, CRANE_CAB.doorZ), 'ovi tasanteella');
  assert.ok(CRANE_CAB.doorZ < 68.5 && CRANE_CAB.doorZ >= 68, 'ovi ohjaamon pohjoissivulla');
  assert.ok(isCabDoorNear(151.25, 68.3), 'oven edessä (0,27 m) pääsee sisään');
  assert.ok(!isCabDoorNear(151.25, 66.5), 'tasanteen pohjoisreunasta (1,5 m) ei vielä pääse');
  assert.ok(!isCabDoorNear(155, 68.03), 'ohjaamon itäpuolelta ei pääse');
  // Istuin ohjaamon sisällä (x 150,5–153,5, z 68–71), kasvot itään
  // puomille/kuormalle päin (yaw π/2 = +X, kuten ratikan keula).
  assert.ok(CRANE_CAB.seatX > 150.5 && CRANE_CAB.seatX < 153.5, 'istuin ohjaamon x-rajoissa');
  assert.ok(CRANE_CAB.seatZ > 68 && CRANE_CAB.seatZ < 71, 'istuin ohjaamon z-rajoissa');
  assert.ok(close(CRANE_CAB.seatYaw, Math.PI / 2), 'istuin kasvot itään');
  assert.equal(CRANE_CAB.floorY, CRANE_PLATFORM.y, 'ohjaamon lattia = tasanteen pinta');
  // Poistuminen tasanteelle oven eteen, kasvot pohjoiseen torille.
  assert.ok(isOnCranePlatform(CRANE_CAB.exitX, CRANE_CAB.exitZ), 'poistuminen tasanteelle');
  assert.ok(close(CRANE_CAB.exitYaw, Math.PI), 'poistuessa kasvot pohjoiseen');
});

test('crane slew: kääntöaskel, oven paikka käännön jälkeen, ulosmeno vain kohdallaan (2026-12-19)', () => {
  // Kääntöakseli on maston keskipiste (152, 69,5).
  assert.deepEqual({ ...CRANE_PIVOT }, { x: 152, z: 69.5 });
  // Nopeus 0,25 rad/s: täysi kierros ~25 s (hidas, kuten oikea kurki).
  assert.ok(close(CRANE_SLEW_SPEED_RAD_S, 0.25));
  assert.ok(close(2 * Math.PI / CRANE_SLEW_SPEED_RAD_S, 25.1, 0.1), 'täysi kierros ~25 s');
  // Askel: input -1..1, 0 = paikallaan, negatiivinen = vastapäivään.
  assert.ok(close(slewStep(0, 1, 4), 1.0), '4 s täydellä vedolla = 1,0 rad');
  assert.ok(close(slewStep(0, 0, 4), 0), 'ei vetoa = ei kääntöä');
  assert.ok(close(slewStep(0, -1, 2), -0.5), 'vasemmalle = negatiivinen');
  assert.ok(close(slewStep(0, 0.5, 2), 0.25), 'puolikas veto = puolikas nopeus');
  // Kulma kääriytyy (-π, π]: π + 0,25 -> -π + 0,25.
  assert.ok(close(slewStep(Math.PI, 1, 1), -Math.PI + 0.25), 'kääriytyy ympäri');
  assert.ok(close(wrapAngle(3 * Math.PI), Math.PI), 'wrapAngle(3π) = π');
  // Ovi kiertää ohjaamon mukana maston akselin ympäri.
  const d0 = craneDoorAt(0);
  assert.ok(close(d0.doorX, CRANE_CAB.doorX) && close(d0.doorZ, CRANE_CAB.doorZ), 'kääntö 0: ovi alkuperäisellä paikalla');
  const d90 = craneDoorAt(Math.PI / 2);
  assert.ok(close(d90.doorX, 150.53, 0.01) && close(d90.doorZ, 70.25, 0.01), 'kääntö 90°: ovi eteläsivulla');
  const d180 = craneDoorAt(Math.PI);
  assert.ok(close(d180.doorX, 152.75, 0.01) && close(d180.doorZ, 70.97, 0.01), 'kääntö 180°: ovi vastakkaisella puolella');
  // Sisään pääsee vain, kun ovi on tasanteen äärellä: 45° käännössä
  // ovi on tasanteen kaakkoiskulman äärellä (0,74 m), keskeltä ei ylety.
  const d45 = craneDoorAt(Math.PI / 4);
  assert.ok(isCabDoorNear(150.7, 68.3, d45), '45°: tasanteen kulmasta pääsee sisään');
  assert.ok(!isCabDoorNear(151.5, 67.25, d45), '45°: tasanteen keskeltä ei ylety ovelle');
  assert.ok(!isCabDoorNear(151.25, 67.5, d90), '90°: ovi on etelässä, tasanteelta ei pääse');
  // Ulosmeno vain, kun ohjaamo on käännetty takaisin (±20°).
  assert.ok(isCraneAligned(0), '0° kohdallaan');
  assert.ok(isCraneAligned(0.3), '17° kohdallaan');
  assert.ok(!isCraneAligned(0.36), '21° ei enää kohdallaan');
  assert.ok(!isCraneAligned(Math.PI), '180° ei kohdallaan');
  assert.ok(close(CRANE_SLEW_ALIGN_RAD, 0.35), 'raja ~20°');
  // Istuin kääntyy ohjaamon mukana: 90° käännössä kasvot
  // pohjoiseen (puomin suuntaan), kuten istuin aina puomille päin.
  assert.ok(close(CRANE_CAB.seatYaw + Math.PI / 2, Math.PI), '90° käännössä istuin kasvot pohjoiseen');
});

test('crane hook: koukun nosto/lasku rajoineen, kuorma seuraa, tikut kallistuvat (2026-12-23)', () => {
  // Mitat kirjastosta: vaunu 42,9 (alapinta 42,65), vaijerit 7,3 m,
  // plokki 34,9, kuorma 31,9 (pohja 30,9).
  assert.ok(close(CRANE_HOOK.hookY0, 34.9), 'plokki alussa 34,9 m');
  assert.ok(close(CRANE_HOOK.loadY0, 31.9), 'kuorma alussa 31,9 m');
  assert.ok(close(CRANE_HOOK.cableTopY, 42.65), 'vaijerien yläpää 42,65 m');
  assert.ok(close(CRANE_HOOK.cableLen, 7.3), 'vaijerit 7,3 m');
  // Nopeus 1,0 m/s kuten kiipeäminen.
  assert.ok(close(CRANE_HOOK_SPEED_M_S, 1.0));
  // Askel: ylös/alas, puolikas veto = puolikas nopeus, ei vetoa = paikallaan.
  assert.ok(close(hookStep(34.9, 1, 5), 39.9), '5 s ylös = +5 m');
  assert.ok(close(hookStep(34.9, -1, 5), 29.9), '5 s alas = −5 m');
  assert.ok(close(hookStep(34.9, 0.5, 2), 35.9), 'puolikas veto = puolikas nopeus');
  assert.ok(close(hookStep(34.9, 0, 5), 34.9), 'ei vetoa = ei liikettä');
  assert.ok(close(hookStep(34.9, 2, 1), 35.9), 'veto rajataan ±1');
  assert.ok(close(hookStep(34.9, -2, 1), 33.9), 'veto rajataan ±1 (alas)');
  // Rajat: alas kuorman pohja maahan (plokki 4,0 m), ylös plokin
  // yläreuna vaunun alapinnan alle (plokki 42,0 m).
  assert.ok(close(hookStep(5, -1, 10), CRANE_HOOK.hookMinY), 'alhaalla pysähtyy 4,0 m:iin');
  assert.ok(close(hookStep(41, 1, 10), CRANE_HOOK.hookMaxY), 'ylhäällä pysähtyy 42,0 m:iin');
  assert.ok(close(CRANE_HOOK.hookMinY, 4.0), 'alaraaja 4,0 m');
  assert.ok(close(CRANE_HOOK.hookMaxY, 42.0), 'yläraja 42,0 m');
  assert.ok(close(hookStep(CRANE_HOOK.hookMinY, -1, 1), CRANE_HOOK.hookMinY), 'alarajalla ei mene maan alle');
  assert.ok(close(hookStep(CRANE_HOOK.hookMaxY, 1, 1), CRANE_HOOK.hookMaxY), 'ylärajalla ei nouse vaunun yli');
  // Kuorma seuraa koukkua kiinteällä 3,0 m etäisyydellä (plokin keskeltä).
  assert.ok(close(hookLoadY(34.9), 31.9), 'kuorma 3,0 m plokin alla');
  assert.ok(close(hookLoadY(42.0), 39.0), 'kuorma nousee koukun mukana');
  assert.ok(close(hookLoadY(4.0), 1.0), 'alhaalla kuorman keskipiste 1,0 m (pohja maassa)');
  // Kääntyvän yläosan piste kiertää maston akselin ympäri (sama kaava
  // kuin oven paikka): kääntö 0 = alkuperäinen paikka, 90° = puomi pohjoiseen.
  const h0 = craneTopPointAt([166.5, 34.9, 69.5], 0);
  assert.ok(close(h0[0], 166.5) && close(h0[1], 34.9) && close(h0[2], 69.5), 'kääntö 0: koukku alkuperäisellä paikalla');
  const h90 = craneTopPointAt([166.5, 34.9, 69.5], Math.PI / 2);
  assert.ok(close(h90[0], 152, 0.01) && close(h90[2], 55, 0.01), 'kääntö 90°: koukku 14,5 m mastosta pohjoiseen');
  const h180 = craneTopPointAt([166.5, 34.9, 69.5], Math.PI);
  assert.ok(close(h180[0], 137.5, 0.01) && close(h180[2], 69.5, 0.01), 'kääntö 180°: koukku vastakkaisella puolella');
  // Ohjainsauvat: vasen = kääntö sivulle, oikea = koukku eteen/taakse
  // (veto taakse = ylös). Maksimi ~20°, veto rajataan ±1.
  assert.ok(close(CAB_STICK_MAX_TILT_RAD, 0.35), 'tikkujen maksimikallistus ~20°');
  const t0 = cabStickTilts(0, 0);
  assert.ok(close(t0.left, 0) && close(t0.right, 0), 'ei vetoa = tikut pystyssä');
  const tL = cabStickTilts(-1, 0);
  assert.ok(close(tL.left, -0.35) && close(tL.right, 0), 'vasemmalle kääntö kallistaa vasenta tikkua vasemmalle');
  const tR = cabStickTilts(1, 0);
  assert.ok(close(tR.left, 0.35), 'oikealle kääntö kallistaa vasenta tikkua oikealle');
  const tH = cabStickTilts(0, 1);
  assert.ok(close(tH.right, 0.35) && close(tH.left, 0), 'koukku ylös vetää oikeaa tikkua taakse');
  const tD = cabStickTilts(0, -1);
  assert.ok(close(tD.right, -0.35), 'koukku alas työntää oikeaa tikkua eteen');
  const tC = cabStickTilts(2, -2);
  assert.ok(close(tC.left, 0.35) && close(tC.right, -0.35), 'veto rajataan ±1');
});

test('tramLocalToWorld + tramWorldYaw: ratikan keula itään ja etelään', () => {
  // Itään (heading 0): vaunun +X on maailman +X, +Z on maailman +Z.
  const east = { x: 10, z: 20, headingRad: 0 };
  assert.deepEqual(tramLocalToWorld(east, [3, 0.9, 0.85]).map((v) => +v.toFixed(3)), [13, 0.9, 20.85]);
  assert.ok(close(tramWorldYaw(0), Math.PI / 2), 'facing east, yaw π/2');
  // Etelään (heading π/2): vaunun +X on maailman +Z, +Z on maailman -X.
  const south = { x: 10, z: 20, headingRad: Math.PI / 2 };
  assert.deepEqual(tramLocalToWorld(south, [3, 0.9, 0.85]).map((v) => +v.toFixed(3)), [9.15, 0.9, 23]);
  assert.ok(close(tramWorldYaw(Math.PI / 2), 0), 'facing south, yaw 0');
  // Länteen (heading π): vaunun +X on maailman -X.
  const west = { x: 10, z: 20, headingRad: Math.PI };
  assert.deepEqual(tramLocalToWorld(west, [3, 0.9, 0.85]).map((v) => +v.toFixed(3)), [7, 0.9, 19.15]);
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

test('moveWizard: kartan tila säilyy — mode/tramKey/seat eivät katoa (2026-12-18)', () => {
  // Ilman levitystä wiz menetti mode-kenttänsä ensimmäisellä askeleella
  // ja `wiz.mode === "walk"` ei enää koskaan toteutunut: joystick ja
  // näppäimet liikuttivat taikuria vain yhden ruudun.
  const s0 = { x: 20, z: 46, yaw: Math.PI, mode: "walk", tramKey: null, seat: null, moving: false };
  const step1 = moveWizard(s0, { x: 0, z: 1 }, 0.05);
  assert.equal(step1.mode, "walk", `mode säilyy: ${step1.mode}`);
  assert.equal(step1.tramKey, null);
  assert.equal(step1.seat, null);
  assert.ok(step1.z > 46, `ensimmäinen askel liikuttaa: z ${step1.z}`);
  // Toinen askel samasta tilasta liikkuu yhä — tila ei ole rikki.
  const step2 = moveWizard(step1, { x: 0, z: 1 }, 0.05);
  assert.equal(step2.mode, "walk");
  assert.ok(step2.z > step1.z, `toinen askel liikuttaa yhä: z ${step2.z}`);
  // Istumassa oleva tila säilyy myös (mode "ride" ei muutu "walk":ksi).
  const riding = moveWizard({ ...s0, mode: "ride", tramKey: "A", seat: { x: 1, z: 0.85 } }, { x: 0, z: 1 }, 0.05);
  assert.equal(riding.mode, "ride");
  assert.equal(riding.tramKey, "A");
  assert.deepEqual(riding.seat, { x: 1, z: 0.85 });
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
  assert.ok(demo.includes('taikuri-render01.mjs'), 'demo uses the shared wizard renderer');
  assert.ok(demo.includes('BabylonRuntime.mjs'), 'demo imports BabylonRuntime');
  assert.ok(demo.includes('createWizardRenderer'), 'demo builds the wizard from the model');
  // Kävelyanimaatio (2026-12-18): vaihe matkan mukaan, amplitudi
  // nopeuden mukaan (joystickin veto), pomppu vaiheen mukaan.
  assert.ok(demo.includes('walkPose(live, wiz.walkPhase'), 'demo applies the walk cycle');
  assert.ok(demo.includes('walked / 0.6 * Math.PI'), 'walk phase advances with distance');
  assert.ok(demo.includes('Math.abs(Math.sin(wiz.walkPhase'), 'walk bob follows the phase');
  // Rento asento + sormiotteet (2026-12-19): idlePose joutilaan
  // haarassa (ei laatikon kantoa), otteet sauvalle (heilautus) ja
  // hatulle (temppu, ote seuraa hatun paikkaa kädessä).
  assert.ok(demo.includes('idlePose,'), 'demo imports idlePose');
  assert.ok(demo.includes('gripFingers,'), 'demo imports gripFingers');
  assert.ok(demo.includes('idlePose(live); // rento normaaliasento'), 'demo relaxes the idle pose');
  assert.ok(demo.includes('if (waveT >= 0) gripFingers(live, "Oikea", 1);'), 'demo grips the wand while waving');
  assert.ok(demo.includes('hatGrip = mix.hatToHand * (1 - mix.hatBack);'), 'hat grip follows the hat in hand');
  assert.ok(demo.includes('if (hatGrip > 0) gripFingers(live, "Oikea", hatGrip);'), 'demo grips the hat brim during the trick');
  const htmlPath = path.join(dir, '..', 'experiments', 'astral-graphics-chase01', 'taikuri.html');
  assert.ok(existsSync(htmlPath), 'taikuri.html exists');
  const html = readFileSync(htmlPath, 'utf8');
  for (const f of ['attachment-d08a.js', 'd16zb-magician-model.js', 'd16v-magician.js', 'd16w-finger-joints.js', 'city-d06.js']) {
    assert.ok(html.includes(f), `HTML loads ${f}`);
  }
  assert.ok(html.includes('taikuri-demo.mjs'), 'HTML loads the demo bundle');
  assert.ok(html.includes('waveBtn') && html.includes('trickBtn'), 'HTML has wave + trick buttons');
});
