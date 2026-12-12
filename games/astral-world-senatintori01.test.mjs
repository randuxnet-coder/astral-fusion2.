// games/astral-world-senatintori01.test.mjs
// ASTRAL-WORLD-SENATINTORI01 — testit node:test:llä.
//   node --test games/astral-world-senatintori01.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createSenatintori } from './astral-world-senatintori01.mjs';

const hashOf = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');

test('moduuli latautuu ja describe() täsmää lähteeseen', () => {
  const w = createSenatintori();
  const d = w.describe();
  assert.equal(d.schema, 'astral.world.senatintori.v1');
  assert.equal(d.variant, 'day');
  assert.equal(d.scale, 1);
  assert.equal(d.counts.parts, 1719);
  assert.equal(d.counts.triangles, 72932);
  assert.equal(d.counts.faces, 72932);
  assert.equal(d.counts.colliders, 629);
  assert.equal(d.counts.crystals, 3);
  assert.equal(d.counts.chunks, 7);
  assert.equal(d.counts.geometries, 505);
  assert.deepEqual(d.bounds, { min: [-165, 0, -151], max: [165, 54, 139] });
  assert.equal(d.source.variant, 'day');
  assert.match(d.source.commit, /^5a16223c/);
});

test('polygons(): 72 932 kolmiota, kaikki äärellisiä, värit 0..1', () => {
  const w = createSenatintori();
  const polys = w.polygons();
  assert.equal(polys.length, 72932);
  // Todellinen geometrian laajuus: kentän rajat ovat x ±165, z -151..139,
  // y 0..54, mutta kierrettyjen täytekorttelien kulmat ulottuvat
  // x = 167,78:ään ja z = -151,3:een, ja maapohjan alapinta on y = -0,18.
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of polys) {
    assert.equal(p.v.length, 3);
    assert.equal(p.c.length, 3);
    for (const pt of p.v) {
      for (let k = 0; k < 3; k++) {
        assert.ok(Number.isFinite(pt[k]), `epäärellinen kärki ${pt}`);
        if (pt[k] < min[k]) min[k] = pt[k];
        if (pt[k] > max[k]) max[k] = pt[k];
      }
    }
    for (const c of p.c) {
      assert.ok(Number.isFinite(c) && c >= 0 && c <= 1, `värialueen ulkopuolella ${c}`);
      assert.ok(!Number.isNaN(c) && c !== Infinity && c !== -Infinity);
    }
  }
  assert.deepEqual(min.map((v) => +v.toFixed(2)), [-165, -0.18, -151.3]);
  assert.deepEqual(max.map((v) => +v.toFixed(2)), [167.78, 54, 139]);
});

test('faces(): täysi metadata jokaiselle kolmiolle', () => {
  const w = createSenatintori();
  const faces = w.faces();
  assert.equal(faces.length, 72932);
  for (const f of faces) {
    assert.equal(typeof f.kind, 'string');
    assert.ok(f.sourceId.startsWith('senatintori:'));
    assert.equal(typeof f.chunk, 'string');
    assert.equal(typeof f.collidable, 'boolean');
    assert.equal(f.material, f.kind);
  }
  // Jokaista lajia on enemmän kuin yksi kasvo; kristallejakin on.
  const kinds = new Set(faces.map((f) => f.kind));
  assert.ok(kinds.has('building'));
  assert.ok(kinds.has('step'));
  assert.ok(kinds.has('crystal'));
  assert.ok(kinds.has('street'));
});

test('heightAt: tori, portaat, tasanne, terassi, kahvilaterassi', () => {
  const w = createSenatintori();
  // Tori: kivilaatan yläpinta on 0,06 (maasto-grid 0, laatta 0,06) —
  // ei tasan 0, ks. .md-dokumentin poikkeamat.
  assert.equal(w.heightAt(0, 0), 0.06);
  assert.equal(w.heightAt(-10, -5), 0.06);
  // Portaat nousevat 0,55 -> 4,95 -> tasanne 5,2 -> 5,9 -> 6,6.
  assert.equal(w.heightAt(-16, -33.5), 0.55);
  assert.equal(w.heightAt(-16, -46.6), 4.95);
  assert.equal(w.heightAt(-16, -49.5), 5.2);
  assert.equal(w.heightAt(-16, -52.9), 5.9);
  assert.equal(w.heightAt(-16, -54.7), 6.6);
  // Terassi 7,25; pääportiikin taso 8,11 (preset skaalaa KY:llä).
  assert.equal(w.heightAt(-40, -70), 7.25);
  assert.equal(w.heightAt(-16, -60), 8.11);
  // Kahvilaterassi 0,8.
  assert.equal(w.heightAt(27, -39), 0.8);
  // Puiston nurmi 0,05 (käytävien risteyksessä 0,09).
  assert.equal(w.heightAt(10, 105), 0.05);
});

test('heightAt: kirkon ja rakennuksen kohdalla null, samoin ulkopuolella', () => {
  const w = createSenatintori();
  assert.equal(w.heightAt(-16, -72), null); // kirkon runko terassilla
  assert.equal(w.heightAt(78.4, 0), null); // itäinen rakennus
  assert.equal(w.heightAt(14, -9), null); // koju torilla
  assert.equal(w.heightAt(3, 5), null); // patsas
  assert.equal(w.heightAt(200, 0), null);
  assert.equal(w.heightAt(0, 200), null);
  assert.equal(w.heightAt(-200, -200), null);
  assert.equal(w.heightAt(NaN, 0), null);
  assert.equal(w.heightAt(0, NaN), null);
  assert.equal(w.heightAt(Infinity, 0), null);
});

test('surfaceAt/classify: walkable, blocked, crossable; touch aina none', () => {
  const w = createSenatintori();
  const plaza = w.surfaceAt(0, 0);
  assert.equal(plaza.walk, 'walkable');
  assert.equal(plaza.touch, 'none');
  assert.equal(plaza.height, 0.06);
  assert.deepEqual(plaza.normal, [0, 1, 0]);
  assert.deepEqual(w.classify(0, 0), { type: 'ground', kind: 'plaza', walk: 'walkable', touch: 'none' });

  const building = w.surfaceAt(78.4, 0);
  assert.equal(building.walk, 'blocked');
  assert.equal(building.touch, 'none');
  assert.equal(w.classify(78.4, 0).walk, 'blocked');

  // Raitiovaunukiskot: alusta 0,09, kisko 0,13 (0,125 pyöristyy 2 desimaaliin).
  const bed = w.surfaceAt(0, 40.4);
  assert.equal(bed.walk, 'crossable');
  assert.equal(bed.touch, 'none');
  assert.equal(bed.height, 0.09);
  const rail = w.surfaceAt(0, 39.675);
  assert.equal(rail.walk, 'crossable');
  assert.equal(rail.height, 0.13);

  // Terassi ja portaat ovat walkable-luokkaa.
  assert.equal(w.surfaceAt(-40, -70).walk, 'walkable');
  assert.equal(w.classify(-40, -70).kind, 'terrace');
  assert.equal(w.surfaceAt(-16, -33.5).walk, 'walkable');
  assert.equal(w.classify(-16, -33.5).kind, 'stairs');

  // Alueen ulkopuoli ja NaN -> null.
  assert.equal(w.surfaceAt(200, 0), null);
  assert.equal(w.classify(200, 0), null);
  assert.equal(w.surfaceAt(NaN, 0), null);
  assert.equal(w.classify(NaN, NaN), null);
});

test('normalAt: [0,1,0] maan päällä, null muualla', () => {
  const w = createSenatintori();
  assert.deepEqual(w.normalAt(0, 0), [0, 1, 0]);
  assert.deepEqual(w.normalAt(-40, -70), [0, 1, 0]);
  assert.equal(w.normalAt(200, 0), null);
  assert.equal(w.normalAt(-16, -72), null);
  assert.equal(w.normalAt(NaN, 0), null);
});

test('zoneAt/obstacleAt: {height, walk, obstacle}', () => {
  const w = createSenatintori();
  assert.deepEqual(w.zoneAt(0, 0), { zone: 'plaza', height: 0.06, walk: 'walkable', obstacle: null });
  assert.deepEqual(w.zoneAt(-16, -33.5), { zone: 'stairs', height: 0.55, walk: 'walkable', obstacle: null });
  assert.deepEqual(w.zoneAt(-40, -70), { zone: 'terrace', height: 7.25, walk: 'walkable', obstacle: null });
  const church = w.zoneAt(-16, -72);
  assert.equal(church.walk, 'blocked');
  assert.equal(church.obstacle, 'senatintori:cathedral:body');
  assert.equal(church.height, 7.25);
  const track = w.zoneAt(0, 40.4);
  assert.equal(track.walk, 'crossable');
  assert.equal(track.zone, 'street');
  assert.equal(w.zoneAt(200, 0), null);
  assert.equal(w.zoneAt(NaN, 0), null);

  const ob = w.obstacleAt(-16, -72);
  assert.equal(ob.sourceId, 'senatintori:cathedral:body');
  assert.equal(ob.kind, 'building');
  assert.equal(w.obstacleAt(0, 0), null);
  assert.equal(w.obstacleAt(200, 0), null);
  assert.equal(w.obstacleAt(NaN, 0), null);
});

test('stepBlocked: tasainen sallittu, portaat sallittu, jyrkkä ja este estetty', () => {
  const w = createSenatintori();
  assert.equal(w.stepBlocked(0, 0, -10, -5), false); // tasainen tori
  assert.equal(w.stepBlocked(0, 0, -16, -33.5), false); // torilta 1. askelmalle (0,49)
  assert.equal(w.stepBlocked(-16, -46.6, -16, -49.5), false); // 4,95 -> 5,2
  assert.equal(w.stepBlocked(-16, -54.7, -40, -70), false); // 6,6 -> 7,25, porrasalue sallii 0,7
  assert.equal(w.stepBlocked(-40, -70, -16, -54.7), false); // alas sama
  assert.equal(w.stepBlocked(0, 0, -40, -70), true); // 0,06 -> 7,25 suoraan
  assert.equal(w.stepBlocked(0, 0, 78.4, 0), true); // kohde rakennus
  assert.equal(w.stepBlocked(0, 0, 27, -39), true); // kahvilaterassi 0,8 ilman porrasta
  assert.equal(w.stepBlocked(0, 0, 200, 0), true); // ulkopuolelle
  assert.equal(w.stepBlocked(NaN, 0, 0, 0), true);
});

test('crystals: 3 oikeissa paikoissa', () => {
  const w = createSenatintori();
  const c = w.crystals();
  assert.equal(c.length, 3);
  const byId = Object.fromEntries(c.map((x) => [x.id, x]));
  assert.deepEqual(byId['crystal:blue'].position, [3, 10.5, 5]);
  assert.deepEqual(byId['crystal:gold'].position, [15, 6.2, 11]);
  assert.deepEqual(byId['crystal:violet'].position, [-16, 47.9, -72]);
  for (const x of c) assert.equal(x.collectRadius, 2.5);
});

test('objects: 1 719, jokaisella sourceId; chunks 6 + always', () => {
  const w = createSenatintori();
  const objs = w.objects();
  assert.equal(objs.length, 1719);
  const ids = new Set();
  for (const o of objs) {
    assert.ok(o.sourceId.startsWith('senatintori:'), o.sourceId);
    assert.equal(typeof o.kind, 'string');
    assert.equal(typeof o.chunk, 'string');
    assert.equal(typeof o.collidable, 'boolean');
    assert.ok(o.bounds.min.every(Number.isFinite) && o.bounds.max.every(Number.isFinite));
    assert.ok(o.bounds.min[0] <= o.bounds.max[0]);
    ids.add(o.sourceId);
  }
  assert.equal(ids.size, 1719); // ei kahta samaa

  const chunks = w.chunks();
  assert.equal(chunks.length, 7);
  assert.deepEqual(chunks.map((c) => c.id).sort(),
    ['always', 'etela', 'ita', 'kirkko', 'lansi', 'plaza', 'pohjoinen'].sort());
  assert.equal(chunks.reduce((n, c) => n + c.partCount, 0), 1719);
  assert.equal(chunks.find((c) => c.id === 'always').partCount, 5);
  assert.equal(chunks.find((c) => c.id === 'plaza').partCount, 391);
});

test('walkableAreas ja obstacles', () => {
  const w = createSenatintori();
  const areas = w.walkableAreas();
  const byId = Object.fromEntries(areas.map((a) => [a.id, a]));
  assert.equal(byId.plaza.height, 0.06);
  assert.equal(byId.terrace.height, 7.25);
  assert.equal(byId['cafe-terrace'].height, 0.8);
  assert.deepEqual(byId.terrace.bounds, { min: [-43.5, 7.25, -86.5], max: [11.5, 7.25, -55.1] });
  assert.ok(areas.some((a) => a.id.startsWith('street-')));
  assert.ok(areas.some((a) => a.id.startsWith('sidewalk-')));

  const obs = w.obstacles();
  assert.equal(obs.length, 629);
  assert.ok(obs.some((o) => o.sourceId === 'senatintori:cathedral:body'));
  for (const o of obs) {
    assert.ok(o.min.every(Number.isFinite) && o.max.every(Number.isFinite));
  }
});

test('scale-optio skaalaa kaiken geometrian ja kyselyt', () => {
  const w1 = createSenatintori();
  const w2 = createSenatintori({ scale: 0.5 });
  assert.equal(w2.describe().bounds.max[0], 82.5);
  assert.deepEqual(w2.describe().bounds, { min: [-82.5, 0, -75.5], max: [82.5, 27, 69.5] });
  assert.equal(w2.heightAt(0, 0), 0.03);
  assert.equal(w2.heightAt(-20, -35), 3.625); // terassi puolessa koossa
  assert.equal(w2.heightAt(-8, -16.75), 0.275); // porras 0 puolessa koossa
  assert.equal(w2.polygons().length, 72932);
  assert.equal(w2.objects().length, 1719);
  assert.deepEqual(w2.crystals()[0].position, [1.5, 5.25, 2.5]);
  assert.equal(w2.crystals()[0].collectRadius, 1.25);
  // Kärki puolittuu: ensimmäisen kolmion jokainen koordinaatti.
  const p1 = w1.polygons()[0].v, p2 = w2.polygons()[0].v;
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 3; k++) assert.equal(p2[i][k], p1[i][k] * 0.5);
  }
});

test('determinismi: kaksi luontia, sama polygons-hash', () => {
  const a = createSenatintori();
  const b = createSenatintori();
  assert.equal(hashOf(a.polygons()), hashOf(b.polygons()));
  assert.equal(hashOf(a.faces()), hashOf(b.faces()));
  assert.equal(hashOf(a.objects()), hashOf(b.objects()));
});

test('optiot: vain day-variantti, scale > 0', () => {
  assert.throws(() => createSenatintori({ variant: 'night' }), /variant must be 'day'/);
  assert.throws(() => createSenatintori({ scale: 0 }), /scale must be/);
  assert.throws(() => createSenatintori({ scale: -1 }), /scale must be/);
  assert.throws(() => createSenatintori({ scale: NaN }), /scale must be/);
  assert.throws(() => createSenatintori(null), /options must be an object/);
  assert.doesNotThrow(() => createSenatintori());
  assert.doesNotThrow(() => createSenatintori({}));
  assert.doesNotThrow(() => createSenatintori({ variant: 'day', scale: 2 }));
});
