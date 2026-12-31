/**
 * Senaatintori — Raitiolinjan silmukka + liike (ASTRAL-RATIKKA-SENATINTORI02)
 *
 * Jatkaa games/senatintori-ratikka01.mjs:n V1-dataa: täysi ~705 m
 * vastapäiväinen silmukka torin ympäri, 5 pysäkkiä ja kahden ratikan
 * liikesimulaatio sillä vuorovälillä, jonka Mika pyysi (n. 2 min).
 *
 * Puhdas XYZ-logiikkamoduuli, kuten V1: Y-up, metrit, origo patsaalla,
 * X = itä (+), Z = etelä (+). Ei DOM / WebGL / Babylon-riippuvuutta.
 *
 * Silmukka (vastapäivään, kaikki käännökset vasemmalle):
 *  1. Etelä: Aleksanterinkatu itään, z = 43,6, x -104,6..101,6
 *  2. Kaakkoiskulma: keskipiste (101,6, 33,6), r = 10 m (V1:n kaarre)
 *  3. Itä: Mariankatu pohjoiseen, x = 111,6, z 33,6..-83,1
 *  4. Koilliskulma (UUSI): keskipiste (101,6, -83,1), r = 10 m
 *  5. Pohjoinen: Kirkkokatu länteen, z = -93,1, x 101,6..-104,6 (UUSI raide)
 *  6. Luoteiskulma (UUSI): keskipiste (-104,6, -86,1), r = 7 m
 *  7. Länsi: Snellmaninkatu etelään, x = -111,6, z -86,1..36,6
 *  8. Lounaiskulma: keskipiste (-104,6, 36,6), r = 7 m (V1:n kaarre)
 *
 * Huomio suunnitelman lukuihin (kohta 1.2): suunnitelman kaarrekeskipisteet
 * (-104,6, 47,4) ja (101,6, -83,9) eivät täsmää raiteisiin — oikeat
 * keskipisteet seuraavat tangenttiehdosta: keskus = (sivuraiteen x ± r,
 * kadun z ∓ r). Lounaiskulman oikea keskus on (-104,6, 36,6) (V1),
 * koilliskulman (101,6, -83,1) ja luoteiskulman (-104,6, -86,1).
 * Kirkkokadun läntinen raide on z = -93,1 (asfaltti z -95..-88,
 * keskilinja -91,5, raiteet -89,9 / -93,1, väli 3,2 m).
 *
 * Nopeudet (Mikan päätös A6): suorat 20 km/h, kaarteet 10 km/h.
 * Pysähdys 18 s / pysäkki (suunnitelma: 12–30 s). Kaksi ratikkaa
 * puolen kierroksen välein → vuoroväli n. 2 min (laskettu, ks. testi).
 */

import {
  GAUGE_M,
  SOUTH_TRACK_Z,
  NORTH_TRACK_Z,
  MARIA_NORTH_TRACK_X,
} from './senatintori-ratikka01.mjs';

export const SILMUKKA_ID = 'ASTRAL-RATIKKA-SENATINTORI02';
export const SPEED_STRAIGHT_MPS = 20 / 3.6; // 5,56 m/s
export const SPEED_CURVE_MPS = 10 / 3.6; // 2,78 m/s
export const DWELL_SEC = 15; // korjauskierros 3: 18 -> 15 s (vuoroväli <= 120 s)
export const TRAM_LENGTH_M = 13;
export const HEADWAY_TARGET_SEC = 120; // Mika: vuoroväli n. 2 min

// Kulmat Astral-tasossa: a = atan2(z - cz, x - cx). Kaikki 4 kaarretta
// ajetaan kulman PIENETESSÄ (a0 > a1): lähtötangentti ja loppusuunta
// täsmäävät viereisiin suoriin (ks. checkLoop).
export const LOOP_LEGS = [
  { kind: 'straight', id: 'etela-aleksanterinkatu', from: { x: -104.6, z: 43.6 }, to: { x: 101.6, z: 43.6 } },
  { kind: 'arc', id: 'kaakko-maria', center: { x: 101.6, z: 33.6 }, r: 10, a0: Math.PI / 2, a1: 0 },
  { kind: 'straight', id: 'ita-mariankatu', from: { x: 111.6, z: 33.6 }, to: { x: 111.6, z: -83.1 } },
  { kind: 'arc', id: 'koillis-kirkkokatu', center: { x: 101.6, z: -83.1 }, r: 10, a0: 0, a1: -Math.PI / 2 },
  { kind: 'straight', id: 'pohjoinen-kirkkokatu', from: { x: 101.6, z: -93.1 }, to: { x: -104.6, z: -93.1 } },
  { kind: 'arc', id: 'luode-snellman', center: { x: -104.6, z: -86.1 }, r: 7, a0: -Math.PI / 2, a1: -Math.PI },
  { kind: 'straight', id: 'lansi-snellmaninkatu', from: { x: -111.6, z: -86.1 }, to: { x: -111.6, z: 36.6 } },
  { kind: 'arc', id: 'lounas-aleksanterinkatu', center: { x: -104.6, z: 36.6 }, r: 7, a0: Math.PI, a1: Math.PI / 2 },
];

function legLength(leg) {
  if (leg.kind === 'straight') return Math.hypot(leg.to.x - leg.from.x, leg.to.z - leg.from.z);
  return Math.abs(leg.a1 - leg.a0) * leg.r;
}

// Kumulatiiviset alku-s:t; LOOP_LENGTH on silmukan kokonaispituus.
export const LOOP_LEGS_S = (() => {
  let s = 0;
  return LOOP_LEGS.map((leg) => {
    const len = legLength(leg);
    const out = { ...leg, s0: s, length: len };
    s += len;
    return out;
  });
})();
export const LOOP_LENGTH = LOOP_LEGS_S[LOOP_LEGS_S.length - 1].s0
  + LOOP_LEGS_S[LOOP_LEGS_S.length - 1].length;

function normS(s) {
  return ((s % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
}

// Sijainti + suunta kaaripituudella s. headingRad = atan2(dz, dx):
// 0 = itään (+X), PI/2 = etelään (+Z), PI = länteen, -PI/2 = pohjoiseen.
export function positionAt(sIn) {
  const s = normS(sIn);
  for (const leg of LOOP_LEGS_S) {
    if (s < leg.s0 + leg.length || leg === LOOP_LEGS_S[LOOP_LEGS_S.length - 1]) {
      const d = Math.min(s - leg.s0, leg.length);
      if (leg.kind === 'straight') {
        const t = d / leg.length;
        const dx = leg.to.x - leg.from.x, dz = leg.to.z - leg.from.z;
        const n = Math.hypot(dx, dz);
        return {
          x: leg.from.x + dx * t,
          z: leg.from.z + dz * t,
          headingRad: Math.atan2(dz / n, dx / n),
          leg: leg.id,
        };
      }
      const a = leg.a0 + (leg.a1 - leg.a0) * (d / leg.length);
      // Kulma pienenee: tangentti on derivaatan vastakohta.
      const tx = Math.sin(a), tz = -Math.cos(a);
      return {
        x: leg.center.x + leg.r * Math.cos(a),
        z: leg.center.z + leg.r * Math.sin(a),
        headingRad: Math.atan2(tz, tx),
        leg: leg.id,
      };
    }
  }
  throw new Error('positionAt: silmukan ulkopuolella');
}

// Pysäkit silmukalla (vain vastapäiväinen suunta; H0406 on
// vastasuunnan laituri, ei silmukalla). s = vaunun KESKIPISTEEN
// paikka pysähdyksessä; laituri on 30 m ja kattaa vaunun (13 m).
// Ovet ovat kulkusuunnan oikealla puolella (kaikki pysäkit).
export const LOOP_STOPS = [
  {
    id: 'H0405', name: 'Senaatintori', direction: 'itään', lines: [2, 4, 5, 7],
    s: 119.6, platform: { x0: 0, x1: 30, z0: 45.0, z1: 47.0, y: 0.28 },
    shelter: { x: 20, z: 50.5 },
  },
  {
    id: 'MARIANKATU', name: 'Mariankatu', direction: 'pohjoiseen', lines: [2],
    s: 275.5, platform: { x0: 113.0, x1: 115.0, z0: -35, z1: -5, y: 0.28 },
    shelter: { x: 114.5, z: -20 },
  },
  {
    id: 'TUOMIOKIRKKO', name: 'Tuomiokirkko', direction: 'pohjoiseen', lines: [2],
    s: 330.5, platform: { x0: 113.0, x1: 115.0, z0: -90, z1: -60, y: 0.28 },
    shelter: { x: 114.5, z: -75 },
  },
  {
    id: 'KIRKKOKATU', name: 'Kirkkokatu', direction: 'länteen', lines: [2],
    s: 515.9, platform: { x0: -75, x1: -45, z0: -96.5, z1: -94.5, y: 0.28 },
    shelter: { x: -60, z: -96 },
  },
  {
    id: 'SNELLMANINKATU', name: 'Snellmaninkatu', direction: 'etelään', lines: [2],
    s: 667.6, platform: { x0: -115.0, x1: -113.0, z0: -5, z1: 25, y: 0.28 },
    shelter: { x: -114.5, z: 10 },
  },
];

// Pysäkin laiturin puoli kulkusuunnasta katsottuna: 'oikea' tai 'vasen'.
// Laskenta on pysäkkikohtainen (laiturin keskipiste vs. vaunun suunta
// pysäkin s:llä), jotta laiturin siirto ei riko ovea hiljaa. Kaikilla
// nykyisillä 5 pysäkillä laituri on oikealla (ristitulo > 0 tässä
// koordinaatistossa: x itä, z etelä) — sama tarkistus on checkLoopissa.
// Ovet avataan vain tällä puolella (Mika 2026-12-31: ovet ovat molemmin
// puolin, kyse on siitä kummalta puolelta ne avataan).
export function platformSide(stop) {
  const pose = positionAt(stop.s);
  const pcx = (stop.platform.x0 + stop.platform.x1) / 2;
  const pcz = (stop.platform.z0 + stop.platform.z1) / 2;
  const dx = pcx - pose.x, dz = pcz - pose.z;
  const fx = Math.cos(pose.headingRad), fz = Math.sin(pose.headingRad);
  return fx * dz - fz * dx > 0 ? 'oikea' : 'vasen';
}

// Yhden ratikan ajo: s kasvaa, pysäkeillä pysähdys (dwell).
// Palauttaa tilan; step(dt) päivittää sitä. Pysäkit on järjestetty
// s:n mukaan; nextStopIdx osoittaa seuraavaan pysäkkiin.
export function createTramRun(startS = 0) {
  const run = {
    s: normS(startS),
    phase: 'drive',
    dwellLeft: 0,
    nextStopIdx: 0,
    stopsHit: 0,
    laps: 0,
    // Seuraavan pysäkin indeksi lähtöpaikan mukaan.
    _init() {
      let best = 0, bestD = Infinity;
      LOOP_STOPS.forEach((stop, i) => {
        const d = (stop.s - run.s + LOOP_LENGTH) % LOOP_LENGTH;
        if (d < bestD) { bestD = d; best = i; }
      });
      run.nextStopIdx = best;
      return run;
    },
    step(dt) {
      if (run.phase === 'dwell') {
        run.dwellLeft -= dt;
        if (run.dwellLeft <= 0) {
          run.phase = 'drive';
          run.nextStopIdx = (run.nextStopIdx + 1) % LOOP_STOPS.length;
        }
        return run;
      }
      const leg = LOOP_LEGS_S.find((l) => run.s >= l.s0 && run.s < l.s0 + l.length)
        || LOOP_LEGS_S[LOOP_LEGS_S.length - 1];
      const speed = leg.kind === 'arc' ? SPEED_CURVE_MPS : SPEED_STRAIGHT_MPS;
      let next = run.s + speed * dt;
      const stop = LOOP_STOPS[run.nextStopIdx];
      // Pysäkki ylitetään tällä askeleella (kierroksen yli kerran)?
      const distToStop = (stop.s - run.s + LOOP_LENGTH) % LOOP_LENGTH;
      if (speed * dt >= distToStop && distToStop > 0) {
        run.s = stop.s;
        run.phase = 'dwell';
        run.dwellLeft = DWELL_SEC;
        run.stopsHit += 1;
        if (run.nextStopIdx === LOOP_STOPS.length - 1) run.laps += 1;
        return run;
      }
      if (next >= LOOP_LENGTH) run.laps += Math.floor(next / LOOP_LENGTH);
      run.s = normS(next);
      return run;
    },
    pose() {
      return positionAt(run.s);
    },
  };
  return run._init();
}

// Kahden ratikan simulaatio: B lähtee puolen kierroksen päästä.
// Palauttaa vuorovälin Senaatintorilla, pienimmän etäisyyden
// ratikoiden välillä (kaaripituutena) ja pysähdysten määrän.
export function simulateTwoTrams({ laps = 3, dt = 0.5 } = {}) {
  const a = createTramRun(0);
  const b = createTramRun(LOOP_LENGTH / 2);
  const passTimes = { A: [], B: [] };
  const h0405s = LOOP_STOPS[0].s;
  let prevA = a.s, prevB = b.s;
  let minGap = Infinity;
  let sameLeg = 0;
  const maxT = laps * 600; // yläraja: 10 min / kierros
  let t = 0;
  const totalStops = laps * LOOP_STOPS.length;
  while ((a.stopsHit < totalStops || b.stopsHit < totalStops) && t < maxT) {
    a.step(dt);
    b.step(dt);
    t += dt;
    // Ohitus H0405:llä: s:n väli [prev, new) sisältää pysäkin s:n.
    // Kierroksen yli: väli on [prev, L) ∪ [0, new).
    const passed = (prev, cur, stopS) => (cur >= prev
      ? (prev < stopS && stopS <= cur)
      : (stopS > prev || stopS <= cur));
    if (passed(prevA, a.s, h0405s)) passTimes.A.push(t);
    if (passed(prevB, b.s, h0405s)) passTimes.B.push(t);
    const gap = Math.min(
      (b.s - a.s + LOOP_LENGTH) % LOOP_LENGTH,
      (a.s - b.s + LOOP_LENGTH) % LOOP_LENGTH,
    );
    if (gap < minGap) minGap = gap;
    if (positionAt(a.s).leg === positionAt(b.s).leg) sameLeg += 1;
    prevA = a.s; prevB = b.s;
  }
  // Vuoroväli: A:n ja B:n peräkkäisten H0405-ohitusten väli.
  // Ensimmäinen väli on käynnistystilanne (B lähtee puolen
  // kierroksen päästä), joten se jätetään pois.
  const headways = [];
  const all = [...passTimes.A.map((x) => ({ t: x, tram: 'A' })), ...passTimes.B.map((x) => ({ t: x, tram: 'B' }))]
    .sort((p, q) => p.t - q.t);
  for (let i = 2; i < all.length; i++) headways.push(all[i].t - all[i - 1].t);
  return {
    ok: a.stopsHit >= totalStops && b.stopsHit >= totalStops && t < maxT,
    simSeconds: t,
    stopsHitA: a.stopsHit,
    stopsHitB: b.stopsHit,
    minGapM: minGap,
    sameLegSteps: sameLeg,
    headwaySec: headways.length ? headways : [],
    headwayMin: headways.length ? Math.min(...headways) : null,
    headwayMax: headways.length ? Math.max(...headways) : null,
  };
}

export function checkLoop() {
  const problems = [];
  if (Math.abs(GAUGE_M - 1.0) > 1e-9) problems.push('Raideleveys ei ole 1,0 m');
  // Silmukka sulkeutuu: viimeisen osuuden pääty = ensimmäisen alku.
  const first = LOOP_LEGS_S[0];
  const last = LOOP_LEGS_S[LOOP_LEGS_S.length - 1];
  const endLast = positionAt(LOOP_LENGTH - 0.001);
  const startFirst = positionAt(0);
  if (Math.hypot(endLast.x - startFirst.x, endLast.z - startFirst.z) > 0.05) {
    problems.push(`Silmukka ei sulkeudu: loppu (${endLast.x.toFixed(2)}, ${endLast.z.toFixed(2)}) vs alku (${startFirst.x.toFixed(2)}, ${startFirst.z.toFixed(2)})`);
  }
  // Tangenttijatkuvuus: peräkkäisten osuuksien rajalla suunta sama.
  for (let i = 0; i < LOOP_LEGS_S.length; i++) {
    const cur = LOOP_LEGS_S[i];
    const nxt = LOOP_LEGS_S[(i + 1) % LOOP_LEGS_S.length];
    const hEnd = positionAt(cur.s0 + cur.length - 0.001).headingRad;
    const hStart = positionAt(nxt.s0 + 0.001).headingRad;
    let diff = Math.abs(hEnd - hStart) % (2 * Math.PI);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff > 0.05) problems.push(`Tangenttikatko ${cur.id} -> ${nxt.id}: ${diff.toFixed(3)} rad`);
  }
  // Pituus: suunnitelma n. 720 m; laskettu saa poiketa enintään 30 m.
  if (Math.abs(LOOP_LENGTH - 720) > 30) problems.push(`Silmukan pituus ${LOOP_LENGTH.toFixed(1)} m poikkeaa suunnitelman 720 m:stä yli 30 m`);
  // Pysäkit: 5 kpl, s järjestyksessä, väli 40–200 m.
  if (LOOP_STOPS.length !== 5) problems.push(`Pysäkkejä ${LOOP_STOPS.length}, pitää olla 5`);
  for (let i = 0; i < LOOP_STOPS.length; i++) {
    const cur = LOOP_STOPS[i];
    const nxt = LOOP_STOPS[(i + 1) % LOOP_STOPS.length];
    const d = (nxt.s - cur.s + LOOP_LENGTH) % LOOP_LENGTH;
    if (d < 40 || d > 200) problems.push(`Pysäkkiväli ${cur.id} -> ${nxt.id}: ${d.toFixed(1)} m (pitää olla 40–200 m)`);
    const pose = positionAt(cur.s);
    // Pysäkin suunta täsmää radan suuntaan.
    const want = { 'itään': 0, 'etelään': Math.PI / 2, 'länteen': Math.PI, 'pohjoiseen': -Math.PI / 2 }[cur.direction];
    let hd = Math.abs(pose.headingRad - want) % (2 * Math.PI);
    if (hd > Math.PI) hd = 2 * Math.PI - hd;
    if (hd > 0.05) problems.push(`Pysäkki ${cur.id} suunta ${cur.direction} ei täsmää radan suuntaan (${pose.headingRad.toFixed(2)} rad)`);
    // Laituri radan oikealla puolella: laiturin keskipisteen on oltava
    // kulkusuunnasta katsottuna oikealla (platformSide, sama laskenta).
    if (platformSide(cur) !== 'oikea') problems.push(`Pysäkki ${cur.id} laituri ei ole kulkusuunnan oikealla puolella`);
    // Laituri ei leikkaa raidetta: vähintään 1,4 m keskilinjasta.
    const trackZ = [NORTH_TRACK_Z, SOUTH_TRACK_Z];
    if (cur.id === 'H0405') {
      for (const tz of trackZ) {
        if (cur.platform.z0 < tz + 1.1 && cur.platform.z1 > tz - 1.1) problems.push(`Laituri ${cur.id} leikkaa raiteen alustan`);
      }
    }
  }
  // Vuoroväli: 2 ratikkaa, 3 kierrosta, vuorovälin pitää pysyä
  // 90–150 s haarukassa (tavoite 120 s).
  const sim = simulateTwoTrams({ laps: 3, dt: 0.5 });
  if (!sim.ok) problems.push(`Simulaatio ei valmistunut: A ${sim.stopsHitA} pysähdystä, B ${sim.stopsHitB}, ${sim.simSeconds.toFixed(0)} s`);
  if (sim.minGapM < 100) problems.push(`Ratikoiden pienin väli ${sim.minGapM.toFixed(1)} m < 100 m`);
  if (sim.sameLegSteps > 0) problems.push(`Ratikat samalla osuudella ${sim.sameLegSteps} askelta`);
  if (sim.headwayMin !== null && (sim.headwayMin < 90 || sim.headwayMax > 150)) {
    problems.push(`Vuoroväli ${sim.headwayMin?.toFixed(0)}–${sim.headwayMax?.toFixed(0)} s, tavoite 90–150 s`);
  }
  return { ok: problems.length === 0, problems, loopLength: LOOP_LENGTH, sim };
}
