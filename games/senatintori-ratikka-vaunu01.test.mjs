import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVaunu, checkVaunu, TRAM_COLORS, VAUNU_LENGTH_M, VAUNU_WIDTH_M, VAUNU_HEIGHT_M,
} from './senatintori-ratikka-vaunu01.mjs';

test('vaunu A: osia 55, istuimia 20, ovilehtiä 8', () => {
  const v = createVaunu({ key: 'A' });
  assert.equal(v.parts.length, 55);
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

test('ovet: 2 ovea / sivu, lehdet liukuvat 0,55 m', () => {
  const v = createVaunu({ key: 'A' });
  const doors = v.parts.filter((p) => p.kind === 'door');
  const right = doors.filter((p) => p.door.side === 'oikea');
  const left = doors.filter((p) => p.door.side === 'vasen');
  assert.equal(right.length, 4);
  assert.equal(left.length, 4);
  for (const d of doors) assert.equal(d.door.closedX, d.center[0]);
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
