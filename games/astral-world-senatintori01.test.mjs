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
  assert.equal(d.counts.parts, 2102);
  assert.equal(d.counts.triangles, 94160);
  assert.equal(d.counts.faces, 94160);
  assert.equal(d.counts.colliders, 652); // +16 ratikkalinja V2/V3, +2 tikkaat/tasanne, +9 ohjaamon lasitus, +7 ohjaamon sisustus, +3 kantavat rakenteet (huippu, tasanteen tuet, tikkaiden kiinnikkeet)
  assert.equal(d.counts.crystals, 3);
  assert.equal(d.counts.chunks, 7);
  // Korjauskierros 4: 572 -> 579 — pylväiden lohkomäärä
  // 16/10 -> 24/16 loi uusia sylinterivariantteja.
  // Korjauskierros 5: 579 -> 581 — rumpukate + apostolin
  // kaapu toivat kaksi uutta geometriaa.
  // Korjauskierros 6: 581 -> 586 — kupolihelmet (3),
  // frustum-kapiteelit/jalustat (2) toivat viisi uutta.
  // Korjauskierros 7: 586 -> 584 — ristikkomasto/puomit
  // korvasivat umpipalkit (vähemmän variantteja).
  // Korjauskierros 7, lisäys 2: 584 -> 585 — kurjen kyltin
  // tekstin uudet beam-variantit (188 vetoa, dedup).
  // Ratikkalinja V1: 585 -> 591 — laiturin laatikko (1) +
  // kaarrepylväiden varsi/tukivarsi-variantit (5).
  // Ratikkalinja V2/V3: 591 -> 609 — Kirkkokadun raiteet (2),
  // kaarteet (2 x bed + rail), laiturit/katokset (4 x 2) ja
  // Kirkkokadun pylväiden varsi/tukivarsi-variantit.
  // Taikuri nosturiin: 609 -> 611 — tikkaiden kiskot +
  // askelmat (2 uutta beam-varianttia); tasanne dedupautui
  // olemassa olevaan laatikkogeometriaan.
  // Ohjaamon lasitus: 611 -> 614 — lattia/katto (1), kulma-
  // pilarit (1), lasiruudut (1; pohjoinen/eteläinen ja
  // läntinen/itäinen ovat sama geometria käännettynä).
  // Ohjaamon sisustus: 614 -> 621 — pohjoislasi kapeutui
  // oviaukon takia omaksi geometriakseen (1), istuimen jalusta
  // (1), selkänoja (1), konsolit (2) ja sauvat (2) eivät
  // dedupaudu keskenään (pyöristys siirto-normalisoinnissa).
  // Ohjainsauvat: 621 -> 620 — paksunnetut (0,09 m) ja keltaiset
  // sauvat dedupautuvat yhdeksi geometriaksi (pyöristys toisin päin).
  // Kantavat rakenteet: 620 -> 623 — huippu (ylärengas + 2 jalkaa
  // + 2 vetotankoa), tasanteen tuet (2 vinotukea + poikkitanko) ja
  // tikkaiden kiinnikkeet (16 lyhyttä palkkia) tuovat 27 palkkia
  // (+324 kolmiota) mutta vain 3 uutta uniikkia geometriaa.
  // 15 m korkeampi nosturi + koukun uusiminen: 623 -> 624 —
  // pidempi masto/tikkaat tuovat paljon palkkeja mutta ne
  // dedupautuvat lähes kokonaan (sama poikkileikkaus, sama
  // suunta); vain 1 uusi uniikki geometria.
  assert.equal(d.counts.geometries, 624);
  assert.deepEqual(d.bounds, { min: [-165, 0, -151], max: [165, 54, 139] });
  assert.equal(d.source.variant, 'day');
  // Korjauskierros 5: preset elää nyt tällä branchilla, joten
  // source.commit on branchin nimi (ei Chase-commit); blob on
  // koneellisesti tarkistettu tunniste (generaattori --check).
  // Ratikkalinja V2/V3: branchi feature/senatintori-ratikka-v2.
  // Nosturi kaivurin viereen: branchi feature/taikurin-kaivuri-peliin01.
  assert.equal(d.source.commit, 'feature/taikurin-kaivuri-peliin01');
  assert.equal(d.source.blobSha1, '7a976449478c525ebdd366b81b8af1e54ae6d0a6');
  // Generaattori on repositoriossa (ei enää paikallinen tiedosto).
  assert.equal(d.source.generator, 'games/astral-world-senatintori01.generate.mjs');
});

test('polygons(): 91 174 kolmiota, kaikki äärellisiä, värit 0..1', () => {
  const w = createSenatintori();
  const polys = w.polygons();
  assert.equal(polys.length, 94160);
  // Todellinen geometrian laajuus: kentän rajat ovat x ±165, z -151..139,
  // y 0..54; kierrettyjen täytekorttelien kulmat ulottuvat
  // z = -151,3:een, ja maapohjan alapinta on y = -0,18.
  // (Ennen nosturin siirtoa 2027-01-02 puomin kärki ulottui
  // x = 167,75:een — nyt itäraja on kentän reuna 165.)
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
  assert.deepEqual(max.map((v) => +v.toFixed(2)), [165, 54, 139]);
});

test('faces(): täysi metadata jokaiselle kolmiolle', () => {
  const w = createSenatintori();
  const faces = w.faces();
  assert.equal(faces.length, 94160);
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
  // Raideleveys 1,0 m (ratikkalinja V1): pohjoisen raiteen kiskot
  // 40,4 ± 0,5, eli eteläinen kisko z 39,9 (aiemmin 39,675, kun väli oli 1,45 m).
  const bed = w.surfaceAt(0, 40.4);
  assert.equal(bed.walk, 'crossable');
  assert.equal(bed.touch, 'none');
  assert.equal(bed.height, 0.09);
  const rail = w.surfaceAt(0, 39.9);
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

test('objects: 2 093, jokaisella sourceId; chunks 6 + always', () => {
  const w = createSenatintori();
  const objs = w.objects();
  assert.equal(objs.length, 2102);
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
  assert.equal(ids.size, 2102); // ei kahta samaa

  const chunks = w.chunks();
  assert.equal(chunks.length, 7);
  assert.deepEqual(chunks.map((c) => c.id).sort(),
    ['always', 'etela', 'ita', 'kirkko', 'lansi', 'plaza', 'pohjoinen'].sort());
  assert.equal(chunks.reduce((n, c) => n + c.partCount, 0), 2102);
  assert.equal(chunks.find((c) => c.id === 'always').partCount, 5);
  assert.equal(chunks.find((c) => c.id === 'plaza').partCount, 400); // +6 BAR-kyltti +1 suojatie +2 medaljonki/rengas
  assert.equal(chunks.find((c) => c.id === 'etela').partCount, 573); // +6 zebraa +3 räystästä +5 kurjen ristikko (korjauskierros 7) +1 kurjen kyltin teksti (korjauskierros 7, lisäys 2) +8 ratikkalinja V1 (2 laituria + 6 pylväiden osaa) +2 tikkaat/tasanne (taikuri nosturiin) +9 ohjaamon lasitus +7 ohjaamon sisustus +3 kantavat rakenteet +2 vaunu ja vaijeri-3 (koukku, 2026-12-19) +4 puomin valorivi (2026-12-19)
  assert.equal(chunks.find((c) => c.id === 'kirkko').partCount, 513); // +143 kirkon tarkennus (korjauskierros 3) + 16 (korjauskierros 5: 4 rumpukatet + 12 apostolin kaapua) - 3 (korjauskierros 6: kellon edessä ollut rumpupylväs + jalusta + kapiteeli pois) - 3 (korjauskierros 7: 3 rumpupylvästä pois + 6 kellotaulua/kehystä = -3) + 24 (ratikkalinja V2/V3: Kirkkokadun etelärivin pylväiden osia + kaarteiden osia)
  assert.equal(chunks.find((c) => c.id === 'ita').partCount, 239); // +13 Sederholm +2 räystästä +1 portin räystäs +10 ratikkalinja V1 (kaarrepylväiden osia) + 26 ratikkalinja V2/V3 (Mariankadun/Tuomiokirkon laiturit + katokset + itäpylväät)
  assert.equal(chunks.find((c) => c.id === 'lansi').partCount, 181); // +3 räystästä + 16 ratikkalinja V2/V3 (Snellmaninkadun laituri + katos + länsipylväät)
  assert.equal(chunks.find((c) => c.id === 'pohjoinen').partCount, 191); // +5 räystästä + 50 ratikkalinja V2/V3 (Kirkkokadun raiteet + pohjoisrivin pylväät + Kirkkokadun laituri/katos)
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
  assert.equal(obs.length, 652); // +16 ratikkalinja V2/V3, +2 tikkaat/tasanne, +9 ohjaamon lasitus, +7 ohjaamon sisustus, +3 kantavat rakenteet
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
  assert.equal(w2.polygons().length, 94160);
  assert.equal(w2.objects().length, 2102);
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

test('kattoharjat: päärakennusten harja kulkee paikallista x-akselia pitkin (korjattu v5)', () => {
  const w = createSenatintori();
  const faces = w.faces();
  // Etelärivi (rotY 0): harja maailman x-suunnassa — huippupisteet
  // eroavat x:ssä, eivät z:ssä. Itärivi (rotY +π/2): harja z-suunnassa.
  const apexOf = (sourceId) => {
    const tris = faces.filter((f) => f.sourceId === sourceId);
    assert.ok(tris.length > 0, sourceId);
    const top = Math.max(...tris.flatMap((t) => t.v.map((p) => p[1])));
    const pts = tris.flatMap((t) => t.v).filter((p) => p[1] === top);
    return pts;
  };
  const south = apexOf('senatintori:city:south:west:roof');
  const sxs = new Set(south.map((p) => +p[0].toFixed(2)));
  const szs = new Set(south.map((p) => +p[2].toFixed(2)));
  assert.ok(sxs.size > 1, 'south roof ridge spans x');
  assert.equal(szs.size, 1, 'south roof ridge is a single z');
  assert.equal(Math.max(...sxs) - Math.min(...sxs), 32); // harjan pituus = w
  // Itärivi (rotY +π/2): harja z-suunnassa. Sederholmin talo ei ole
  // tässä: sillä on mansardikatto (v6), ei harjaa — ks. mansardi-testi.
  const east = apexOf('senatintori:city:east:middle:roof');
  const exs = new Set(east.map((p) => +p[0].toFixed(2)));
  const ezs = new Set(east.map((p) => +p[2].toFixed(2)));
  assert.equal(exs.size, 1, 'east roof ridge is a single x');
  assert.ok(ezs.size > 1, 'east roof ridge spans z');
  assert.equal(Math.max(...ezs) - Math.min(...ezs), 20); // harjan pituus = w
});

test('Sederholmin mansardikatto: tasainen laki, siniharmaa runko, kattolyhdyt', () => {
  const w = createSenatintori();
  const objs = w.objects();
  const byId = (id) => objs.find((o) => o.sourceId === `senatintori:${id}`);
  assert.equal(byId('city:east:north:body').color, '#8fa3b0');
  const roof = byId('city:east:north:roof');
  assert.equal(roof.kind, 'mansard-roof');
  assert.equal(roof.bounds.max[1], 14.45);
  // 6 kattolyhtyä (runko + katto / lyhty) + räystäs + 2 piippua.
  assert.equal(objs.filter((o) => o.sourceId.includes('city:east:north:dormer:')).length, 12);
  assert.equal(byId('city:east:north:cornice').kind, 'cornice');
  assert.equal(objs.filter((o) => o.kind === 'cornice').length, 16);
});

test('v6-täydennys: BAR-kyltti, suojatiet, patsaan rengas, lankkukansi', () => {
  const w = createSenatintori();
  const objs = w.objects();
  const byId = (id) => objs.find((o) => o.sourceId === `senatintori:${id}`);
  // BAR-kyltti: 2 tasoa + 2 tekstiä + 2 kehystä (2,5, 0,62, -30,5).
  const bar = objs.filter((o) => o.kind === 'bar-sign');
  assert.equal(bar.length, 6);
  const panel = byId('square:bar-sign:0:panel');
  assert.equal(panel.color, '#f4f1ea');
  assert.deepEqual(panel.bounds.min.map((v) => +v.toFixed(2)), [2.07, 0, -30.75]);
  assert.deepEqual(panel.bounds.max.map((v) => +v.toFixed(2)), [3.12, 1.24, -29.9]);
  assert.equal(byId('square:bar-sign:0:letters').color, '#33302a');
  // Suojatiet: 1 tasanteen ylitys + 6 zebraa; vain tasot ovat esteitä.
  const walks = objs.filter((o) => o.kind === 'crosswalk');
  assert.equal(walks.length, 7);
  assert.ok(walks.every((o) => o.collidable === false));
  assert.equal(w.obstacles().filter((o) => o.kind === 'crosswalk').length, 0);
  // Patsaan medaljonki + rengas (r 6,25 / 5,9..6,25), eivät esteitä.
  assert.equal(byId('square:statue-medallion').kind, 'medallion');
  assert.equal(byId('square:statue-ring').kind, 'statue-ring');
  assert.equal(byId('square:statue-ring').collidable, false);
  // Kahvilaterassin lankut: 12 kpl, 2 sävyä, yläpinta 0,84.
  const planks = objs.filter((o) => o.kind === 'deck-plank');
  assert.equal(planks.length, 12);
  assert.equal(new Set(planks.map((o) => o.color)).size, 2);
  assert.ok(planks.every((o) => Math.abs(o.bounds.max[1] - 0.84) < 1e-9));
});

test('ajojohdinpylväät: 64 pylvästä (40 + 4 kaarrepylvästä V1 + 20 Kirkkokadun pylvästä V2/V3), siirretyt x=±75 z=36,5 talojen ulkopuolella', () => {
  const w = createSenatintori();
  const objs = w.objects();
  const poles = objs.filter((o) => o.kind === 'catenary-pole');
  assert.equal(poles.length, 256); // 64 pylvästä x 4 osaa
  // Jalustat (keskipiste y 0,2) antavat pylväiden paikat.
  const bases = poles.filter((o) => Math.abs((o.bounds.min[1] + o.bounds.max[1]) / 2 - 0.2) < 0.01);
  assert.equal(bases.length, 64);
  const at = (x, z) => bases.some((o) =>
    Math.abs((o.bounds.min[0] + o.bounds.max[0]) / 2 - x) < 0.01 &&
    Math.abs((o.bounds.min[2] + o.bounds.max[2]) / 2 - z) < 0.01);
  assert.ok(at(75, 36.5), 'east relocated pole');
  assert.ok(at(-75, 36.5), 'west relocated pole');
  assert.ok(!at(75, 33.8) && !at(-75, 33.8), 'no pole left inside the buildings');
  // Ratikkalinjan V1 kaarrepylväät Mariankadun kaarteella.
  assert.ok(at(105, 50.5), 'curve pole 40');
  assert.ok(at(117, 44), 'curve pole 41');
  assert.ok(at(117, 36), 'curve pole 42');
  assert.ok(at(117, 30), 'curve pole 43');
  // Ratikkalinjan V2/V3 Kirkkokadun pylväät: 9 pohjoisrivissä
  // (z -97,5) + 11 etelärivissä (z -87). Laiturin (x -75..-45)
  // kohdalla ei pohjoisriviä.
  const kirkkoNorth = bases.filter((o) =>
    Math.abs((o.bounds.min[2] + o.bounds.max[2]) / 2 + 97.5) < 0.01);
  const kirkkoSouth = bases.filter((o) =>
    Math.abs((o.bounds.min[2] + o.bounds.max[2]) / 2 + 87) < 0.01);
  assert.equal(kirkkoNorth.length, 9);
  assert.equal(kirkkoSouth.length, 11);
  assert.ok(at(-90, -97.5), 'Kirkkokatu north pole');
  assert.ok(at(90, -87), 'Kirkkokatu south pole');
  assert.ok(!at(-75, -97.5), 'no north pole at the Kirkkokatu platform');
  // Yksikään jalusta ei ole Sederholmin / yliopistorivin jalanjäljessä.
  for (const b of bases) {
    const cx = (b.bounds.min[0] + b.bounds.max[0]) / 2;
    const cz = (b.bounds.min[2] + b.bounds.max[2]) / 2;
    const inEast = cx >= 68.5 && cx <= 81.5 && cz >= 13 && cz <= 35;
    const inWest = cx >= -81.5 && cx <= -68.5 && cz >= 12 && cz <= 35;
    assert.ok(!inEast && !inWest, `pole base (${cx}, ${cz}) inside a building`);
  }
});

test('kiskokaarre: alustan yksikään kärki ei ole rakennuksen sisällä (AABB-artefakti)', () => {
  const w = createSenatintori();
  const faces = w.faces().filter((f) => f.sourceId === 'senatintori:street:tram-curve:union-south-0:bed');
  assert.ok(faces.length > 0);
  for (const f of faces) {
    for (const [x, , z] of f.v) {
      const inside = x >= 18 && x <= 46 && z >= 52 && z <= 66;
      assert.ok(!inside, `curve bed vertex (${x}, ${z}) inside city:south:east`);
    }
  }
});

test('textures(): 14 kuviota, kohteet ovat olemassa, BAR-kyltti osittain geometriana', () => {
  const w = createSenatintori();
  const tex = w.textures();
  assert.equal(tex.length, 14);
  const objs = w.objects();
  const ids = new Set(objs.map((o) => o.sourceId.replace(/^senatintori:/, '')));
  const kinds = new Set(objs.map((o) => o.kind));
  const byId = Object.fromEntries(tex.map((t) => [t.id, t]));
  for (const t of tex) {
    assert.equal(typeof t.id, 'string');
    assert.equal(typeof t.pattern, 'string');
    assert.ok(typeof t.note === 'string' && t.note.length > 0, t.id);
    for (const k of (t.targets.kinds || [])) assert.ok(kinds.has(k), `${t.id} kind ${k} missing`);
    for (const id of (t.targets.ids || [])) assert.ok(ids.has(id), `${t.id} part ${id} missing`);
  }
  assert.equal(byId['sign-street'].texts.length, 7);
  assert.deepEqual(byId['sign-tram-stop'].texts, ['Senaatintori']);
  assert.equal(byId['sign-bar'].status, 'partial-geometry');
  assert.deepEqual(byId['sign-bar'].targets.ids, [
    'square:bar-sign:0:panel', 'square:bar-sign:0:letters', 'square:bar-sign:0:frame',
    'square:bar-sign:1:panel', 'square:bar-sign:1:letters', 'square:bar-sign:1:frame',
  ]);
  assert.equal(objs.filter((o) => o.kind === 'sign').length, 8); // 7 katukylttiä + kurjen kyltti (korjauskierros 7)
  assert.equal(objs.filter((o) => o.kind === 'bar-sign').length, 6);
  // Nosturin kyltin teksti (korjauskierros 7, lisäys 2): Mikan oma
  // tuotantoteksti, kokonaan geometriana — ei tekstuurimääritys.
  assert.equal(byId['sign-crane'].status, 'geometry');
  assert.deepEqual(byId['sign-crane'].texts, [
    'R&X Enterprises presents', 'Mika Härkönen productions', 'Seikka',
  ]);
  assert.deepEqual(byId['sign-crane'].targets.ids, [
    'square:crane:sign:plate', 'square:crane:sign:letters',
  ]);
  assert.equal(objs.filter((o) => o.kind === 'crane-sign').length, 1);
});

test('lights(): 3 pistelvaloa, emissiiviset lajit täsmäävät, hehkupisteet äärellisiä', () => {
  const w = createSenatintori();
  const l = w.lights();
  assert.equal(l.pointLights.length, 3);
  for (const pl of l.pointLights) {
    assert.ok(pl.position.every(Number.isFinite));
    assert.match(pl.color, /^#[0-9a-f]{6}$/);
    assert.ok(pl.intensity > 0 && pl.distance > 0 && pl.decay === 2);
  }
  assert.deepEqual(l.pointLights.map((p) => p.id), ['tree-glow', 'market-glow', 'church-glow']);
  assert.equal(l.scene.hemisphere.intensityDay, 1.5);
  assert.equal(l.scene.sun.intensityDay, 1.35);
  // Emissiivisten lajien lukumäärät täsmäävät geometrian osiin.
  const objs = w.objects();
  const countKind = (k) => objs.filter((o) => o.kind === k).length;
  for (const e of l.emissive) assert.equal(countKind(e.kind), e.count, `emissive ${e.kind}`);
  assert.equal(l.glowPoints.lampGlobes.length, 28);
  assert.equal(l.glowPoints.treeLights.length, 20);
  assert.equal(l.glowPoints.stringBulbs.length, 18);
  assert.equal(l.glowPoints.stringBulbs.reduce((n, s) => n + s.bulbs.length, 0), 163);
  assert.equal(l.glowPoints.carouselRim.rings[0].count + l.glowPoints.carouselRim.rings[1].count, 72);
  for (const p of [...l.glowPoints.lampGlobes, ...l.glowPoints.treeLights]) {
    assert.ok(p.every(Number.isFinite));
    assert.ok(p[0] >= -165 && p[0] <= 165 && p[2] >= -151 && p[2] <= 139);
  }
  // Skaalaus: puolessa koossa valopaikat puolittuvat.
  const half = createSenatintori({ scale: 0.5 }).lights();
  assert.deepEqual(half.pointLights[0].position, l.pointLights[0].position.map((v) => v * 0.5));
  assert.equal(half.glowPoints.lampGlobes.length, 28);
});

test('groups(): Sederholmin talo yhtenä siirrettävänä kokonaisuutena', () => {
  const w = createSenatintori();
  const groups = w.groups();
  assert.equal(groups.length, 1);
  const g = groups[0];
  assert.equal(g.id, 'city:east:north');
  assert.equal(g.label, 'Sederholmin talo');
  assert.equal(g.address, 'Aleksanterinkatu 16, 00170 Helsinki');
  assert.equal(g.built, 1757);
  assert.equal(g.chunk, 'ita');
  assert.deepEqual(g.partIds, ['city:east:north:body', 'city:east:north:cornice', 'city:east:north:roof',
    'city:east:north:dormer:0:body', 'city:east:north:dormer:0:roof',
    'city:east:north:dormer:1:body', 'city:east:north:dormer:1:roof',
    'city:east:north:dormer:2:body', 'city:east:north:dormer:2:roof',
    'city:east:north:dormer:3:body', 'city:east:north:dormer:3:roof',
    'city:east:north:dormer:4:body', 'city:east:north:dormer:4:roof',
    'city:east:north:dormer:5:body', 'city:east:north:dormer:5:roof',
    'city:east:north:chimney:0', 'city:east:north:chimney:1']);
  assert.equal(g.partCount, 17);
  // Rajaus lasketaan todellisista osista: räystäs (runkoa 0,7 m
  // isompi) leventää jalanjälkeä 0,35 m / sivu; vertailu 1 cm
  // toleranssilla, koska rajat ovat pyöristämättömiä doubleja.
  const close = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.01);
  assert.ok(close(g.bounds.min, [68.15, 0, 12.65]) && close(g.bounds.max, [81.85, 15.95, 35.35]),
    `Sederholm bounds ${JSON.stringify(g.bounds)}`);
  assert.ok(g.deviations.length >= 2, 'known deviations recorded');
  // Skaalaus puolittaa rajauksen.
  const half = createSenatintori({ scale: 0.5 }).groups()[0];
  assert.ok(close(half.bounds.min, [34.08, 0, 6.33]) && close(half.bounds.max, [40.93, 7.98, 17.68]),
    `Sederholm half bounds ${JSON.stringify(half.bounds)}`);
});

test('loading(): LOD-ohje adapterille, ei latauslogiikkaa moduulissa', () => {
  const w = createSenatintori();
  const ld = w.loading();
  assert.equal(ld.implementation, 'astral-graphics/SenaatintoriChunks.mjs (adapteri, ei kirjasto)');
  assert.equal(ld.nearDistance, 120);
  assert.equal(ld.farDistance, 220);
  assert.equal(ld.alwaysChunk, 'always');
  assert.ok(ld.detailKinds.includes('window'));
  assert.ok(ld.detailKinds.includes('person'));
  assert.ok(ld.detailKinds.includes('light-string'));
  assert.ok(ld.rules.length >= 4);
  // Lohkot ovat elävää dataa: samat id:t ja osamäärät kuin chunks().
  assert.deepEqual(ld.chunks.map((c) => c.id).sort(), w.chunks().map((c) => c.id).sort());
  assert.equal(ld.chunks.reduce((n, c) => n + c.partCount, 0), 2102);
  assert.equal(ld.chunks.find((c) => c.id === 'always').partCount, 5);
});
