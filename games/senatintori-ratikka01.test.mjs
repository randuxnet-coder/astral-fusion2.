import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRatikkaLine, checkRatikka, trackSegments,
  GAUGE_M, MIN_RADIUS_M, WIRE_Y_M,
  CENTER_Z, NORTH_TRACK_Z, SOUTH_TRACK_Z, TRACK_SPACING_M,
  MARIA_NORTH_TRACK_X,
} from './senatintori-ratikka01.mjs';

test('raideleveys on Helsingin 1000 mm', () => {
  assert.equal(GAUGE_M, 1.0);
});

test('Aleksanterinkadun keskilinja ja raiteet presetin mukaan', () => {
  assert.equal(CENTER_Z, 42.0); // kirjasto: ajorata Z 35..49
  assert.equal(NORTH_TRACK_Z, 40.4); // länteen
  assert.equal(SOUTH_TRACK_Z, 43.6); // itään
  assert.equal(TRACK_SPACING_M, 3.2); // 43,6 - 40,4, ei 3,0 m
  const line = createRatikkaLine();
  assert.equal(line.centerZ, 42.0);
  assert.equal(line.trackSpacing, 3.2);
});

test('kaarre Mariankadulle, säde 10 m, tangenttijatkuva', () => {
  const line = createRatikkaLine();
  assert.equal(line.curve.street, 'Mariankatu');
  assert.ok(line.curve.radius >= MIN_RADIUS_M);
  assert.equal(line.curve.radius, 10);
  assert.deepEqual(line.curve.start, { x: 101.6, z: 43.6 });
  assert.deepEqual(line.curve.center, { x: 101.6, z: 33.6 });
  assert.deepEqual(line.curve.end, { x: 111.6, z: 33.6 });
  assert.equal(line.curve.end.x, MARIA_NORTH_TRACK_X);
});

test('kaksi pysäkkiä H0405/H0406, linjat 2,4,5,7', () => {
  const line = createRatikkaLine();
  assert.deepEqual(line.stops.map(s => s.id), ['H0405', 'H0406']);
  for (const s of line.stops) assert.deepEqual(s.lines, [2, 4, 5, 7]);
});

test('laiturit raiteiden vieressä, eivät niiden päällä eivätkä jalkakäytävällä', () => {
  const line = createRatikkaLine();
  // H0405 (itään): laituri z 45,0..47,0, eteläisen raiteen 43,6
  // eteläpuolella, reuna 1,4 m keskilinjasta, alustan reunasta 0,3 m.
  // H0406 (länteen): laituri z 37,0..39,0, pohjoisen raiteen 40,4
  // pohjoispuolella, reuna 1,4 m keskilinjasta.
  const [h0405, h0406] = line.platforms;
  assert.deepEqual([h0405.z0, h0405.z1], [45.0, 47.0]);
  assert.deepEqual([h0406.z0, h0406.z1], [37.0, 39.0]);
  assert.ok(h0405.z0 > line.southTrackZ + 1.1); // ei alustan päällä
  assert.ok(h0406.z1 < line.northTrackZ - 1.1);
  // Epsilon: 45,0 - 43,6 on liukulukuina 1,3999999999999986.
  assert.ok(h0405.z0 - line.southTrackZ + 1e-9 >= 1.4);
  assert.ok(line.northTrackZ - h0406.z1 + 1e-9 >= 1.4);
  for (const p of line.platforms) {
    assert.ok(p.z0 >= 35 && p.z1 <= 49, 'laituri ajoradalla Z 35..49');
  }
});

test('ajojohtimen korkeus y = 6,2 m kuten presetissä', () => {
  assert.equal(WIRE_Y_M, 6.2);
  const line = createRatikkaLine();
  for (const w of line.wires) assert.equal(w.y, 6.2);
});

test('uudet pylväät vapaina paikoilla, kaukana raiteista', () => {
  const line = createRatikkaLine();
  assert.equal(line.poles.length, 4);
  const segs = trackSegments();
  const segDist = (px, pz, s) => {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0;
    const len2 = dx * dx + dz * dz;
    let t = len2 === 0 ? 0 : ((px - s.x0) * dx + (pz - s.z0) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (s.x0 + t * dx), pz - (s.z0 + t * dz));
  };
  for (const pole of line.poles) {
    for (const s of segs) {
      assert.ok(segDist(pole.x, pole.z, s) >= 3,
        `pylväs (${pole.x}, ${pole.z}) liian lähellä raidetta ${s.id}`);
    }
  }
});

test('checkRatikka PASS', () => {
  const r = checkRatikka();
  assert.equal(r.ok, true, r.problems.join(', '));
});

test('polygons() palauttaa 2 laiturikasvoa S0-muodossa', () => {
  const polys = createRatikkaLine().polygons();
  assert.equal(polys.length, 2);
  for (const p of polys) {
    assert.equal(p.v.length, 4);
    assert.equal(p.c.length, 3);
  }
});
