/* Tuomiokirkon portaat + terassi — puhtaan profiilin testit
   (2026-12-23, Mika: "taikurin on voitava kiivetä myös kirkon
   portaat, eikä hän saa kävellä suoraan kellariin").
   Geometria kirjaston datasta (cathedral:step:0..8, landing,
   step-upper:0..1, terrace): profiili seuraa laatikoita. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KIRKKO_PORTAAT_ASKELMAT,
  KIRKKO_TERASSI,
  kirkkoGroundY,
  kirkkoPortaatAlueella,
} from './senatintori-kirkko-portaat01.mjs';

test('kirkkoGroundY: alaporras nousee 0,55 m/askelma aukiolta välitasanteelle', () => {
  // Jokaisen askelman keskikohta (x -16 = käytävän keskellä).
  const expected = [0.55, 1.1, 1.65, 2.2, 2.75, 3.3, 3.85, 4.4, 4.95];
  for (let i = 0; i < expected.length; i++) {
    const s = KIRKKO_PORTAAT_ASKELMAT[i];
    // 0,3 m askelman eteläreunasta sisään (ei nokan päällekkäisellä kaistalla).
    const zs = s.z1 - 0.3;
    assert.equal(kirkkoGroundY(-16, zs), expected[i], `askelma ${i} (z ${zs})`);
  }
  // Välitasanne (5,20) ja yläportaat (5,90 / 6,60).
  assert.equal(kirkkoGroundY(-16, -49.5), 5.2, 'välitasanne');
  assert.equal(kirkkoGroundY(-16, -52.9), 5.9, 'yläporras 0');
  assert.equal(kirkkoGroundY(-16, -54.7), 6.6, 'yläporras 1');
});

test('kirkkoGroundY: terassi 7,25 m, päällekkäin ylempi pinta voittaa', () => {
  assert.equal(kirkkoGroundY(-16, -70), 7.25, 'terassin keskellä');
  assert.equal(kirkkoGroundY(-43, -86), 7.25, 'terassin luoteiskulma');
  assert.equal(kirkkoGroundY(11, -56), 7.25, 'terassin kaakkoiskulma');
  // Nokka päällekkäin: askelmien rajalla korkeampi voittaa.
  assert.equal(kirkkoGroundY(-16, -34.35), 1.1, 'askelmien 0/1 raja');
  assert.equal(kirkkoGroundY(-16, -47.5), 5.2, 'askelman 8 / tasanteen raja');
  // Terassi voittaa ylimmän askelman päällekkäisellä kaistalla.
  assert.equal(kirkkoGroundY(-16, -55.3), 7.25, 'terassin eteläreuna');
});

test('kirkkoGroundY: muualla null (aukio, käytävän sivut, terassin ulkopuoli)', () => {
  assert.equal(kirkkoGroundY(-16, -30), null, 'aukio ensimmäisen askelman edessä');
  assert.equal(kirkkoGroundY(-16, -60), 7.25, 'terassilla, yläportaan takana');
  assert.equal(kirkkoGroundY(-41, -40), null, 'käytävän länsipuoli (portaiden sivulla)');
  assert.equal(kirkkoGroundY(9, -40), null, 'käytävän itäpuoli');
  assert.equal(kirkkoGroundY(-16, -87), null, 'terassin pohjoispuoli');
  assert.equal(kirkkoGroundY(0, 0), null, 'tori');
});

test('kirkkoPortaatAlueella: portaat + terassi, ei muualla', () => {
  assert.equal(kirkkoPortaatAlueella(-16, -40), true);
  assert.equal(kirkkoPortaatAlueella(-16, -70), true);
  assert.equal(kirkkoPortaatAlueella(-16, -30), false);
  assert.equal(kirkkoPortaatAlueella(-41, -40), false);
  assert.equal(kirkkoPortaatAlueella(0, 0), false);
});
