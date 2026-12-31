import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOOP_LENGTH,
  LOOP_LEGS_S,
  LOOP_STOPS,
  positionAt,
  createTramRun,
  simulateTwoTrams,
  checkLoop,
  platformSide,
  SPEED_STRAIGHT_MPS,
  SPEED_CURVE_MPS,
  HEADWAY_TARGET_SEC,
} from './senatintori-ratikka-silmukka01.mjs';

test('silmukan pituus on n. 705 m (suunnitelma n. 720 m)', () => {
  assert.ok(Math.abs(LOOP_LENGTH - 720) < 30, `pituus ${LOOP_LENGTH}`);
});

test('silmukka sulkeutuu ja osuudet liittyvät toisiinsa', () => {
  const a = positionAt(0);
  const b = positionAt(LOOP_LENGTH - 0.001);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.05);
  // Jokaisen osuuden pääty on seuraavan alku.
  for (let i = 0; i < LOOP_LEGS_S.length; i++) {
    const cur = LOOP_LEGS_S[i];
    const nxt = LOOP_LEGS_S[(i + 1) % LOOP_LEGS_S.length];
    const end = positionAt(cur.s0 + cur.length - 0.001);
    const start = positionAt(nxt.s0 + 0.001);
    assert.ok(Math.hypot(end.x - start.x, end.z - start.z) < 0.05, `${cur.id} -> ${nxt.id}`);
  }
});

test('positionAt: kaakkoiskulman päätepisteet oikeilla raiteilla', () => {
  const start = positionAt(206.2); // osuuden 2 alku
  assert.ok(Math.abs(start.x - 101.6) < 0.05 && Math.abs(start.z - 43.6) < 0.05);
  const end = positionAt(206.2 + 15.708); // osuuden 2 loppu
  assert.ok(Math.abs(end.x - 111.6) < 0.05 && Math.abs(end.z - 33.6) < 0.05);
  assert.ok(Math.abs(end.headingRad - (-Math.PI / 2)) < 0.05, 'loppusuunta pohjoiseen');
});

test('positionAt: koilliskulma vie Kirkkokadun läntiselle raiteelle', () => {
  const s = 206.2 + 15.708 + 116.7 + 15.708; // osuuden 5 alku
  const p = positionAt(s);
  assert.ok(Math.abs(p.x - 101.6) < 0.05 && Math.abs(p.z + 93.1) < 0.05);
  assert.ok(Math.abs(Math.abs(p.headingRad) - Math.PI) < 0.05, 'suunta länteen');
});

test('nopeudet: suorat 20 km/h, kaarteet 10 km/h', () => {
  assert.equal(SPEED_STRAIGHT_MPS, 20 / 3.6);
  assert.equal(SPEED_CURVE_MPS, 10 / 3.6);
});

test('pysäkit: 5 kpl, s järjestyksessä, laituri oikealla puolella', () => {
  assert.equal(LOOP_STOPS.length, 5);
  assert.deepEqual(LOOP_STOPS.map((s) => s.id), ['H0405', 'MARIANKATU', 'TUOMIOKIRKKO', 'KIRKKOKATU', 'SNELLMANINKATU']);
  for (let i = 1; i < LOOP_STOPS.length; i++) assert.ok(LOOP_STOPS[i].s > LOOP_STOPS[i - 1].s);
});

test('pysäkkijärjestys on määritelmän vastapäiväinen (selaintarkistus 2026-12-31)', () => {
  // Selaintarkistus 2026-12-31 18:32–18:56 (Raksa-preview) luki suunnan
  // myötäpäiväiseksi pohjoistien havaintojen perusteella — simulaatio
  // todistaa järjestyksen määritelmän mukaiseksi, joten silmukkaa EI
  // käännetä. Tarkistaja kutsui Kirkkokadun laituria (x −75..−45,
  // ainoa laituri pohjoistiellä) virheellisesti Mariankaduksi (se on
  // itäpuolella, x 113..115): havaittu Tuomiokirkko -> Kirkkokatu on
  // määritelmän järjestys, ei sen käänteinen. Pohjoistiellä ajetaan
  // LÄNTEEN (heading 180°), mikä ON vastapäiväistä pohjoiseen päin
  // katsottuna (kellon viisarit kulkevat pohjoispuolella itään).
  const run = createTramRun(0);
  const order = [];
  let t = 0;
  let prevStops = 0;
  while (order.length < 5 && t < 600) {
    run.step(0.1); // selaimen 100 ms ajastin
    t += 0.1;
    if (run.stopsHit > prevStops) {
      order.push(LOOP_STOPS[run.nextStopIdx].id);
      prevStops = run.stopsHit;
    }
  }
  assert.deepEqual(order, ['H0405', 'MARIANKATU', 'TUOMIOKIRKKO', 'KIRKKOKATU', 'SNELLMANINKATU']);
  // Pohjoistiellä (s 354–561) länteen: x pienenee, suunta 180°.
  const a = positionAt(400);
  const b = positionAt(500);
  assert.ok(b.x < a.x, `pohjoistiellä x pienenee (${a.x} -> ${b.x})`);
  assert.ok(Math.abs(Math.abs(a.headingRad) - Math.PI) < 0.05, 'pohjoistiellä suunta länteen');
  assert.ok(Math.abs(Math.abs(b.headingRad) - Math.PI) < 0.05, 'pohjoistiellä suunta länteen (loppupää)');
});

test('platformSide: laituri kulkusuunnan oikealla puolella kaikilla pysäkeillä', () => {
  for (const stop of LOOP_STOPS) assert.equal(platformSide(stop), 'oikea', stop.id);
});

test('yksi ratikka: pysähtyy jokaiselle pysäkille ja kiertää', () => {
  const run = createTramRun(0);
  let t = 0;
  while (run.laps < 1 && t < 600) { run.step(0.5); t += 0.5; }
  assert.equal(run.stopsHit, 5, 'yksi kierros = 5 pysähdystä');
  assert.ok(run.laps >= 1);
  assert.ok(t > 180 && t < 300, `kierrosaika ${t} s`);
});

test('kaksi ratikkaa: vuoroväli n. 2 min, ei samalla osuudella', () => {
  const sim = simulateTwoTrams({ laps: 3, dt: 0.5 });
  assert.ok(sim.ok, `sim ok: A ${sim.stopsHitA} B ${sim.stopsHitB}`);
  assert.ok(sim.minGapM > 100, `pienin väli ${sim.minGapM}`);
  assert.equal(sim.sameLegSteps, 0);
  assert.ok(sim.headwayMin >= 90 && sim.headwayMax <= 120,
    `vuoroväli ${sim.headwayMin}–${sim.headwayMax} s, tavoite ${HEADWAY_TARGET_SEC} s (korjauskierros 3: 123 s odotus ei tuonut ratikkaa — maksimi 114,5 s)`);
});

test('checkLoop PASS', () => {
  const r = checkLoop();
  assert.deepEqual(r.problems, [], r.problems.join('; '));
  assert.ok(r.ok);
});

test('ratikka saapuu H0405:lle 180 s simulaatiossa (korjauskierros 3, kohta f)', () => {
  // Tarkistaja odotti pysäkillä 123 s eikä ratikkaa tullut —
  // vuorovälin maksimi on 114,5 s, joten 180 s aikana ratikan
  // PITÄÄ saapua. Molemmat vaunut erikseen: A lähtee s=0:sta,
  // B puolen kierroksen päästä.
  for (const [label, startS] of [['A', 0], ['B', LOOP_LENGTH / 2]]) {
    const run = createTramRun(startS);
    let t = 0;
    let firstH0405 = null;
    let h0405Dwells = 0;
    let prevStops = 0;
    while (t < 180) {
      run.step(0.5);
      t += 0.5;
      if (run.stopsHit > prevStops) {
        // Pysähdys alkoi: nextStopIdx osoittaa pysäkkiä, jolla ollaan.
        if (LOOP_STOPS[run.nextStopIdx].id === 'H0405') {
          h0405Dwells++;
          if (firstH0405 === null) firstH0405 = t;
        }
        prevStops = run.stopsHit;
      }
    }
    assert.ok(h0405Dwells >= 1, `${label}: H0405-pysähdys 180 s aikana (0 kpl)`);
    assert.ok(firstH0405 !== null && firstH0405 <= 123,
      `${label}: ensimmäinen H0405 ${firstH0405} s (tarkistajan 123 s odotus)`);
  }
});

test('ratikka saapuu H0405:lle myös taustakuristuksen askelilla (korjauskierros 6, kohta 5)', () => {
  // Selaintarkistus 2026-12-24 11:11–11:42: 2+ min odotus
  // pysäkillä ei tuonut ratikkaa. Demon stepTrams käyttää
  // Date.now()-erotusta, dt rajattuna 5 s:iin — taustalla
  // ajastin kuristuu ~1 s välein, pahimmillaan harvemmin.
  // Ajoitus on todistettava myös isoilla askelilla: pysäkin
  // ylitys ei saa hypätä pysähdyksen yli, eikä vuoroväli saa
  // venyä. Demon lähtötila: A s=0, B puolen kierroksen päässä.
  for (const dt of [1, 5]) {
    const runs = [createTramRun(0), createTramRun(LOOP_LENGTH / 2)];
    let firstDwell = null;
    let dwells150 = 0;
    for (let t = 0; t < 150; t += dt) {
      for (const run of runs) {
        const prevStops = run.stopsHit;
        run.step(dt);
        if (run.stopsHit > prevStops && LOOP_STOPS[run.nextStopIdx].id === 'H0405') {
          if (firstDwell === null) firstDwell = t + dt;
          dwells150++;
        }
      }
    }
    assert.ok(firstDwell !== null && firstDwell <= 30,
      `dt=${dt} s: ensimmäinen H0405-pysähdys ${firstDwell} s (pitää olla ≤30 s)`);
    assert.ok(dwells150 >= 2,
      `dt=${dt} s: H0405-pysähdyksiä 150 s aikana ${dwells150} kpl (pitää olla ≥2)`);
  }
});
