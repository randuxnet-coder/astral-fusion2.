import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVaunu, checkVaunu, TRAM_COLORS, VAUNU_LENGTH_M, VAUNU_WIDTH_M, VAUNU_HEIGHT_M,
} from './senatintori-ratikka-vaunu01.mjs';

test('vaunu A: osia 79, istuimia 20, ovilehtiä 8', () => {
  const v = createVaunu({ key: 'A' });
  assert.equal(v.parts.length, 79);
  assert.equal(v.seatCount, 20);
  assert.equal(v.doorLeafIds.length, 8);
  assert.equal(v.tramId, '2A');
});

test('vaunu B: eri väri kuin A, sama runko', () => {
  const a = createVaunu({ key: 'A' });
  const b = createVaunu({ key: 'B' });
  assert.notDeepEqual(a.bodyColor, b.bodyColor);
  assert.equal(b.tramId, '2B');
  assert.equal(b.parts.length, a.parts.length);
  assert.deepEqual(
    b.parts.map((p) => p.id),
    a.parts.map((p) => p.id),
  );
});

test('mitat: 13 m x 2,4 m x 3,6 m, virroitin 6,2 m', () => {
  const v = createVaunu({ key: 'A' });
  // Ikkunat/kilvet ovat hieman korin ulkopinnassa, joten mitat
  // otetaan korin osista (kuten checkVaunu tekee).
  const body = v.parts.filter((p) => p.kind === 'body');
  const xs = body.flatMap((p) => [p.center[0] - p.size[0] / 2, p.center[0] + p.size[0] / 2]);
  const zs = body.flatMap((p) => [p.center[2] - p.size[2] / 2, p.center[2] + p.size[2] / 2]);
  const ys = body.flatMap((p) => [p.center[1] - p.size[1] / 2, p.center[1] + p.size[1] / 2]);
  assert.equal(Math.max(...xs) - Math.min(...xs), VAUNU_LENGTH_M);
  assert.equal(Math.max(...zs) - Math.min(...zs), VAUNU_WIDTH_M);
  assert.equal(Math.max(...ys), VAUNU_HEIGHT_M);
  const contact = v.parts.find((p) => p.id === 'virroitin-kosketin');
  assert.equal(contact.center[1], 6.2);
});

test('ovet: 2 ovea / sivu, jokainen lehti 3 osaa, lehdet liukuvat 0,55 m', () => {
  const v = createVaunu({ key: 'A' });
  const leafParts = v.parts.filter((p) => p.door);
  assert.equal(leafParts.length, 24, '8 lehteä × 3 osaa (ala + lasi + ylä)');
  const leaves = new Set(leafParts.map((p) => `${p.door.side}:${p.door.doorX}:${p.door.leaf}`));
  assert.equal(leaves.size, 8);
  for (const leaf of leaves) {
    const parts = leafParts.filter((p) => `${p.door.side}:${p.door.doorX}:${p.door.leaf}` === leaf);
    assert.equal(parts.length, 3);
    assert.deepEqual(parts.map((p) => p.kind).sort(), ['door', 'door', 'window']);
  }
  const right = leafParts.filter((p) => p.door.side === 'oikea');
  const left = leafParts.filter((p) => p.door.side === 'vasen');
  assert.equal(right.length, 12);
  assert.equal(left.length, 12);
  for (const d of leafParts) assert.equal(d.door.closedX, d.center[0]);
});

test('ikkunat: 15 lasia kaistalla y 1,6–2,6, korissa oikeat aukot (2026-12-19)', () => {
  const v = createVaunu({ key: 'A' });
  const windows = v.parts.filter((p) => p.kind === 'window');
  assert.equal(windows.length, 15, '6 sivulasia + etuikkuna + 8 oven lasia');
  for (const w of windows) {
    assert.equal(w.center[1], 2.1, `${w.id} kaistan keskellä`);
    assert.equal(w.size[1], 1.0, `${w.id} kaistan korkuinen`);
    assert.deepEqual(w.color, [0.66, 0.85, 0.91], `${w.id} vaaleansininen lasi`);
  }
  // Sivulasit: taka + keski + etu / sivu, ovien välissä.
  for (const side of ['oikea', 'vasen']) {
    const z = side === 'oikea' ? 1.21 : -1.21;
    const panes = windows.filter((p) => p.id.startsWith(`ikkuna-${side}-`));
    assert.equal(panes.length, 3);
    assert.deepEqual(panes.map((p) => p.center[0]).sort((a, b) => a - b), [-5.55, 0, 5.55]);
    assert.ok(panes.every((p) => p.center[2] === z));
  }
  // Jokaisen lasin takana on tyhjää: korin umpinaiset osat
  // (raidat y 1,0–1,6 ja 2,6–3,3) eivät peitä kaistaa.
  const body = v.parts.filter((p) => p.kind === 'body');
  for (const w of windows) {
    const inside = body.some((b) => (
      Math.abs(w.center[0] - b.center[0]) <= b.size[0] / 2
      && Math.abs(w.center[1] - b.center[1]) <= b.size[1] / 2
      && Math.abs(w.center[2] - b.center[2]) <= b.size[2] / 2
    ));
    assert.ok(!inside, `${w.id} keskipiste umpikorin sisällä — ei näkisi läpi`);
  }
  // Kori ei ole umpinainen yläosa: vanha kori-yla on poissa.
  assert.equal(v.parts.find((p) => p.id === 'kori-yla'), undefined);
  assert.ok(v.parts.find((p) => p.id === 'kori-alaraita'), 'alaraita on');
  assert.ok(v.parts.find((p) => p.id === 'kori-ylaraita'), 'yläraita on');
});

test('kuljettaja edessä, kilvissä teksti "2 · Senaatintori"', () => {
  const v = createVaunu({ key: 'A' });
  const head = v.parts.find((p) => p.id === 'kuljettaja-paa');
  assert.ok(head.center[0] > 5);
  for (const sign of v.parts.filter((p) => p.kind === 'sign')) {
    assert.equal(sign.text, '2 · Senaatintori');
  }
});

test('checkVaunu PASS molemmille vaunuille', () => {
  for (const key of ['A', 'B']) {
    const r = checkVaunu(createVaunu({ key }));
    assert.deepEqual(r.problems, [], r.problems.join('; '));
    assert.ok(r.ok);
  }
});

test('TRAM_COLORS: A vihreä, B keltainen', () => {
  assert.deepEqual(TRAM_COLORS.A.body, [0.18, 0.49, 0.31]);
  assert.deepEqual(TRAM_COLORS.B.body, [0.91, 0.71, 0.0]);
});
