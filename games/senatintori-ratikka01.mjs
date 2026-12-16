/**
 * Senaatintori — Raitiolinja v1 (ASTRAL-RATIKKA-SENATINTORI01)
 *
 * Tarkoitus: Raitiolinja Senaatintorin karttapohjaan (PR #113) sopivaksi.
 * EI erillinen maailma. Tämä moduuli on puhdas XYZ-datamoduuli, samaan tapaan
 * kuin games/astral-world-senatintori01.mjs:
 *  - Y-up, metrit, origo Aleksanteri II:n patsaalla
 *  - X = itä (+), Z = etelä (+), Y = ylös
 *  - Ei DOM / WebGL / Babylon-riippuvuutta
 *  - Ei muuta kirjaston tiedostoja, ei kosketa PR #88 / #113 koodiin
 *
 * KORJATTU 2026-12-16 (Kit, Meta AI:n v1:n tarkistus): Meta AI:n
 * alkuperäiset koordinaatit olivat noin 6 m pielessä (keskilinja
 * Z=36,0). Kaikki Z-koordinaatit on korjattu kirjaston ja preset­in
 * mukaisiksi — lähteet alla. Vanhan version virheet on lueteltu
 * kohdassa "Korjatut virheet".
 *
 * Reitti (todellinen verkko, rajattu kartan 330x290x300 m kuutioon):
 *  - Päärata: Aleksanterinkatu, itä-länsi, Senaatintorin eteläreunalla.
 *    Pysäkit Senaatintori H0405 (itään) / H0406 (länteen).
 *    Linjat 2, 4, 5, 7 kulkevat tästä ohi todellisessa verkossa.
 *  - Itäkaarre: Aleksanterinkadulta pohjoiseen **Mariankadulle**
 *    (ei Snellmaninkadulle — ks. korjatut virheet). Säde 10 m.
 *    Tämä on v1-haara / poikkeusreitti, ei väite että kaikki linjat
 *    kääntyisivät tästä joka vuorolla. Kaarre korvaa preset­in
 *    `maria-north-0`-kaarteen (samat päätepisteet, keskipiste
 *    korjattu kulmasta (111,6, 43,6) kohtaan (101,6, 33,6), jotta
 *    tangentti on raiteen suuntainen molemmissa päissä).
 *  - Länsi- ja itäpää jatkuvat kadun datan reunaan asti (x ±110),
 *    jotta rata ei katkea tyhjään keskellä katua.
 *
 * Mitat (tarkistettu kirjastosta / presetistä):
 *  - Raideleveys 1.000 m (Helsinki, 1000 mm) — preset korjattu
 *    1,0 m:iin ratikkalinjan V1:ssä 2026-12-16 (oli 1,45 m);
 *    tämän moduulin geometria ja preset täsmäävät nyt.
 *  - Kaksioraiteen keskiöväli 3.2 m (preset: raiteet z 40,4 / 43,6),
 *    ei 3,0 m.
 *  - Ajojohdin y = 6.2 m (preset: `street:catenary:wire`, y 6,2) —
 *    HUOM: "5,80 m kiskon selästä" antaisi y ≈ 5,9 m, mikä ei täsmää
 *    preset­in 6,2 m johtimeen; tässä käytetään preset­in arvoa,
 *    jotta johto kohtaa olemassa olevat johtimet ja virroittimen.
 *  - Pysäkkilaituri v1: 30 m pitkä (todellinen 45 m ei mahdu torin
 *    mittakaavaan ilman että laituri syö jalkakäytävää — dokumentoitu
 *    kompromissi, ei virhe)
 *  - Vaunuvarauma v1: pituus 27 m, leveys 2.40 m, korkeus 3.60 m
 *
 * Laiturit (tarkistettu preset­in ajolla 2026-12-16):
 *  - H0405 (itään, eteläinen raide z 43,6): laituri z 45,0..47,0,
 *    reuna 1,4 m raiteen keskilinjasta, alustan reunasta 0,3 m.
 *    HUOM: nykyisessä presetissä samalla paikalla seisoo 3
 *    pysäköityä autoa (street:car:4/5/6, x 8/17/28, z 46,4..48,2)
 *    — autot on siirrettävä/poistettava, kun laituri rakennetaan (V1).
 *  - H0406 (länteen, pohjoinen raide z 40,4): laituri z 37,0..39,0,
 *    reuna 1,4 m raiteen keskilinjasta. Vapaa — ei päällekkäisyyksiä.
 *    Olemassa oleva katos (20, 33,6) jää jalkakäytävälle laiturin
 *    taakse, kuten ennenkin.
 *
 * Mitä EI tehdä tässä v1:ssä:
 *  - Ei ajolankojen / pylväiden tuplausta: kirjastossa on jo 40
 *    ajojohdinpylvästä. Tässä vain 4 uutta pylvästä kaarteelle
 *    (Meta AI:n 6:sta 2 karsiutui: (100, 33,8) olisi vanhan
 *    `maria-north-1`-kaarteen alustan päällä; 6. pylväs olisi
 *    2,5 m päässä olemassa olevasta (97,5, 50,5) -pylväästä).
 *  - Ei vaunua, ei aikataulua, ei ajoa / törmäystä vaunu vs. hahmo.
 *  - Ei BAR-kyltin / lippujen / katukylttien tekstuuria.
 *  - Ei muutosta torin maahan, rakennuksiin tai LOD:iin.
 *  - Ei kytkentää karttapohjan demoon: v1 on pelkkä datamoduuli,
 *    rata ei näy demossa ennen kuin adapteri kytkee sen (V1).
 *
 * Korjatut virheet (Meta AI:n v1 -> tämä versio):
 *  1. Keskilinja Z 36,0 -> 42,0 (kirjasto: ajorata Z 35..49).
 *  2. Raiteet Z 34,5/37,5 -> 40,4/43,6 (preset: straightTrack);
 *     väli 3,0 m -> 3,2 m. Vanha pohjoinen raide kulki
 *     jalkakäytävällä (Z 32..35).
 *  3. H0405-laituri Z 39,5..41,5 -> 45,0..47,0: vanha laituri
 *     istui pohjoisen raiteen (Z 40,4) päällä.
 *  4. H0406-laituri Z 31,0..33,0 -> 37,0..39,0: vanha laituri
 *     oli jalkakäytävällä, ei raiteen vieressä.
 *  5. Kaarre: lähtö (78, 37,5) / keskipiste (78, 17,5) / pääty
 *     (98, 17,5) -> lähtö (101,6, 43,6) / keskipiste (101,6, 33,6)
 *     / pääty (111,6, 33,6); säde 20 m -> 10 m (ratikkasuunnitelma
 *     2026-12-16, kohta 1.2); kadunnimi Snellmaninkatu -> Mariankatu
 *     (pääty x 111,6 on Mariankadun pohjoinen raide).
 *  6. X-rajaus -165..165 -> -110..110 (kadun data; ajorata
 *     X -110..110 sekä kirjastossa että presetissä).
 *  7. Ajojohdin y 5,86 -> 6,2 (preset).
 *  8. Pylväät siirretty korjatun kaarteen varrelle; 2 karsittu
 *     (ks. yllä). Varret (`armTo`) dokumentoitu.
 *  9. Kirjoitusvirheet: 'lanteen' -> 'länteen',
 *     'snellman-kaare' -> 'maria-kaare'.
 */

export const RATIKKA_ID = 'ASTRAL-RATIKKA-SENATINTORI01';
export const GAUGE_M = 1.0;
export const TRACK_SPACING_M = 3.2;
// Silmukan uudelleenrakennettujen kaarteiden pienin säde on 7 m
// (länsikulmat, ratikkasuunnitelma kohta 1.2). Helsingin 15 m minimi
// koskee uutta rakentamista; Senaatintorin silmukka käyttää
// olemassa olevia tiukkoja kaarteita (itä 10 m / länsi 7 m).
export const MIN_RADIUS_M = 7;
// Ajojohdin: y = 6,2 m absoluuttisena, kuten presetissä
// (`street:catenary:wire`, y 6,2). Ei "5,8 m kiskon selästä".
export const WIRE_Y_M = 6.2;
export const GROUND_Y = 0.06; // torin maa, kirjasto: street height 0.06

// Aleksanterinkadun keskilinja: Z = 42,0 (ajorata Z 35..49, kirjasto).
// Pohjoinen raide = länteen, eteläinen raide = itään (preset).
export const CENTER_Z = 42.0;
export const NORTH_TRACK_Z = 40.4; // länteen (preset: tram-track-aleks:0)
export const SOUTH_TRACK_Z = 43.6; // itään (preset: tram-track-aleks:1)
export const X_MIN = -110;
export const X_MAX = 110;
// Mariankadun raiteet (preset: tram-track-branch:0/1).
export const MARIA_SOUTH_TRACK_X = 108.4; // etelään
export const MARIA_NORTH_TRACK_X = 111.6; // pohjoiseen

// Itäkaarre (kaakkoiskulma): eteläiseltä raiteelta (itään) pohjoiseen
// Mariankadun pohjoiselle raiteelle. Keskipiste (101,6, 33,6),
// säde 10 m (ratikkasuunnitelma kohta 1.2: maria-north-0:n
// uudelleenrakennus). Lähtöpiste on suoraan keskipisteen eteläpuolella
// (tangentti itä-länsi) ja päätypiste suoraan itäpuolella (tangentti
// pohjoinen-etelä) — tangenttijatkuva molemmissa päissä.
export const CURVE = {
  street: 'Mariankatu',
  start: { x: 101.6, z: 43.6 }, // eteläinen (itään) raide
  center: { x: 101.6, z: 33.6 },
  radius: 10,
  startAngleDeg: 90, // keskipisteestä katsottuna etelään
  endAngleDeg: 0,   // keskipisteestä katsottuna itään
  end: { x: 111.6, z: 33.6 }, // Mariankadun pohjoinen raide
};

export const STOPS = [
  {
    id: 'H0405',
    name: 'Senaatintori',
    direction: 'itään',
    lines: [2, 4, 5, 7],
    // Eteläisen raiteen (z 43,6) eteläpuolella, ajoradalla.
    // HUOM: presetissä tällä paikalla 3 pysäköityä autoa
    // (street:car:4/5/6) — siirrettävä V1:ssä.
    platform: { x0: 0, x1: 30, z0: 45.0, z1: 47.0, y: 0.28 },
    shelter: false, // uusi katos rakennetaan eteläiselle
    // jalkakäytävälle (20, 50,5) vasta V1:ssä
    sign: 'Senaatintori',
  },
  {
    id: 'H0406',
    name: 'Senaatintori',
    direction: 'länteen',
    lines: [2, 4, 5, 7],
    // Pohjoisen raiteen (z 40,4) pohjoispuolella, ajoradalla.
    // Olemassa oleva katos (20, 33,6) jää jalkakäytävälle taakse.
    platform: { x0: -5, x1: 25, z0: 37.0, z1: 39.0, y: 0.28 },
    shelter: true, // olemassa oleva katos (20, 33,6)
    sign: 'Senaatintori',
  },
];

// 4 uutta pylvästä vain kaarteelle. Muut 40 ovat jo kirjastossa.
// Paikat varmistettu preset­in ajolla 2026-12-16: vapaita
// (ei raiteita, rakennuksia, vanhoja kaarteita eikä pylväitä).
// armTo = piste, jonka yläpuolella johto kulkee (varren kärki).
export const NEW_POLES = [
  { x: 105, z: 50.5, h: 6.5, armTo: { x: 105, z: 43.6 } }, // eteläinen jalkakäytävä, kaarteen lähestyminen
  { x: 117, z: 44, h: 6.5, armTo: { x: 108.7, z: 40.7 } }, // risteyksen itäkulma, kaarteen keskikohta
  { x: 117, z: 36, h: 6.5, armTo: { x: 111.3, z: 36.2 } }, // risteyksen itäkulma, kaarteen loppupää
  { x: 117, z: 30, h: 6.5, armTo: { x: 111.6, z: 30 } }, // Mariankadun itäinen jalkakäytävä
];

function railPair(x0, zCenter, x1, label) {
  // Palauttaa yhden raideparin kahtena kiskona, upotettuna katukiveen.
  // Kisko: leveys 0.07 m, korkeus 0.15 m, y = maan pinta.
  // Kiskoväli 1,0 m — preset korjattu samaksi V1:ssä 2026-12-16.
  const half = GAUGE_M / 2;
  return [
    { kind: 'rail', label: `${label}-vasen`,  x0, x1, z: zCenter - half, w: 0.07, y0: GROUND_Y, y1: GROUND_Y + 0.15 },
    { kind: 'rail', label: `${label}-oikea`, x0, x1, z: zCenter + half, w: 0.07, y0: GROUND_Y, y1: GROUND_Y + 0.15 },
  ];
}

function curvePoints(steps = 12) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((CURVE.startAngleDeg + (CURVE.endAngleDeg - CURVE.startAngleDeg) * (i / steps)) * Math.PI) / 180;
    // Huom: Astral XZ, kulma mitattuna keskipisteestä. start 90° = etelään (+Z).
    const x = CURVE.center.x + CURVE.radius * Math.cos(a);
    const z = CURVE.center.z + CURVE.radius * Math.sin(a);
    pts.push({ x, z });
  }
  return pts;
}

// Etäisyys pisteestä janaan (XZ-tasossa).
function segDist(px, pz, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0;
  const len2 = dx * dx + dz * dz;
  let t = len2 === 0 ? 0 : ((px - x0) * dx + (pz - z0) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x0 + t * dx), pz - (z0 + t * dz));
}

// Kaikki suorat raideosuudet janana {x0,z0,x1,z1} (keskilinjat).
export function trackSegments() {
  return [
    { id: 'aleksanterinkatu-länteen', x0: X_MIN, z0: NORTH_TRACK_Z, x1: X_MAX, z1: NORTH_TRACK_Z },
    { id: 'aleksanterinkatu-itään', x0: X_MIN, z0: SOUTH_TRACK_Z, x1: X_MAX, z1: SOUTH_TRACK_Z },
    { id: 'mariankatu-etelään', x0: MARIA_SOUTH_TRACK_X, z0: -86, x1: MARIA_SOUTH_TRACK_X, z1: 42 },
    { id: 'mariankatu-pohjoiseen', x0: MARIA_NORTH_TRACK_X, z0: -86, x1: MARIA_NORTH_TRACK_X, z1: 42 },
  ];
}

export function createRatikkaLine() {
  const rails = [
    ...railPair(X_MIN, NORTH_TRACK_Z, X_MAX, 'aleksanterinkatu-länteen'),
    ...railPair(X_MIN, SOUTH_TRACK_Z, X_MAX, 'aleksanterinkatu-itään'),
  ];

  // Kaarre polyline-pisteinä (kiskoina, ei yhtenä suorana).
  const pts = curvePoints();
  for (let i = 0; i < pts.length - 1; i++) {
    rails.push({
      kind: 'rail-curve',
      label: `maria-kaare-${i}`,
      x0: pts[i].x, z0: pts[i].z,
      x1: pts[i + 1].x, z1: pts[i + 1].z,
      w: 0.07, y0: GROUND_Y, y1: GROUND_Y + 0.15,
    });
  }

  const wires = [
    { kind: 'wire', track: 'länteen',  x0: X_MIN, x1: X_MAX, z: NORTH_TRACK_Z, y: WIRE_Y_M },
    { kind: 'wire', track: 'itään',    x0: X_MIN, x1: X_MAX, z: SOUTH_TRACK_Z, y: WIRE_Y_M },
    // Kaarteen lanka seuraa kaarretta, 3 segmenttinä näytepisteiden kautta.
    { kind: 'wire-curve', x0: 101.6, z0: 43.6, x1: 106.6, z1: 42.3, y: WIRE_Y_M },
    { kind: 'wire-curve', x0: 106.6, z0: 42.3, x1: 110.3, z1: 38.6, y: WIRE_Y_M },
    { kind: 'wire-curve', x0: 110.3, z0: 38.6, x1: 111.6, z1: 33.6, y: WIRE_Y_M },
  ];

  const platforms = STOPS.map((s) => ({
    kind: 'platform',
    id: s.id,
    name: s.name,
    direction: s.direction,
    lines: s.lines,
    ...s.platform,
  }));

  return {
    id: RATIKKA_ID,
    gauge: GAUGE_M,
    centerZ: CENTER_Z,
    northTrackZ: NORTH_TRACK_Z,
    southTrackZ: SOUTH_TRACK_Z,
    trackSpacing: TRACK_SPACING_M,
    curve: CURVE,
    rails,
    wires,
    stops: STOPS,
    platforms,
    poles: NEW_POLES,
    clearance: { vehicleLength: 27, vehicleWidth: 2.4, vehicleHeight: 3.6 },
    // S0-tyylinen sopimus: polygons() palauttaa {v,c,a?} -muotoiset kasvot
    // Tässä v1:ssä palautetaan yksinkertaistetut suorakaiteet laitureille,
    // jotta adapteri voi ryhmitellä ne värin mukaan kuten muunkin kartan.
    polygons() {
      return platforms.map((p) => ({
        v: [
          [p.x0, p.y, p.z0],
          [p.x1, p.y, p.z0],
          [p.x1, p.y, p.z1],
          [p.x0, p.y, p.z1],
        ],
        c: [0.78, 0.76, 0.70], // vaalea betonilaituri, vrt. torin maa #c9c4b8
        a: { kind: 'platform', id: p.id },
      }));
    },
  };
}

export function checkRatikka(line = createRatikkaLine()) {
  const problems = [];
  if (line.gauge !== 1.0) problems.push('Raideleveys ei ole 1.0 m');
  if (line.centerZ !== 42.0) problems.push(`Keskilinja ${line.centerZ} ei ole 42,0 (kirjasto: ajorata Z 35..49)`);
  if (line.northTrackZ !== 40.4 || line.southTrackZ !== 43.6) {
    problems.push(`Raiteet ${line.northTrackZ}/${line.southTrackZ} eivät ole 40,4/43,6 (preset)`);
  }
  if (line.trackSpacing !== 3.2) problems.push(`Raideväli ${line.trackSpacing} ei ole 3,2 m`);
  if (line.curve.radius < MIN_RADIUS_M) problems.push(`Kaarresäde ${line.curve.radius} m alle minimin ${MIN_RADIUS_M} m`);
  if (line.curve.street !== 'Mariankatu') problems.push(`Kaarteen katu ${line.curve.street} ei ole Mariankatu`);
  if (line.stops.length !== 2) problems.push('Pysäkkejä pitää olla 2 (H0405/H0406)');
  for (const s of line.stops) {
    const len = s.platform.x1 - s.platform.x0;
    if (len < 20 || len > 45) problems.push(`Pysäkki ${s.id} pituus ${len} m epäilyttävä`);
    if (!s.lines.includes(4)) problems.push(`Pysäkki ${s.id} linja 4 puuttuu`);
  }
  // Laiturit: ajoradalla (Z 35..49), eivät raiteen alustan päällä
  // (alusta ±1,1 m keskilinjasta), reuna vähintään 1,4 m keskilinjasta.
  const TRACKS = [line.northTrackZ, line.southTrackZ];
  for (const p of line.platforms) {
    if (p.z0 < 35 || p.z1 > 49) problems.push(`Laituri ${p.id} ei ole ajoradalla (Z 35..49): ${p.z0}..${p.z1}`);
    for (const tz of TRACKS) {
      if (p.z0 < tz + 1.1 && p.z1 > tz - 1.1) {
        problems.push(`Laituri ${p.id} leikkaa raiteen alustan (z ${tz} ± 1,1 m)`);
      }
      const gap = p.z0 > tz ? p.z0 - tz : tz - p.z1;
      // Epsilon: 45,0 - 43,6 on liukulukuina 1,3999999999999986.
      if (gap + 1e-9 < 1.4) problems.push(`Laituri ${p.id} liian lähellä raidetta z ${tz}: väli ${gap.toFixed(2)} m < 1,4 m`);
    }
  }
  // Kaarre: päätepisteet oikeilla raiteilla.
  if (line.curve.start.z !== line.southTrackZ) problems.push(`Kaarteen lähtö z ${line.curve.start.z} ei ole eteläisellä raiteella (${line.southTrackZ})`);
  if (line.curve.start.x !== line.curve.center.x) problems.push('Kaarteen lähtö ei ole suoraan keskipisteen eteläpuolella');
  if (line.curve.end.x !== MARIA_NORTH_TRACK_X) problems.push(`Kaarteen pääty x ${line.curve.end.x} ei ole Mariankadun pohjoisella raiteella (${MARIA_NORTH_TRACK_X})`);
  if (line.curve.end.z !== line.curve.center.z) problems.push('Kaarteen pääty ei ole suoraan keskipisteen itäpuolella');
  // Kaarre: tangenttijatkuvuus — lähtösuunta itään (+X), loppusuunta pohjoiseen (-Z).
  const pts = curvePoints();
  const dStart = { x: pts[1].x - pts[0].x, z: pts[1].z - pts[0].z };
  const dEnd = { x: pts[pts.length - 1].x - pts[pts.length - 2].x, z: pts[pts.length - 1].z - pts[pts.length - 2].z };
  const nStart = Math.hypot(dStart.x, dStart.z), nEnd = Math.hypot(dEnd.x, dEnd.z);
  if (Math.abs(dStart.x / nStart) < 0.9 || Math.abs(dStart.z / nStart) > 0.2) {
    problems.push(`Kaarteen lähtötangentti ei ole itään: (${(dStart.x / nStart).toFixed(2)}, ${(dStart.z / nStart).toFixed(2)})`);
  }
  if (Math.abs(dEnd.z / nEnd) < 0.9 || dEnd.z > 0 || Math.abs(dEnd.x / nEnd) > 0.2) {
    problems.push(`Kaarteen lopp tangentti ei ole pohjoiseen: (${(dEnd.x / nEnd).toFixed(2)}, ${(dEnd.z / nEnd).toFixed(2)})`);
  }
  // Kaarre ei saa leikata torin patsasta (origo, säde ~7 m)
  for (const p of pts) {
    const d = Math.hypot(p.x, p.z);
    if (d < 10) problems.push(`Kaarre liian lähellä patsasta: ${p.x},${p.z} etäisyys ${d.toFixed(1)} m`);
  }
  // Ajojohdin y = 6,2 m kuten presetissä.
  for (const w of line.wires) {
    if (w.y !== WIRE_Y_M) problems.push(`Ajojohdin y ${w.y} ei ole 6,2 m`);
  }
  // Pylväät: vähintään 1,5 m mistä tahansa suoran raiteen keskilinjasta
  // (etäisyys janaan, ei äärettömään suoraan — raiteet päättyvät).
  const segs = trackSegments();
  for (const pole of line.poles) {
    for (const s of segs) {
      const d = segDist(pole.x, pole.z, s.x0, s.z0, s.x1, s.z1);
      if (d < 1.5) problems.push(`Pylväs (${pole.x}, ${pole.z}) liian lähellä raidetta ${s.id}: ${d.toFixed(2)} m`);
    }
    // Varren pituus kohtuullinen (preset: 7,8..11,5 m).
    const armLen = Math.hypot(pole.armTo.x - pole.x, pole.armTo.z - pole.z);
    if (armLen < 3 || armLen > 12) problems.push(`Pylvään (${pole.x}, ${pole.z}) varsi ${armLen.toFixed(1)} m epäilyttävä`);
  }
  return { ok: problems.length === 0, problems };
}
