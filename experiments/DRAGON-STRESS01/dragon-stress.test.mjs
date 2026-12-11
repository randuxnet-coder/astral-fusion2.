// ASTRAL – Fotorealistinen lohikäärme: rasitustesti, VAIHE 2.
// node:test-kääre stress-harness.mjs:lle.
//
// HUOM: tämä tiedosto LATA JA AJAA repositorion koodia vm-hiekkalaatikossa.
// Aja vain käyttäjän luvalla:
//   node --test experiments/DRAGON-STRESS01/dragon-stress.test.mjs
// Staattiset (vain luku) väitteet ovat erikseen tiedostossa
// dragon-stress-static.test.mjs, jonka voi ajaa ilman lupaa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { main } from './stress-harness.mjs';

const results = await main();
const byId = Object.fromEntries(results.map((r) => [r.id, r]));

test('M0 moduulit latautuvat', () => {
  assert.equal(byId.M0.status, 'PASS');
  assert.equal(byId.M0.details.loaded.skin, true);
  assert.equal(byId.M0.details.loaded.b13c5, true);
  assert.equal(byId.M0.details.loaded.dragon, true);
  assert.equal(byId.M0.details.loaded.joints, true);
  assert.equal(byId.M0.details.loaded.flight, true);
  assert.equal(byId.M0.details.loaded.mf3, true);
});

test('M1 vertailumalli: 71 osaa / 3128 pistettä / 5454 kolmiota', () => {
  assert.equal(byId.M1.status, 'PASS');
  assert.equal(byId.M1.details.parts, 71);
  assert.equal(byId.M1.details.points, 3128);
  assert.equal(byId.M1.details.triangles, 5454);
});

test('M2 AstralSkin.fit -rajat: faces vain <=512, null >3200', () => {
  assert.equal(byId.M2.status, 'PASS');
  const cases = Object.fromEntries(byId.M2.details.cases.filter((c) => !c.path).map((c) => [c.n, c.result]));
  assert.match(cases[512], /^faces\//);
  assert.match(cases[513], /^tube\//);
  assert.match(cases[3200], /^tube\//);
  assert.equal(cases[3201], 'null');
});

test('M3 tessellaatio: kiinteät segmentit, 2048 objektin katto', () => {
  assert.equal(byId.M3.status, 'PASS');
  assert.ok(byId.M3.details.maxTrianglesAt2048Objects < 1000000,
    'jopa 2048 objektilla ei päästä 1M kolmioon primitiiveillä');
});

test('M4 suomut: mahtuvat, mutta vievät objektipaikat', () => {
  assert.equal(byId.M4.status, 'PASS');
  assert.equal(byId.M4.details.freeObjectSlots, 2048 - 71);
});

test('M5 3MF-rajat: 45000 ok, 45001 virhe, 41 osaa virhe', () => {
  assert.equal(byId.M5.status, 'PASS');
  const c = Object.fromEntries(byId.M5.details.cases.map((x) => [x.file, x.result]));
  assert.match(c['tri-45000.3mf'], /^ok:/);
  assert.match(c['tri-45001.3mf'], /ylittää esikatselurajan/);
  assert.match(c['parts-41.3mf'], /liikaa/);
  assert.match(c['verts-70001.3mf'], /virheellisiä/);
  assert.match(c['tris-per-object-40001.3mf'], /virheellisiä/);
});

test('M6 PBR/UV: asetus ei vaikuta tulosteeseen', () => {
  assert.equal(byId.M6.status, 'PASS');
  assert.equal(byId.M6.details.identicalOutput, true);
});

test('M7 K04M-drape: NOT TESTED Nodessa (vaatii WebGL:n)', () => {
  assert.equal(byId.M7.status, 'NOT TESTED');
});

test('M8 skinning on jäykkää osakiertoa, ei painotusta', () => {
  assert.equal(byId.M8.status, 'PASS');
  assert.equal(byId.M8.details.rigidRotation, true);
  assert.equal(byId.M8.details.membraneFollowsBone, true);
  assert.equal(byId.M8.details.clamps['spine@100'], 30);
  assert.equal(byId.M8.details.clamps['jaw@100'], 40);
  assert.equal(byId.M8.details.noWeightKeys, true);
});

test('M9 kaikki nivelet leikkautuvat rajoilleen', () => {
  assert.equal(byId.M9.status, 'PASS');
  assert.ok(byId.M9.details.jointCount >= 25);
});

test('M10 klipit: PARTIAL (oikea applyDragonPose vaatii taulun)', () => {
  assert.equal(byId.M10.status, 'PARTIAL');
});

test('M11 GLB: käsittelijää ei ole', () => {
  assert.equal(byId.M11.status, 'PASS');
  assert.equal(byId.M11.details.handlerExists, false);
});

test('M12 taulun katto 2048', () => {
  assert.equal(byId.M12.status, 'PASS');
  assert.equal(byId.M12.details.freeSlotsAfterDragon, 1977);
});

test('M13 polygons-aika mitattu', () => {
  assert.equal(byId.M13.status, 'PASS');
  assert.ok(byId.M13.details.msPerPass >= 0);
});
