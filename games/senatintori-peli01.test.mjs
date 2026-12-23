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
  peliIhmisenNopeus,
  createPeli,
  resetPeli,
  peliStep,
  peliHudText,
  peliMarkers,
  savePeli,
  loadPeli,
} from './senatintori-peli01.mjs';
import { createSenatintori } from './astral-world-senatintori01.mjs';
import { collidesAt } from '../astral-graphics/taikuri-3-0-logic01.mjs';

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
  const s = createPeli();
  const p0 = { ...s.people[0] };
  // Taikuri kauas pohjoiseen, avointa toria (ei esteitä).
  const r = step1s(s, { x: 0, z: -100, y: 0.06 });
  const moved = Math.hypot(r.state.people[0].x - p0.x, r.state.people[0].z - p0.z);
  assert.ok(Math.abs(moved - 0.5) < 0.05, `taso 1: 0,5 m/s, liikkui ${moved.toFixed(2)} m`);
  // Taso 13: 1,7 m/s.
  const s13 = { ...createPeli(), level: 13 };
  const q0 = { ...s13.people[0] };
  const r13 = step1s(s13, { x: 0, z: -100, y: 0.06 });
  const moved13 = Math.hypot(r13.state.people[0].x - q0.x, r13.state.people[0].z - q0.z);
  assert.ok(Math.abs(moved13 - 1.7) < 0.05, `taso 13: 1,7 m/s, liikkui ${moved13.toFixed(2)} m`);
});

test('kosketus: −1 elämä, kannetut takaisin kentälle, 2 s koskemattomuus', () => {
  let s = createPeli();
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

test('pudonnut kristalli: 2 s keräystauko, sitten kerättävissä taas', () => {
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
  // Tauon (2 s) jälkeen samalla paikalla seistessä kerätään taas.
  for (let i = 0; i < 4; i++) {
    r = peliStep(r.state, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.5 }, noColliders);
  }
  assert.equal(r.state.crystals[0].state, 'carried', 'tauon jälkeen kerätään taas');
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
  assert.match(hud, /Taso 1\/13/);
  assert.match(hud, /♥♥♥/);
  assert.match(hud, /0\/1 palautettu · 0 kannossa/);
  assert.match(hud, /Kerää kristalli/);
  const over = { ...s, phase: 'over', lives: 0 };
  assert.match(peliHudText(over), /Peli ohi/);
  const won = { ...s, phase: 'won' };
  assert.match(peliHudText(won), /Voitit!/);
  // Karusellin lähellä kannossa → palautusvihje.
  const carrying = { ...s, carried: 1 };
  assert.match(peliHudText(carrying, { x: 11.5, z: 12 }), /Palauta karuselliin!/);
  // 2D-merkit: vain kentällä olevat kristallit + ihmiset.
  const markers = peliMarkers(s);
  assert.equal(markers.crystals.length, 1);
  assert.equal(markers.people.length, SENATINTORI_PELI_IHMISIA);
  const s2 = stepTo(s, 3, 11, 0.06).state;
  assert.equal(peliMarkers(s2).crystals.length, 0, 'kannettu kristalli ei näy kentällä');
});

test('peli ei etene kun taikuri ei kävele (ratikka/tikkaat/ohjaamo)', () => {
  const s = createPeli();
  // Taikuri kristallin päällä, mutta active=false (kyydissä).
  const r = peliStep(s, { wizard: { x: 3, z: 11, y: 0.06 }, active: false, dt: 0.1 }, noColliders);
  assert.equal(r.state.crystals[0].state, 'field', 'kyydissä ei kerätä');
  assert.equal(r.events.length, 0);
});
