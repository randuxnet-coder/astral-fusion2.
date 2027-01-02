/* Taikuri 3.0 — puhtaan logiikan testit (2026-12-22, Mika: "Rakenna Taikuri 3.0").
   Mallitiedostot ladataan vm-hiekkalaatikkoon kuten main-taikuri-demo.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CRANE_TROLLEY, craneTrolleyOffset } from './taikuri-logic01.mjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  TAIKURI30_ID,
  TAIKURI30_SAVE_KEY,
  TAIKURI30_START,
  TAIKURI30_WALK_SPEED_M_S,
  TAIKURI30_RUN_SPEED_M_S,
  TAIKURI30_COAT_NAVY,
  TAIKURI30_BOOT_BROWN,
  TAIKURI30_BEARD_GREY,
  TAIKURI30_CRYSTAL_BLUE,
  TAIKURI30_GOLD,
  TAIKURI30_WAND_LENGTH_M,
  buildTaikuri30,
  spellMix,
  wandToHand,
  wandHandPoints,
  recenterWandDecorations,
  bowPose,
  bowAngle,
  victoryPose,
  ripaskaPose,
  gripFingers30,
  moveTaikuri30,
  jumpStep,
  startJump,
  collidesAt,
  resolveWizardMove,
  taikuri30Step,
  saveTaikuri30,
  loadTaikuri30,
  resolveInitialCharacterId,
  saveLastCharacter,
  loadLastCharacter,
} from './taikuri-3-0-logic01.mjs';
import { moveWizard, saveTaikuri, loadTaikuri, TAIKURI_SAVE_KEY } from './taikuri-logic01.mjs';
import {
  buildWizard,
  cloneParts,
  gripFingers,
  walkPose,
  sitPose,
  CRANE_CAB,
  CRANE_PLATFORM,
  CRANE_HOOK,
  isCabDoorNear,
  craneDoorAt,
  slewStep,
  isCraneAligned,
  hookStep,
  hookLoadY,
  cabStickTilts,
  climbStep,
  isOnCranePlatform,
} from './taikuri-logic01.mjs';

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

test('resolveInitialCharacterId: ?hahmo=taikuri-3-0 valitsee uuden taikurin suoraan (etusivun kortti 2026-12-23); oletus 3.0 (2026-12-25)', () => {
  assert.equal(resolveInitialCharacterId(null, 'taikuri-3-0'), TAIKURI30_ID);
  assert.equal(resolveInitialCharacterId({ x: 20, z: 46 }, 'taikuri-3-0'), TAIKURI30_ID);
  assert.equal(resolveInitialCharacterId({ x: 20, z: 46 }, null), TAIKURI30_ID);
  assert.equal(resolveInitialCharacterId(null, null), TAIKURI30_ID);
  assert.equal(resolveInitialCharacterId({ x: 20, z: 46 }, 'taikuri'), 'taikuri');
  assert.equal(resolveInitialCharacterId(null, 'lohikaarme'), TAIKURI30_ID);
});

test('resolveInitialCharacterId: viimeksi pelattu hahmo voittaa tallennetun 3.0:n (korjauskierros 2)', () => {
  // V1 pelattu viimeksi + 3.0-tallenne olemassa → V1 (ennen: 3.0).
  assert.equal(resolveInitialCharacterId({ x: 2, z: 1 }, null, 'taikuri'), 'taikuri');
  // 3.0 pelattu viimeksi, ei tallennetta → 3.0.
  assert.equal(resolveInitialCharacterId(null, null, TAIKURI30_ID), TAIKURI30_ID);
  // ?hahmo-parametri voittaa viimeksi pelatun.
  assert.equal(resolveInitialCharacterId({ x: 2, z: 1 }, 'taikuri-3-0', 'taikuri'), TAIKURI30_ID);
  assert.equal(resolveInitialCharacterId({ x: 2, z: 1 }, 'taikuri', TAIKURI30_ID), 'taikuri');
  // Virheellinen viimeksi pelattu ei vaikuta → oletus 3.0 (2026-12-25).
  assert.equal(resolveInitialCharacterId({ x: 2, z: 1 }, null, 'lohikaarme'), TAIKURI30_ID);
  assert.equal(resolveInitialCharacterId(null, null, 'lohikaarme'), TAIKURI30_ID);
});

test('viimeksi pelattu hahmo: tallennus + lataus (korjauskierros 2)', () => {
  const store = new Map();
  const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  assert.equal(loadLastCharacter(storage), null);
  saveLastCharacter(storage, 'taikuri');
  assert.equal(loadLastCharacter(storage), 'taikuri');
  saveLastCharacter(storage, TAIKURI30_ID);
  assert.equal(loadLastCharacter(storage), TAIKURI30_ID);
  // Virheellinen arvo ei tallennu / ei lataudu.
  saveLastCharacter(storage, 'lohikaarme');
  assert.equal(loadLastCharacter(storage), TAIKURI30_ID);
  const bad = { getItem: () => 'lohikaarme' };
  assert.equal(loadLastCharacter(bad), null);
});

test('buildTaikuri30: 118 osaa, pitkä harmaa parta rintaan asti, tummansininen takki (referenssi 2026-12-23)', () => {
  const { wizard, hat } = buildTaikuri30(model);
  assert.equal(wizard.length, 118, `osia ${wizard.length}`);
  assert.equal(TAIKURI30_ID, 'taikuri-3-0');
  // Hatussa ei ole sulkaa.
  assert.ok(!hat.some((p) => /sulka/i.test(p.name || '')), 'hatussa sulka?');
  // Pitkä harmaa parta: 3 ovaalia leuasta (y 1,37) rinnan
  // puoliväliin (y 0,72) — ei pieni tumma tupsu.
  const beards = wizard.filter((p) => /^Taikurin parta/.test(p.name || ''));
  assert.equal(beards.length, 3, 'parran osat');
  for (const b of beards) {
    assert.equal(b.color, TAIKURI30_BEARD_GREY, 'parran väri');
    assert.equal(b.points.length, 36, 'parran pisteet');
  }
  const allYs = beards.flatMap((b) => b.points.map((p) => p[1]));
  assert.ok(Math.min(...allYs) > 0.7 && Math.min(...allYs) < 0.75, `parran ala ${Math.min(...allYs)}`);
  assert.ok(Math.max(...allYs) > 1.35 && Math.max(...allYs) < 1.4, `parran ylä ${Math.max(...allYs)}`);
  const allZs = beards.flatMap((b) => b.points.map((p) => p[2]));
  assert.ok(Math.min(...allZs) > 0.15, `parran z min ${Math.min(...allZs)}`);
  // Parta ei leikkaa vartalo-ellipsoidia (keski (0,0.82,0), säteet 0.27/0.45/0.21).
  for (const b of beards) for (const p of b.points) {
    const v = (p[0] / 0.27) ** 2 + ((p[1] - 0.82) / 0.45) ** 2 + (p[2] / 0.21) ** 2;
    assert.ok(v > 1.0, `parta vartalon sisällä: ${p} -> ${v}`);
  }
  // Takki + housut tummansinisiä, kengät ruskeat, olkapoletit
  // kultaa, punaiset koristeet rinnassa, saappaan kultareuna.
  assert.equal(byName(wizard, 'Taikurin vartalo').color, TAIKURI30_COAT_NAVY, 'takki');
  assert.equal(byName(wizard, 'Oikea jalka').color, TAIKURI30_COAT_NAVY, 'housut');
  assert.equal(byName(wizard, 'Oikea kenkä').color, TAIKURI30_BOOT_BROWN, 'kengät');
  // Olkapoletit ovat viitan kultaiset olkasiivet (FAIL-kierros
  // 2026-12-23): isot, olkapäiden päällä, joka suunnasta kultaa.
  // Aiemmat pienet kiekot olivat kokonaan siipien sisällä (36/36
  // pistettä viittaellipsoidin sisällä), joten olka luki
  // violettina — kiekot poistettu, siivet nimetty olkapoleteiksi.
  for (const side of ['oikea', 'vasen']) {
    const ep = byName(wizard, `Taikurin olkapoletti ${side}`);
    assert.ok(ep, `olkapoletti ${side} puuttuu`);
    assert.equal(ep.color, TAIKURI30_GOLD, 'olkapoletti ei ole kultainen?');
    const xs = ep.points.map((p) => p[0]);
    const ys = ep.points.map((p) => p[1]);
    assert.ok(Math.max(...xs) - Math.min(...xs) > 0.3, `olkapoletti liian kapea: ${Math.max(...xs) - Math.min(...xs)}`);
    assert.ok(Math.max(...ys) > 1.24, `olkapoletti ei kohoa olkapään yli: ${Math.max(...ys)}`);
    assert.ok(Math.max(...xs.map(Math.abs)) > 0.45, 'olkapoletti ei ulotu olkapään sivulle?');
  }
  assert.ok(!wizard.some((p) => /^Taikurin viitta hartia/.test(p.name || '')), 'viitan siipi jäi nimeämättä?');
  // Viitan selkäosa säilyy tummanviolettina — vain siivet muuttuivat kullaksi.
  assert.equal(byName(wizard, 'Taikurin viitta selkä').color, '#2a1650', 'viitan selkä muuttui?');
  assert.ok(byName(wizard, 'Taikurin puku koriste oikea'), 'rintakoriste puuttuu');
  assert.ok(byName(wizard, 'Oikea saappaan reuna'), 'saappaan reuna puuttuu');
  // V1 säilyy ennallaan: violetti takki, 105 osaa, tumma tupsu.
  const v1 = buildWizard(model);
  assert.equal(v1.wizard.length, 105, 'V1:n osat');
  assert.equal(byName(v1.wizard, 'Taikurin vartalo').color, '#633ca0', 'V1:n takki');
  assert.equal(byName(v1.wizard, 'Taikurin viitta hartia oikea').color, '#2a1650', 'V1:n viitta muuttui?');
  assert.ok(!v1.wizard.some((p) => /olkapoletti|sauvan/.test(p.name || '')), 'V1:llä koristeita?');
});

test('buildTaikuri30: pitkä koristesauva selässä (kristalli, renkaat, kivet)', () => {
  const { wizard } = buildTaikuri30(model);
  const wand = byName(wizard, 'Taikurin sauva');
  assert.ok(wand, 'sauva puuttuu');
  assert.equal(wand.points.length, 2);
  // Viitan selän takapinta on z -0,33 — sauva sen takana.
  assert.ok(wand.points.every((p) => p[2] <= -0.34), `sauvan z ${JSON.stringify(wand.points)}`);
  // Pitkä sauva (1,3 m, olalta polven alle) — ei V1:n 0,665 m tikku.
  const len = Math.hypot(...wand.points[1].map((v, i) => v - wand.points[0][i]));
  assert.ok(close(len, TAIKURI30_WAND_LENGTH_M, 0.01), `sauvan pituus ${len}`);
  assert.equal(wand.color, TAIKURI30_BOOT_BROWN, 'sauvan väri');
  assert.equal(wand.width, 0.02, 'sauvan paksuus');
  // Sauva ei osu käsiin (kädet |x| >= 0,27).
  assert.ok(wand.points.every((p) => Math.abs(p[0]) <= 0.2), `sauvan x ${JSON.stringify(wand.points)}`);
  // Koristeet: 3 kultarengasta, vihreä + sininen kivi, sininen
  // kristalli kärjessä (wandT 1,06 = kärjen jatkeena).
  for (const n of ['Taikurin sauvan rengas 1', 'Taikurin sauvan rengas 2', 'Taikurin sauvan rengas 3',
    'Taikurin sauvan kivi vihreä', 'Taikurin sauvan kivi sininen', 'Taikurin sauvan kristalli']) {
    assert.ok(byName(wizard, n), `${n} puuttuu`);
  }
  const crystal = byName(wizard, 'Taikurin sauvan kristalli');
  assert.equal(crystal.color, TAIKURI30_CRYSTAL_BLUE, 'kristallin väri');
  const cc = mean(crystal.points);
  const dir = wand.points[1].map((v, i) => v - wand.points[0][i]);
  const along = cc.map((v, i) => v - wand.points[0][i]).reduce((s, v, i) => s + v * dir[i], 0) / len;
  assert.ok(along > len * 0.95 && along < len * 1.15, `kristalli ei kärjessä: ${along} vs ${len}`);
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

test('spellMix: sauva kädessä koko osoitusvaiheen (0,4–1,0 s) — ajoitettu selaintarkistus (2026-12-23)', () => {
  // Loitsun kerroin k = draw * (1 - back): 1 koko osoituksen ajan,
  // 0 vasta palautuksen lopussa. Selaintarkistuksen 4 kuvaa otettiin
  // osoitusvaiheen jälkeen, jolloin sauva oli jo selässä — siksi
  // loitsu näytti puuttuvan, vaikka polku on kytketty oikein.
  const k = (t) => { const m = spellMix(t); return m.draw * (1 - m.back); };
  for (const t of [0.4, 0.7, 0.99]) assert.ok(Math.abs(k(t) - 1) < 1e-9, `sauva ei kädessä t=${t}: k=${k(t)}`);
  assert.ok(k(1.2) > 0.2 && k(1.2) < 0.8, `palautus kesken t=1,2: k=${k(1.2)}`);
  assert.equal(k(1.4), 0, 'sauva ei palannut selkään?');
  // Kipinä vain osoituksessa (0,4–1,0), ei vedossa eikä palautuksessa.
  assert.equal(spellMix(0.2).spark, 0, 'kipinä vedossa?');
  assert.ok(spellMix(0.7).spark > 0.5, 'kipinä ei pala osoituksessa?');
  assert.equal(spellMix(1.2).spark, 0, 'kipinä palautuksessa?');
});

test('V1:n heilautus: sauva käteen, viitan auringot pysyvät selässä — V1:n sauvassa ei ole koristeita (2026-12-23)', () => {
  const v1 = buildWizard(model);
  // V1:llä ei ole wandT-osia: recenterWandDecorations on no-op.
  assert.ok(!v1.wizard.some((p) => typeof p.wandT === 'number'), 'V1:llä wandT-osia?');
  const live = cloneParts(v1.wizard);
  // Vertailu sarjallistettuna: pisteet ovat vm-hiekkalaatikon
  // taulukoita, joiden prototyyppi eroaa pääsäikeen / JSONin
  // taulukoista — syvävertailu on prototyyppiherkkä ja käyttäytyy
  // eri tavalla eri Node-versioilla (kaatui Vercelin buildissa).
  const before = cloneParts(v1.wizard);
  recenterWandDecorations(live);
  assert.equal(JSON.stringify(live), JSON.stringify(before), 'recenter muutti V1:n osia?');
  // Heilautus (D16V wave, 1,1 s): sauva nousee käteen.
  const waved = cloneParts(v1.wizard);
  model.D16V.pose(waved, { clip: 'wave' }, 1.1);
  recenterWandDecorations(waved);
  const wand = byName(waved, 'Taikurin sauva');
  const palm = mean(byName(waved, 'Oikea kämmen').points);
  assert.ok(Math.hypot(...wand.points[0].map((v, i) => v - palm[i])) < 0.05, `sauva ei kämmenessä heilautuksessa: ${wand.points[0]} vs ${palm}`);
  // Viitan kultaiset auringot pysyvät selässä (z -0,315) — ne ovat
  // viitan koristeita, eivät sauvan: heilautus ei siirrä niitä.
  // Selaintarkistuksen "koristeet jäivät selkään" oli tämä: V1:n
  // sauva on paljas kultaviiva, eikä sillä ole seurattavia osia.
  for (const side of ['oikea', 'vasen']) {
    const sun = byName(waved, `Taikurin viitta aurinko ${side}`);
    const sun0 = byName(v1.wizard, `Taikurin viitta aurinko ${side}`);
    assert.equal(JSON.stringify(sun.points), JSON.stringify(sun0.points), `aurinko ${side} liikkui heilautuksessa?`);
  }
});

test('wandToHand: sauva selästä käteen ja takaisin', () => {
  const { wizard } = buildTaikuri30(model);
  const live = cloneParts(wizard);
  const back = JSON.parse(JSON.stringify(byName(live, 'Taikurin sauva').points));
  wandToHand(live, 0);
  assert.equal(JSON.stringify(byName(live, 'Taikurin sauva').points), JSON.stringify(back), 'k=0 jättää selkään');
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
  // Koristeet seuraavat sauvaa käteen: kristalli on kärjessä myös
  // kädessä (loitsun visuaali), renkaat sauvan akselilla.
  const crystal = byName(live, 'Taikurin sauvan kristalli');
  const cc = mean(crystal.points);
  const tip = byName(live, 'Taikurin sauva').points[1];
  assert.ok(Math.hypot(...cc.map((v, i) => v - tip[i])) < 0.12, `kristalli ei kärjessä kädessä: ${cc} vs ${tip}`);
  const ring = byName(live, 'Taikurin sauvan rengas 2');
  const rc = mean(ring.points);
  const w0 = byName(live, 'Taikurin sauva').points[0];
  const w1 = byName(live, 'Taikurin sauva').points[1];
  const len2 = Math.hypot(...w1.map((v, i) => v - w0[i]));
  const t = rc.map((v, i) => v - w0[i]).reduce((s, v, i) => s + v * (w1[i] - w0[i]), 0) / (len2 * len2);
  const closest = w0.map((v, i) => v + (w1[i] - v) * t);
  assert.ok(Math.hypot(...rc.map((v, i) => v - closest[i])) < 0.01, `rengas irtosi akselilta: ${rc} vs ${closest}`);
  // Pelkkä uudelleenkeskitys (heilautus): sauva kädessä, koristeet
  // akselille — ilman wandToHandiakin.
  const live3 = cloneParts(wizard);
  const wand3 = byName(live3, 'Taikurin sauva');
  wand3.points = [palm, palm.map((v, i) => v + (wand3.points[1][i] - wand3.points[0][i]))];
  recenterWandDecorations(live3);
  const cc3 = mean(byName(live3, 'Taikurin sauvan kristalli').points);
  const tip3 = byName(live3, 'Taikurin sauva').points[1];
  assert.ok(Math.hypot(...cc3.map((v, i) => v - tip3[i])) < 0.12, 'uudelleenkeskitys ei vienyt kristallia kärkeen');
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
  assert.equal(JSON.stringify(byName(v0, 'Oikea kämmen').points), JSON.stringify(byName(wizard, 'Oikea kämmen').points), 't=0 muuttaa?');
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

test("Taikuri 3.0 continuous walk updates world position and gait across frames", () => {
  const env = { groundY: 0 };
  let state = { x: 0, z: 0, yaw: 0, y: 0, vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 };
  const startZ = state.z;
  for (let i = 0; i < 10; i++) state = taikuri30Step(state, { move: { x: 0, z: 1 } }, 0.05, env);
  assert.ok(state.z > startZ + 1, `world position advances over repeated frames: z=${state.z}`);
  assert.equal(state.moving, true);
  assert.ok(state.walkPhase > 0, "gait phase follows actual travelled distance");
  assert.ok(state.walkAmp > 0.9, "walk animation reaches a stable stride amplitude");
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
  // Törmäys: seinä pysäyttää, liuku sivulle toimii. Pyyhkäisty
  // tarkistus päästää seinän pintaan asti (z 0,7 = seinä − säde);
  // 0,71 sallii liukulukuvirheen, ei seinän läpi kävelyä.
  const wall = [{ min: [0, 0, 1], max: [10, 2, 2], kind: 'building' }];
  let sc = taikuri30Step({ ...base, z: 0.5 }, { move: { x: 0, z: 1 } }, 0.5, { groundY: 0, colliders: wall });
  assert.ok(sc.z < 0.71, `käveli seinän läpi: z ${sc.z}`);
  const slide = taikuri30Step({ ...base, x: 0, z: 0.5 }, { move: { x: 1, z: 1 } }, 0.5, { groundY: 0, colliders: wall });
  assert.ok(slide.x > 0.5 && slide.z < 0.71, `liuku ei toimi: ${slide.x}, ${slide.z}`);
});

test('saappaan reuna seuraa kenkää kävelyssä ja ripaskassa (3.0)', () => {
  const { wizard } = buildTaikuri30(model);
  const dist = (parts, a, b) => {
    const pa = mean(byName(parts, a).points);
    const pb = mean(byName(parts, b).points);
    return Math.hypot(...pa.map((v, i) => v - pb[i]));
  };
  const moved = (before, after, n) => {
    const p0 = mean(byName(before, n).points);
    const p1 = mean(byName(after, n).points);
    return Math.hypot(...p1.map((v, i) => v - p0[i]));
  };
  for (const [pose, arg] of [['walk', null], ['ripaska', 0.125]]) {
    const base = cloneParts(wizard);
    const p = cloneParts(wizard);
    if (pose === 'walk') walkPose(p, 1.0, 1);
    else ripaskaPose(p, arg);
    for (const side of ['Oikea', 'Vasen']) {
      // Reuna liikkuu kengän mukana (ei jää paikalleen) ja sen
      // etäisyys kengästä säilyy (jäykkä siirto, ei irtoamista).
      // Huom: reuna on lähempänä lonkkaa kuin kenkä, joten sen
      // siirtymä on pienempi — samaa siirtymää ei voi vaatia.
      assert.ok(moved(base, p, side + ' saappaan reuna') > 0.01, `${pose} ${side}: reuna ei liikkunut`);
      assert.ok(Math.abs(dist(p, side + ' kenkä', side + ' saappaan reuna') - dist(base, side + ' kenkä', side + ' saappaan reuna')) < 0.02,
        `${pose} ${side}: reunan etäisyys kengästä muuttui`);
    }
  }
  // V1:llä reunaa ei ole — walkPose ei kaadu eikä lisää osia.
  const v1 = buildWizard(model).wizard;
  assert.equal(v1.length, 105);
  walkPose(v1, 1.0, 1);
  assert.equal(v1.length, 105, 'V1:n osamäärä muuttui?');
});

test('ohjaamo 3.0:lla: kiipeä, ohjaamoon, käännä, koukku — kurkityökalu toimii myös 3.0-hahmolla (2026-12-23)', () => {
  // 3.0 käyttää kartalla samaa ohjaamotilaa kuin V1 (mode cab,
  // climbStep, slewStep, hookStep — hahmosta riippumattomia).
  // Kiipeäminen: tikkaat ylös 1 m/s, tasanne y 40,25.
  const s0 = { x: 152, z: 68.28, y: 0.8, climbPhase: 0, moving: false };
  const sTop = climbStep(s0, { up: 1 }, 40);
  assert.ok(close(sTop.y, CRANE_PLATFORM.y, 0.01), `yläpää: y ${sTop.y}`);
  assert.ok(sTop.atTop, 'ei ylhäällä?');
  // Tasanteelta ovelle: ovi on tasanteella, sisään pääsee.
  assert.ok(isOnCranePlatform(CRANE_CAB.doorX, CRANE_CAB.doorZ), 'ovi ei ole tasanteella?');
  assert.ok(isCabDoorNear(151.25, 68.3), 'oven edestä ei pääse sisään?');
  assert.equal(CRANE_CAB.floorY, CRANE_PLATFORM.y, 'ohjaamon lattia = tasanteen pinta');
  // Kääntö ohjaamosta: vasen tikku / A-D, 0,25 rad/s, ulosmeno
  // vain kohdallaan (±0,35 rad).
  assert.ok(close(slewStep(0, 1, 4), 1.0), 'kääntö 4 s');
  assert.ok(isCraneAligned(0) && isCraneAligned(0.3) && !isCraneAligned(0.36), 'ulosmenoraja');
  const d90 = craneDoorAt(Math.PI / 2);
  assert.ok(!isCabDoorNear(151.25, 68.3, d90), '90° käännössä ovi ei ole tasanteella');
  // Koukku ohjaamosta: oikea tikku / W-S, 1,0 m/s, rajat 4,0–42,0 m,
  // kuorma seuraa 3,0 m plokin alla, diag-arvot muuttuvat.
  const y0 = CRANE_HOOK.hookY0;
  const yUp = hookStep(y0, 1, 5);
  assert.ok(close(yUp, y0 + 5), `koukku ylös: ${yUp}`);
  assert.ok(close(hookLoadY(yUp), hookLoadY(y0) + 5), 'kuorma ei seurannut?');
  assert.ok(close(hookStep(y0, -1, 40), CRANE_HOOK.hookMinY), 'koukku alas rajalle');
  assert.ok(close(hookStep(y0, 1, 40), CRANE_HOOK.hookMaxY), 'koukku ylös rajalle');
  const tilts = cabStickTilts(-1, 1);
  assert.ok(close(tilts.left, -0.35) && close(tilts.right, 0.35), 'tikut eivät kallistu?');
  // 3.0:n hahmo mahtuu ohjaamoon: istuma-asento (sitPose) ei
  // kaadu 3.0:n osilla, sauva on selässä myös istuessa, ja
  // saappaan reuna seuraa kenkää (se näkyy ohjaamossa).
  const { wizard } = buildTaikuri30(model);
  const dist = (parts, a, b) => {
    const pa = mean(byName(parts, a).points);
    const pb = mean(byName(parts, b).points);
    return Math.hypot(...pa.map((v, i) => v - pb[i]));
  };
  const d0 = { Oikea: dist(wizard, 'Oikea kenkä', 'Oikea saappaan reuna'), Vasen: dist(wizard, 'Vasen kenkä', 'Vasen saappaan reuna') };
  const live = cloneParts(wizard);
  sitPose(live);
  const wand = byName(live, 'Taikurin sauva');
  assert.ok(wand.points.every((p) => p[2] < 0), 'sauva ei ole selässä istuessa?');
  for (const side of ['Oikea', 'Vasen']) {
    assert.ok(Math.abs(dist(live, side + ' kenkä', side + ' saappaan reuna') - d0[side]) < 0.02,
      `${side}: reunan etäisyys kengästä muuttui istuessa`);
  }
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

test('resolveWizardMove: ohut seinä ei jää yhden framen siirron väliin (tunnelointi)', () => {
  // 0,1 m paksu seinä (z 1..1,1); yhden framen juoksusiirto
  // puhelimen FPS:llä (dt 0,07, 4,4 m/s) on 0,31 m — vanha
  // loppupisteen tarkistus hyppäsi seinän yli.
  const thinWall = [{ min: [-10, 0, 1], max: [10, 2, 1.1], kind: 'building' }];
  const r = resolveWizardMove(0, 0.5, 0, 0.81, thinWall);
  assert.ok(r.z <= 0.71, `tunneloi seinän läpi: z ${r.z}`);
  assert.ok(r.z > 0.5, 'ei edennyt seinään asti');
  assert.equal(r.moved, true);
  // Täysin seinää vasten: ei läpi seinästä — taikuri liukuu
  // seinää pitkin sivulle (korjauskierros 5) sen sijaan että
  // pysähtyisi kuolleena, mutta pysyy seinän eteläpuolella.
  const stuck = resolveWizardMove(0, 0.7, 0, 1.01, thinWall);
  assert.ok(stuck.z <= 0.71, `työntyi seinään: z ${stuck.z}`);
  assert.ok(Math.abs(stuck.x) > 0.01, `ei liukunut seinää pitkin: x ${stuck.x}`);
  assert.ok(!collidesAt(stuck.x, stuck.z, thinWall), 'päätyi seinän sisään');
  // Ilman esteitä: täysi siirto läpi; paikallaan: moved false.
  assert.deepEqual(resolveWizardMove(0, 0.5, 0, 0.81, []), { x: 0, z: 0.81, moved: true });
  assert.deepEqual(resolveWizardMove(0, 0.5, 0, 0.5, thinWall), { x: 0, z: 0.5, moved: false });
});

test('resolveWizardMove: liuku seinää pitkin, ulos esteen sisältä', () => {
  const wall = [{ min: [0, 0, 1], max: [10, 2, 2], kind: 'building' }];
  // Viistoon seinään: x etenee, z pysyy seinän eteläpuolella.
  const slide = resolveWizardMove(0, 0.5, 0.8, 1.3, wall);
  assert.ok(slide.x > 0.5, `liuku ei etene: x ${slide.x}`);
  assert.ok(slide.z <= 0.71, `liuku meni seinän läpi: z ${slide.z}`);
  // Esteen sisältä lähdettäessä liike ulos sallitaan (ei jumiin).
  const out = resolveWizardMove(0.5, 1.5, 0.5, 0.5, wall);
  assert.ok(out.z < 1, `ei päässyt ulos esteestä: z ${out.z}`);
  assert.equal(out.moved, true);
});

test('resolveWizardMove (korjauskierros 5, bugi 1): akselin suuntainen liike reunaa vasten liukuu sivulle', () => {
  // Patsaan jalusta (oikea geometria: x -1,8..7,8, z 0,2..9,8,
  // päällä y 0,5; torilla 0,06): nousu 0,44 m > maxStepUp 0,35.
  const groundYAt = (x, z) => (x >= -1.8 && x <= 7.8 && z >= 0.2 && z <= 9.8 ? 0.5 : 0.06);
  // Ruutu kerrallaan (joystick, 15 FPS, 0,147 m/ruutu) kuten peli
  // kutsuu: ennen korjausta taikuri pysähtyi yhden ruudun jälkeen
  // kohtaan (4, 0,147) — (px,z) oli nykyinen sijainti (no-op) ja
  // (x,pz) oli estetty liike itse. Nyt se liukuu jalustan
  // eteläreunaa pitkin sivulle ja jatkaa etelään reunan ohi.
  let cx = 4, cz = 0;
  for (let i = 0; i < 200; i++) {
    const step = resolveWizardMove(cx, cz, cx, cz + 0.147, [], { groundYAt });
    cx = step.x; cz = step.z;
  }
  assert.ok(Math.abs(cx - 4) > 2, `ei liukunut sivulle: x ${cx}`);
  assert.ok(cz > 2, `ei päässyt etelään reunan ohi: z ${cz}`);
  assert.equal(groundYAt(cx, cz), 0.06, 'päätyi jalustan päälle');
  // Yksi pitkä kutsu: liikkuu, eikä kiipeä jalustalle.
  const r = resolveWizardMove(4, 0, 4, 10, [], { groundYAt });
  assert.equal(r.moved, true, 'pitkä kutsu ei liikkunut lainkaan');
  assert.equal(groundYAt(r.x, r.z), 0.06, 'pitkä kutsu päätyi jalustan päälle');
});

test('resolveWizardMove (korjauskierros 5, bugi 1): akselin suuntainen liike seinää vasten liukuu seinää pitkin', () => {
  // Ruutu kerrallaan (15 FPS) suoraan etelään seinää vasten:
  // ennen korjausta taikuri pysähtyi kuolleena — liuku oli no-op.
  // Nyt se liukuu seinää pitkin sivulle, eikä mene seinän läpi.
  const wall = [{ min: [-10, 0, 1], max: [10, 2, 2], kind: 'building' }];
  let cx = 0, cz = 0.5;
  for (let i = 0; i < 20; i++) {
    const step = resolveWizardMove(cx, cz, cx, cz + 0.147, wall);
    cx = step.x; cz = step.z;
  }
  assert.ok(Math.abs(cx) > 0.5, `ei liukunut seinää pitkin: x ${cx}`);
  assert.ok(cz <= 0.71, `liuku meni seinän läpi: z ${cz}`);
  assert.ok(!collidesAt(cx, cz, wall), 'päätyi seinän sisään');
  // Täysin seinää vasten, molemmat sivut tukossa: ei liikettä.
  const pocket = [
    { min: [-10, 0, 1], max: [10, 2, 2], kind: 'building' },
    { min: [-0.4, 0, -10], max: [-0.3, 2, 1], kind: 'building' },
    { min: [0.3, 0, -10], max: [0.4, 2, 1], kind: 'building' },
  ];
  const stuck = resolveWizardMove(0, 0.7, 0, 5, pocket);
  assert.equal(stuck.moved, false, 'liikkui vaikka joka suunta tukossa');
  assert.ok(Math.abs(stuck.x) < 1e-9 && Math.abs(stuck.z - 0.7) < 1e-9, `liikkui taskussa: (${stuck.x}, ${stuck.z})`);
});

test('collidesAt: y-tietoinen — podium estää torilla, ei terassilla', () => {
  const podium = [{ id: 'cathedral:podium', min: [-43, 0, -86], max: [11, 7, -55.6], kind: 'building' }];
  const church = [{ id: 'cathedral:body', min: [-34, 7.25, -81.5], max: [2, 22.7, -62.5], kind: 'building' }];
  // Torilla (y 0,06): podium estää.
  assert.equal(collidesAt(0, -70, podium, 0.3, 0.06), true);
  // Terassilla (y 7,25): podium (y 0..7) ei estä — taikuri seisoo sen päällä.
  assert.equal(collidesAt(0, -70, podium, 0.3, 7.25), false);
  // Kirkkorakennus estää terassillakin (y 7,25..22,7).
  assert.equal(collidesAt(-16, -70, church, 0.3, 7.25), true);
  // Ilman y:tä vanha käytös (vain x/z): podium estää myös terassin kohdalla.
  assert.equal(collidesAt(0, -70, podium), true);
});

test('resolveWizardMove: terassin sivulta kävely pysähtyy muuriin (podium)', () => {
  const podium = [{ id: 'cathedral:podium', min: [-43, 0, -86], max: [11, 7, -55.6], kind: 'building' }];
  const groundYAt = (x, z) => (x >= -43.5 && x <= 11.5 && z >= -86.5 && z <= -55.1 ? 7.25 : 0.06);
  // Torilta (y 0,06) pohjoiseen kohti terassia: reuna + muuri pysäyttävät.
  const r = resolveWizardMove(0, -50, 0, -60, podium, { groundYAt });
  assert.ok(r.z > -55.3, `käveli muurin läpi terassin alle: z ${r.z}`);
  assert.ok(!collidesAt(r.x, r.z, podium, 0.3, groundYAt(r.x, r.z)), 'päätyi podiumin sisään');
  // Terassin päällä (y 7,25) kävely onnistuu: podium ei estä.
  const onTerrace = resolveWizardMove(0, -70, 0, -72, podium, { groundYAt });
  assert.ok(Math.abs(onTerrace.z - -72) < 1e-9, `terassilla kävely estyi podiumiin: z ${onTerrace.z}`);
});

test('taikuri30Step: juoksu matalalla FPS:llä ei tunneloi ohutta seinää', () => {
  const base = { x: 0, z: 0, yaw: 0, y: 0, vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 };
  const thinWall = [{ min: [-10, 0, 1], max: [10, 2, 1.1], kind: 'building' }];
  const env = { groundY: 0, colliders: thinWall };
  // 20 framea juoksua dt 0,07 (15 FPS): 0,31 m/frame kohti seinää.
  let s = { ...base, z: 0.5 };
  for (let i = 0; i < 20; i++) s = taikuri30Step(s, { move: { x: 0, z: 1 }, run: true }, 0.07, env);
  assert.ok(s.z <= 0.71, `juoksi seinän läpi: z ${s.z}`);
  assert.ok(s.z > 0.5, 'ei edennyt seinään asti');
  // Pitkä painallus rakennuksen läpi kulkevalla reitillä:
  // suora linja rakennuksen läpi — taikuri pysähtyy seinään, ei päädy sisään.
  const building = [{ min: [-5, 0, 5], max: [5, 10, 15], kind: 'building' }];
  let w = { ...base, x: 0, z: 0 };
  for (let i = 0; i < 100; i++) w = taikuri30Step(w, { move: { x: 0, z: 1 } }, 0.05, { groundY: 0, colliders: building });
  assert.ok(w.z <= 4.71, `käveli rakennuksen läpi: z ${w.z}`);
  assert.ok(!collidesAt(w.x, w.z, building), 'päätyi rakennuksen sisään');
});

test('taikuri30Step: hyppy seinää vasten ei laskeudu seinän sisään', () => {
  const base = { x: 0, z: 0, yaw: 0, y: 0, vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 };
  const wall = [{ min: [-10, 0, 1], max: [10, 2, 2], kind: 'building' }];
  const env = { groundY: 0, colliders: wall };
  // Hyppy kohti seinää juosten: ilma + laskeutuminen.
  let s = taikuri30Step({ ...base, z: 0.5 }, { move: { x: 0, z: 1 }, run: true, jump: true }, 0.07, env);
  for (let i = 0; i < 30 && s.airborne; i++) s = taikuri30Step(s, { move: { x: 0, z: 1 }, run: true }, 0.07, env);
  assert.equal(s.airborne, false, 'hyppy ei laskeutunut');
  assert.ok(s.z <= 0.71, `hyppy laskeutui seinän sisään: z ${s.z}`);
  assert.ok(!collidesAt(s.x, s.z, wall), 'laskeutui seinän sisään');
});

test('taikuri30Step: portaat — y seuraa askelmia, hyppy laskeutuu portaalle', () => {
  // Porrasprofiili (tynkä): askelmat 0,55 m välein z -33..-47.
  const stairY = (x, z) => {
    if (x < -39 || x > 7 || z > -32.58 || z < -48) return 0.06;
    return Math.max(0.55, Math.ceil((-32.58 - z) / 1.7) * 0.55);
  };
  const stairsAt = (x, z) => stairY(x, z) > 0.06;
  const base = { x: -16, z: -30, yaw: 0, y: 0.06, vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 };
  const env = { groundYAt: stairY, stairsAt, colliders: [] };
  // Kävely portaat ylös (joystick): y nousee askelma kerrallaan, ei leiju eikä uppoa.
  let s = { ...base };
  for (let i = 0; i < 200; i++) s = taikuri30Step(s, { move: { x: 0, z: -1 } }, 0.05, env);
  assert.ok(s.z < -47, `ei kiivennyt portaita: z ${s.z}`);
  assert.ok(Math.abs(s.y - stairY(s.x, s.z)) < 1e-9, `y ei seuraa portaita: y ${s.y}, maa ${stairY(s.x, s.z)}`);
  // Hyppy portaiden keskeltä pohjoiseen: laskeutuu ylemmälle portaalle, ei maan läpi.
  let m = { ...base };
  for (let i = 0; i < 100; i++) m = taikuri30Step(m, { move: { x: 0, z: -1 } }, 0.05, env);
  assert.ok(m.z < -40 && m.z > -42, `ei portaiden keskellä: z ${m.z}`);
  let j = taikuri30Step(m, { move: { x: 0, z: -1 }, jump: true }, 0.05, env);
  for (let i = 0; i < 30 && j.airborne; i++) j = taikuri30Step(j, { move: { x: 0, z: -1 } }, 0.05, env);
  assert.equal(j.airborne, false, 'hyppy portailla ei laskeutunut');
  assert.ok(Math.abs(j.y - stairY(j.x, j.z)) < 1e-9, `hyppy laskeutui maan läpi: y ${j.y}, maa ${stairY(j.x, j.z)}`);
  assert.ok(j.y > 2, `hyppy laskeutui torille, ei portaalle: y ${j.y}`);
});

test('V1 + resolveWizardMove: seinä pysäyttää myös V1:n (regressio: V1:llä ei ollut törmäystä)', () => {
  // Demon V1-haaran kytkentä: moveWizard ja sitten sama
  // pyyhkäisty tarkistus kuin 3.0:lla. Ilman tarkistusta V1
  // kävelisi seinän läpi (moveWizardilla ei ole esteitä).
  // Seinä on leveä (x -10..10), jotta taikuri ei kierrä sen
  // päätä 20 ruudussa (korjauskierros 5: liuku vie sivulle).
  const wall = [{ min: [-10, 0, 1], max: [10, 2, 2], kind: 'building' }];
  let s = { x: 0, z: 0.5, yaw: 0, moving: false };
  for (let i = 0; i < 20; i++) {
    const moved = moveWizard(s, { x: 0, z: 1 }, 0.07);
    const r = resolveWizardMove(s.x, s.z, moved.x, moved.z, wall);
    s = { ...moved, x: r.x, z: r.z, moving: moved.moving && r.moved };
  }
  assert.ok(s.z <= 0.71, `V1 käveli seinän läpi: z ${s.z}`);
  assert.ok(s.z > 0.5, 'V1 ei edennyt seinään asti');
  // Vertailu: pelkkä moveWizard (ilman tarkistusta) menee läpi.
  let raw = { x: 0, z: 0.5, yaw: 0, moving: false };
  for (let i = 0; i < 20; i++) raw = moveWizard(raw, { x: 0, z: 1 }, 0.07);
  assert.ok(raw.z > 1, `moveWizard yksin ei kävellyt seinän läpi: z ${raw.z}`);
});

// --- Korjauskierros 2026-12-23 (selaintarkistus dpl_BTyC8Bwn3MHFUjyqm4yWYC15oC1h) ---
// A + B: oikeat kirjaston törmäyslaatikot + oikea porrasprofiili
// (demon groundYAt: kirkkoGroundY, muuten 0,06).
import { SENATINTORI_DATA } from '../games/astral-world-senatintori01.data.mjs';
import { kirkkoGroundY, kirkkoPortaatAlueella } from '../games/senatintori-kirkko-portaat01.mjs';
import { karttapohjaWalkDirection } from '../games/senatintori-karttapohja-map01.mjs';

const REAL_COLLIDERS = SENATINTORI_DATA.colliders;
const demoGroundYAt = (x, z) => kirkkoGroundY(x, z) ?? 0.06;

test('A: pitkä painallus pohjoiseen pysähtyy kirkon seinään, molemmat hahmot (ei terassin alle)', () => {
  // Selaintarkistus 2026-12-23: V1 (20,46) -> (7,-55,08) ja 3.0
  // (20,46) -> (7,-55,1), y 0,06 — taikuri liukui portaiden
  // itäreunaa pitkin terassin reunaan. Keskipisteen on jäätävä
  // terassilaatan eteläreunan (z -55,1) eteläpuolelle, maan
  // tasolle, eikä se saa päätyä podiumin/terassin sisään.
  const target = { x: 0, z: -102.7 };
  const dt = 1 / 20; // 20 FPS, kuten puhelimella
  // 3.0: taikuri30Step suoraan (kuten demon 3.0-haara).
  let s30 = { x: 20, z: 46, yaw: Math.PI, y: 0.06, vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 };
  for (let i = 0; i < 600; i++) {
    const dir = karttapohjaWalkDirection(s30.x, s30.z, target.x, target.z);
    if (!dir) break;
    s30 = taikuri30Step(s30, { move: dir }, dt, { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella, colliders: REAL_COLLIDERS });
  }
  assert.ok(s30.z > -55.1, `3.0 päätyi terassin alle: z ${s30.z}`);
  assert.ok(Math.abs(s30.y - 0.06) < 1e-9, `3.0 nousi portaalle/terassille: y ${s30.y}`);
  assert.ok(!collidesAt(s30.x, s30.z, REAL_COLLIDERS, 0.3, s30.y), '3.0 päätyi rakennuksen sisään');
  // V1: moveWizard + resolveWizardMove (kuten demon V1-haara).
  let v1 = { x: 20, z: 46, yaw: Math.PI, y: 0.06, moving: false };
  for (let i = 0; i < 600; i++) {
    const dir = karttapohjaWalkDirection(v1.x, v1.z, target.x, target.z);
    if (!dir) break;
    const bx = v1.x, bz = v1.z;
    const moved = moveWizard(v1, dir, dt);
    const r = resolveWizardMove(bx, bz, moved.x, moved.z, REAL_COLLIDERS, { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella });
    v1 = { ...moved, x: r.x, z: r.z, moving: moved.moving && r.moved, y: demoGroundYAt(r.x, r.z) };
    if (!r.moved) break;
  }
  assert.ok(v1.z > -55.1, `V1 päätyi terassin alle: z ${v1.z}`);
  assert.ok(Math.abs(v1.y - 0.06) < 1e-9, `V1 nousi portaalle/terassille: y ${v1.y}`);
  assert.ok(!collidesAt(v1.x, v1.z, REAL_COLLIDERS, 0.3, v1.y), 'V1 päätyi rakennuksen sisään');
});

test('B: portaat vievät terassille asti (ylin askel -> terassi 7,25 m)', () => {
  // Selaintarkistus 2026-12-23: V1 nousi portaita x -20:ssa
  // y 6,6 m:iin ja jäi jumiin — terassilaatta (yläreuna 7,25)
  // esti ylityksen. Asteltavuuskorjaus: laatta on asteltava
  // yläportaalta (stepUp 0,75 portailla).
  const dt = 1 / 20;
  // 3.0 suoraan portaita ylös (x -20, portaat x -39..7).
  let s30 = { x: -20, z: -30, yaw: Math.PI, y: 0.06, vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 };
  for (let i = 0; i < 400; i++) {
    const dir = karttapohjaWalkDirection(s30.x, s30.z, -20, -70);
    if (!dir) break;
    s30 = taikuri30Step(s30, { move: dir }, dt, { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella, colliders: REAL_COLLIDERS });
  }
  assert.ok(s30.z < -55.1, `3.0 ei päässyt terassille: z ${s30.z}, y ${s30.y}`);
  assert.ok(Math.abs(s30.y - 7.25) < 1e-9, `3.0 ei ole terassin korkeudella: y ${s30.y}`);
  assert.ok(!collidesAt(s30.x, s30.z, REAL_COLLIDERS, 0.3, s30.y), '3.0 päätyi rakennuksen sisään terassilla');
  // V1 samoin (demon V1-haara).
  let v1 = { x: -20, z: -30, yaw: Math.PI, y: 0.06, moving: false };
  for (let i = 0; i < 400; i++) {
    const dir = karttapohjaWalkDirection(v1.x, v1.z, -20, -70);
    if (!dir) break;
    const bx = v1.x, bz = v1.z;
    const moved = moveWizard(v1, dir, dt);
    const r = resolveWizardMove(bx, bz, moved.x, moved.z, REAL_COLLIDERS, { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella });
    v1 = { ...moved, x: r.x, z: r.z, moving: moved.moving && r.moved, y: demoGroundYAt(r.x, r.z) };
    if (!r.moved) break;
  }
  assert.ok(v1.z < -55.1, `V1 ei päässyt terassille: z ${v1.z}, y ${v1.y}`);
  assert.ok(Math.abs(v1.y - 7.25) < 1e-9, `V1 ei ole terassin korkeudella: y ${v1.y}`);
  assert.ok(!collidesAt(v1.x, v1.z, REAL_COLLIDERS, 0.3, v1.y), 'V1 päätyi rakennuksen sisään terassilla');
});

test('B: asteltava törmäyslaatikko — matala reuna ei estä, korkea seinä estää', () => {
  // Terassilaatta (yläreuna 7,25) on asteltava yläportaalta
  // (jalat 6,6 + stepUp 0,75), podium (yläreuna 7) ei ole
  // torilta (jalat 0,06 + stepUp 0,35).
  const slab = [{ id: 'cathedral:terrace', min: [-43.5, 6.75, -86.5], max: [11.5, 7.25, -55.1], kind: 'building' }];
  const podium = [{ id: 'cathedral:podium', min: [-43, 0, -86], max: [11, 7, -55.6], kind: 'building' }];
  const terraceWallLeft = [{ id: 'cathedral:terrace-wall-left', min: [-43.5, 7.25, -55.4], max: [-39.6, 8.15, -54.8], kind: 'building' }];
  assert.equal(collidesAt(0, -55.0, slab, 0.3, 6.6, 0.75), false, 'laatta esti yläportaalta');
  assert.equal(collidesAt(0, -55.0, slab, 0.3, 6.6, 0.35), true, 'laatta ei estänyt matalalla stepUpilla');
  // Podiumin eteläsivu on z -55,6: ympyrän on yletettävä siihen.
  assert.equal(collidesAt(0, -55.5, podium, 0.3, 0.06, 0.35), true, 'podium ei estänyt torilta');
  assert.equal(collidesAt(0, -70, podium, 0.3, 7.25, 0.75), false, 'podium esti terassilla');
  // Terassin 0,9 m reunasuoja estää yhä (yläreuna 8,15 > 7,25 + 0,75).
  assert.equal(collidesAt(-41, -55.1, terraceWallLeft, 0.3, 7.25, 0.75), true, 'terassin reunasuoja ei estänyt');
});

function stubStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
}

test('nosturi (J): kaksivaiheinen kävely torilta tikkaiden luo — molemmat hahmot', () => {
  // Tikkaat ovat 2D-kartan kaakkoisreunan ulkopuolella, joten
  // pitkä painallus ei voi kohdistaa niihin — "Kävele
  // nosturille" kulkee kahdessa vaiheessa: ensin kadun suulle
  // (65,69), sitten katua pitkin tikkaiden luo (152,66.5).
  // Suora linja torilta tikkaille kulkisi täyttölohkojen 2/3
  // läpi (ne estävät nyt), joten välipiste kiertää ne.
  const dt = 1 / 20;
  function walkLeg(sx, sz, tx, tz, use30) {
    let s = use30
      ? { x: sx, z: sz, yaw: 0, y: demoGroundYAt(sx, sz), vy: 0, airborne: false, moving: false, action: null, walkPhase: 0, walkAmp: 0 }
      : { x: sx, z: sz, yaw: 0, y: demoGroundYAt(sx, sz), moving: false };
    for (let i = 0; i < 1500; i++) {
      const dir = karttapohjaWalkDirection(s.x, s.z, tx, tz);
      if (!dir) return { ...s, arrived: true, iters: i };
      if (use30) {
        s = taikuri30Step(s, { move: dir }, dt, { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella, colliders: REAL_COLLIDERS });
      } else {
        const bx = s.x, bz = s.z;
        const moved = moveWizard(s, dir, dt);
        const r = resolveWizardMove(bx, bz, moved.x, moved.z, REAL_COLLIDERS, { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella });
        s = { ...moved, x: r.x, z: r.z, moving: moved.moving && r.moved, y: demoGroundYAt(r.x, r.z) };
        if (!r.moved) return { ...s, arrived: false, iters: i, stuck: true };
      }
      assert.equal(collidesAt(s.x, s.z, REAL_COLLIDERS, 0.3, s.y, 0.35), false, `ei esteen sisällä (${s.x.toFixed(1)},${s.z.toFixed(1)})`);
    }
    return { ...s, arrived: false, iters: 1500, timeout: true };
  }
  for (const use30 of [true, false]) {
    const name = use30 ? '3.0' : 'V1';
    const leg1 = walkLeg(20, 46, 65, 69, use30);
    assert.equal(leg1.arrived, true, `${name} vaihe 1 (20,46)->(65,69) saapui`);
    const leg2 = walkLeg(leg1.x, leg1.z, 152, 66.5, use30);
    assert.equal(leg2.arrived, true, `${name} vaihe 2 (${leg1.x.toFixed(1)},${leg1.z.toFixed(1)})->(152,66.5) saapui`);
    const ladderDist = Math.hypot(152 - leg2.x, 68.28 - leg2.z);
    assert.ok(ladderDist < 2.5, `${name} tikkaiden luona (${ladderDist.toFixed(2)} m < 2,5 m kiipeamisetäisyys)`);
  }
});

test('tallennus (F): V1:n tallennus/lataus toimii 3.0:n tapaan, väärä hahmo hylätään', () => {
  const storage = stubStorage();
  assert.equal(loadTaikuri(storage), null, 'tyhjä tallennus -> null');
  assert.equal(saveTaikuri(storage, { x: 7, z: -55, yaw: 1.43 }), true);
  assert.deepEqual(loadTaikuri(storage), { x: 7, z: -55, yaw: 1.43 });
  // 3.0:n tallenne V1:n avaimella ei kelpaa V1:lle (hahmotarkistus).
  storage.setItem(TAIKURI_SAVE_KEY, JSON.stringify({ v: 1, character: 'taikuri-3-0', x: 20, z: 46, yaw: 0 }));
  assert.equal(loadTaikuri(storage), null, '3.0:n tallenne ei lataudu V1:nä');
  assert.equal(saveTaikuri(null, { x: 1, z: 2 }), false, 'ilman tallennusta false');
  assert.equal(loadTaikuri(null), null);
});


test('nosturin puomikelkan liukusäädin pysyy puomin käyttöalueella', () => {
  assert.equal(craneTrolleyOffset(CRANE_TROLLEY.initialOffsetM), 0);
  assert.equal(craneTrolleyOffset(-99), CRANE_TROLLEY.minOffsetM);
  assert.equal(craneTrolleyOffset(99), CRANE_TROLLEY.maxOffsetM);
  assert.equal(craneTrolleyOffset('12.5'), 12.5);
  assert.equal(craneTrolleyOffset('ei numero'), CRANE_TROLLEY.initialOffsetM);
});
