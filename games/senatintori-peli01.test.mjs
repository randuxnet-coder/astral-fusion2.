/* Seikka-peli: kristallit + ihmiset — puhtaan logiikan testit
   (Mika 2026-12-23: 13 kristallia, karuselliin palautus osissa,
   kosketus maksaa elämän + kannetut kristallit, tasot 1–13). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SENATINTORI_PELI_TASOJA,
  SENATINTORI_PELI_IHMISIA,
  SENATINTORI_PELI_ELAMAT,
  SENATINTORI_PELI_KRISTALLIT,
  SENATINTORI_PELI_SPAWN,
  SENATINTORI_PELI_PORTAAT_ESTE,
  SENATINTORI_PELI_KARUSELLI,
  SENATINTORI_PELI_KORKEAT_KRISTALLIT,
  SENATINTORI_PELI_HAVAINTOSADE_M,
  SENATINTORI_PELI_ARMAHDUS_S,
  SENATINTORI_PELI_KOSKETUS_SADE_M,
  peliHavaintosade,
  peliIsNightLevel,
  peliKorkeatKristallit,
  peliTasonKristallit,
  peliProgress,
  peliKaruselliNopeus,
  peliFreezeStatus,
  peliIhmisenNopeus,
  createPeli,
  resetPeli,
  peliStep,
  peliHudText,
  peliHudHint,
  peliMarkers,
  savePeli,
  loadPeli,
} from './senatintori-peli01.mjs';
import { createSenatintori } from './astral-world-senatintori01.mjs';
import { collidesAt, resolveWizardMove } from '../astral-graphics/taikuri-3-0-logic01.mjs';
import { createSenatintoriReitti } from './senatintori-reitti01.mjs';

const flatGround = () => 0.06;
const noColliders = { colliders: [], groundYAt: flatGround };
const peopleEnv = () => ({
  colliders: [...createSenatintori().obstacles(), SENATINTORI_PELI_PORTAAT_ESTE],
  groundYAt: flatGround,
});

function stepTo(s, x, z, y = 0.06, dt = 0.1, env = noColliders, active = true) {
  return peliStep(s, { wizard: { x, z, y }, active, dt }, env);
}

test('tasot: kristalleja +1 per taso, ihmiset +0,1 m/s per taso', () => {
  assert.equal(SENATINTORI_PELI_TASOJA, 13);
  assert.equal(peliIhmisenNopeus(1), 0.5, 'taso 1: todella hitaat');
  assert.equal(peliIhmisenNopeus(2), 0.6);
  assert.equal(peliIhmisenNopeus(13), 1.7, 'taso 13: yhä alle taikurin kävelyn 2,2');
  const p1 = createPeli();
  assert.equal(p1.level, 1);
  assert.equal(p1.crystals.length, 1);
  assert.equal(p1.lives, 3);
  assert.equal(p1.people.length, SENATINTORI_PELI_IHMISIA);
});

test('keräys: 2,5 m säteellä, ei kauempaa, korkeus ratkaisee terassilla', () => {
  let s = createPeli(); // tason 1 kristalli: patsas (3, 11), y 0,06
  let r = stepTo(s, 3, 13.4, 0.06); // 2,4 m etelään
  assert.equal(r.events.filter((e) => e.type === 'collected').length, 1, 'kerätään 2,4 m päästä');
  assert.equal(r.state.carried, 1);
  s = createPeli();
  r = stepTo(s, 3, 13.6, 0.06); // 2,6 m
  assert.equal(r.events.filter((e) => e.type === 'collected').length, 0, 'ei kerätä 2,6 m päästä');
  // Terassin kristalli (taso 4): terassin alta (y 0,06) ei kerätä.
  s = createPeli();
  s.level = 4;
  s.crystals = [
    { ...SENATINTORI_PELI_KRISTALLIT[0], state: 'field' },
    { ...SENATINTORI_PELI_KRISTALLIT[1], state: 'field' },
    { ...SENATINTORI_PELI_KRISTALLIT[2], state: 'field' },
    { ...SENATINTORI_PELI_KRISTALLIT[3], state: 'field' },
  ];
  r = stepTo(s, -40, -70, 0.06); // terassin kristallin kohdalla, mutta maan tasalla
  assert.equal(r.state.crystals[3].state, 'field', 'terassin alta ei kerätä');
  r = stepTo(s, -40, -70, 7.25); // terassilla
  assert.equal(r.state.crystals[3].state, 'carried', 'terassilla kerätään');
});

test('ihminen lähestyy taikuria tason nopeudella', () => {
  // dt rajataan 0,5 s:iin (kuten demossa): 2 × 0,5 s = 1 s.
  const step1s = (s, wiz) => {
    let r = peliStep(s, { wizard: wiz, active: true, dt: 0.5 }, noColliders);
    r = peliStep(r.state, { wizard: wiz, active: true, dt: 0.5 }, noColliders);
    return r;
  };
  // Korjauskierros 6: tason alun armahdus (6 s) on ohi — aika
  // asetetaan 10 s:iin, jotta jahti voi alkaa lainkaan.
  const s = createPeli();
  s.time = 10;
  const p0 = { ...s.people[0] };
  // Taikuri 7 m päässä ihmisestä (tason 1 havaintosäde 8 m) →
  // jahti; avointa toria, ei esteitä. (Kehityskierros 1:
  // kauempaa ihminen vaeltaa 0,3 m/s, ei jahtaa.)
  const wizNear = { x: p0.x, z: p0.z - 7, y: 0.06 };
  const r = step1s(s, wizNear);
  const moved = Math.hypot(r.state.people[0].x - p0.x, r.state.people[0].z - p0.z);
  assert.ok(Math.abs(moved - 0.5) < 0.05, `taso 1: 0,5 m/s, liikkui ${moved.toFixed(2)} m`);
  // Taso 13: 1,7 m/s (havaintosäde 15 m, taikuri 10 m päässä).
  const s13 = { ...createPeli(), level: 13 };
  s13.time = 10;
  const q0 = { ...s13.people[0] };
  const r13 = step1s(s13, { x: q0.x, z: q0.z - 10, y: 0.06 });
  const moved13 = Math.hypot(r13.state.people[0].x - q0.x, r13.state.people[0].z - q0.z);
  assert.ok(Math.abs(moved13 - 1.7) < 0.05, `taso 13: 1,7 m/s, liikkui ${moved13.toFixed(2)} m`);
});

test('kosketus: −1 elämä, kannetut takaisin kentälle, 2 s koskemattomuus', () => {
  let s = createPeli();
  // Korjauskierros 6: tason alun armahdus (6 s) on ohi — muuten
  // taikurin päälle asetettu ihminen vaeltaisi pois ennen kuin
  // koskemattomuus päättyy, eikä toinen kosketus osuisi.
  s.time = 10;
  // Kerää tason 1 kristalli.
  s = stepTo(s, 3, 11, 0.06).state;
  assert.equal(s.carried, 1);
  // Aseta ihminen taikurin päälle ja astu 0,1 s.
  s.people[0].x = 3; s.people[0].z = 11;
  let r = peliStep(s, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.lives, 2, 'yksi elämä menetetään');
  assert.equal(r.state.carried, 0, 'kannetut putoavat');
  assert.equal(r.state.crystals[0].state, 'field', 'kristalli palaa alkuperäiselle paikalle');
  assert.equal(r.events.filter((e) => e.type === 'touched').length, 1);
  // Koskemattomuus: heti perään toinen kosketus ei vie elämää.
  r.state.people[0].x = 3; r.state.people[0].z = 11;
  r = peliStep(r.state, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.lives, 2, 'koskemattomuus estää ketjukosketuksen');
  // 2 s jälkeen kosketus vie taas elämän (dt rajataan 0,5 s:iin,
  //  joten edetään 5 × 0,5 s = 2,5 s koskemattomuuden ohi).
  for (let i = 0; i < 5; i++) {
    r = peliStep(r.state, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.5 }, noColliders);
    if (r.state.lives === 1) break;
  }
  assert.equal(r.state.lives, 1, 'koskemattomuuden päätyttyä kosketus vie elämän');
});

test('pudonnut kristalli: 2 s keräystauko + 5 m etäisyys, sitten kerättävissä taas (korjauskierros 2)', () => {
  let s = createPeli();
  s = stepTo(s, 3, 11, 0.06).state; // kerää
  s.people[0].x = 3; s.people[0].z = 11;
  let r = peliStep(s, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.crystals[0].state, 'field', 'pudonnut kristalli kentällä');
  assert.equal(r.state.carried, 0);
  // Taikuri jää kristallin päälle: tauon aikana ei kerätä
  // (dt rajataan 0,5 s:iin, kuten demossa).
  r = peliStep(r.state, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.5 }, noColliders);
  assert.equal(r.state.crystals[0].state, 'field', 'keräystauko estää välittömän uudelleenkeräyksen');
  assert.equal(r.state.carried, 0);
  // Tauon (2 s) jälkeen samalla paikalla seistessä EI kerätä
  // enää (korjauskierros 2: paikallaan seisominen palautti
  // kristallin ilmaiseksi — kosketus maksoi vain elämän).
  for (let i = 0; i < 4; i++) {
    r = peliStep(r.state, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.5 }, noColliders);
  }
  assert.equal(r.state.crystals[0].state, 'field', 'tauon jälkeen paikallaan seistessä ei kerätä');
  assert.equal(r.state.carried, 0);
  // Kun taikuri poistuu vähintään 5 m pudotuspaikasta ja
  // palaa, kristalli kerätään taas.
  r = peliStep(r.state, { wizard: { x: 3, z: 18, y: 0.06 }, active: true, dt: 0.5 }, noColliders);
  assert.equal(r.state.crystals[0].state, 'field', '7 m päässä ei kerätä');
  r = peliStep(r.state, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.5 }, noColliders);
  assert.equal(r.state.crystals[0].state, 'carried', 'poistumisen jälkeen palatessa kerätään taas');
  assert.equal(r.state.carried, 1);
});

test('kosketus: palautetut kristallit turvassa, vain kannetut putoavat', () => {
  let s = createPeli();
  // Taso 2: kerää 1. kristalli, palauta se, kerää 2. kristalli.
  s.level = 2;
  s.crystals = [
    { ...SENATINTORI_PELI_KRISTALLIT[0], state: 'field' },
    { ...SENATINTORI_PELI_KRISTALLIT[1], state: 'field' },
  ];
  s = stepTo(s, 3, 11, 0.06).state; // kerää 1.
  assert.equal(s.carried, 1);
  s = stepTo(s, 11.5, 7.5, 0.06).state; // palauta karuselliin
  assert.equal(s.delivered, 1);
  assert.equal(s.crystals[0].state, 'delivered');
  s = stepTo(s, 11.5, 2, 0.06).state; // kerää 2.
  assert.equal(s.carried, 1);
  // Kosketus: kannettu putoaa, palautettu pysyy.
  s.people[0].x = 11.5; s.people[0].z = 2;
  const r = peliStep(s, { wizard: { x: 11.5, z: 2, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.crystals[0].state, 'delivered', 'palautettu turvassa');
  assert.equal(r.state.crystals[1].state, 'field', 'kannettu palaa kentälle');
  assert.equal(r.state.delivered, 1);
});

test('elämien loppuminen → peli ohi; nollaus aloittaa alusta', () => {
  let s = { ...createPeli(), lives: 1 };
  s.people[0].x = 0; s.people[0].z = 0;
  const r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.lives, 0);
  assert.equal(r.state.phase, 'over');
  assert.equal(r.events.filter((e) => e.type === 'gameOver').length, 1);
  const fresh = resetPeli();
  assert.equal(fresh.level, 1);
  assert.equal(fresh.lives, SENATINTORI_PELI_ELAMAT);
  assert.equal(fresh.phase, 'play');
});

test('osapalautus: taso valmistuu vasta kun kaikki palautettu → seuraava taso, elämät säilyvät', () => {
  let s = createPeli();
  s.level = 2;
  s.lives = 2; // yksi elämä jo menetetty — säilyykö tasojen yli?
  s.crystals = [
    { ...SENATINTORI_PELI_KRISTALLIT[0], state: 'field' },
    { ...SENATINTORI_PELI_KRISTALLIT[1], state: 'field' },
  ];
  s = stepTo(s, 3, 11, 0.06).state; // kerää 1.
  s = stepTo(s, 11.5, 7.5, 0.06).state; // palauta 1.
  assert.equal(s.delivered, 1);
  assert.equal(s.level, 2, 'taso ei valmistu yhden palautuksesta');
  s = stepTo(s, 11.5, 2, 0.06).state; // kerää 2.
  s = stepTo(s, 11.5, 7.5, 0.06).state; // palauta 2. → taso valmis
  assert.equal(s.level, 3, 'seuraava taso');
  assert.equal(s.lives, 2, 'elämät säilyvät tasojen yli');
  assert.equal(s.crystals.length, 3, 'tasolla 3 on 3 kristallia');
  assert.ok(s.crystals.every((c) => c.state === 'field'), 'uuden tason kristallit kentällä');
  assert.equal(s.delivered, 0);
  assert.equal(s.carried, 0);
});

test('taso 13 valmis → voitto', () => {
  let s = createPeli();
  s.level = 13;
  s.crystals = SENATINTORI_PELI_KRISTALLIT.map((c) => ({ ...c, state: 'field' }));
  // Kerää + palauta kaikki 13 (simuloi: aseta kaikki kannetuiksi, vie karuselliin).
  for (const c of s.crystals) c.state = 'carried';
  s.carried = 13;
  const r = stepTo(s, 11.5, 7.5, 0.06);
  assert.equal(r.state.phase, 'won');
  assert.equal(r.events.filter((e) => e.type === 'won').length, 1);
  assert.equal(r.state.delivered, 13);
});

test('ihmiset eivät läpäise seiniä eivätkä nouse portaille (kirkon eteläseinä)', () => {
  const env = peopleEnv();
  // Taikuri terassilla (7, −70) — ihmiset jahtaavat pohjoiseen
  // portaiden + podiumin läpi; heidän on jäätävä eteläpuolelle
  // tai kierrettävä, ei koskaan esteen sisään.
  let s = createPeli();
  s.people[0].x = 7; s.people[0].z = -20;
  const personColliders = env.colliders;
  for (let i = 0; i < 400; i++) {
    const r = peliStep(s, { wizard: { x: 7, z: -70, y: 7.25 }, active: true, dt: 0.1 }, env);
    s = r.state;
    const p = s.people[0];
    assert.equal(collidesAt(p.x, p.z, personColliders, 0.35, 0.06), false,
      `ihminen esteen sisässä askeleella ${i} kohdassa (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
    // Ei portaiden käytävällä (x −39..7, z −55,6..−32,58).
    const onSteps = p.x >= -39 && p.x <= 7 && p.z >= -55.6 && p.z <= -32.58;
    assert.equal(onSteps, false, `ihminen portailla askeleella ${i} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
  }
  // 40 s jahtaamista: ihminen ei ole päässyt terassille.
  assert.ok(s.people[0].z > -55.6 || s.people[0].x > 11 || s.people[0].x < -43,
    `ihminen pääsi terassin alueelle (${s.people[0].x.toFixed(1)}, ${s.people[0].z.toFixed(1)})`);
});

test('ihmiset eivät läpäise itäseinää: jahti rakennuksen läpi pysähtyy', () => {
  const env = peopleEnv();
  // Taikuri rakennuksen takana idässä, ihminen lännessä — suora
  // linja kulkee city:east:south:body -lohkon läpi (x 71,9..84,9).
  let s = createPeli();
  s.people[0].x = 60; s.people[0].z = 0;
  const personColliders = env.colliders;
  for (let i = 0; i < 300; i++) {
    const r = peliStep(s, { wizard: { x: 95, z: 0, y: 0.06 }, active: true, dt: 0.1 }, env);
    s = r.state;
    const p = s.people[0];
    assert.equal(collidesAt(p.x, p.z, personColliders, 0.35, 0.06), false,
      `ihminen seinän sisässä askeleella ${i} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
  }
});

test('kaikki 13 kristallipaikkaa + syntypisteet vapaita kirjaston datassa', () => {
  const obs = createSenatintori().obstacles();
  for (const c of SENATINTORI_PELI_KRISTALLIT) {
    assert.equal(collidesAt(c.x, c.z, obs, 0.3, c.y), false, `${c.label} (${c.x}, ${c.z}) on esteen sisällä`);
  }
  for (const sp of SENATINTORI_PELI_SPAWN) {
    assert.equal(collidesAt(sp.x, sp.z, obs, 0.35, 0.06), false, `syntypiste (${sp.x}, ${sp.z}) on esteen sisällä`);
  }
  // Portaiden sulku kattaa koko käytävän (x −39..7, z −55,6..−32,58).
  assert.deepEqual(SENATINTORI_PELI_PORTAAT_ESTE.min, [-39, 0, -55.6]);
  assert.deepEqual(SENATINTORI_PELI_PORTAAT_ESTE.max, [7, 7, -32.58]);
  assert.equal(SENATINTORI_PELI_PORTAAT_ESTE.kind, 'building');
});

test('tallennus: kierros + virheellinen tallenne → null', () => {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, v); },
  };
  let s = createPeli();
  s = stepTo(s, 3, 11, 0.06).state; // kerää kristalli
  s.lives = 2;
  assert.equal(savePeli(storage, s), true);
  const loaded = loadPeli(storage);
  assert.equal(loaded.level, 1);
  assert.equal(loaded.lives, 2);
  assert.equal(loaded.carried, 1);
  assert.equal(loaded.crystals[0].state, 'carried');
  assert.equal(loaded.people.length, SENATINTORI_PELI_IHMISIA);
  // Virheellinen taso / väärä kristalli → null.
  store.set('seikka-peli', JSON.stringify({ v: 1, level: 99, lives: 3, phase: 'play', crystals: [], people: [] }));
  assert.equal(loadPeli(storage), null);
  store.set('seikka-peli', 'ei-jsonia');
  assert.equal(loadPeli(storage), null);
  assert.equal(loadPeli(null), null);
  assert.equal(savePeli(null, s), false);
});

test('HUD-teksti: taso + elämät + kristallit; peli ohi / voitto', () => {
  const s = createPeli();
  const hud = peliHudText(s);
  assert.match(hud, /T1\/13/);
  assert.match(hud, /♥♥♥/);
  assert.match(hud, /💎 0\/1 · 0/);
  // Vihje on omassa elementissään (korjauskierros 3, kohta h),
  // ei HUD-tekstissä — statusrivin ellipsis söi sen.
  assert.doesNotMatch(hud, /Kerää kristalli!/);
  assert.match(peliHudHint(s), /Kerää kristalli!/);
  const over = { ...s, phase: 'over', lives: 0 };
  assert.match(peliHudText(over), /Peli ohi/);
  const won = { ...s, phase: 'won' };
  assert.match(peliHudText(won), /Voitit!/);
  // Karusellin lähellä kannossa → palautusvihje (omassa elementissä).
  const carrying = { ...s, carried: 1 };
  assert.doesNotMatch(peliHudText(carrying, { x: 11.5, z: 12 }), /→ karuselliin!/);
  assert.match(peliHudHint(carrying, { x: 11.5, z: 12 }), /→ karuselliin!/);
  // 2D-merkit: vain kentällä olevat kristallit + ihmiset.
  const markers = peliMarkers(s);
  assert.equal(markers.crystals.length, 1);
  assert.equal(markers.people.length, SENATINTORI_PELI_IHMISIA);
  const s2 = stepTo(s, 3, 11, 0.06).state;
  assert.equal(peliMarkers(s2).crystals.length, 0, 'kannettu kristalli ei näy kentällä');
});

test('HUD-teksti: pahinkin rivi mahtuu yhdelle riville 886 px:ssä (korjauskierros 3)', () => {
  // Taso 13, koukulla 2, jäähtymässä, varoitus. Vihje ei ole
  // enää rivillä (oma #gameHint-elementti) eikä "kannossa"-sanaa
  // — pahin tapaus ~55 merkkiä (oli ~73 + vihje).
  const s = {
    ...createPeli(),
    level: 13,
    lives: 3,
    delivered: 12,
    carried: 1,
    hookCollected: [{ id: 'a' }, { id: 'b' }],
    warning: true,
    crystals: SENATINTORI_PELI_KRISTALLIT.map((c) => ({ ...c, state: 'field' })),
  };
  const hud = peliHudText(s, { x: 11.5, z: 12 }, { freeze: { ready: false, readyIn: 7 } });
  assert.ok(hud.length <= 60, `HUD ${hud.length} merkkiä (max 60): ${hud}`);
  assert.doesNotMatch(hud, /→ karuselliin!/);
  // Koko statusrivi (FPS + paikka + HUD) 886 px:ssä: etuliite
  // ~30 merkkiä + HUD ≤60 = ~90 merkkiä ≈ 585 px 12 px
  // fontilla — mahtuu, kun paneeli on kapeimmillaankin ~700 px.
  const status = `17 FPS · (12, 8, 0) · ${hud}`;
  assert.ok(status.length <= 100, `status ${status.length} merkkiä (max 100): ${status}`);
  assert.match(peliHudHint(s, { x: 11.5, z: 12 }), /→ karuselliin!/);
});

test('palautus: 4 m säde karusellille (korjauskierros 2)', () => {
  let s = createPeli();
  s.level = 2;
  s.crystals = [
    { ...SENATINTORI_PELI_KRISTALLIT[0], state: 'field' },
    { ...SENATINTORI_PELI_KRISTALLIT[1], state: 'field' },
  ];
  s = stepTo(s, 3, 11, 0.06).state; // kerää 1. kristalli
  assert.equal(s.carried, 1);
  // 3,5 m päässä karusellista (11.5, 7.5): ennen ei lauennut (2,5 m),
  // nyt laukeaa — tarkistaja käveli 13,7 m päässä eikä palautus lauennut.
  s = stepTo(s, 11.5, 11, 0.06).state;
  assert.equal(s.delivered, 1, 'palautus laukeaa 3,5 m päässä');
  assert.equal(s.carried, 0);
  assert.equal(s.level, 2, 'taso ei valmistu yhden palautuksesta');
});

test('palautusmerkki: karuselli näkyy 2D-kartan merkeissä (korjauskierros 2)', () => {
  const s = createPeli();
  const markers = peliMarkers(s);
  assert.deepEqual(markers.delivery, { x: 11.5, z: 7.5 });
  const over = { ...s, phase: 'over' };
  assert.equal(peliMarkers(over).delivery, null, 'peli ohi → ei palautusmerkkiä');
  assert.equal(peliMarkers(null).delivery, undefined, 'ei peliä → ei merkkiä');
});

test('peli ei etene kun taikuri ei kävele (ratikka/tikkaat/ohjaamo)', () => {
  const s = createPeli();
  // Taikuri kristallin päällä, mutta active=false (kyydissä).
  const r = peliStep(s, { wizard: { x: 3, z: 11, y: 0.06 }, active: false, dt: 0.1 }, noColliders);
  assert.equal(r.state.crystals[0].state, 'field', 'kyydissä ei kerätä');
  assert.equal(r.events.length, 0);
});

/* ---- Kehityskierros 1 (Mika 2026-12-23 20:46 EET) ---- */

test('jäädytys: loitsu pysäyttää lähimmät ihmiset 3 s, jäähdytys 10 s estää uuden', () => {
  let s = createPeli();
  // Ihminen 5 m päässä (säde 8 m), toinen 30 m päässä.
  s.people[0].x = 5; s.people[0].z = 0; s.people[0].mode = 'wander';
  s.people[1].x = 30; s.people[1].z = 0; s.people[1].mode = 'wander';
  const before0 = { x: s.people[0].x, z: s.people[0].z };
  const before1 = { x: s.people[1].x, z: s.people[1].z };
  let r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1, freeze: { x: 0, z: 0 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'frozen').length, 1, 'jäädytys laukeaa');
  assert.equal(r.events.find((e) => e.type === 'frozen').count, 1, 'vain säteen sisällä oleva jäätyy');
  s = r.state;
  assert.ok((s.people[0].frozenUntil || 0) > s.time, 'lähin jäässä');
  assert.equal(s.people[1].frozenUntil || 0, 0, 'kaukainen ei jäädy');
  // Jäässä oleva ei liiku 3 s.
  for (let i = 0; i < 10; i++) {
    r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
    s = r.state;
  }
  assert.deepEqual({ x: s.people[0].x, z: s.people[0].z }, before0, 'jäässä oleva ei liiku');
  // Jäähdytys: uusi loitsu 5 s kohdalla ei jäädytä.
  r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1, freeze: { x: 0, z: 0 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'frozen').length, 0, 'jäähdytys estää');
  assert.equal(peliFreezeStatus(r.state).ready, false, 'jäähdytys käynnissä');
  assert.ok(peliFreezeStatus(r.state).readyIn > 0 && peliFreezeStatus(r.state).readyIn <= 10);
  // 3 s jälkeen jää sulaa; 10 s jälkeen loitsu on taas valmis.
  s = r.state;
  for (let i = 0; i < 25; i++) {
    r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
    s = r.state;
  }
  assert.ok((s.people[0].frozenUntil || 0) <= s.time, 'jää sulaa 3 s jälkeen');
  for (let i = 0; i < 75; i++) {
    r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
    s = r.state;
  }
  assert.equal(peliFreezeStatus(s).ready, true, 'jäähdytys ohi 10 s jälkeen');
  r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1, freeze: { x: 0, z: 0 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'frozen').length, 1, 'loitsu toimii taas');
  // Tyhjä loitsu (ketään säteellä) käynnistää silti jäähdytyksen.
  let s2 = createPeli();
  for (const p of s2.people) { p.x = 50; p.z = 50; }
  r = peliStep(s2, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1, freeze: { x: 0, z: 0 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'frozen').length, 0, 'ketään ei jäädy');
  assert.equal(peliFreezeStatus(r.state).ready, false, 'jäähdytys silti käynnissä');
});

test('jäädytys: jäässä oleva ei kosketa', () => {
  let s = createPeli();
  s.people[0].x = 0.4; s.people[0].z = 0; s.people[0].mode = 'chase';
  const r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1, freeze: { x: 0, z: 0 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'touched').length, 0, 'jäässä oleva ei kosketa');
  assert.equal(r.state.lives, 3);
});

test('havainto: vaeltelu → jahti ≤ tason säteen → kiinnostuksen menetys >25 m + varoitus ≤6 m', () => {
  let s = createPeli();
  s.time = 10; // korjauskierros 6: tason alun armahdus (6 s) ohi
  const p = s.people[0];
  p.x = 30; p.z = 0; p.mode = 'wander'; p.wanderTarget = { x: 40, z: 0 }; p.wanderUntil = 100;
  // 30 m päässä: vaeltelu.
  let r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.people[0].mode, 'wander', '30 m: vaeltelu');
  assert.equal(r.state.warning, false, 'ei varoitusta kaukaa');
  // Korjauskierros 6: tasolla 1 havaintosäde on 8 m — 10 m
  // päässä ihminen vaeltaa yhä, ei jahdaa.
  s = r.state;
  r = peliStep(s, { wizard: { x: 20, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.people[0].mode, 'wander', '10 m tasolla 1: vaeltelu (säde 8 m)');
  // 7 m päässä: jahti.
  s = r.state;
  const xBeforeChase = s.people[0].x;
  r = peliStep(s, { wizard: { x: 23, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.people[0].mode, 'chase', '7 m: jahti');
  // Jahtaava lähestyy: 0,5 m/s tasolla 1 (dt 0,1 → 0,05 m).
  assert.ok(r.state.people[0].x < xBeforeChase, `jahtaava lähestyy taikuria (${xBeforeChase.toFixed(2)} → ${r.state.people[0].x.toFixed(2)})`);
  // 5 m päässä: varoitus + danger-tapahtuma (nouseva reuna).
  s = r.state;
  s.people[0].x = 28; s.people[0].z = 0; // 5 m taikurista (23, 0)
  r = peliStep(s, { wizard: { x: 23, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.warning, true, 'varoitus ≤6 m');
  assert.ok(r.state.warningDist !== null && r.state.warningDist <= 6, 'varoitusetäisyys');
  assert.equal(r.events.filter((e) => e.type === 'danger').length, 1, 'danger kerran syttyessä');
  // Varoitus jatkuu: ei uutta danger-tapahtumaa.
  s = r.state;
  r = peliStep(s, { wizard: { x: 23, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.warning, true);
  assert.equal(r.events.filter((e) => e.type === 'danger').length, 0, 'ei toistoa varoituksen jatkuessa');
  // Taikuri kauas (>25 m): kiinnostus menetetään, paluu vaelteluun.
  s = r.state;
  r = peliStep(s, { wizard: { x: 60, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.people[0].mode, 'wander', '>25 m: vaelteluun');
  assert.equal(r.state.warning, false, 'varoitus sammuu');
  // Tasolla 5 säde on täydet 15 m: 14 m päässä jahdataan.
  let s5 = createPeli();
  s5.level = 5;
  s5.time = 10;
  s5.people[0].x = 30; s5.people[0].z = 0; s5.people[0].mode = 'wander';
  s5.people[0].wanderTarget = { x: 40, z: 0 }; s5.people[0].wanderUntil = 100;
  const r5 = peliStep(s5, { wizard: { x: 16, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r5.state.people[0].mode, 'chase', '14 m tasolla 5: jahti (säde 15 m)');
});

test('tasapaino (korjauskierros 6): havaintosäde kasvaa tasoittain, armahdus 6 s, kosketus 0,6 m', () => {
  assert.equal(peliHavaintosade(1), 8, 'taso 1: 8 m');
  assert.equal(peliHavaintosade(2), 10, 'taso 2: 10 m');
  assert.equal(peliHavaintosade(3), 12, 'taso 3: 12 m');
  assert.equal(peliHavaintosade(4), 14, 'taso 4: 14 m');
  assert.equal(peliHavaintosade(5), 15, 'taso 5: 15 m (täysi)');
  assert.equal(peliHavaintosade(13), 15, 'taso 13: 15 m');
  assert.equal(SENATINTORI_PELI_HAVAINTOSADE_M, 15, 'maksimi 15 m ennallaan');
  assert.equal(SENATINTORI_PELI_ARMAHDUS_S, 6, 'armahdus 6 s');
  assert.equal(SENATINTORI_PELI_KOSKETUS_SADE_M, 0.6, 'kosketus 0,6 m');
  // Armahdus: tason alussa (t < 6 s) 5 m päässä oleva ihminen
  // ei jahdaa; 6 s jälkeen jahtaa.
  let s = createPeli();
  s.people[0].x = 5; s.people[0].z = 0; s.people[0].mode = 'wander';
  let r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.people[0].mode, 'wander', 't 0,1 s: armahdus — ei jahtia 5 m päästä');
  s = r.state;
  s.time = 5.8;
  r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.people[0].mode, 'wander', 't 5,9 s: armahdus yhä (alle 6 s tason alusta)');
  s = r.state;
  s.time = 6.0;
  r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.people[0].mode, 'chase', 't 6,1 s: armahdus ohi — jahti alkaa');
  // Kosketus: 0,7 m ei kosketa, 0,5 m koskettaa.
  s = createPeli();
  s.time = 10;
  s.people[0].x = 0.7; s.people[0].z = 0; s.people[0].mode = 'chase';
  r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.lives, 3, '0,7 m: ei kosketusta (säde 0,6 m)');
  s = r.state;
  s.people[0].x = 0.5; s.people[0].z = 0;
  r = peliStep(s, { wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.state.lives, 2, '0,5 m: kosketus vie elämän');
});

test('ratikka + nosturi: kyydissä/tikkailla/ohjaamossa ihminen ei kosketa', () => {
  let s = createPeli();
  // Ihminen taikurin päällä, mutta active=false (ratikassa).
  s.people[0].x = 3; s.people[0].z = 11; s.people[0].mode = 'chase';
  let r = peliStep(s, { wizard: { x: 3, z: 11, y: 0.06 }, active: false, dt: 0.1 }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'touched').length, 0, 'kyydissä ei kosketa');
  assert.equal(r.state.lives, 3, 'elämät säilyvät');
  // Sama ohjaamossa (active=false, y 40 m) — ihmiset eivät kiipeä.
  r = peliStep(s, { wizard: { x: 152, z: 69.5, y: 40.25 }, active: false, dt: 0.1 }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'touched').length, 0, 'ohjaamossa ei kosketa');
  assert.equal(r.state.lives, 3);
  // Ihmiset pysyvät maan tasolla (groundYAt 0,06) eivätkä nouse.
  for (const p of r.state.people) assert.equal(p.y, 0.06, 'ihminen maan tasolla');
});

test('koukku: patsas + karusellin katto kerääntyvät, kupoli ei', () => {
  // Patsaan huippu (3, 10.5, 5) — koukku 2,5 m säteellä.
  let s = createPeli();
  s.lives = 2;
  let r = peliStep(s, { wizard: { x: 152, z: 69.5, y: 40.25 }, active: false, dt: 0.1, hook: { x: 3, y: 10.5, z: 5 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'hookCollected').length, 1, 'patsaan kristalli koukulla');
  assert.equal(r.state.highCrystals.find((c) => c.id === 'korkea:sininen').state, 'hook-collected');
  assert.equal(r.state.lives, 3, 'koukulla kerätty palauttaa elämän');
  assert.equal(r.events.find((e) => e.type === 'hookCollected').healed, true, 'parannus tapahtumassa');
  assert.deepEqual(r.state.hookCollected, ['korkea:sininen']);
  // Sama kristalli ei keräänny toista kertaa.
  s = r.state;
  r = peliStep(s, { wizard: { x: 152, z: 69.5, y: 40.25 }, active: false, dt: 0.1, hook: { x: 3, y: 10.5, z: 5 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'hookCollected').length, 0, 'ei toista keräystä');
  // Karusellin katto (15, 6.2, 11) — kuormalla (load), elämät täynnä.
  s = r.state;
  r = peliStep(s, { wizard: { x: 152, z: 69.5, y: 40.25 }, active: false, dt: 0.1, load: { x: 15, y: 6.2, z: 11 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'hookCollected').length, 1, 'katon kristalli kuormalla');
  assert.equal(r.state.lives, 3, 'elämät pysyvät maksimissa');
  assert.equal(r.events.find((e) => e.type === 'hookCollected').healed, false, 'täysillä elämillä ei parannusta');
  // Kupoli (−16, 47.9, −72) on ulottumattomissa — ei keräänny.
  s = r.state;
  r = peliStep(s, { wizard: { x: 152, z: 69.5, y: 40.25 }, active: false, dt: 0.1, hook: { x: -16, y: 47.9, z: -72 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'hookCollected').length, 0, 'kupoli ei keräänny');
  assert.equal(r.state.highCrystals.find((c) => c.id === 'korkea:violetti').state, 'field', 'kupoli jää kentälle');
  assert.equal(r.state.highCrystals.find((c) => c.id === 'korkea:violetti').reachable, false);
  // Koukku 3 m päässä ei kerää (säde 2,5 m).
  s = createPeli();
  r = peliStep(s, { wizard: { x: 152, z: 69.5, y: 40.25 }, active: false, dt: 0.1, hook: { x: 3, y: 10.5, z: 8 } }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'hookCollected').length, 0, '3 m liian kaukana');
  // Ilman ohjaamoa (hook: null) ei kerätä.
  r = peliStep(s, { wizard: { x: 3, z: 5, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'hookCollected').length, 0, 'kävelyllä ei koukuta');
});

test('karuselli: nopeus + edistyminen skaalautuvat palautettujen mukaan', () => {
  const s = createPeli();
  assert.equal(peliProgress(s), 0, 'alussa 0');
  assert.equal(peliKaruselliNopeus(s), 0, 'karuselli seisoo alussa');
  // Taso 2: 1/2 palautettu → edistyminen (1 + 1/2)/13.
  const s2 = createPeli();
  s2.level = 2;
  s2.crystals = [
    { id: 'k:1', x: 0, y: 0.06, z: 0, state: 'delivered', color: '#fff', label: '1' },
    { id: 'k:2', x: 10, y: 0.06, z: 0, state: 'field', color: '#fff', label: '2' },
  ];
  s2.delivered = 1;
  assert.ok(Math.abs(peliProgress(s2) - (1 + 0.5) / 13) < 1e-9, 'puoliväli tasolla 2');
  assert.ok(peliKaruselliNopeus(s2) > 0 && peliKaruselliNopeus(s2) < 0.6, 'pyörii hitaasti');
  // 13/13: täysi vauhti 0,6 rad/s.
  const s3 = createPeli();
  s3.level = 13;
  s3.crystals = Array.from({ length: 13 }, (_, i) => ({ id: `k:${i}`, x: 0, y: 0.06, z: 0, state: 'delivered', color: '#fff', label: `${i}` }));
  s3.delivered = 13;
  assert.equal(peliProgress(s3), 1, 'täysi edistyminen');
  assert.equal(peliKaruselliNopeus(s3), 0.6, 'täysi vauhti');
  // Edistyminen ei laske (taso nousee, palautetut nollautuvat).
  assert.ok(peliProgress(s2) >= peliProgress(s), 'monotoninen');
});

test('yötasot: 3, 6, 9, 12 ovat yötä, muut päivää', () => {
  for (const level of [3, 6, 9, 12]) assert.equal(peliIsNightLevel(level), true, `taso ${level} on yötaso`);
  for (const level of [1, 2, 4, 5, 7, 8, 10, 11, 13]) assert.equal(peliIsNightLevel(level), false, `taso ${level} on päivätaso`);
});

test('ennätykset: paras taso + voitot päivittyvät ja tallentuvat', () => {
  // Tason vaihto päivittää parhaan tason.
  let s = createPeli();
  s.crystals = [{ id: 'k:1', x: 3, y: 0.06, z: 11, state: 'carried', color: '#fff', label: '1' }];
  s.carried = 1;
  let r = peliStep(s, { wizard: { x: 11.5, z: 7.5, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'levelUp').length, 1);
  assert.equal(r.state.level, 2);
  assert.equal(r.state.records.bestLevel, 2, 'paras taso päivittyy');
  // Voitto päivittää voitot + paras taso 13.
  s = createPeli();
  s.level = 13;
  s.crystals = peliTasonKristallit(13).map((c) => ({ ...c, state: 'carried' }));
  s.carried = 13;
  r = peliStep(s, { wizard: { x: 11.5, z: 7.5, y: 0.06 }, active: true, dt: 0.1 }, noColliders);
  assert.equal(r.events.filter((e) => e.type === 'won').length, 1);
  assert.equal(r.state.records.wins, 1, 'voitto kirjataan');
  assert.equal(r.state.records.bestLevel, 13);
  // Tallennus kierros: ennätykset + korkeat kristallit säilyvät.
  const store = new Map();
  const saveOk = savePeli({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, r.state);
  assert.equal(saveOk, true);
  const loaded = loadPeli({ getItem: (k) => store.get(k) ?? null });
  assert.deepEqual(loaded.records, { bestLevel: 13, wins: 1 }, 'ennätykset tallentuvat');
  assert.equal(loaded.highCrystals.length, 3, 'korkeat kristallit tallentuvat');
  // Vanha tallenne (ilman ennätyksiä/korkeita) latautuu oletuksilla.
  const oldStore = new Map();
  oldStore.set('seikka-peli', JSON.stringify({
    v: 1, level: 2, lives: 3, phase: 'play', time: 0,
    crystals: [
      { id: 'peli:1-patsas', state: 'field' },
      { id: 'peli:2-karuselli', state: 'field' },
    ],
    people: SENATINTORI_PELI_SPAWN.map((sp) => ({ x: sp.x, z: sp.z, yaw: 0 })),
    stats: { collected: 0, delivered: 0, touches: 0 },
  }));
  const oldLoaded = loadPeli({ getItem: (k) => oldStore.get(k) ?? null });
  assert.ok(oldLoaded, 'vanha tallenne latautuu');
  assert.equal(oldLoaded.level, 2);
  assert.deepEqual(oldLoaded.records, { bestLevel: 2, wins: 0 }, 'ennätykset oletuksena tasosta');
  assert.equal(oldLoaded.highCrystals.length, 3, 'korkeat kristallit oletuksena kentällä');
  assert.ok(oldLoaded.highCrystals.every((c) => c.state === 'field'));
});

test('HUD + merkit: jäädytys, varoitus, koukku ja jahti näkyvät', () => {
  const s = createPeli();
  // Jäähdytys näkyy HUDissa (3.0:n loitsu) — V1:llä ei näytetä.
  s.freezeCooldownUntil = 5;
  s.time = 0;
  assert.match(peliHudText(s, null, { freeze: peliFreezeStatus(s) }), /❄️ 5s/, 'jäähdytys HUDissa');
  assert.doesNotMatch(peliHudText(s), /❄️/, 'V1:llä ei loitsuriviä');
  s.time = 6;
  assert.match(peliHudText(s, null, { freeze: peliFreezeStatus(s) }), /❄️ valmis/, 'valmis loitsu HUDissa');
  // Varoitus + koukku HUDissa.
  const warned = { ...s, warning: true, hookCollected: ['korkea:sininen'] };
  assert.match(peliHudText(warned), /⚠️ lähellä!/, 'varoitus HUDissa');
  assert.match(peliHudText(warned), /🪝 1/, 'koukku bonus HUDissa');
  // Merkit: jahtaava + jäässä oleva ihminen.
  const marked = createPeli();
  marked.people[0].mode = 'chase';
  marked.people[1].frozenUntil = 100;
  marked.time = 0;
  const markers = peliMarkers(marked);
  assert.equal(markers.people[0].chasing, true, 'jahtaava merkki');
  assert.equal(markers.people[0].frozen, false);
  assert.equal(markers.people[1].frozen, true, 'jäässä merkki');
  assert.equal(markers.people[1].chasing, false);
  // Korkeat kristallit erillään 13:n sarjasta.
  assert.equal(SENATINTORI_PELI_KORKEAT_KRISTALLIT.length, 3);
  assert.equal(peliKorkeatKristallit().length, 3);
  assert.equal(peliKorkeatKristallit().filter((c) => c.reachable).length, 2, 'patsas + katto ulottuvilla');
  assert.equal(peliKorkeatKristallit().find((c) => c.id === 'korkea:violetti').reachable, false, 'kupoli ulottumattomissa');
});

test('taso 1 simulaatio (korjauskierros 6): kristalli + karuselli ilman kosketusta', () => {
  // Selaintarkistus 2026-12-24: ihmiset tappoivat taikurin
  // ~15 s:ssa torilla kahdesti ennen kuin kristallia sai
  // kerättyä. Simulaatio oikeilla törmäysaineistoilla + A*-
  // reitillä: aloitus (20,46) → kristalli (3,11) → karuselli
  // (11.5,7.5). Juoksu (4,4 m/s) ehtii 15 s:ssa, kävely
  // (2,2 m/s) ~20 s:ssa — kummassakin 0 kosketusta, 3 elämää,
  // taso 2. Ihmiset vaeltavat satunnaisesti, joten ajetaan
  // kolme kertaa (joka kerta uusi satunnaissarja).
  const reitti = createSenatintoriReitti({ colliders: peopleEnv().colliders, groundYAt: flatGround, stairsAt: () => false });
  const legs = [
    reitti.route(20, 46, 3, 11),
    reitti.route(3, 11, SENATINTORI_PELI_KARUSELLI.x, SENATINTORI_PELI_KARUSELLI.z),
  ];
  assert.ok(legs[0]?.length >= 1 && legs[1]?.length >= 1, 'reitit löytyvät');
  const waypoints = [...legs[0], ...legs[1]];
  const run = (speed) => {
    let peli = createPeli();
    let x = 20, z = 46, wi = 0, t = 0, touches = 0, collectedAt = null, deliveredAt = null;
    while (t < 60 && peli.phase === 'play') {
      const target = waypoints[wi];
      if (target) {
        const d = Math.hypot(target.x - x, target.z - z);
        if (d < 0.5) wi++;
        else {
          const step = Math.min(d, speed * 0.1);
          const r = resolveWizardMove(x, z, x + ((target.x - x) / d) * step, z + ((target.z - z) / d) * step, peopleEnv().colliders, { groundYAt: flatGround, stairsAt: () => false });
          x = r.x; z = r.z;
        }
      }
      const res = peliStep(peli, { wizard: { x, z, y: 0.06 }, active: true, dt: 0.1 }, peopleEnv());
      peli = res.state;
      for (const ev of res.events) {
        if (ev.type === 'collected' && collectedAt === null) collectedAt = t;
        if (ev.type === 'delivered' && deliveredAt === null) deliveredAt = t;
        if (ev.type === 'touched') touches++;
      }
      t += 0.1;
      if (deliveredAt !== null) break;
    }
    return { collectedAt, deliveredAt, touches, lives: peli.lives, level: peli.level, t };
  };
  for (let i = 0; i < 3; i++) {
    const fast = run(4.4);
    assert.ok(fast.deliveredAt !== null && fast.deliveredAt <= 15, `juoksu: palautus ${fast.deliveredAt?.toFixed(1)} s (≤15 s)`);
    assert.equal(fast.touches, 0, 'juoksu: ei kosketuksia');
    assert.equal(fast.lives, 3, 'juoksu: elämät säilyvät');
    assert.equal(fast.level, 2, 'juoksu: taso 2');
    const walk = run(2.2);
    assert.ok(walk.deliveredAt !== null && walk.deliveredAt <= 25, `kävely: palautus ${walk.deliveredAt?.toFixed(1)} s (≤25 s)`);
    assert.equal(walk.touches, 0, 'kävely: ei kosketuksia');
    assert.equal(walk.lives, 3, 'kävely: elämät säilyvät');
    assert.equal(walk.level, 2, 'kävely: taso 2');
  }
});


test("NPC contact radius remains 0.6m and population remains six", () => {
  assert.equal(SENATINTORI_PELI_KOSKETUS_SADE_M, 0.6);
  assert.equal(SENATINTORI_PELI_SPAWN.length, 6);
});


test("hattutempun 33 s jänisjakso ohjaa kaikki NPC:t jänikseen ja suojaa taikuria", () => {
  let s = createPeli();
  s.time = 10; // tason alun armahdus on ohi
  for (const p of s.people) { p.x = 0; p.z = 0; }
  const rabbit = { active: true, x: 12, z: 0 };
  let r = peliStep(s, {
    wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1, rabbit,
  }, peopleEnv());
  assert.equal(r.state.lives, 3, "jäniksen ollessa houkuttimena NPC-pakka ei vie pelaajan elämiä");
  assert.ok(r.state.people.every((p) => p.mode === "followRabbit"), "kaikki kuusi NPC:tä seuraavat jänistä");
  r = peliStep(r.state, {
    wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1,
    rabbit: { active: false, x: rabbit.x, z: rabbit.z },
  }, peopleEnv());
  assert.ok(r.state.people.every((p) => p.mode !== "followRabbit"), "normaali NPC-käyttäytyminen palautuu jakson jälkeen");
});


test("jäniksen paluu pitää pelaajan turvassa animaation loppuun asti", () => {
  const s = createPeli();
  s.time = 10;
  for (const p of s.people) { p.x = 0; p.z = 0; }
  const r = peliStep(s, {
    wizard: { x: 0, z: 0, y: 0.06 }, active: true, dt: 0.1,
    rabbit: { active: false, grace: true, x: 10, z: 0 },
  }, peopleEnv());
  assert.equal(r.state.lives, 3, "paluuanimaation aikana NPC-kosketus ei vie elämää");
  assert.ok(r.state.people.every((p) => p.mode !== "followRabbit"), "NPC:t palautuvat normaalitilaan jo paluun alkaessa");
});
