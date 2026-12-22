/* Taikuri 3.0 — puhtaan logiikan testit (2026-12-22, Mika: "Rakenna Taikuri 3.0").
   Mallitiedostot ladataan vm-hiekkalaatikkoon kuten main-taikuri-demo.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  TAIKURI30_ID,
  TAIKURI30_SAVE_KEY,
  TAIKURI30_START,
  TAIKURI30_WALK_SPEED_M_S,
  TAIKURI30_RUN_SPEED_M_S,
  buildTaikuri30,
  spellMix,
  wandToHand,
  wandHandPoints,
  bowPose,
  bowAngle,
  victoryPose,
  ripaskaPose,
  gripFingers30,
  moveTaikuri30,
  jumpStep,
  startJump,
  collidesAt,
  taikuri30Step,
  saveTaikuri30,
  loadTaikuri30,
} from './taikuri-3-0-logic01.mjs';
import { buildWizard, cloneParts, gripFingers } from './taikuri-logic01.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const boardDir = path.resolve(dir, '..', 'board-source', 'board', 'liitutaulu');

function loadModel() {
  const el = () => ({ style: {}, classList: { add() {} }, dataset: {}, setAttribute() {}, append() {}, appendChild() {}, addEventListener() {}, querySelector() { return null; } });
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
  return {
    A08a: sandbox.AstralAttachmentD08a,
    D16ZB: sandbox.AstralMagicianModelD16ZB,
    D16W: sandbox.AstralMagicianHandsD16W,
    D16V: sandbox.AstralMagicianD16V,
    City: sandbox.AstralCity,
  };
}
const model = loadModel();
const mean = (pts) => pts.reduce((s, p) => s.map((v, i) => v + p[i] / pts.length), [0, 0, 0]);
const byName = (parts, n) => parts.find((p) => p.name === n);
const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('buildTaikuri30: 106 osaa, parta rinnan etupuolella (ei vartalon läpi)', () => {
  const { wizard, hat } = buildTaikuri30(model);
  assert.equal(wizard.length, 106, `osia ${wizard.length}`);
  assert.equal(TAIKURI30_ID, 'taikuri-3-0');
  // Hatussa ei ole sulkaa.
  assert.ok(!hat.some((p) => /sulka/i.test(p.name || '')), 'hatussa sulka?');
  const beard = byName(wizard, 'Taikurin parta');
  assert.ok(beard, 'parta puuttuu');
  assert.equal(beard.points.length, 36, 'parran pisteet');
  // Parta on rinnan edessä: leuasta (y 1,3) rinnan puoliväliin (y ~0,95).
  const ys = beard.points.map((p) => p[1]);
  assert.ok(Math.min(...ys) > 0.9 && Math.max(...ys) < 1.4, `parran y ${Math.min(...ys)}-${Math.max(...ys)}`);
  const zs = beard.points.map((p) => p[2]);
  assert.ok(Math.min(...zs) > 0.15, `parran z min ${Math.min(...zs)}`);
  // Parta ei leikkaa vartalo-ellipsoidia (keski (0,0.82,0), säteet 0.27/0.45/0.21).
  for (const p of beard.points) {
    const v = (p[0] / 0.27) ** 2 + ((p[1] - 0.82) / 0.45) ** 2 + (p[2] / 0.21) ** 2;
    assert.ok(v > 1.0, `parta vartalon sisällä: ${p} -> ${v}`);
  }
});

test('buildTaikuri30: sauva selässä (viitan takana), pituus säilyy', () => {
  const { wizard } = buildTaikuri30(model);
  const wand = byName(wizard, 'Taikurin sauva');
  assert.ok(wand, 'sauva puuttuu');
  assert.equal(wand.points.length, 2);
  // Viitan selän takapinta on z -0,33 — sauva sen takana.
  assert.ok(wand.points.every((p) => p[2] <= -0.34), `sauvan z ${JSON.stringify(wand.points)}`);
  // Pituus säilyy (0,665 m: sauva on vinottain vyöllä, dx 0,64 + dy 0,18):
  // renderöijä ja loitsu laskevat siitä.
  const len = Math.hypot(...wand.points[1].map((v, i) => v - wand.points[0][i]));
  assert.ok(close(len, 0.665, 0.01), `sauvan pituus ${len}`);
  // Sauva ei osu käsiin (kädet |x| >= 0,27).
  assert.ok(wand.points.every((p) => Math.abs(p[0]) <= 0.2), `sauvan x ${JSON.stringify(wand.points)}`);
  // V1:n sauva on vyöllä edessä — 3.0:n on takana (eri paikka).
  const v1 = buildWizard(model);
  const wand1 = byName(v1.wizard, 'Taikurin sauva');
  assert.ok(wand1.points.every((p) => p[2] > 0.2), 'V1:n sauva ei ole vyöllä edessä?');
});

test('spellMix: veto, osoitus, palautus, kipinä vain osoituksessa', () => {
  const m0 = spellMix(0);
  assert.equal(m0.draw, 0); assert.equal(m0.point, 0); assert.equal(m0.spark, 0); assert.equal(m0.done, false);
  assert.ok(spellMix(0.2).draw > 0.3 && spellMix(0.2).draw < 0.7, 'veto kesken');
  const mid = spellMix(0.7);
  assert.equal(mid.point, 1); assert.ok(mid.spark > 0.5, `kipinä ${mid.spark}`);
  const back = spellMix(1.2);
  assert.equal(back.point, 0); assert.ok(back.back > 0.3, 'palautus kesken');
  assert.equal(spellMix(1.4).done, true);
});

test('wandToHand: sauva selästä käteen ja takaisin', () => {
  const { wizard } = buildTaikuri30(model);
  const live = cloneParts(wizard);
  const back = JSON.parse(JSON.stringify(byName(live, 'Taikurin sauva').points));
  wandToHand(live, 0);
  assert.deepEqual(byName(live, 'Taikurin sauva').points, back, 'k=0 jättää selkään');
  wandToHand(live, 1);
  const hand = wandHandPoints(live);
  assert.ok(hand, 'käden pisteet?');
  const wand = byName(live, 'Taikurin sauva').points;
  // Sauvan alku on kämmenen keskipisteessä (0,01 m tarkkuudella).
  const palm = mean(byName(live, 'Oikea kämmen').points);
  assert.ok(Math.hypot(...wand[0].map((v, i) => v - palm[i])) < 0.01, `sauva ei kämmenessä: ${wand[0]} vs ${palm}`);
  // Puolivälissä sauva on selän ja käden välissä.
  const live2 = cloneParts(wizard);
  wandToHand(live2, 0.5);
  const mid = byName(live2, 'Taikurin sauva').points[0];
  assert.ok(mid[2] > back[0][2] && mid[2] < palm[2] + 0.05, `puoliväli z ${mid[2]}`);
});

test('bowPose: kumarrus taipuu eteen ja palaa (pää + parta mukana)', () => {
  const { wizard } = buildTaikuri30(model);
  const base = cloneParts(wizard);
  const head0 = mean(byName(base, 'Taikurin pää').points);
  const mid = cloneParts(wizard);
  bowPose(mid, 0.5);
  const head1 = mean(byName(mid, 'Taikurin pää').points);
  assert.ok(head1[2] > head0[2] + 0.05, `pää ei taivu eteen: z ${head0[2]} -> ${head1[2]}`);
  assert.ok(head1[1] < head0[1], `pää ei laske: y ${head0[1]} -> ${head1[1]}`);
  assert.ok(close(bowAngle(0), 0) && close(bowAngle(1), 0, 0.01) && bowAngle(0.5) > 20, 'kulma');
  const end = cloneParts(wizard);
  bowPose(end, 1);
  const head2 = mean(byName(end, 'Taikurin pää').points);
  assert.ok(Math.hypot(...head2.map((v, i) => v - head0[i])) < 0.01, 'kumarrus ei palaa');
});

test('victoryPose: kädet ylös, ripaskaPose: jalat sivulle', () => {
  const { wizard } = buildTaikuri30(model);
  const v = cloneParts(wizard);
  victoryPose(v, 0.5);
  const palmR = mean(byName(v, 'Oikea kämmen').points);
  const palmL = mean(byName(v, 'Vasen kämmen').points);
  assert.ok(palmR[1] > 1.5 && palmL[1] > 1.5, `kädet eivät nouse: ${palmR[1]}, ${palmL[1]}`);
  const v0 = cloneParts(wizard);
  victoryPose(v0, 0);
  assert.deepEqual(byName(v0, 'Oikea kämmen').points, byName(wizard, 'Oikea kämmen').points, 't=0 muuttaa?');
  const r = cloneParts(wizard);
  ripaskaPose(r, 0.125); // vaihe π/2: oikea jalka sivulla
  const shoeR = mean(byName(r, 'Oikea kenkä').points);
  const shoeR0 = mean(byName(wizard, 'Oikea kenkä').points);
  assert.ok(Math.abs(shoeR[0] - shoeR0[0]) > 0.01, `jalka ei liiku sivulle: ${shoeR[0]} vs ${shoeR0[0]}`);
});

test('gripFingers30: vahvempi kuin V1:n ote (näkyy pelin koossa)', () => {
  const { wizard } = buildTaikuri30(model);
  const a = cloneParts(wizard);
  gripFingers(a, 'Oikea', 1);
  const b = cloneParts(wizard);
  gripFingers30(b, 'Oikea', 1);
  const tip = (parts) => byName(parts, 'Taikurin Oikea keskisormi nivel 3 · D16W').points[1];
  const d1 = Math.hypot(...tip(a).map((v, i) => v - tip(wizard)[i]));
  const d2 = Math.hypot(...tip(b).map((v, i) => v - tip(wizard)[i]));
  assert.ok(d2 > d1 * 1.5, `3.0:n ote ei ole vahvempi: V1 ${d1.toFixed(3)} vs 3.0 ${d2.toFixed(3)}`);
});

test('moveTaikuri30: kävely 2,2 ja juoksu 4,4 m/s', () => {
  const s0 = { x: 0, z: 0, yaw: 0, moving: false };
  const w = moveTaikuri30(s0, { x: 0, z: 1 }, 1);
  assert.ok(close(w.z, TAIKURI30_WALK_SPEED_M_S, 1e-9), `kävely ${w.z}`);
  const r = moveTaikuri30(s0, { x: 0, z: 1 }, 1, true);
  assert.ok(close(r.z, TAIKURI30_RUN_SPEED_M_S, 1e-9), `juoksu ${r.z}`);
  const stop = moveTaikuri30(s0, { x: 0, z: 0 }, 1);
  assert.equal(stop.moving, false);
});

test('jumpStep: hyppy nousee, putoaa ja laskeutuu maahan', () => {
  let s = startJump({ x: 0, z: 0, y: 0, vy: 0, airborne: false, action: null });
  assert.equal(s.airborne, true); assert.equal(s.vy, 4.5);
  let top = 0, steps = 0;
  while (s.airborne && steps < 200) { s = jumpStep(s, 0.05, 0); top = Math.max(top, s.y); steps++; }
  assert.ok(top > 0.7 && top < 0.95, `hypyn korkeus ${top}`);
  assert.equal(s.airborne, false); assert.equal(s.y, 0); assert.equal(s.vy, 0);
  // Hyppy ei käynnisty ilmassa eikä toiminnon aikana.
  assert.equal(startJump({ ...s, airborne: true }).vy, 0);
  assert.deepEqual(startJump({ ...s, action: { kind: 'spell', t: 0 } }), { ...s, action: { kind: 'spell', t: 0 } });
});

test('collidesAt: rakennus estää, lamppu ja avoin tila eivät', () => {
  const colliders = [
    { min: [0, 0, 0], max: [1, 2, 1], kind: 'building' },
    { min: [5, 0, 5], max: [5.2, 2, 5.2], kind: 'lamp-post' },
  ];
  assert.equal(collidesAt(0.5, 0.5, colliders), true);
  assert.equal(collidesAt(2, 2, colliders), false);
  assert.equal(collidesAt(5.1, 5.1, colliders), false, 'lamppu ei estä');
  assert.equal(collidesAt(0.5, 0.5, []), false);
});

test('taikuri30Step: kävely, juoksu, hyppy, loitsu, ei päällekkäisyyttä', () => {
  const base = { x: 0, z: 0, yaw: 0, y: 0, vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 };
  const env = { groundY: 0, colliders: [] };
  // Kävely etenee, vaihe kasvaa.
  let s = taikuri30Step(base, { move: { x: 0, z: 1 } }, 0.5, env);
  assert.ok(s.z > 1 && s.z < 1.2, `kävely ${s.z}`); assert.ok(s.walkPhase > 0);
  // Juoksu on nopeampi.
  const sr = taikuri30Step(base, { move: { x: 0, z: 1 }, run: true }, 0.5, env);
  assert.ok(sr.z > 2 && sr.z < 2.3, `juoksu ${sr.z}`);
  // Hyppy: ilmassa, toimintoa ei voi aloittaa ilmassa.
  let sj = taikuri30Step(base, { move: { x: 0, z: 1 }, jump: true }, 0.1, env);
  assert.equal(sj.airborne, true);
  sj = taikuri30Step(sj, { move: { x: 0, z: 0 }, action: 'spell' }, 0.1, env);
  assert.equal(sj.action, null, 'loitsu alkoi ilmassa?');
  // Loitsu: käynnistyy maasta, liike pysähtyy, päättyy 1,4 s:ssä.
  let sp = taikuri30Step(base, { move: { x: 0, z: 0 }, action: 'spell' }, 0.1, env);
  assert.equal(sp.action?.kind, 'spell'); assert.equal(sp.moving, false);
  sp = taikuri30Step(sp, { move: { x: 0, z: 1 }, action: 'bow' }, 0.5, env);
  assert.equal(sp.action?.kind, 'spell', 'kumarrus meni loitsun päälle?');
  assert.equal(sp.z, 0, 'liikkui loitsun aikana?');
  for (let i = 0; i < 20; i++) sp = taikuri30Step(sp, { move: { x: 0, z: 0 } }, 0.1, env);
  assert.equal(sp.action, null, 'loitsu ei päättynyt');
  // Törmäys: seinä pysäyttää, liuku sivulle toimii.
  const wall = [{ min: [0, 0, 1], max: [10, 2, 2], kind: 'building' }];
  let sc = taikuri30Step({ ...base, z: 0.5 }, { move: { x: 0, z: 1 } }, 0.5, { groundY: 0, colliders: wall });
  assert.ok(sc.z < 0.7, `käveli seinän läpi: z ${sc.z}`);
  const slide = taikuri30Step({ ...base, x: 0, z: 0.5 }, { move: { x: 1, z: 1 } }, 0.5, { groundY: 0, colliders: wall });
  assert.ok(slide.x > 0.5 && slide.z < 0.7, `liuku ei toimi: ${slide.x}, ${slide.z}`);
});

test('save/load: tallennus säilyy, väärä versio hylätään', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(loadTaikuri30(storage), null);
  assert.equal(saveTaikuri30(storage, { x: 10, z: 20, yaw: 1, spells: 3, emotes: 2 }), true);
  const p = loadTaikuri30(storage);
  assert.equal(p.x, 10); assert.equal(p.z, 20); assert.equal(p.spells, 3); assert.equal(p.emotes, 2);
  assert.ok(JSON.parse(store.get(TAIKURI30_SAVE_KEY)).character === 'taikuri-3-0');
  store.set(TAIKURI30_SAVE_KEY, JSON.stringify({ v: 99, character: 'taikuri-3-0', x: 1, z: 2, yaw: 0 }));
  assert.equal(loadTaikuri30(storage), null, 'väärä versio kelpasi?');
  store.set(TAIKURI30_SAVE_KEY, 'ei-jsonia');
  assert.equal(loadTaikuri30(storage), null, 'rikkinäinen tallenne kelpasi?');
  assert.equal(TAIKURI30_START.x, 20); assert.equal(TAIKURI30_START.z, 46);
});
