/**
 * S1-sopivuustarkistus + adapteri + ruudukko + kehystys — node-testit.
 * Kaikki lasketaan kirjaston oikeasta geometriasta (ei dokumentaatiota).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createSenatintori } from "./astral-world-senatintori01.mjs";
import { checkSenatintoriS1 } from "./senatintori-s1-check01.mjs";
import {
  KARTTAPOHJA_EXCLUDED_KINDS,
  MAX_BUCKET_VERTICES,
  SENATINTORI_CLOCK_HANDS,
  batchLibraryFaces,
  cameraArcParams,
  clockFaceFrame,
  clockHandAngles,
  clockHandDirection,
  clockHandRotationZ,
  clockHandWorldDirection,
  createKarttapohjaBatches,
  craneTopSourceIds,
  carouselSpinSourceIds,
  isCarouselSpinSourceId,
  SENATINTORI_KARUSELLI_KESKIPISTE,
  describeBatches,
  isCraneTopSourceId,
  karttapohjaMaterialSpec,
  resetKarttapohjaCamera,
  smoothVertexNormals,
  textureKindForFace,
  uvForFace,
} from "./senatintori-karttapohja-adapter01.mjs";
import {
  GRID_BOUNDS,
  GRID_CELL_COUNT,
  GRID_N,
  assignLibraryPartsToCells,
  cellBounds,
  cellIndex,
  cellIndexOf,
  cellOf,
  cellsForBounds,
  distanceToBounds,
  namedChunkCells,
} from "./senatintori-grid01.mjs";
import {
  KARTTAPOHJA_CAMERA_CANDIDATES,
  KARTTAPOHJA_FRAMING_POINTS,
  KARTTAPOHJA_LANDMARKS,
  frameKarttapohjaStart,
  frustumFitForCandidate,
  frustumFitForPoint,
  landmarkVisible,
  raySegmentHitsBox,
} from "./senatintori-framing01.mjs";

// --- S1 ---------------------------------------------------------------------
test("S1: akselit/yksiköt, winding/normaalit, materiaalit/läpinäkyvyys laskettuna geometriasta", () => {
  const report = checkSenatintoriS1();
  for (const check of report.checks) {
    assert.ok(check.pass, `${check.id}: ${check.detail}`);
  }
  assert.equal(report.pass, true);
  assert.equal(report.counts.triangles, 94160);
  assert.equal(report.counts.parts, 2102);
  // G0 on avoin Mikan päätös, ei tämän tarkistuksen tulos.
  assert.ok(report.openDecisions.join(" ").includes("G0"));
});

// --- Adapteri ---------------------------------------------------------------
test("adapteri: erät kattavat kaikki kolmiot, ei rappeutuneita, Uint16-raja pitää", () => {
  const { world, batched, summary } = createKarttapohjaBatches();
  // Kirjastossa 94160 kolmiota; näkymästä on jätetty pois 48
  // kasvoa (24 kristallikasvoa, korjauskierros kohta 3, +
  // 24 kellonviisarin kasvoa, korjauskierros 6 kohta 5 —
  // viisarit piirretään dynaamisina mesheinä) — data jää
  // kirjastoon.
  assert.equal(batched.triangleCount, 94160 - 48);
  assert.equal(batched.skippedExcluded, 48);
  assert.equal(batched.skippedDegenerate, 0);
  assert.equal(summary.triangleCount, 94160 - 48);
  assert.equal(batched.vertexCount, (94160 - 48) * 3);
  assert.ok(summary.meshCount > 0 && summary.meshCount < 500,
    `meshCount ${summary.meshCount} (68 väriä × maa/pinta × 7 lohkoa, yläraja 500)`);
  assert.ok(summary.maxVerticesPerMesh <= MAX_BUCKET_VERTICES);
  assert.ok(summary.groundMeshCount > 0, "maa-erät erotettu omikseen");
  for (const bucket of batched.buckets) {
    assert.equal(bucket.positions.length, bucket.vertexCount * 3);
    assert.equal(bucket.normals.length, bucket.vertexCount * 3);
    assert.equal(bucket.uvs.length, bucket.vertexCount * 2, "UV:t joka kärjelle");
    assert.equal(bucket.indices.length, bucket.triangleCount * 3);
    // Indeksit ovat peräkkäiset kolmikot (flat shading, ei jaettuja kärkiä).
    for (let i = 0; i < bucket.indices.length; i += 3) {
      assert.equal(bucket.indices[i + 1], bucket.indices[i] + 1);
      assert.equal(bucket.indices[i + 2], bucket.indices[i] + 2);
    }
    // Normaalit ovat yksikkövektoreita.
    for (let i = 0; i < bucket.normals.length; i += 3) {
      const len = Math.hypot(bucket.normals[i], bucket.normals[i + 1], bucket.normals[i + 2]);
      assert.ok(Math.abs(len - 1) < 1e-6, `normaali ei yksikkö: ${len}`);
    }
    assert.match(bucket.colorHex, /^#[0-9a-f]{6}$/);
  }
  // Maa-erät eivät sekoitu pintaan: samanvärinen maa ja pinta ovat eri eriä.
  const groundBuckets = batched.buckets.filter((b) => b.ground);
  assert.ok(groundBuckets.every((b) => b.kinds.every((k) =>
    ["terrain", "ground", "plaza-slab", "park", "step"].includes(k))));
  assert.ok(world.describe().counts.parts === 2102);
});

test("adapteri: detailOnly-erät ovat pelkkiä LOD-lajeja", () => {
  const world = createSenatintori();
  const detailKinds = world.loading().detailKinds;
  const batched = batchLibraryFaces(world, { detailKinds });
  const detailOnly = batched.buckets.filter((b) => b.detailOnly);
  assert.ok(detailOnly.length > 0, "detailOnly-eriä on");
  for (const bucket of detailOnly) {
    assert.ok(bucket.kinds.every((k) => detailKinds.includes(k)),
      `detailOnly-erässä ei-LOD-laji: ${bucket.kinds.join(",")}`);
  }
});

test("adapteri: kristalleja ei asenneta yhteenkään erään", () => {
  // Korjauskierros kohta 3: kristallit pois 3D-näkymästä.
  // Kirjaston data (world.crystals(), 3 kpl) ja kolmiomäärä
  // (94160) säilyvät — vain näkymän erät puhdistetaan.
  assert.ok(KARTTAPOHJA_EXCLUDED_KINDS.has("crystal"));
  const world = createSenatintori();
  assert.equal(world.crystals().length, 3, "data jää kirjastoon");
  assert.equal(world.faces().filter((f) => f.kind === "crystal").length, 24);
  const batched = batchLibraryFaces(world, { detailKinds: world.loading().detailKinds });
  assert.equal(batched.skippedExcluded, 48, "24 kristallikasvoa + 24 kellonviisarin kasvoa ohitettu");
  for (const bucket of batched.buckets) {
    assert.ok(!bucket.kinds.includes("crystal"), `kristallieriä: ${bucket.key}`);
    assert.ok(!["#35c8ff", "#ffd23e", "#b45cff"].includes(bucket.colorHex),
      `kristalliväri erässä: ${bucket.colorHex}`);
  }
  // Ohitus on valinnainen: ilman sitä kristallit tulisivat mukaan.
  const withCrystals = batchLibraryFaces(world, { excludedKinds: [] });
  assert.equal(withCrystals.triangleCount, 94160);
  assert.equal(withCrystals.skippedExcluded, 0);
});

test("nosturin kääntyvä yläosa (2026-12-19): masto kiinteä, yläosa pois värieristä omina mesheinään", () => {
  const world = createSenatintori();
  // Yläosa: ohjaamo + puomi + vastapuomi + huippu + vaijerit +
  // vaunu + koukku/kuorma + puomin työvalot (valorivi 5) = 32 osaa, 1226 kolmiota.
  const ids = craneTopSourceIds(world);
  assert.equal(ids.length, 32, "yläosan osat");
  for (const id of [
    "senatintori:square:crane:jib-truss",
    "senatintori:square:crane:counter-jib-truss",
    "senatintori:square:crane:counterweight",
    "senatintori:square:crane:apex",
    "senatintori:square:crane:cable",
    "senatintori:square:crane:cable-2",
    "senatintori:square:crane:cable-3",
    "senatintori:square:crane:trolley",
    "senatintori:square:crane:hook",
    "senatintori:square:crane:load",
    "senatintori:square:crane:work-light:2",
    "senatintori:square:crane:work-light:3",
    "senatintori:square:crane:work-light:4",
    "senatintori:square:crane:work-light:5",
    "senatintori:square:crane:work-light:6",
    "senatintori:square:crane:cab:floor",
    "senatintori:square:crane:cab:glass:north",
    "senatintori:square:crane:cab:seat:base",
    "senatintori:square:crane:cab:stick:left",
  ]) assert.ok(ids.includes(id), `${id} kääntyy`);
  // Kiinteät eivät käänny: masto, jalusta, kyltti, tikkaat,
  // tasanne (+ tuet/kiinnikkeet), maston työvalot.
  for (const id of [
    "senatintori:square:crane:mast-lattice",
    "senatintori:square:crane:base",
    "senatintori:square:crane:sign:plate",
    "senatintori:square:crane:sign:letters",
    "senatintori:square:crane:ladder",
    "senatintori:square:crane:ladder:brackets",
    "senatintori:square:crane:platform",
    "senatintori:square:crane:platform:brackets",
    "senatintori:square:crane:work-light:0",
    "senatintori:square:crane:work-light:1",
  ]) assert.ok(!isCraneTopSourceId(id), `${id} on kiinteä`);
  // Ohitus värieristä: 1226 kolmiota pois; erien määrä putoaa
  // kahdella — lasierä katoaa kokonaan (sen väri on vain
  // yläosassa) ja yksi jaettu erä yhdistyy alle 60 000 kärjen
  // rajan, kun 1226 kolmiota lähtee pois. Kuormaerä jää (sama
  // väri kuin puiston kukilla) ja keltaisen maston erä jää
  // (masto on kiinteä, sama väri).
  const detailKinds = world.loading().detailKinds;
  const b0 = batchLibraryFaces(world, { detailKinds });
  assert.equal(b0.buckets.length, 219, "erät ilman ohitusta");
  assert.equal(b0.triangleCount, 94112, "kolmiot ilman ohitusta (94160 − 48 ohitettua lajia)");
  const b1 = batchLibraryFaces(world, { detailKinds, excludedSourceIds: ids });
  assert.equal(b1.skippedSourceIds, 1226, "yläosan kolmiot ohitettu");
  assert.equal(b1.triangleCount, 92886, "kolmiot ohituksen jälkeen (94160 − 48 − 1226)");
  assert.equal(b1.buckets.length, 217, "lasierä katoaa + yksi jaettu erä yhdistyy");
  assert.ok(!b1.buckets.some((b) => b.colorHex === "#a8d8e8"), "lasierä poissa");
  assert.ok(b1.buckets.some((b) => b.colorHex === "#c96a7a"), "kuormaerä jää (sama väri kuin puiston kukat)");
  assert.ok(b1.buckets.some((b) => b.colorHex === "#e8a91c"), "mastonerä jää (masto kiinteä)");
  // createKarttapohjaBatches välittää valinnan läpi.
  const c = createKarttapohjaBatches({ excludeCraneTop: true });
  assert.equal(c.craneTopIds.length, 32, "yläosan id:t palautetaan demolle");
  assert.equal(c.summary.triangleCount, 92886);
  assert.equal(c.summary.skippedSourceIds, 1226);
  const c0 = createKarttapohjaBatches();
  assert.deepEqual(c0.craneTopIds, [], "oletuksena ei ohitusta");
  assert.equal(c0.summary.triangleCount, 94112);
});

test("karuselli herää (kehityskierros 1): pyörivä osa pois eristä, lava + pylväs jäävät", () => {
  // Pylväät (8), hevoset (8), vanne ja katto pyörivät keskiakselin
  // ympäri; lava (94 kasvoa) ja keskipylväs (46) ovat kiinteä
  // perusta ja jäävät staattisiin eriin. Sama malli kuin
  // nosturin yläosalla (excludeCraneTop).
  assert.ok(isCarouselSpinSourceId("senatintori:square:carousel:pole:3"));
  assert.ok(isCarouselSpinSourceId("senatintori:square:carousel:horse:7"));
  assert.ok(isCarouselSpinSourceId("senatintori:square:carousel:rim"));
  assert.ok(isCarouselSpinSourceId("senatintori:square:carousel:roof"));
  assert.equal(isCarouselSpinSourceId("senatintori:square:carousel:platform"), false, "lava on kiinteä");
  assert.equal(isCarouselSpinSourceId("senatintori:square:carousel:column"), false, "keskipylväs on kiinteä");
  assert.equal(isCarouselSpinSourceId("senatintori:square:crane:cab:glass"), false);
  const world = createSenatintori();
  const ids = carouselSpinSourceIds(world);
  assert.equal(ids.length, 18, "8 pylvästä + 8 hevosta + vanne + katto");
  assert.deepEqual(SENATINTORI_KARUSELLI_KESKIPISTE, { x: 14.94, z: 10.94 });
  const detailKinds = world.loading().detailKinds;
  const b1 = batchLibraryFaces(world, { detailKinds, excludedSourceIds: ids });
  assert.equal(b1.skippedSourceIds, 477, "pyörivän osan kolmiot ohitettu");
  assert.equal(b1.triangleCount, 94112 - 477, "kolmiot ohituksen jälkeen");
  // Lava + keskipylväs jäävät eriin: lavan väri (#d8b15c) löytyy
  // yhä (vanne on samaa väriä, mutta se on ohitettu — jäljellä
  // oleva erä on lavan). Katon poissaolo todetaan kolmiomäärällä
  // yllä (477 ohitettua, ei lavan/keskipylvään kasvoja).
  assert.ok(b1.buckets.some((b) => b.colorHex === "#d8b15c"), "lavan erä jää");
  // createKarttapohjaBatches välittää valinnan läpi; oletuksena pois päältä.
  const c = createKarttapohjaBatches({ excludeCarousel: true });
  assert.equal(c.carouselIds.length, 18, "pyörivän osan id:t palautetaan demolle");
  assert.equal(c.summary.triangleCount, 94112 - 477);
  assert.equal(c.summary.skippedSourceIds, 477);
  const c0 = createKarttapohjaBatches();
  assert.deepEqual(c0.carouselIds, [], "oletuksena ei ohitusta");
  assert.equal(c0.summary.triangleCount, 94112);
  // Yhdistelmä (nosturi + karuselli) — demo käyttää molempia.
  const both = createKarttapohjaBatches({ excludeCraneTop: true, excludeCarousel: true });
  assert.equal(both.craneTopIds.length, 32);
  assert.equal(both.carouselIds.length, 18);
  assert.equal(both.summary.triangleCount, 94112 - 1226 - 477);
  assert.equal(both.summary.skippedSourceIds, 1226 + 477);
});

test("kello (korjauskierros 6, kohta 5): viisarit seuraavat kohtauksen aikaa, eivät ole staattisia", () => {
  // Viisarit ovat oma lajinsa "clock-hand": ne jätetään pois
  // staattisista eristä (muuten taulussa olisi sekä staattinen
  // 10:10 että dynaaminen viisari) ja ne kuuluvat LOD-detail-
  // lajeihin, jotta demo piilottaa ne reduced-tilassa taulun
  // mukana.
  assert.ok(KARTTAPOHJA_EXCLUDED_KINDS.has("clock-hand"));
  const world = createSenatintori();
  assert.ok(world.loading().detailKinds.includes("clock-hand"));
  assert.equal(world.faces().filter((f) => f.kind === "clock-hand").length, 24,
    "2 viisaria × 12 kolmiota");
  const batched = batchLibraryFaces(world, { detailKinds: world.loading().detailKinds });
  assert.equal(batched.skippedExcluded, 48, "24 kristallia + 24 viisaria");
  assert.ok(!batched.buckets.some((b) => b.kinds.includes("clock-hand")));
  // Taulu ja kehys pysyvät staattisina (laji "clock").
  assert.ok(world.faces().some((f) => f.sourceId === "senatintori:cathedral:clock-face"));
  assert.ok(world.faces().some((f) => f.sourceId === "senatintori:cathedral:clock-rim"));
  // Kulmat myötäpäivään 12:sta: 12:00 molemmat ylös, 3:00
  // tunti oikealle, 6:30 tunti alas-vinoon ja minuutti alas,
  // 10:10 on presetin vanha staattinen asento (regressio:
  // tunti ~10,2 h kohdalla, minuutti 60°).
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  assert.ok(near(clockHandAngles(12).hourAngle, 0) && near(clockHandAngles(12).minuteAngle, 0));
  assert.ok(near(clockHandAngles(3).hourAngle, Math.PI / 2) && near(clockHandAngles(3).minuteAngle, 0));
  assert.ok(near(clockHandAngles(6.5).hourAngle, 13 * Math.PI / 12));
  assert.ok(near(clockHandAngles(6.5).minuteAngle, Math.PI));
  assert.ok(near(clockHandAngles(10 + 10 / 60).minuteAngle, Math.PI / 3));
  assert.ok(near(clockHandAngles(10 + 10 / 60).hourAngle, (10 + 10 / 60) / 12 * Math.PI * 2));
  // Suunta: 12 = +y, 3 = +x, 6 = -y; Babylon-kierto on -kulma.
  const nearDir = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
  assert.ok(nearDir(clockHandDirection(0), [0, 1]));
  assert.ok(nearDir(clockHandDirection(Math.PI / 2), [1, 0]));
  assert.ok(nearDir(clockHandDirection(Math.PI), [0, -1]));
  assert.equal(clockHandRotationZ(Math.PI / 2), -Math.PI / 2);
  // Mitat vastaavat presetin staattista 10:10-asentoa, jotta
  // taulu ei muutu kun viisarit alkavat liikkua.
  assert.equal(SENATINTORI_CLOCK_HANDS.hour.length, 0.78);
  assert.equal(SENATINTORI_CLOCK_HANDS.minute.length, 1.21);
});

test("kello (korjauskierros 7, kohta 4): tuntiviisari kaikilla esiasetuksilla + reunat", () => {
  // Kanoninen kaava: tunti + minuutti/60, nollakohta 12 ylhäällä.
  // Selaimen havainnot (12:00 -> ~10, 7:30 -> ~1:30, 18:30 -> ~10:30,
  // 23:00 -> ~1:45) eivät täsmää tähän kaavaan millään vakiolla
  // siirtymällä — kaava, kierto ja sijoittelu on varmistettu
  // Nodessa oikealla Babylon-matematiikalla (ks. alla), joten
  // korjaus on kaavan selkeys + lukitus kaikille esiasetuksille.
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const cases = [
    // [tunti, tuntiKulma, minuuttiKulma, tuntiviisarin kellonaika]
    [7.5, 7.5 / 12 * Math.PI * 2, Math.PI, "7:30"],
    [12, 0, 0, "12:00"],
    [18.5, 6.5 / 12 * Math.PI * 2, Math.PI, "6:30"],
    [23, 11 / 12 * Math.PI * 2, 0, "11:00"],
  ];
  for (const [h, wantHour, wantMinute, label] of cases) {
    const { hourAngle, minuteAngle } = clockHandAngles(h);
    assert.ok(near(hourAngle, wantHour), `${label}: tunti ${hourAngle} vs ${wantHour}`);
    assert.ok(near(minuteAngle, wantMinute), `${label}: minuutti ${minuteAngle} vs ${wantMinute}`);
    // Näkyvä kärki: suunta (sin, cos) lukee taululta samana aikana.
    const dir = clockHandDirection(hourAngle);
    assert.ok(near(dir[0], Math.sin(wantHour)) && near(dir[1], Math.cos(wantHour)),
      `${label}: kärki osoittaa ${label}`);
  }
  // Reunat: 24 -> 0, negatiivinen moduloituu oikein.
  assert.ok(near(clockHandAngles(24).hourAngle, 0) && near(clockHandAngles(24).minuteAngle, 0));
  assert.ok(near(clockHandAngles(-1).hourAngle, clockHandAngles(23).hourAngle));
  assert.throws(() => clockHandAngles(NaN), TypeError);
  assert.throws(() => clockHandAngles(Infinity), TypeError);
});

test("kello (korjauskierros 8): tuntiviisari 7:30 osoittaa alas-vasemmalle joka taululla", () => {
  // 7:30: tuntikulma 225° (sin ja cos molemmat −√2/2),
  // minuutti alas (180°). Maailman-x:n etumerkki vaihtuu
  // ilmansuunnan mukaan, mutta taululta luettuna (kehyksen
  // right + ylös) suunta on aina alas-vasen — tämä on se
  // lukema, jonka selaintarkistus toteaa etelätaulusta.
  const { hourAngle, minuteAngle } = clockHandAngles(7.5);
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  assert.ok(near(hourAngle, 7.5 / 12 * Math.PI * 2));
  assert.ok(near(minuteAngle, Math.PI));
  for (const normal of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]]) {
    const { right } = clockFaceFrame(normal);
    const dir = clockHandWorldDirection(hourAngle, normal);
    const along = dir[0] * right[0] + dir[2] * right[2];
    assert.ok(near(along, Math.sin(hourAngle)), `normaali ${normal}: tunti katsojan oikealla ${along}`);
    assert.ok(along < -0.7 && dir[1] < -0.7, `normaali ${normal}: tunti alas-vasemmalle`);
    const mdir = clockHandWorldDirection(minuteAngle, normal);
    const mAlong = mdir[0] * right[0] + mdir[2] * right[2];
    assert.ok(near(mdir[1], -1) && Math.abs(mAlong) < 1e-9, `normaali ${normal}: minuutti alas`);
  }
});

test("kello (korjauskierros 7, kohta 6): neljä taulua rummun ilmansuunnissa + kehykset", () => {
  const world = createSenatintori();
  const objs = world.objects();
  const faces = objs.filter((o) => o.sourceId.startsWith("senatintori:cathedral:clock-face"));
  const rims = objs.filter((o) => o.sourceId.startsWith("senatintori:cathedral:clock-rim"));
  assert.equal(faces.length, 4, "neljä kellotaulua");
  assert.equal(rims.length, 4, "neljä kehystä");
  // Rummun akseli (-16, -72): taulujen keskukset 6,64 m akselista
  // (rummun pinta 6,5 + kiekon puolikas 0,14) ilmansuunnissa.
  const seen = new Set();
  for (const face of faces) {
    const cx = (face.bounds.min[0] + face.bounds.max[0]) / 2;
    const cz = (face.bounds.min[2] + face.bounds.max[2]) / 2;
    const cy = (face.bounds.min[1] + face.bounds.max[1]) / 2;
    const r = Math.hypot(cx + 16, cz + 72);
    assert.ok(Math.abs(r - 6.64) < 0.02, `${face.sourceId}: säde ${r.toFixed(2)}`);
    const angle = Math.atan2(cz + 72, cx + 16);
    const dir = ["itä", "etelä", "länsi", "pohjoinen"][
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].findIndex((a) => Math.abs(angle - a) < 0.01)];
    assert.ok(dir, `${face.sourceId}: ilmansuunta (kulma ${angle.toFixed(2)})`);
    seen.add(dir);
    assert.ok(Math.abs(cy - 35.4) < 1.5, `${face.sourceId}: korkeus ${cy.toFixed(2)}`);
  }
  assert.deepEqual([...seen].sort(), ["etelä", "itä", "länsi", "pohjoinen"]);
  // Kehys on taulua isompi ja samalla sivulla, 0,06 m taaempana.
  for (const rim of rims) {
    const face = faces.find((f) => f.sourceId.replace("clock-face", "clock-rim") === rim.sourceId
      || (f.sourceId === "senatintori:cathedral:clock-face" && rim.sourceId === "senatintori:cathedral:clock-rim"));
    assert.ok(face, `kehyksellä ${rim.sourceId} on taulu`);
    const rimR = Math.max(rim.bounds.max[0] - rim.bounds.min[0], rim.bounds.max[2] - rim.bounds.min[2]);
    const faceR = Math.max(face.bounds.max[0] - face.bounds.min[0], face.bounds.max[2] - face.bounds.min[2]);
    assert.ok(rimR > faceR, `${rim.sourceId}: kehys (3,5 m) taulua (3,2 m) isompi`);
  }
  // Kehys (clockFaceFrame): oikea = up × n, ei peilikuva.
  const frames = {
    etelä: clockFaceFrame([0, 0, 1]), itä: clockFaceFrame([1, 0, 0]),
    pohjoinen: clockFaceFrame([0, 0, -1]), länsi: clockFaceFrame([-1, 0, 0]),
  };
  assert.deepEqual(frames.etelä.right, [1, 0, 0]);
  assert.deepEqual(frames.itä.right, [0, 0, -1]);
  assert.deepEqual(frames.pohjoinen.right, [-1, 0, 0]);
  assert.deepEqual(frames.länsi.right, [0, 0, 1]);
  assert.ok(Math.abs(frames.etelä.yaw - 0) < 1e-9);
  assert.ok(Math.abs(frames.itä.yaw - Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(frames.pohjoinen.yaw - Math.PI) < 1e-9);
  assert.ok(Math.abs(frames.länsi.yaw + Math.PI / 2) < 1e-9);
  // Viisarin suunta maailmassa: (right, up) -lukema = (sin, cos).
  for (const [name, frame] of Object.entries(frames)) {
    for (const angle of [0, Math.PI / 2, Math.PI, 3.9]) {
      const d = clockHandWorldDirection(angle, frame.normal);
      const rightReading = d[0] * frame.right[0] + d[2] * frame.right[2];
      assert.ok(Math.abs(rightReading - Math.sin(angle)) < 1e-9, `${name}: oikea-lukema`);
      assert.ok(Math.abs(d[1] - Math.cos(angle)) < 1e-9, `${name}: ylös-lukema`);
    }
  }
  assert.throws(() => clockFaceFrame([0, 1, 0]), TypeError, "pystynormaali ei kelpaa");
});

test("kello (korjauskierros 7, kohta 6): viisarimeshin kvaternioni — kärki + normaali oikein joka taululla", async () => {
  // Demon applyClockHands käyttää samaa kaavaa:
  // q = RotationYawPitchRoll(yaw,0,0) · RotationAxis(Forward, −kulma).
  // Varmistetaan oikealla Babylon-matematiikalla, että laatikon
  // pitkä akseli (+y) osoittaa viisarin suuntaan ja ohut akseli
  // (+z) taulun normaalia pitkin — joka taululla, joka kulmalla.
  const { Quaternion, Vector3, Matrix } = await import("@babylonjs/core/Maths/math.vector.js");
  const fwd = Vector3.Forward();
  const TOL = 1e-6; // kvaternioni→matriisi -pyöristys ~2e-8
  for (const [name, n] of [["etelä", [0, 0, 1]], ["itä", [1, 0, 0]], ["pohjoinen", [0, 0, -1]], ["länsi", [-1, 0, 0]]]) {
    const frame = clockFaceFrame(n);
    for (const hour of [7.5, 12, 18.5, 23]) {
      const { hourAngle, minuteAngle } = clockHandAngles(hour);
      for (const [hand, angle] of [["tunti", hourAngle], ["minuutti", minuteAngle]]) {
        const q = Quaternion.RotationYawPitchRoll(frame.yaw, 0, 0)
          .multiply(Quaternion.RotationAxis(fwd, -angle));
        const m = q.toRotationMatrix(new Matrix());
        const tip = Vector3.TransformCoordinates(new Vector3(0, 1, 0), m);
        const nrm = Vector3.TransformCoordinates(new Vector3(0, 0, 1), m);
        const want = clockHandWorldDirection(angle, n);
        assert.ok(Math.abs(tip.x - want[0]) < TOL && Math.abs(tip.y - want[1]) < TOL && Math.abs(tip.z - want[2]) < TOL,
          `${name} klo ${hour} ${hand}: kärki`);
        assert.ok(Math.abs(nrm.x - n[0]) < TOL && Math.abs(nrm.y - n[1]) < TOL && Math.abs(nrm.z - n[2]) < TOL,
          `${name} klo ${hour} ${hand}: normaali`);
      }
    }
  }
});

test("BAR-kyltti (korjauskierros 6, kohta 7): teksti oikein päin molemmilta puolilta", () => {
  // Lasketaan datasta, ei preset-koodista: jokaiselle
  // paneelille paneelin normaali (suurimman kolmion
  // normaali, kirjainpuoli +) -> katsojan oikea
  // (ristitulo katselusuunnasta ja ylöspäin) -> kirjaimet
  // ryhmitellään tekstiakselin (vaakasuora, paneelin
  // tasossa) mukaan ja tunnistetaan vetomäärästä
  // (B 6 vetoa = 72 kolmiota, A 3 = 36, R 5 = 60).
  // Oikein päin = B vasemmalla, A keskellä, R oikealla
  // katsojan puolelta — molemmilla paneeleilla erikseen.
  // Paneeli 1 on eri rakenne kuin paneeli 0 (vastakkainen
  // kallistus + 180° kääntö + 0,4 m taaempana), joten
  // paneelien välinen kierto EI ole testi — kummankin
  // paneelin lukusuunta erikseen on.
  const world = createSenatintori();
  const faces = world.faces();
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => Math.hypot(...a);
  const unit = (a) => { const n = norm(a); return [a[0] / n, a[1] / n, a[2] / n]; };
  const centroid = (pts) => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);
  for (const id of ["0", "1"]) {
    const panelFaces = faces.filter((f) => f.sourceId === `senatintori:square:bar-sign:${id}:panel`);
    const letterFaces = faces.filter((f) => f.sourceId === `senatintori:square:bar-sign:${id}:letters`);
    assert.equal(letterFaces.length, 168, `paneeli ${id}: 14 vetoa × 12 kolmiota`);
    const C = centroid(panelFaces.flatMap((f) => f.v));
    const L = centroid(letterFaces.flatMap((f) => f.v));
    // Normaali: suurimman kolmion normaali (taso 0,95×1,3 m),
    // etumerkki kirjainten puolelle.
    let biggest = panelFaces[0];
    for (const f of panelFaces) {
      const n0 = cross(sub(f.v[1], f.v[0]), sub(f.v[2], f.v[0]));
      const n1 = cross(sub(biggest.v[1], biggest.v[0]), sub(biggest.v[2], biggest.v[0]));
      if (norm(n0) > norm(n1)) biggest = f;
    }
    let n = unit(cross(sub(biggest.v[1], biggest.v[0]), sub(biggest.v[2], biggest.v[0])));
    if (dot(sub(L, C), n) < 0) n = [-n[0], -n[1], -n[2]];
    const up = [0, 1, 0];
    const right = unit(cross([-n[0], -n[1], -n[2]], up));
    const axis = unit(cross(up, n));
    const groups = { a: [], b: [], c: [] };
    for (const f of letterFaces) {
      const u = dot(sub(centroid(f.v), C), axis);
      if (u < -0.15) groups.a.push(f);
      else if (u <= 0.1) groups.b.push(f);
      else groups.c.push(f);
    }
    assert.deepEqual(
      [groups.a.length, groups.b.length, groups.c.length].sort((x, y) => x - y),
      [36, 60, 72], `paneeli ${id}: kirjaimet B/A/R erottuvat (36/60/72 kolmiota)`);
    const byCount = {};
    for (const [name, list] of Object.entries(groups)) byCount[list.length] = name;
    const centerOf = (count) => centroid(groups[byCount[count]].flatMap((f) => f.v));
    const cB = centerOf(72), cA = centerOf(36), cR = centerOf(60);
    assert.ok(dot(sub(cB, cA), right) < -0.05, `paneeli ${id}: B katsojan vasemmalla`);
    assert.ok(dot(sub(cA, cR), right) < -0.05, `paneeli ${id}: A keskellä, R oikealla`);
  }
  // Muut "sign"-lajin kyltit ("Senaatintori", katukyltit,
  // kurjen laatta) ovat pelkkiä laattoja ilman kirjainmateriaalia
  // — niissä ei ole mitään peilattavaa. Kurjen kyltin kirjaimet
  // ovat omaa lajiaan ("crane-sign"), eivät "sign"-lajia, joten
  // ne eivät kuulu tähän joukkoon (niiden suunta testataan
  // nosturitestissä erikseen).
  const plates = faces.filter((f) => f.kind === "sign");
  assert.ok(plates.length > 0, "katukylttilaattoja on");
  assert.ok(plates.every((f) => f.sourceId.endsWith(":plate")),
    "muissa kylteissä vain laatta, ei kirjaimia");
});

test("peili (korjauskierros 8): oikeakätinen renderi — itä oikealle, BAR lukee BAR, kurjen teksti oikein", async () => {
  // Peiliauditin toisto oikealla Babylonilla (NullEngine):
  // kirjasto on oikeakätinen (x itä, y ylös, z etelä), mutta
  // Babylon renderöi oletuksena vasenkätisenä — ilman
  // scene.useRightHandedSystem = true koko 3D-näkymä on
  // peilikuva datasta. Negatiivinen kontrolli (LH) varmistaa,
  // että testi todella erottaa peilin: LH:ssa itä on
  // vasemmalla ja kirjainten järjestys kääntyy.
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const { Scene } = await import("@babylonjs/core/scene.js");
  const { FreeCamera } = await import("@babylonjs/core/Cameras/freeCamera.js");
  const { Vector3, Matrix } = await import("@babylonjs/core/Maths/math.vector.js");
  const world = createSenatintori();
  const faces = world.faces();
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => Math.hypot(...a);
  const unit = (a) => { const n = norm(a); return [a[0] / n, a[1] / n, a[2] / n]; };
  const centroid = (pts) => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);
  const W = 800, H = 600;
  const projectX = (camera, p) => {
    const vp = camera.getViewMatrix().multiply(camera.getProjectionMatrix());
    return Vector3.Project(new Vector3(p[0], p[1], p[2]), Matrix.Identity(), vp, { x: 0, y: 0, width: W, height: H }).x;
  };
  const makeCam = (rightHanded, eye, target) => {
    const engine = new NullEngine({ renderWidth: W, renderHeight: H });
    const scene = new Scene(engine);
    if (rightHanded) scene.useRightHandedSystem = true;
    const camera = new FreeCamera("cam", new Vector3(eye[0], eye[1], eye[2]), scene);
    camera.setTarget(new Vector3(target[0], target[1], target[2]));
    scene.activeCamera = camera;
    scene.render();
    return { engine, camera };
  };
  // 1) Kompassi: kamera etelässä (+z) katsoo pohjoiseen.
  for (const rh of [true, false]) {
    const { engine, camera } = makeCam(rh, [0, 10, 100], [0, 10, 0]);
    const east = projectX(camera, [10, 10, 0]);
    const west = projectX(camera, [-10, 10, 0]);
    if (rh) assert.ok(east > W / 2 && west < W / 2, `RH: itä ruudun oikealla (${east.toFixed(0)}), länsi vasemmalla (${west.toFixed(0)})`);
    else assert.ok(east < W / 2 && west > W / 2, `LH-kontrolli: itä vasemmalla (${east.toFixed(0)}) — peili näkyy`);
    engine.dispose();
  }
  // 2) BAR paneeli 0: kirjaimet ryhmitellään kuten BAR-testissä
  //    (B 72, A 36, R 60 kolmiota) — ruudulla B vasemmalla,
  //    R oikealla vain oikeakätisessä scenessä.
  const panelFaces = faces.filter((f) => f.sourceId === "senatintori:square:bar-sign:0:panel");
  const letterFaces = faces.filter((f) => f.sourceId === "senatintori:square:bar-sign:0:letters");
  const C = centroid(panelFaces.flatMap((f) => f.v));
  const L = centroid(letterFaces.flatMap((f) => f.v));
  let biggest = panelFaces[0];
  for (const f of panelFaces) {
    const n0 = cross(sub(f.v[1], f.v[0]), sub(f.v[2], f.v[0]));
    const n1 = cross(sub(biggest.v[1], biggest.v[0]), sub(biggest.v[2], biggest.v[0]));
    if (norm(n0) > norm(n1)) biggest = f;
  }
  let n = unit(cross(sub(biggest.v[1], biggest.v[0]), sub(biggest.v[2], biggest.v[0])));
  if (dot(sub(L, C), n) < 0) n = [-n[0], -n[1], -n[2]];
  const axis = unit(cross([0, 1, 0], n));
  const groups = { a: [], b: [], c: [] };
  for (const f of letterFaces) {
    const u = dot(sub(centroid(f.v), C), axis);
    if (u < -0.15) groups.a.push(f);
    else if (u <= 0.1) groups.b.push(f);
    else groups.c.push(f);
  }
  const byCount = {};
  for (const [name, list] of Object.entries(groups)) byCount[list.length] = name;
  const centerOf = (count) => centroid(groups[byCount[count]].flatMap((f) => f.v));
  const cB = centerOf(72), cR = centerOf(60);
  // 3) Kurjen kyltti, rivi 1: vasemman glyyfiryhmän keskipiste
  //    vs. oikean — laatan keskipisteestä ±1,2 m.
  const plateFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:sign:plate");
  const plateC = centroid(plateFaces.flatMap((f) => f.v));
  const signFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:sign:letters");
  const row1 = signFaces.filter((f) => centroid(f.v)[1] > 21.36);
  const leftFaces = row1.filter((f) => centroid(f.v)[0] < plateC[0] - 1.2);
  const rightFaces = row1.filter((f) => centroid(f.v)[0] > plateC[0] + 1.2);
  assert.ok(leftFaces.length > 0 && rightFaces.length > 0, "kurjen rivin 1 ääriryhmät löytyvät");
  const leftG = centroid(leftFaces.flatMap((f) => f.v));
  const rightG = centroid(rightFaces.flatMap((f) => f.v));
  for (const rh of [true, false]) {
    const barCam = makeCam(rh, [C[0] + n[0] * 15, C[1] + 2, C[2] + n[2] * 15], C);
    const xB = projectX(barCam.camera, cB), xR = projectX(barCam.camera, cR);
    barCam.engine.dispose();
    const signCam = makeCam(rh, [plateC[0], plateC[1], plateC[2] + 15], plateC);
    const xL = projectX(signCam.camera, leftG), xRr = projectX(signCam.camera, rightG);
    signCam.engine.dispose();
    if (rh) {
      assert.ok(xB < xR, `RH: BAR B (${xB.toFixed(0)}) vasemmalla, R (${xR.toFixed(0)}) oikealla`);
      assert.ok(xL < xRr, `RH: kurjen rivin 1 alku (${xL.toFixed(0)}) vasemmalla, loppu (${xRr.toFixed(0)}) oikealla`);
    } else {
      assert.ok(xB > xR, `LH-kontrolli: BAR kääntyy (B ${xB.toFixed(0)} > R ${xR.toFixed(0)})`);
      assert.ok(xL > xRr, "LH-kontrolli: kurjen teksti kääntyy");
    }
  }
});

test("adapteri: tekstuurilajit + UV:t + materiaali (maa culled, seinät kaksipuoliset)", () => {
  // Korjauskierros kohta 4 (tekstuurit) ja kohta 5 (seinät).
  const wall = { kind: "building", v: [[0, 0, 0], [0, 10, 0], [16, 10, 0]] };
  const wallN = [0, 0, 1];
  assert.equal(textureKindForFace(wall, wallN), "facade");
  const uv = uvForFace(wall, "facade", wallN);
  assert.deepEqual(uv, [0, 0, 0, 10 / 8, 16 / 16, 10 / 8], "seinä-UV:t 16x8 m laatta");
  // Katto (vaakakasvo, kind "building") ei saa julkisivukuviota.
  const roof = { kind: "building", v: [[0, 10, 0], [16, 10, 0], [16, 10, 16]] };
  assert.equal(textureKindForFace(roof, [0, 1, 0]), null);
  assert.equal(uvForFace(roof, null, [0, 1, 0]), null);
  // Pediment (päätykolmio / kirkon katot) EI saa kattotekstuuria
  // (korjauskierros 7, kohta 2): sen saumaverkko luki ruudukkona
  // päädyssä ja vihreällä katolla — pinta on tasavärinen, sileä.
  const pediment = { kind: "pediment", v: [[0, 10, 0], [16, 10, 0], [16, 10, 16]] };
  assert.equal(textureKindForFace(pediment, [0, 1, 0]), null);
  assert.equal(uvForFace(pediment, null, [0, 1, 0]), null);
  // Varsinaiset kattolajit saavat (sileän) kattokuvion
  // (korjauskierros 4, kohta 2; saumaverkko poistettu
  // kierroksella 7, kohta 2).
  assert.equal(textureKindForFace({ kind: "mansard-roof", v: pediment.v }, [0, 1, 0]), "roof");
  assert.equal(textureKindForFace({ kind: "dormer", v: pediment.v }, [0, 1, 0]), "roof");
  assert.deepEqual(uvForFace({ kind: "mansard-roof", v: pediment.v }, "roof", [0, 1, 0]),
    [0, 10 / 4, 0, 10 / 4, 16 / 8, 10 / 4], "katon UV:t 8x4 m laatta");
  assert.equal(textureKindForFace({ kind: "ground", v: wall.v }, [0, 1, 0]), "cobble");
  assert.equal(textureKindForFace({ kind: "plaza-slab", v: wall.v }, [0, 1, 0]), "slab");
  const cobbleUv = uvForFace({ kind: "ground", v: [[0, 0, 0], [4, 0, 0], [4, 0, 4]] }, "cobble", [0, 1, 0]);
  assert.deepEqual(cobbleUv, [0, 0, 1, 0, 1, 1], "mukulakivi-UV:t 4 m laatta");
  // Kirkon tekstuurit (korjauskierros 3): vain kirkko-lohkossa.
  const churchWall = { kind: "building", chunk: "kirkko", v: [[-40, 7, -60], [-40, 20, -60], [-20, 20, -60]] };
  assert.equal(textureKindForFace(churchWall, [0, 0, 1]), "church-facade");
  assert.deepEqual(uvForFace(churchWall, "church-facade", [0, 0, 1]),
    [-40 / 16, 7 / 8, -40 / 16, 20 / 8, -20 / 16, 20 / 8], "kirkon seinä-UV:t 16x8 m laatta");
  const churchRoof = { kind: "building", chunk: "kirkko", v: [[-40, 7, -60], [-20, 7, -60], [-20, 7, -40]] };
  assert.equal(textureKindForFace(churchRoof, [0, 1, 0]), "terrace");
  assert.deepEqual(uvForFace(churchRoof, "terrace", [0, 1, 0]),
    [-40 / 8, -60 / 8, -20 / 8, -60 / 8, -20 / 8, -40 / 8], "terassin UV:t 8 m laatta");
  const domeFace = { kind: "dome", chunk: "kirkko", v: [[-16, 40, -72], [-10, 40, -72], [-10, 40, -66]] };
  assert.equal(textureKindForFace(domeFace, [0, 1, 0]), "copper");
  assert.deepEqual(uvForFace(domeFace, "copper", [0, 1, 0]),
    [-16 / 3, -72 / 3, -10 / 3, -72 / 3, -10 / 3, -66 / 3], "kupolin UV:t 3 m laatta");
  const stepFace = { kind: "step", chunk: "kirkko", v: [[-30, 0, -35], [-2, 0, -35], [-2, 0, -47]] };
  assert.equal(textureKindForFace(stepFace, [0, 1, 0]), "granite");
  assert.deepEqual(uvForFace(stepFace, "granite", [0, 1, 0]),
    [-30 / 2, -35 / 2, -2 / 2, -35 / 2, -2 / 2, -47 / 2], "portaiden UV:t 2 m laatta");
  // Kirkon ulkopuolella samat lajit eivät saa kirkkotekstuureja,
  // ja kirkon pylväät jäävät litteiksi.
  assert.equal(textureKindForFace({ kind: "dome", v: domeFace.v }, [0, 1, 0]), null);
  assert.equal(textureKindForFace({ kind: "step", v: stepFace.v }, [0, 1, 0]), null);
  assert.equal(textureKindForFace({ kind: "column", chunk: "kirkko", v: wall.v }, wallN), null);
  // Oikeasta kirjastosta: teksturoidut erät ovat olemassa joka
  // lajille, ja jokaisen erän materiaali on kaksipuolinen
  // PAITSI maa-erät, jotka culledaan (korjauskierros 4, FPS).
  const { batched, summary } = createKarttapohjaBatches();
  assert.ok(summary.texturedMeshCount > 0, "teksturoidut erät");
  for (const kind of ["cobble", "slab", "facade", "terrace", "church-facade", "copper", "granite", "roof"]) {
    assert.ok(batched.buckets.some((b) => b.texture === kind), `${kind}-eriä on`);
  }
  assert.ok(batched.buckets.some((b) => b.ground), "maa-eriä on");
  for (const bucket of batched.buckets) {
    const spec = karttapohjaMaterialSpec(bucket);
    assert.equal(spec.backFaceCulling, !!bucket.ground,
      `${bucket.texture || bucket.kinds?.[0]}: maa culled, seinät kaksipuoliset`);
    assert.equal(spec.texture, bucket.texture || null);
    assert.equal(spec.colorHex, bucket.colorHex);
    // Lasi (ohjaamon ikkunat): vain puhdas glass-erä on
    // läpinäkyvä (alpha 0,3, kiiltävämpi); kaikki muut erät
    // ovat läpinäkymättömiä (alpha 1).
    const isGlass = (bucket.kinds || []).length > 0 && bucket.kinds.every((k) => k === "glass");
    assert.equal(spec.alpha, isGlass ? 0.3 : 1, `${bucket.colorHex}: lasin alpha`);
    // Märkä kivi (Mika 2026-12-19, yökuvat): kivipintainen
    // maa on kiiltävä (specular 0,5 / power 64, kuten lasi),
    // nurmikko (park) ja muut pinnat mattapintaisia (0,18 / 36).
    const isWetGround = !!bucket.ground && (bucket.kinds || []).length > 0
      && bucket.kinds.every((k) => k === "terrain" || k === "ground" || k === "plaza-slab" || k === "step");
    assert.equal(spec.specularPower, (isGlass || isWetGround) ? 64 : 36, `${bucket.colorHex}: kiilto`);
    assert.deepEqual(spec.specularColor, (isGlass || isWetGround) ? [0.5, 0.5, 0.5] : [0.18, 0.18, 0.18], `${bucket.colorHex}: kiillon väri`);
  }
  // Märkä kivi: mukulakivierä (torin pinta, 9436 kolmiota) on
  // kiiltävä, nurmikkoerät eivät.
  const cobbleBucket = batched.buckets.find((b) => b.texture === "cobble");
  assert.ok(cobbleBucket, "mukulakivieriä on");
  assert.deepEqual(karttapohjaMaterialSpec(cobbleBucket).specularColor, [0.5, 0.5, 0.5], "mukulakivi kiiltää (märkä)");
  assert.equal(karttapohjaMaterialSpec(cobbleBucket).specularPower, 64, "mukulakiven kiilto");
  const parkBucket = batched.buckets.find((b) => (b.kinds || []).includes("park"));
  assert.ok(parkBucket, "nurmikkoeriä on");
  assert.deepEqual(karttapohjaMaterialSpec(parkBucket).specularColor, [0.18, 0.18, 0.18], "nurmikko matta");
  // Lasieriä on (ohjaamon 4 ruutua, sama väri -> yksi erä).
  assert.ok(batched.buckets.some((b) => (b.kinds || []).length > 0 && b.kinds.every((k) => k === "glass")), "lasieriä on");
  // Julkisivuerien UV:t ovat laatan skaalassa (16 m / 8 m):
  // leveimmän rakennuksen u on alle 30, v alle 4.
  const facadeBucket = batched.buckets.find((b) => b.texture === "facade");
  assert.ok(facadeBucket, "julkisivueriä on");
  let maxU = 0, maxV = 0;
  for (let i = 0; i < facadeBucket.uvs.length; i += 2) {
    maxU = Math.max(maxU, Math.abs(facadeBucket.uvs[i]));
    maxV = Math.max(maxV, Math.abs(facadeBucket.uvs[i + 1]));
  }
  assert.ok(maxU > 1 && maxU < 40, `facade-u ${maxU}`);
  assert.ok(maxV > 0 && maxV < 4, `facade-v ${maxV}`);
});

test("kirkko (korjauskierros 3): tarkempi malli, huiput ja kristallit ennallaan, LOD säilyy", () => {
  const world = createSenatintori();
  const objs = world.objects();
  const byId = Object.fromEntries(objs.map((o) => [o.sourceId, o]));
  const cat = objs.filter((o) => o.sourceId.startsWith("senatintori:cathedral:"));
  assert.equal(cat.length, 293, "kirkon osat yhteensä (299 - 3 kierros 6 - 3 kierros 7: 3 rumpupylvästä pois + 6 kellotaulua/kehystä)");
  // Uudet osat ovat olemassa (kapiteelit, apostolit, kellotaulu,
  // ristit, terassin reunat, portaat, lamput, ikkunat; kierros 5:
  // rumpukatteet + apostolien kaavut).
  for (const id of [
    "senatintori:cathedral:column:0:base", "senatintori:cathedral:column:0:capital", "senatintori:cathedral:column:0:abacus",
    "senatintori:cathedral:apostle:0", "senatintori:cathedral:apostle:0:pedestal", "senatintori:cathedral:apostle:0:head",
    "senatintori:cathedral:apostle:0:robe", "senatintori:cathedral:tower:0:cornice",
    "senatintori:cathedral:clock-rim", "senatintori:cathedral:clock-face",
    "senatintori:cathedral:clock-hour", "senatintori:cathedral:clock-minute",
    "senatintori:cathedral:cross-bar", "senatintori:cathedral:terrace-cap-back",
    "senatintori:cathedral:step:0:nosing", "senatintori:cathedral:railing:-30:rail",
    "senatintori:cathedral:terrace-lamp:2:post", "senatintori:cathedral:terrace-lamp:2:globe",
    "senatintori:cathedral:window-front:0:frame", "senatintori:cathedral:window-front:0:sill",
    "senatintori:cathedral:window-front:0:arch",
  ]) assert.ok(byId[id], id);
  // Vanha litteä kellotaulu on poistunut.
  assert.equal(byId["senatintori:cathedral:clock"], undefined);
  // Uudet yksityiskohdat eivät ole törmäyksiä (vanhat
  // apostolilaatikot olivat — siksi colliderit 633 -> 620).
  for (const o of cat) {
    if (["apostle", "clock", "clock-hand", "cross", "window-frame"].includes(o.kind)) {
      assert.equal(o.collidable, false, o.sourceId);
    }
  }
  for (const id of ["senatintori:cathedral:terrace-lamp:2:post", "senatintori:cathedral:terrace-lamp:3:post",
    "senatintori:cathedral:step:0:nosing", "senatintori:cathedral:terrace-cap-back"]) {
    assert.equal(byId[id].collidable, false, id);
  }
  // Huiput ennallaan: kupoli 47,04 m, risti 54 m.
  const faces = world.faces();
  const domeTop = Math.max(...faces.filter((f) => f.sourceId === "senatintori:cathedral:dome")
    .flatMap((f) => f.v.map((p) => p[1])));
  assert.ok(Math.abs(domeTop - 47.04) < 1e-6, `kupolin huippu ${domeTop}`);
  const crossTop = Math.max(...faces.filter((f) => f.sourceId.startsWith("senatintori:cathedral:cross"))
    .flatMap((f) => f.v.map((p) => p[1])));
  assert.ok(Math.abs(crossTop - 54) < 1e-6, `ristin huippu ${crossTop}`);
  // Kupoli on verdigris-kuparia, portaat graniittia.
  const domeColor = faces.find((f) => f.sourceId === "senatintori:cathedral:dome").c
    .map((v) => Math.round(v * 255));
  assert.deepEqual(domeColor, [94, 138, 114], "kupolin väri #5e8a72");
  const stepColor = faces.find((f) => f.sourceId === "senatintori:cathedral:step:0").c
    .map((v) => Math.round(v * 255));
  assert.deepEqual(stepColor, [179, 173, 161], "portaiden väri #b3ada1");
  // Kristallien paikat ennallaan (violetti kupolin päällä).
  assert.deepEqual(world.crystals().map((c) => c.position),
    [[3, 10.5, 5], [15, 6.2, 11], [-16, 47.9, -72]]);
  // LOD: kirkon yksityiskohtalajit ovat yhä detailKinds-lajeja,
  // ja ikkunalasit piiloutuvat yhä reduced-tilassa.
  const detailKinds = world.loading().detailKinds;
  for (const k of ["apostle", "clock", "cross", "window"]) assert.ok(detailKinds.includes(k), k);
  const batched = batchLibraryFaces(world, { detailKinds });
  assert.ok(batched.buckets.some((b) => b.detailOnly && b.kinds.includes("window")),
    "ikkunalasien detailOnly-erä on");
  // Aloituskehystys yhä 5/5.
  const framing = frameKarttapohjaStart(world);
  assert.equal(framing.visible, framing.total, "kehystys 5/5");
  assert.equal(framing.candidateId, "overview-south");
});

test("kirkko (korjauskierros 4): kupoli istuu rummulla, renkaat pinnalla, 12 apostolia, pyöreät pylväät", () => {
  const world = createSenatintori();
  const faces = world.faces();
  const yRange = (id) => {
    const ys = faces.filter((f) => f.sourceId === "senatintori:cathedral:" + id)
      .flatMap((f) => f.v.map((p) => p[1]));
    assert.ok(ys.length > 0, id);
    return [Math.min(...ys), Math.max(...ys)];
  };
  // 1) Pääkupoli istuu rummulla: kupolin alareuna = rummun
  // yläreuna (ennen välissä oli 2,80 m taivasta).
  const [, drumMax] = yRange("drum");
  const [domeMin, domeMax] = yRange("dome");
  assert.ok(Math.abs(domeMin - drumMax) < 0.05,
    `kupolin alareuna ${domeMin} vs rummun yläreuna ${drumMax}`);
  assert.ok(Math.abs(domeMax - 47.04) < 1e-6, "kupolin huippu 47,04 m");
  // 2) Renkaat seuraavat PIIRRETYN kupolin pintaa (korjauskierros 6):
  // kansiton helmi — EI ylä-/alakansilevyä (kierroksen 5
  // frustumin täydet kannet lukivat selaimessa levyinä),
  // säde seuraa fasetin pintaa (jänne, ei ideaalipallo)
  // + kupera helmi (0 reunoilla, +0,05 m keskellä).
  // Reunat ovat pinnalla (±0,02 m), keskikohta on
  // 0,03–0,08 m pinnasta ulkona. Fasetti lasketaan kupolin
  // 7 tason jänteistä, kuten preset tekee.
  const domeBase = 47.04 - 6.95, domeR = 6.95, domeLevels = 7;
  const facetR = (y) => {
    const h = y - domeBase;
    if (h <= 0) return domeR;
    for (let j = 0; j < domeLevels; j++) {
      const h0 = domeR * Math.sin((Math.PI / 2) * j / domeLevels);
      const h1 = domeR * Math.sin((Math.PI / 2) * (j + 1) / domeLevels);
      if (h <= h1) {
        const r0 = domeR * Math.cos((Math.PI / 2) * j / domeLevels);
        const r1 = domeR * Math.cos((Math.PI / 2) * (j + 1) / domeLevels);
        return r0 + (r1 - r0) * (h - h0) / (h1 - h0);
      }
    }
    return 0;
  };
  for (let i = 0; i < 3; i++) {
    // Raakageometria: pelkkiä neliöitä, ei kansia (kansi
    // olisi 25-kärkinen monikulmio tai kolmioviuhka).
    const ringFaces = world.faces().filter((f) => f.sourceId === `senatintori:cathedral:dome-ring:${i}`);
    assert.equal(ringFaces.length, 6 * 24 * 2,
      `rengas ${i}: 144 neliötä = 288 kolmiota`);
    const pts = ringFaces.flatMap((f) => f.v);
    const yMin = Math.min(...pts.map((p) => p[1]));
    const yMax = Math.max(...pts.map((p) => p[1]));
    const rAt = (y) => Math.max(...pts.filter((p) => Math.abs(p[1] - y) < 0.01)
      .map((p) => Math.hypot(p[0] + 16, p[2] + 72)));
    for (const [y, label] of [[yMin, "ala"], [yMax, "ylä"]]) {
      const proud = rAt(y) - facetR(y);
      assert.ok(Math.abs(proud) < 0.02, `rengas ${i} ${label}: reuna ${proud.toFixed(3)} m fasetista`);
    }
    const yMid = (yMin + yMax) / 2;
    const midProud = rAt(yMid) - facetR(yMid);
    assert.ok(midProud > 0.03 && midProud < 0.08,
      `rengas ${i} keskikohta: ${midProud.toFixed(3)} m fasetista ulkona`);
    assert.ok(rAt(yMin) > rAt(yMax), `rengas ${i}: alareuna leveämpi kuin yläreuna (seuraa kupolin kaltevuutta)`);
    assert.ok(Math.abs((yMax - yMin) - 0.18) < 0.02, `rengas ${i}: korkeus 0,18 m`);
  }
  // 3) Kulmatornin lyhty istuu tornin kupolin päällä, ja
  // tornin risti lähtee lyhdyn päältä (ei rakoa kummassakaan).
  const [, tDomeMax] = yRange("tower:0:dome");
  const [tLantMin, tLantMax] = yRange("tower:0:lantern");
  assert.ok(Math.abs(tLantMin - tDomeMax) < 0.05,
    `tornin lyhdyn alareuna ${tLantMin} vs kupolin huippu ${tDomeMax}`);
  const [tCrossMin] = yRange("tower:0:cross");
  assert.ok(Math.abs(tCrossMin - tLantMax) < 0.05, "tornin risti lähtee lyhdyn päältä");
  // 4) Ristin pallo uppoaa lyhdyn pikkukupoliin (ennen leijui
  // 0,18 m huipun yllä).
  const [, lDomeMax] = yRange("lantern-dome");
  const [ballMin, ballMax] = yRange("cross-ball");
  assert.ok(ballMin < lDomeMax && ballMax > lDomeMax,
    `ristin pallo ${ballMin}..${ballMax} vs lyhdyn kupolin huippu ${lDomeMax}`);
  // 5) Läntisen kupolirakennuksen kultapallo uppoaa kupoliin.
  const wDomeMax = Math.max(...faces.filter((f) => f.sourceId === "senatintori:city:west:middle:dome")
    .flatMap((f) => f.v.map((p) => p[1])));
  const wBallYs = faces.filter((f) => f.sourceId === "senatintori:city:west:middle:dome-ball")
    .flatMap((f) => f.v.map((p) => p[1]));
  assert.ok(Math.min(...wBallYs) < wDomeMax && Math.max(...wBallYs) > wDomeMax,
    "lännen kultapallo uppoaa kupoliin");
  // 6) Apostoleja on 12 — varmistetaan testissä, ei kuvakulmasta.
  const objs = world.objects();
  const apostles = objs.filter((o) => /^senatintori:cathedral:apostle:\d+$/.test(o.sourceId));
  assert.equal(apostles.length, 12, "apostolien lukumäärä");
  // 7) Pylväät ovat pyöreitä: varren poikkileikkauksessa on
  // monta eri kulmaa keskipisteen ympärillä — neliömäisessä
  // pilasterissa olisi vain 4. Pääpylväät 24 lohkoa, rummun
  // pylväät 24 lohkoa (korjauskierros 6, kohta 4: 16 -> 24,
  // kun 16-lohkoinen lieriö luki kulmikkaana).
  const distinctAngles = (id) => {
    const o = objs.find((x) => x.sourceId === "senatintori:cathedral:" + id);
    // Keskipiste rajojen keskeltä (objekteilla ei ole position-kenttää).
    const cx = (o.bounds.min[0] + o.bounds.max[0]) / 2;
    const cz = (o.bounds.min[2] + o.bounds.max[2]) / 2;
    const angles = new Set();
    for (const f of faces.filter((x) => x.sourceId === "senatintori:cathedral:" + id)) {
      for (const p of f.v) {
        const dx = p[0] - cx, dz = p[2] - cz;
        if (Math.hypot(dx, dz) < 0.1) continue; // kannen keskipiste
        angles.add(Math.atan2(dz, dx).toFixed(6));
      }
    }
    return angles.size;
  };
  assert.ok(distinctAngles("column:0") >= 16, `pääpylvään kulmat ${distinctAngles("column:0")}`);
  assert.ok(distinctAngles("drum-column:1") >= 20, `rummun pylvään kulmat ${distinctAngles("drum-column:1")}`);
  // 8) Kapiteelit ja jalustat levenevät (korjauskierros 6,
  // kohta 4): kapiteelin yläsäde > alasäde (kartio auki
  // ylöspäin), jalustan alasäde > yläsäde — suora lieriö
  // luki selaimessa litteänä levynä.
  const radiusRange = (id) => {
    const o = objs.find((x) => x.sourceId === "senatintori:cathedral:" + id);
    const cx = (o.bounds.min[0] + o.bounds.max[0]) / 2;
    const cz = (o.bounds.min[2] + o.bounds.max[2]) / 2;
    const rs = faces.filter((x) => x.sourceId === "senatintori:cathedral:" + id)
      .flatMap((f) => f.v.map((p) => [p[1], Math.hypot(p[0] - cx, p[2] - cz)]));
    const rAt = (y) => Math.max(...rs.filter(([yy]) => Math.abs(yy - y) < 0.01).map(([, r]) => r));
    return [rAt(Math.min(...rs.map(([y]) => y))), rAt(Math.max(...rs.map(([y]) => y)))];
  };
  const [capBottom, capTop] = radiusRange("column:0:capital");
  assert.ok(capTop > capBottom + 0.1, `kapiteeli levenee ylöspäin: ${capBottom.toFixed(2)} -> ${capTop.toFixed(2)}`);
  const [baseBottom, baseTop] = radiusRange("column:0:base");
  assert.ok(baseBottom > baseTop + 0.1, `jalusta levenee alaspäin: ${baseTop.toFixed(2)} -> ${baseBottom.toFixed(2)}`);
  // 9) Rummun pylväitä on 8, ei 12 (korjauskierros 6,
  // sivuhuomio + korjauskierros 7, kohta 6): ilmansuuntien
  // pylväät (i = 0 itä, 3 etelä, 6 länsi, 9 pohjoinen,
  // suoraan kellotaulujen edessä) on poistettu — ne
  // leikkasivat kellotaulun reunaa pilasterina. Kellotaulun
  // edessä ei saa olla geometriaa: yksikään osa ei leikkaa
  // minkään taulun kehystä.
  const drumColumns = objs.filter((o) => /^senatintori:cathedral:drum-column:\d+$/.test(o.sourceId));
  assert.equal(drumColumns.length, 8, "rummun pylväitä 8");
  for (const i of [0, 3, 6, 9]) {
    assert.equal(objs.find((o) => o.sourceId === `senatintori:cathedral:drum-column:${i}`), undefined,
      `ilmansuunnan rumpupylväs ${i} poistettu`);
  }
  const clockFrames = objs.filter((o) => o.sourceId.startsWith("senatintori:cathedral:clock-rim"));
  assert.equal(clockFrames.length, 4, "neljä kellon kehystä");
  for (const clockFrame of clockFrames) {
    const [fx0, fx1] = [clockFrame.bounds.min[0], clockFrame.bounds.max[0]];
    const [fy0, fy1] = [clockFrame.bounds.min[1], clockFrame.bounds.max[1]];
    const [fz0, fz1] = [clockFrame.bounds.min[2], clockFrame.bounds.max[2]];
    for (const o of objs) {
      if (o.sourceId.startsWith("senatintori:cathedral:drum-column:")) {
        const overlaps = o.bounds.min[0] < fx1 && o.bounds.max[0] > fx0
          && o.bounds.min[1] < fy1 && o.bounds.max[1] > fy0
          && o.bounds.min[2] < fz1 && o.bounds.max[2] > fz0;
        assert.ok(!overlaps, `pylväs ${o.sourceId} kellotaulun ${clockFrame.sourceId} edessä`);
      }
    }
  }
});

test("kirkko (korjauskierros 5): sivukupolit eivät leiju, apostoleilla kaavut, renkaat tummempia", () => {
  const world = createSenatintori();
  const faces = world.faces();
  const yRange = (id) => {
    const ys = faces.filter((f) => f.sourceId === "senatintori:cathedral:" + id)
      .flatMap((f) => f.v.map((p) => p[1]));
    assert.ok(ys.length > 0, id);
    return [Math.min(...ys), Math.max(...ys)];
  };
  // 1) Sivukupolit: tornin runko -> rumpu -> kate -> kupoli ->
  // lyhty -> risti, ilman rakoa missään liitoksessa (ennen
  // rungon ja rummun välissä oli 0,69 m taivasta).
  for (let i = 0; i < 4; i++) {
    const [, bodyMax] = yRange(`tower:${i}:body`);
    const [drumMin, drumMax] = yRange(`tower:${i}:drum`);
    const [cornMin, cornMax] = yRange(`tower:${i}:cornice`);
    const [domeMin, domeMax] = yRange(`tower:${i}:dome`);
    const [lantMin, lantMax] = yRange(`tower:${i}:lantern`);
    const [crossMin] = yRange(`tower:${i}:cross`);
    assert.ok(Math.abs(drumMin - bodyMax) < 0.02, `torni ${i}: rumpu lähtee rungon päältä`);
    assert.ok(Math.abs(cornMax - drumMax) < 0.02, `torni ${i}: kate päättyy rummun yläreunaan`);
    assert.ok(cornMin < drumMax, `torni ${i}: kate uppoaa rummun päähän`);
    assert.ok(Math.abs(lantMin - domeMax) < 0.02, `torni ${i}: lyhty lähtee kupolin huipulta`);
    assert.ok(Math.abs(crossMin - lantMax) < 0.02, `torni ${i}: risti lähtee lyhdyn päältä`);
    // Kate on kupolin levyinen (r 2,8), rumpu kapeampi (r 2,4).
    const cornR = Math.max(...faces.filter((f) => f.sourceId === `senatintori:cathedral:tower:${i}:cornice`)
      .flatMap((f) => f.v).map((p) => Math.hypot(p[0] - (i % 2 === 0 ? -30 : -2), p[2] - (i < 2 ? -66 : -78))));
    assert.ok(Math.abs(cornR - 2.8) < 0.05, `torni ${i}: katteen säde 2,8 m`);
  }
  // 2) Apostoleilla on kaapu + torso: kaapu leveämpi kuin torso,
  // hahmon korkeus yhä ~1,9 m, pää yhä ylhäällä.
  const objs = world.objects();
  for (let i = 0; i < 12; i++) {
    const robe = objs.find((o) => o.sourceId === `senatintori:cathedral:apostle:${i}:robe`);
    const torso = objs.find((o) => o.sourceId === `senatintori:cathedral:apostle:${i}`);
    assert.ok(robe, `apostoli ${i}: kaapu on`);
    assert.ok(torso, `apostoli ${i}: torso on`);
    const robeW = robe.bounds.max[0] - robe.bounds.min[0];
    const torsoW = torso.bounds.max[0] - torso.bounds.min[0];
    assert.ok(robeW > torsoW, `apostoli ${i}: kaapu (${robeW}) leveämpi kuin torso (${torsoW})`);
    assert.ok(Math.abs(robe.bounds.max[1] - torso.bounds.min[1]) < 0.02, `apostoli ${i}: kaapu ja torso kohtaavat`);
  }
  // 3) Renkaat ovat tummempaa kuparia kuin kupoli (eivät lue
  // taivaanvärisinä railoina).
  const ringColor = faces.find((f) => f.sourceId === "senatintori:cathedral:dome-ring:0").c
    .map((v) => Math.round(v * 255));
  assert.deepEqual(ringColor, [71, 107, 88], "renkaan väri #476b58");
});

test("adapteri: kaarevien lajien kärkinormaalit tasoitetaan (pylväät/kupolit pyöreiksi)", () => {
  // Korjauskierros 5, kohta 7: litteä kasvonormaali teki
  // 24-lohkoisesta pylväästäkin tasaisen suorakaiteen — valo ei
  // liukunut pinnan yli. Nyt säteen suuntaiset kärkinormaalit.
  const bounds = (min, max) => new Map([["senatintori:x", { bounds: { min, max } }]]);
  // Pylvään sivukasvo: kärjet eri puolilla akselia -> normaalit
  // eri suuntiin, kaikki säteen suuntaisia ja yksikköjä.
  const side = {
    kind: "column", sourceId: "senatintori:x",
    v: [[0.55, 8, 0], [0.55, 19, 0], [0, 19, 0.55]],
  };
  const flat = [1, 0, 0];
  const n = smoothVertexNormals(side, flat, bounds([-0.55, 8, -0.55], [0.55, 19, 0.55]));
  assert.ok(n, "sivukasvo tasoitetaan");
  assert.ok(Math.abs(Math.hypot(...n[0]) - 1) < 1e-9, "yksikkönormaali");
  assert.ok(n[0][0] > 0.9 && Math.abs(n[0][2]) < 0.1, "ensimmäinen kärki +x-suuntaan");
  assert.ok(n[2][2] > 0.9 && Math.abs(n[2][0]) < 0.1, "kolmas kärki +z-suuntaan");
  assert.ok(Math.hypot(n[0][0] - n[2][0], n[0][2] - n[2][2]) > 1,
    "normaalit eroavat kärjittäin (liukuva varjostus)");
  // Kansi pysyy litteänä (|n.y| = 1).
  assert.equal(smoothVertexNormals(side, [0, 1, 0], bounds([-0.55, 8, -0.55], [0.55, 19, 0.55])), null,
    "kansi ei tasoitu");
  // Kupoli: normaali pallon keskipisteestä (alareuna), ei rajojen keskeltä.
  const domeFace = {
    kind: "dome", sourceId: "senatintori:x",
    v: [[-9.05, 40.09, -72], [-9.05, 40.09, -65.05], [-16, 47.04, -72]],
  };
  const dn = smoothVertexNormals(domeFace, [0, 1, 0],
    bounds([-22.95, 40.09, -78.95], [-9.05, 47.04, -65.05]));
  assert.ok(dn, "kupoli tasoitetaan");
  assert.ok(Math.abs(dn[2][1] - 1) < 1e-9, "huipun normaali ylöspäin");
  assert.ok(Math.abs(dn[0][0] - 1) < 1e-9 && Math.abs(dn[0][1]) < 1e-9,
    "alareunan normaali sivulle (ei ylös, kuten rajojen keskipisteestä tulisi)");
  // Korjauskierros 7, kohta 3: frustumin (kapiteeli/jalusta)
  // kallistus säilyy sileässä normaalissa — puhtaasti
  // vaakasuora normaali vääristi kaltevat pinnat. Tasaisen
  // normaalin y-komponentti (ny) siirtyy sellaisenaan:
  // n = [rx·k, ny, rz·k], k = sqrt(1−ny²).
  const frustumFace = {
    kind: "column", sourceId: "senatintori:x",
    v: [[0.75, 19, 0], [0.75, 19.55, 0], [0, 19.55, 0.75]],
  };
  const slope = [0.98, 0.2, 0]; // kapiteelin kaltevan sivun normaali
  const fn = smoothVertexNormals(frustumFace, slope, bounds([-0.75, 19, -0.75], [0.75, 19.55, 0.75]));
  assert.ok(fn, "frustum tasoitetaan");
  assert.ok(Math.abs(fn[0][1] - 0.2) < 1e-9, `kallistus säilyy: ny ${fn[0][1]}`);
  assert.ok(Math.abs(Math.hypot(...fn[0]) - 1) < 1e-9, "yksikkönormaali kallistuksellakin");
  assert.ok(fn[0][0] > 0.9, "säteissuunta säilyy");
  // Suorat lajit ja puuttuva osatieto jäävät litteiksi.
  assert.equal(smoothVertexNormals({ ...side, kind: "building" }, flat, bounds([-1, 0, -1], [1, 1, 1])), null);
  assert.equal(smoothVertexNormals(side, flat, null), null);
  // Oikeasta kirjastosta: pylvään erässä on monta eri
  // normaalia (ei yhtä litteää suuntaa), kannet yhä litteitä.
  const { batched } = createKarttapohjaBatches();
  const colBucket = batched.buckets.find((b) => b.kinds.includes("column"));
  assert.ok(colBucket, "pylväserä on");
  const dirs = new Set();
  for (let i = 0; i < colBucket.normals.length; i += 3) {
    dirs.add(colBucket.normals.slice(i, i + 3).map((v) => v.toFixed(2)).join(","));
  }
  assert.ok(dirs.size >= 16, `pylvään eri normaalit ${dirs.size} (>= 16)`);
});

test("cameraArcParams: kiertoparametrit palauttavat saman paikan", () => {
  const position = [0, 120, 185], target = [0, 5, -10];
  const params = cameraArcParams(position, target);
  assert.ok(params.radius > 0 && params.beta > 0 && params.beta < Math.PI);
  // Babylon: pos = target + r*(cos(a)*sin(b), cos(b), sin(a)*sin(b)).
  const back = [
    target[0] + params.radius * Math.cos(params.alpha) * Math.sin(params.beta),
    target[1] + params.radius * Math.cos(params.beta),
    target[2] + params.radius * Math.sin(params.alpha) * Math.sin(params.beta),
  ];
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(back[i] - position[i]) < 1e-9);
  assert.throws(() => cameraArcParams([1, 2, 3], [1, 2, 3]), /differ from target/);
});

test("resetKarttapohjaCamera: Palauta nollaa inertian + interpolaation ja asettaa oletusposen", () => {
  // Korjauskierros 4, kohta 4: pelkkä alpha/beta/radius/target
  // ei riittänyt — inertia + kesken oleva interpolaatio
  // kirjoittivat posen takaisin, ja 5–6 FPS:llä vaimeneminen
  // kesti kymmeniä ruutuja. Vale-kamera, jossa on kaikki
  // Babylonin kentät, jotta resetin jokainen vaihe on
  // todennettavissa Nodessa.
  const position = [95, 110, 70], target = [-8, 20, -35];
  const expected = cameraArcParams(position, target);
  const camera = {
    alpha: 1.2, beta: 0.9, radius: 40,
    target: { x: 3, y: 4, z: 5 },
    inertialAlphaOffset: 0.5, inertialBetaOffset: -0.3, inertialRadiusOffset: 2,
    inertialPanningX: 1, inertialPanningY: -1,
    stopCalls: 0,
    stopInterpolation() { this.stopCalls++; },
    setTargetCalls: [],
    setTarget(t, allowSame, cloneAlpha, cloneRadius) {
      this.setTargetCalls.push([t, allowSame, cloneAlpha, cloneRadius]);
    },
  };
  const result = resetKarttapohjaCamera(camera, position, target);
  assert.equal(camera.stopCalls, 1, "interpolaatio pysäytetään");
  assert.equal(camera.inertialAlphaOffset, 0, "inertia-alpha nollattu");
  assert.equal(camera.inertialBetaOffset, 0, "inertia-beta nollattu");
  assert.equal(camera.inertialRadiusOffset, 0, "inertia-radius nollattu");
  assert.equal(camera.inertialPanningX, 0, "inertia-pan-x nollattu");
  assert.equal(camera.inertialPanningY, 0, "inertia-pan-y nollattu");
  assert.equal(camera.alpha, expected.alpha, "alpha = oletuspose");
  assert.equal(camera.beta, expected.beta, "beta = oletuspose");
  assert.equal(camera.radius, expected.radius, "radius = oletuspose");
  assert.deepEqual([camera.target.x, camera.target.y, camera.target.z], target,
    "kohde muokataan paikallaan (sama olio)");
  assert.equal(camera.setTargetCalls.length, 1, "setTarget kutsutaan kerran");
  assert.equal(camera.setTargetCalls[0][0], camera.target, "setTarget samalla kohde-oliolla");
  assert.deepEqual(camera.setTargetCalls[0].slice(1), [false, true, true],
    "cloneAlphaBetaRadius=true, jotta setTarget ei laske kulmia vanhasta paikasta");
  assert.deepEqual(result, { alpha: expected.alpha, beta: expected.beta, radius: expected.radius, target });
  assert.throws(() => resetKarttapohjaCamera(null, position, target), /camera required/);
  // Ilman valmista target-oliota luodaan uusi.
  const bare = { alpha: 0, beta: 0, radius: 0 };
  resetKarttapohjaCamera(bare, position, target);
  assert.deepEqual([bare.target.x, bare.target.y, bare.target.z], target);
  assert.equal(bare.inertialAlphaOffset, 0);
});

// --- Ruudukko ---------------------------------------------------------------
test("ruudukko: 9x9x9 = 729 solua, kuutio 330x290x300 m", () => {
  assert.equal(GRID_N, 9);
  assert.equal(GRID_CELL_COUNT, 729);
  assert.deepEqual(GRID_BOUNDS.min, [-165, -30, -151]);
  assert.deepEqual(GRID_BOUNDS.max, [165, 270, 139]);
  // Solujen rajat peittävät kuution ilman aukkoja.
  const first = cellBounds(0, 0, 0), last = cellBounds(8, 8, 8);
  assert.deepEqual(first.min, [-165, -30, -151]);
  assert.deepEqual(last.max, [165, 270, 139]);
  assert.equal(cellIndex(0, 0, 0), 0);
  assert.equal(cellIndex(8, 8, 8), 728);
});

test("ruudukko: cellOf rajaa reunat, maanpäällinen kaupunki alimmissa kerroksissa", () => {
  assert.deepEqual(cellOf([0, 0, 0]), [4, 0, 4]); // tori, maan taso, alin y-kerros
  assert.deepEqual(cellOf([-165, -30, -151]), [0, 0, 0]);
  assert.deepEqual(cellOf([165, 270, 139]), [8, 8, 8]);
  assert.deepEqual(cellOf([999, 999, 999]), [8, 8, 8]); // rajaus kuutioon
  assert.deepEqual(cellOf([-999, -999, -999]), [0, 0, 0]);
  // Kirkon risti (y=54) on y-kerroksessa 2 (9 kerrosta, 33.3 m/krs).
  assert.equal(cellOf([-16, 54, -72])[1], 2);
  // Maanalainen varaus: y=-30 on kerros 0, ilma y=270 on kerros 8.
  assert.equal(cellOf([0, -30, 0])[1], 0);
  assert.equal(cellOf([0, 270, 0])[1], 8);
  // cellsForBounds: torin laatikko kattaa useita soluja, ei koko kuutiota.
  const cells = cellsForBounds({ min: [-38, 0, -30], max: [38, 0.06, 32] });
  assert.ok(cells.length > 1 && cells.length < 729);
  assert.ok(cells.every((i) => i >= 0 && i < 729));
});

test("ruudukko: kaikki 2102 osaa saavat omistajasolun, nimetyt lohkot kuvautuvat soluihin", () => {
  const world = createSenatintori();
  const assigned = assignLibraryPartsToCells(world);
  assert.equal(assigned.totalParts, 2102);
  let counted = 0;
  for (const ids of assigned.cells.values()) counted += ids.length;
  assert.equal(counted, 2102, "jokainen osa täsmälleen yhdessä solussa, kokonaisena");
  assert.ok(assigned.occupiedCells > 0 && assigned.occupiedCells <= 729);
  assert.equal(assigned.occupiedCells + assigned.emptyCells, 729);
  const chunks = namedChunkCells(world);
  assert.equal(chunks.length, 7, "6 nimettyä lohkoa + always");
  for (const chunk of chunks) {
    assert.ok(chunk.cells.length > 0, `${chunk.id}: ei soluja`);
    assert.ok(chunk.cells.every((i) => i >= 0 && i < 729));
  }
  // 'always' kattaa koko rakennetun alueen soluina.
  const always = chunks.find((c) => c.id === "always");
  assert.ok(always.cells.length > 100);
});

test("distanceToBounds: 0 laatikon sisällä, kasvaa ulkona", () => {
  const bounds = { min: [0, 0, 0], max: [10, 10, 10] };
  assert.equal(distanceToBounds([5, 5, 5], bounds), 0);
  assert.equal(distanceToBounds([13, 5, 5], bounds), 3);
  assert.ok(Math.abs(distanceToBounds([13, 14, 5], bounds) - 5) < 1e-9);
});

// --- Kehystys ---------------------------------------------------------------
test("raySegmentHitsBox: osuma, ohi, yhdensuuntainen", () => {
  const box = { min: [4, -1, -1], max: [6, 1, 1] };
  assert.ok(raySegmentHitsBox([0, 0, 0], [10, 0, 0], box.min, box.max) !== null);
  assert.equal(raySegmentHitsBox([0, 0, 0], [10, 0, 0], [4, 5, -1], [6, 6, 1]), null);
  assert.equal(raySegmentHitsBox([0, 5, 0], [10, 5, 0], box.min, box.max), null);
  // Kamera laatikon sisällä: säde lähtee sisältä (t=0).
  assert.equal(raySegmentHitsBox([5, 0, 0], [10, 0, 0], box.min, box.max), 0);
});

test("landmarkVisible: välissä oleva laatikko estää, oma laatikko ei", () => {
  const wall = [{ min: [4, 0, -5], max: [6, 10, 5] }];
  assert.equal(landmarkVisible([0, 5, 0], [10, 5, 0], wall), false);
  assert.equal(landmarkVisible([0, 5, 0], [3, 5, 0], wall), true);
  // Maamerkki laatikon sisällä (esim. kupolin sisäpiste): ei estettä.
  assert.equal(landmarkVisible([0, 5, 0], [5, 5, 0], wall), true);
});

test("frameKarttapohjaStart: aloituskamera näkee kaikki maamerkit avoimella torilla", () => {
  const framing = frameKarttapohjaStart();
  assert.equal(framing.total, KARTTAPOHJA_LANDMARKS.length);
  assert.equal(framing.visible, framing.total,
    `aloituskamera ${framing.candidateId} näkee ${framing.visible}/${framing.total}: ` +
    framing.perLandmark.filter((m) => !m.visible).map((m) => m.id).join(","));
  assert.ok(KARTTAPOHJA_CAMERA_CANDIDATES.some((c) => c.id === framing.candidateId));
  assert.ok(Array.isArray(framing.camera.position) && framing.camera.position.length === 3);
  assert.ok(framing.candidates.length === KARTTAPOHJA_CAMERA_CANDIDATES.length);
});

test("kehystys: Torin keskeltä -kamera on avoimella torilla, ei rakennuksen sisällä", () => {
  // Korjauskierros 2026-12-15, kohta 1: aiempi (0, 10, 62) oli
  // rakennuksen city:south:middle:body sisällä (x -14..14, y 0..13.5,
  // z 55.4..69.4) — näkymä oli pelkkää tasaista väriä.
  const world = createSenatintori();
  const square = KARTTAPOHJA_CAMERA_CANDIDATES.find((c) => c.id === "square-center");
  assert.ok(square, "square-center-ehdokas on");
  // Space-mallin pose Astral-koordinaatteina (Astral z = -Space z).
  assert.deepEqual(square.position, [13, 2.2, -12]);
  assert.deepEqual(square.target, [-14, 7, 6]);
  const [x, y, z] = square.position;
  assert.equal(world.obstacleAt(x, z), null, "kamera ei ole esteen kohdalla");
  const inside = world.obstacles().find((o) =>
    x >= o.min[0] && x <= o.max[0] && y >= o.min[1] && y <= o.max[1] &&
    z >= o.min[2] && z <= o.max[2]);
  assert.equal(inside, undefined, `kamera rakennuksen sisällä: ${inside?.id}`);
  const ground = world.heightAt(x, z);
  assert.ok(Number.isFinite(ground), "torin maan korkeus löytyy kameran alta");
  assert.ok(y > ground, `kamera ${y} m on maan (${ground} m) yläpuolella`);
  // Myös oletusnäkymä (Space photo -pose) on esteiden ulkopuolella
  // ja kirkko on sen maamerkeissä näkyvissä.
  const framing = frameKarttapohjaStart(world);
  assert.equal(framing.candidateId, "overview-south");
  assert.equal(framing.perLandmark.find((m) => m.id === "cathedral").visible, true);
});

test("maa: torin laatta ja maapohja ovat vaaleita, eivät keskiharmaita", () => {
  // Korjauskierros 2026-12-15, kohta 2: kirjaston maa oli #828486
  // (luminanssi ~0,51) ja näkyi keskiharmaana Babylonissa ja 2D:ssä,
  // vaikka emissio ja valo olivat koodissa oikein; portaat #e8e4da
  // olivat vaaleat samassa valossa. Generaattori vaalentaa maan.
  const world = createSenatintori();
  const byId = new Map(world.objects().map((o) => [o.sourceId, o]));
  const luminance = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const id of ["terrain", "ground", "square:slab", "square:apron"]) {
    const part = byId.get(`senatintori:${id}`);
    assert.ok(part, `${id} on kirjastossa`);
    assert.ok(luminance(part.color) > 0.7,
      `${id} väri ${part.color} luminanssi ${luminance(part.color).toFixed(2)}, odotettiin > 0,7 (vaalea kiveys)`);
  }
  // Laatan kasvojen väri 2D-karttaan ja adapteriin on sama vaalea.
  const slabFaces = world.faces().filter((f) => f.sourceId === "senatintori:square:slab");
  assert.ok(slabFaces.length > 0);
  assert.ok(slabFaces.every((f) => luminance("#" + f.c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")) > 0.7));
});

test("seinät: rakennusten pystykasvot ovat kirjastossa ja osoittavat ulospäin", () => {
  // Korjauskierros 2026-12-15, kohta 5: seinät EIVÄT puutu
  // kirjastosta — syy oli esityksen LOD (ks. Chunks-testit).
  // Jokaisen rakennusosan jokaisen pystykasvon normaali osoittaa
  // poispäin osan keskustasta (ulkopinta, ei sisäpinta).
  const world = createSenatintori();
  const faces = world.faces();
  const byId = new Map(world.objects().map((o) => [o.sourceId, o]));
  const normalOf = (v) => {
    const [a, b, c] = v;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    return [nx / len, ny / len, nz / len];
  };
  let vertical = 0, outward = 0, inconclusive = 0;
  const inward = [];
  for (const f of faces) {
    if (f.kind !== "building") continue;
    const n = normalOf(f.v);
    if (Math.abs(n[1]) >= 0.5) continue;
    vertical++;
    const o = byId.get(f.sourceId);
    const cx = (o.bounds.min[0] + o.bounds.max[0]) / 2;
    const cz = (o.bounds.min[2] + o.bounds.max[2]) / 2;
    const fx = (f.v[0][0] + f.v[1][0] + f.v[2][0]) / 3;
    const fz = (f.v[0][2] + f.v[1][2] + f.v[2][2]) / 3;
    const dx = fx - cx, dz = fz - cz;
    const dl = Math.hypot(dx, dz);
    if (dl < 0.01) { inconclusive++; continue; } // keskipisteen kautta kulkeva kasvo, ei suuntaa
    const dot = (n[0] * dx + n[2] * dz) / dl;
    if (dot > 0.1) outward++;
    else if (dot < -0.1) inward.push(`${f.sourceId} dot=${dot.toFixed(2)}`);
    else inconclusive++; // ohuiden muurien päätykasvot: keskipiste-
    // heuristiikka ei anna suuntaa (esim. terassimuurit)
  }
  assert.ok(vertical > 500, `rakennuksilla on pystykasvoja: ${vertical}`);
  assert.equal(inward.length, 0, `sisäänpäin osoittavia seinäkasvoja: ${inward.slice(0, 5).join("; ")}`);
  assert.ok(outward > 500, `ulkopintoja: ${outward}/${vertical} (epäselviä ${inconclusive})`);
  assert.equal(outward + inconclusive, vertical, "jokainen pystykasvo on ulko- tai epäselvä");
});

test("kehystys: oletusnäkymässä kirkko + kupoli mahtuvat kuvakulmaan", () => {
  // Korjauskierros 2026-12-15 (2), kohta 6: aiempi pose
  // (80, 94, 52) -> (-2, 14, -20) näki kirkon säteellä, mutta
  // kupolin huippu oli 21,9° katselun yläpuolella (pysty-
  // puolikas 22,9°) — kupoli leikkautui, näkyi vain portaat.
  const overview = KARTTAPOHJA_CAMERA_CANDIDATES.find((c) => c.id === "overview-south");
  assert.deepEqual(overview.position, [95, 110, 70]);
  assert.deepEqual(overview.target, [-8, 20, -35]);
  const fit = frustumFitForCandidate(overview, KARTTAPOHJA_FRAMING_POINTS);
  assert.equal(fit.fits, true, "kaikki kehystyspisteet kuvassa");
  const dome = fit.perPoint.find((p) => p.id === "domeTop");
  assert.ok(Math.abs(dome.pitch) <= 18,
    `kupolin huippu ${dome.pitch.toFixed(1)}° yläpuolella, marginaali pystyreunaan (22,9°) puuttuu`);
  assert.ok(fit.maxPitch <= 18, `pahin pysty ${fit.maxPitch.toFixed(1)}°`);
  // Regressio: vanha pose EI läpäise samaa tarkistusta.
  const oldFit = frustumFitForPoint(
    { position: [80, 94, 52], target: [-2, 14, -20] },
    [-16, 54, -72],
  );
  assert.ok(Math.abs(oldFit.pitch) > 18,
    `vanha pose kupoli ${oldFit.pitch.toFixed(1)}° — tarkistuksen on jäätävä siitä kiinni`);
  assert.ok(!oldFit.fitsVertical || Math.abs(oldFit.pitch) > 18);
  // Valittu aloituskehystys on yhä overview-south ja näkee
  // kaikki maamerkit säteellä.
  const framing = frameKarttapohjaStart();
  assert.equal(framing.candidateId, "overview-south");
  assert.equal(framing.visible, framing.total);
  assert.deepEqual(framing.camera.position, [95, 110, 70]);
  assert.deepEqual(framing.camera.target, [-8, 20, -35]);
});

test("nosturi (korjauskierros 7, lisäys): ristikkomasto + ristikot, vastapaino päässä, kyltti + Mikan teksti, työvalot", () => {
  // Mika 2026-12-16 10:40 EET: kaksi täsmennyskuvaa torin nurkan
  // nostokuresta. Kuvissa masto ja puomi ovat RISTIKKOA (avoin
  // nelikulmainen torni + kolmioristikot), eivät umpipalkkia.
  // 10:41 EET rajoite: kuvien merkkejä EI saa mainostaa — ei
  // yritystekstejä/logoja missään. Lisäys 2 (Mika 2026-12-16
  // 11:14 EET): kylttiin tulee Mikan OMA tuotantoteksti
  // "R&X Enterprises presents Mika Härkönen productions Seikka"
  // — se on sallittu, toisin kuin kuvien HOAS/99-merkit.
  const world = createSenatintori();
  const objs = world.objects();
  const faces = world.faces();
  const byId = Object.fromEntries(objs.map((o) => [o.sourceId, o]));
  const crane = objs.filter((o) => o.sourceId.startsWith("senatintori:square:crane:"));
  // Umpimasto ja umpipuomit ovat poissa; tilalla ristikot.
  assert.equal(byId["senatintori:square:crane:mast"], undefined, "umpimasto pois");
  assert.equal(byId["senatintori:square:crane:jib"], undefined, "umpipuomi pois");
  assert.equal(byId["senatintori:square:crane:counter-jib"], undefined, "umpivastapuomi pois");
  const mast = byId["senatintori:square:crane:mast-lattice"];
  assert.ok(mast, "ristikkomasto on");
  // Masto: 45 m korkea (Mika 2026-12-19: 15 m korkeampi),
  // 2,2 m neliö, avoin ristikko — monta ohutta palkkia, ei
  // yhtä umpisylinteriä. Kolmiomäärä kertoo rakenteen
  // tiheyden: 120 palkkia × 12 kolmiota = 1440.
  const mastFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:mast-lattice");
  assert.equal(mastFaces.length, 1440, "masto: 120 palkkia × 12 kolmiota");
  assert.ok(Math.abs(mast.bounds.max[1] - 45) < 0.15, `maston huippu ~45 m, oli ${mast.bounds.max[1]}`);
  assert.ok(Math.abs(mast.bounds.min[1] - 0.8) < 0.15, `masto alkaa jalustalta, oli ${mast.bounds.min[1]}`);
  assert.ok(Math.abs((mast.bounds.max[0] - mast.bounds.min[0]) - 2.45) < 0.05, "maston leveys ~2,45 m (pylväät + palkin paksuus)");
  // Avoin: maston sisällä ei ole umpigeometriaa — yhdenkään
  // kasvon keskipiste ei ole tornin keskiviivalla (x=152, z=69,5).
  assert.ok(mastFaces.every((f) => {
    const c = f.v.reduce((s, p) => [s[0] + p[0] / 3, s[1] + p[1] / 3, s[2] + p[2] / 3], [0, 0, 0]);
    return Math.hypot(c[0] - 152, c[2] - 69.5) > 0.5;
  }), "masto on avoin ristikko, ei umpiputki");
  // Puomi on kolmioristikko (syvä juuressa, kapeneva kärkeen):
  // 16 palkkia = 192 kolmiota; vastapuomi 6 palkkia = 72.
  assert.equal(faces.filter((f) => f.sourceId === "senatintori:square:crane:jib-truss").length, 192,
    "puomi: 16 palkkia × 12 kolmiota");
  assert.equal(faces.filter((f) => f.sourceId === "senatintori:square:crane:counter-jib-truss").length, 72,
    "vastapuomi: 6 palkkia × 12 kolmiota");
  const jib = byId["senatintori:square:crane:jib-truss"];
  const jibDepth = (x) => {
    const js = faces.filter((f) => f.sourceId === "senatintori:square:crane:jib-truss")
      .flatMap((f) => f.v).filter((p) => Math.abs(p[0] - x) < 0.6);
    return Math.max(...js.map((p) => p[1])) - Math.min(...js.map((p) => p[1]));
  };
  assert.ok(jibDepth(150) > jibDepth(166), `puomi kapenee: juuri ${jibDepth(150).toFixed(2)} m, kärki ${jibDepth(166).toFixed(2)} m`);
  // Vastapaino on vastapuomin päässä (x ~142,5), ei puomin juuressa.
  const cw = byId["senatintori:square:crane:counterweight"];
  const cwX = (cw.bounds.min[0] + cw.bounds.max[0]) / 2;
  assert.ok(Math.abs(cwX - 142.5) < 0.01, `vastapaino vastapuomin päässä x=${cwX}`);
  // Kyltti: valkoinen laatta 4,0×1,6 m tornin eteläpinnalla
  // (z 70,76..70,84), laji "sign" (kuten katukylttien laatat).
  const plate = byId["senatintori:square:crane:sign:plate"];
  assert.ok(plate, "kyltti on");
  assert.equal(plate.kind, "sign");
  assert.ok(Math.abs((plate.bounds.min[2] + plate.bounds.max[2]) / 2 - 70.8) < 0.01, "kyltti tornin eteläpinnalla");
  assert.ok(Math.abs((plate.bounds.max[0] - plate.bounds.min[0]) - 4.0) < 0.01, "kyltti 4,0 m leveä");
  assert.ok(Math.abs((plate.bounds.max[1] - plate.bounds.min[1]) - 1.6) < 0.01, "kyltti 1,6 m korkea");
  // Teksti: Mikan oma tuotantoteksti viivakirjaimina laatan
  // etupinnalla, oma laji "crane-sign", väri #33302a kuten
  // BAR-kyltin kirjaimet. 188 vetoa × 12 kolmiota = 2256.
  const letters = byId["senatintori:square:crane:sign:letters"];
  assert.ok(letters, "kyltin teksti on");
  assert.equal(letters.kind, "crane-sign");
  assert.equal(letters.color, "#33302a");
  const letterFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:sign:letters");
  assert.equal(letterFaces.length, 2256, "188 vetoa × 12 kolmiota");
  // Kirjaimet ovat laatan etupinnan (z 70,84) edessä, eivät
  // laatan sisällä eivätkä tornin takana.
  assert.ok(letterFaces.every((f) => f.v.every((p) => p[2] > 70.84 && p[2] < 70.9)),
    "kirjaimet laatan etupinnalla");
  // Sisältö + lukusuunta datasta (kuten BAR-testi): rivit
  // y-kaistoilla (perusviivat 21,48 / 21,00 / 20,52; kaistojen
  // rajat 21,36 ja 20,88 ovat glyyfien välissä), glyyfit
  // lähimmän glyyfikeskuksen mukaan (etenemä 3,25u, keskus
  // 1u glyyfin alusta; laatan keskipisteestä johdettu alku-x).
  // Vetomäärä per glyyfi tunnistaa kirjaimen; järjestys
  // vasemmalta oikealle (+x, katsojan oikea etelästä
  // katsottuna) on tekstin lukusuunta — peilattuna
  // järjestys kääntyisi, eikä jono täsmäisi.
  const centroid = (pts) => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]);
  const U = 0.047, ADV = 3.25 * U;
  const lines = [
    { yMin: 21.36, yMax: Infinity, n: 24, strokes: [5, 6, 2, 4, 3, 3, 4, 3, 4, 3, 2, 5, 4, 5, 4, 3, 4, 5, 4, 3, 3, 5] },
    { yMin: 20.88, yMax: 21.36, n: 25, strokes: [4, 2, 3, 4, 3, 6, 3, 3, 6, 3, 4, 3, 4, 3, 4, 5, 3, 3, 3, 2, 4, 3, 5] },
    { yMin: -Infinity, yMax: 20.88, n: 6, strokes: [5, 4, 2, 3, 3, 4] },
  ];
  for (const [li, line] of lines.entries()) {
    const pts = letterFaces.map((f) => centroid(f.v))
      .filter((c) => c[1] > line.yMin && c[1] <= line.yMax);
    assert.equal(pts.length, line.strokes.reduce((a, b) => a + b, 0) * 12, `rivi ${li + 1}: vetojen määrä`);
    const minCx = Math.min(...pts.map((c) => c[0]));
    const maxCx = Math.max(...pts.map((c) => c[0]));
    const estStartX = (minCx + maxCx - ((line.n - 1) * ADV + 2 * U)) / 2;
    const slots = new Map();
    for (const c of pts) {
      const rel = (c[0] - estStartX - U) / ADV;
      const k = Math.round(rel);
      assert.ok(Math.abs(rel - k) < 0.46, `rivi ${li + 1}: kasvo glyyfikeskusten välissä (rel ${rel.toFixed(3)})`);
      slots.set(k, (slots.get(k) || 0) + 1);
    }
    const seq = [...slots.entries()].sort((a, b) => a[0] - b[0]).map(([, n]) => n / 12);
    assert.deepEqual(seq, line.strokes, `rivi ${li + 1}: kirjaimet oikein päin ja oikeassa järjestyksessä`);
  }
  // Työvalot: 7 light-sphere-palloa (torni × 2 + puomi × 5),
  // lampun värillä — demon litKinds sytyttää ne yöllä.
  // Valorivi (Mika 2026-12-19, yökuvat): valot 3–6 puomin
  // alaparran alla 3,5 m välein, 0,5 m parren alapuolella —
  // parren linja (148,5, 37,35) → (167,49, 43,65).
  const lights = objs.filter((o) => o.sourceId.startsWith("senatintori:square:crane:work-light:"));
  assert.equal(lights.length, 7, "7 työvaloa");
  assert.ok(lights.every((o) => o.kind === "light-sphere"), "työvalot ovat light-sphere-lajia");
  const lightFaces = faces.filter((f) => f.sourceId.startsWith("senatintori:square:crane:work-light:"));
  assert.equal(lightFaces.length, 700, "7 palloa × 100 kolmiota");
  const lightById = Object.fromEntries(lights.map((o) => [o.sourceId, o]));
  const chordY = (lx) => 37.35 + (43.65 - 37.35) * (lx - 148.5) / (167.49 - 148.5);
  for (const [id, lx] of [["3", 152], ["4", 155.5], ["5", 159], ["6", 162.5]]) {
    const l = lightById[`senatintori:square:crane:work-light:${id}`];
    assert.ok(l, `valorivin valo ${id} on`);
    assert.ok(Math.abs((l.bounds.min[0] + l.bounds.max[0]) / 2 - lx) < 0.05, `valo ${id} x ${lx}`);
    assert.ok(Math.abs((l.bounds.min[1] + l.bounds.max[1]) / 2 - (chordY(lx) - 0.5)) < 0.05, `valo ${id} 0,5 m parren alla`);
  }
  // Viides puomin valo (indeksi 2) vaunun luona (x 166): myös
  // parren alla (42,7, eli parren alla 0,45 m) — yhdessä valojen
  // 3–6 kanssa se muodostaa 5 valon rivin puomin alla.
  const l2 = lightById["senatintori:square:crane:work-light:2"];
  assert.ok(l2, "valorivin valo 2 on");
  assert.ok(Math.abs((l2.bounds.min[0] + l2.bounds.max[0]) / 2 - 166) < 0.05, "valo 2 x 166");
  assert.ok(Math.abs((l2.bounds.min[1] + l2.bounds.max[1]) / 2 - (chordY(166) - 0.5)) < 0.1, "valo 2 parren alla");
  assert.ok(Math.abs((l2.bounds.min[2] + l2.bounds.max[2]) / 2 - 69.5) < 0.05, "valo 2 z 69,5");
  // Vaunu + vaijerit + koukku (Mika 2026-12-19: "ootko nähnyt
  // niiden koukkuja" — kuvissa koukku roikkuu puomin alla
  // kulkevasta vaunusta kolmella vaijerilla, ja koukku on
  // koukun muotoinen, ei laatikko): vaunu puomin alaparran
  // alla (parren y 43,32 kohdassa x+14,5), 3 vaijeria alas
  // koukkuplokkiin + kaareva koukku sen alle, kuorma kärjen alla.
  const trolley = byId["senatintori:square:crane:trolley"];
  assert.ok(trolley, "vaunu on");
  assert.ok(Math.abs((trolley.bounds.min[1] + trolley.bounds.max[1]) / 2 - 42.9) < 0.05, "vaunu puomin alaparran alla");
  assert.ok(byId["senatintori:square:crane:cable"], "vaijeri 1 on");
  assert.ok(byId["senatintori:square:crane:cable-2"], "vaijeri 2 on");
  assert.ok(byId["senatintori:square:crane:cable-3"], "vaijeri 3 on");
  const cableFaces = faces.filter((f) => f.sourceId.startsWith("senatintori:square:crane:cable"));
  assert.equal(cableFaces.length, 54, "3 vaijeria × 18 kolmiota");
  const hook = byId["senatintori:square:crane:hook"];
  assert.ok(hook, "koukku on");
  const hookFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:hook");
  assert.equal(hookFaces.length, 72, "koukku: plokki + varsi + 4 kaaripalkkia = 6 × 12 kolmiota");
  assert.ok(Math.abs(hook.bounds.max[1] - 35.4) < 0.05, "koukkuplokin yläreuna vaijerien alapäässä");
  assert.ok(Math.abs(hook.bounds.min[1] - 33.22) < 0.1, "koukun kärki alhaalla (kaari kääntyy ylös)");
  assert.ok(hook.color === "#6a7078", "koukku teräksenharmaa, ei keltainen laatikko");
  const load = byId["senatintori:square:crane:load"];
  assert.ok(load, "kuorma on");
  assert.ok(Math.abs((load.bounds.min[1] + load.bounds.max[1]) / 2 - 31.9) < 0.05, "kuorma koukun kärjen alla");
  // Tikkaat + tasanne (taikurin kiipeäminen, Mika 2026-12-18):
  // tikkaat maston pohjoissivulla (z ~68,28, eteläsivu on
  // kyltin peittämä), 2 kiskoa + 112 askelmaa = 114 palkkia ×
  // 12 kolmiota = 1368; tasanne ohjaamon pohjoispuolella,
  // pinta y 40,25 = ohjaamon lattian taso, ulottuu tikkaiden
  // alle (z 68,5), joten tikkaalta astutaan suoraan tasanteelle.
  const ladder = byId["senatintori:square:crane:ladder"];
  assert.ok(ladder, "tikkaat on");
  assert.equal(ladder.kind, "crane");
  assert.equal(ladder.color, "#6a7078", "tikkaat teräksenharmaat, erottuvat keltaisesta mastosta");
  const ladderFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:ladder");
  assert.equal(ladderFaces.length, 1368, "tikkaat: 114 palkkia × 12 kolmiota");
  assert.ok(Math.abs((ladder.bounds.min[2] + ladder.bounds.max[2]) / 2 - 68.28) < 0.05, "tikkaat maston pohjoissivulla");
  assert.ok(Math.abs(ladder.bounds.min[1] - 0.8) < 0.05, "tikkaat alkavat jalustalta");
  assert.ok(Math.abs(ladder.bounds.max[1] - 40.25) < 0.05, "tikkaat päättyvät ohjaamon lattian tasolle");
  const platform = byId["senatintori:square:crane:platform"];
  assert.ok(platform, "tasanne on");
  assert.equal(platform.kind, "crane");
  assert.ok(Math.abs(platform.bounds.max[1] - 40.25) < 0.01, "tasanteen pinta ohjaamon lattian tasolla");
  assert.ok(Math.abs((platform.bounds.max[0] - platform.bounds.min[0]) - 2.0) < 0.01, "tasanne 2,0 m leveä");
  assert.ok(Math.abs((platform.bounds.max[2] - platform.bounds.min[2]) - 2.5) < 0.01, "tasanne 2,5 m syvä");
  assert.ok(platform.bounds.max[2] > 68.28, "tasanne ulottuu tikkaiden alle");
  // Ohjaamo lasitettuna (Mika 2026-12-18: "keksiä läpinäkyvät
  // lasit sinne ohjaamoon", kun taikuri pääsi tasanteelle):
  // umpinaisen laatikon sijaan kehikko (lattia + katto +
  // 4 kulmapilaria) + 4 lasiruutua sivuille (laji "glass",
  // vaaleansininen #a8d8e8). Koko yhä 3×3×2,5 m, y 40,25–42,75.
  assert.equal(byId["senatintori:square:crane:cab"], undefined, "umpinainen ohjaamolaatikko on poistunut");
  const cabFloor = byId["senatintori:square:crane:cab:floor"];
  assert.ok(cabFloor, "ohjaamon lattia on");
  assert.ok(Math.abs(cabFloor.bounds.min[1] - 40.25) < 0.01, "lattia ohjaamon lattian tasolla");
  const cabRoof = byId["senatintori:square:crane:cab:roof"];
  assert.ok(cabRoof, "ohjaamon katto on");
  assert.ok(Math.abs(cabRoof.bounds.max[1] - 42.75) < 0.01, "katto ohjaamon huipulla");
  for (const d of ["wn", "en", "es", "ws"]) {
    assert.ok(byId[`senatintori:square:crane:cab:post:${d}`], `kulmapilari ${d} on`);
  }
  const glassParts = objs.filter((o) => o.sourceId.startsWith("senatintori:square:crane:cab:glass:"));
  assert.equal(glassParts.length, 4, "4 lasiruutua");
  assert.ok(glassParts.every((o) => o.kind === "glass"), "lasiruudut ovat glass-lajia");
  assert.ok(glassParts.every((o) => o.color === "#a8d8e8"), "lasiruudut vaaleansinisiä");
  const glassById = Object.fromEntries(glassParts.map((o) => [o.sourceId, o]));
  assert.ok(Math.abs((glassById["senatintori:square:crane:cab:glass:north"].bounds.min[2] + glassById["senatintori:square:crane:cab:glass:north"].bounds.max[2]) / 2 - 68.03) < 0.05, "pohjoinen lasi ohjaamon pohjoissivulla (tasanteen puolella)");
  assert.ok(Math.abs((glassById["senatintori:square:crane:cab:glass:south"].bounds.min[2] + glassById["senatintori:square:crane:cab:glass:south"].bounds.max[2]) / 2 - 70.97) < 0.05, "eteläinen lasi ohjaamon eteläsivulla");
  assert.ok(Math.abs((glassById["senatintori:square:crane:cab:glass:west"].bounds.min[0] + glassById["senatintori:square:crane:cab:glass:west"].bounds.max[0]) / 2 - 150.53) < 0.05, "läntinen lasi ohjaamon länsisivulla");
  assert.ok(Math.abs((glassById["senatintori:square:crane:cab:glass:east"].bounds.min[0] + glassById["senatintori:square:crane:cab:glass:east"].bounds.max[0]) / 2 - 153.47) < 0.05, "itäinen lasi ohjaamon itäsivulla");
  assert.ok(glassParts.every((o) => Math.abs(o.bounds.min[1] - 40.45) < 0.01 && Math.abs(o.bounds.max[1] - 42.55) < 0.01), "lasiruudut lattian ja katon välissä");
  // Lasin väriä ei käytetä muualla: muuten samanvärinen erä
  // saisi renderöijässä läpinäkyvän materiaalin väärin.
  assert.ok(objs.filter((o) => o.color === "#a8d8e8").every((o) => o.kind === "glass"), "lasin väri vain lasiosissa");
  // Ohjaamon ovi + sisustus (Mika 2026-12-18: sisustus ja
  // sisäänmeno): pohjoissivulla oviaukko länsipuolella
  // (x 150,75–151,625) + lasi itäpuolella; aukon itäreunassa
  // keltainen karmipilari. Sisällä istuin (jalusta + selkänoja
  // lännessä, kasvot itään puomille päin) + käsinojien
  // ohjauskonsolit ja 2 ohjainsauvaa.
  const doorPost = byId["senatintori:square:crane:cab:door:post"];
  assert.ok(doorPost, "oven karmipilari on");
  assert.ok(Math.abs((doorPost.bounds.min[0] + doorPost.bounds.max[0]) / 2 - 151.75) < 0.05, "karmipilari oviaukon itäreunassa");
  const northGlass = glassById["senatintori:square:crane:cab:glass:north"];
  assert.ok(Math.abs(northGlass.bounds.min[0] - 151.875) < 0.05, "pohjoinen lasi kapeutui: oviaukko länsipuolella vapaa");
  assert.ok(Math.abs(northGlass.bounds.max[0] - 153.25) < 0.05, "pohjoinen lasi ulottuu itäpilariin asti");
  const seatBase = byId["senatintori:square:crane:cab:seat:base"];
  assert.ok(seatBase, "istuimen jalusta on");
  assert.ok(Math.abs(seatBase.bounds.max[1] - 40.75) < 0.01, "istuinpinta 0,5 m ohjaamon lattian yläpuolella");
  assert.ok(Math.abs((seatBase.bounds.min[0] + seatBase.bounds.max[0]) / 2 - 152) < 0.01, "istuin ohjaamon keskellä");
  const seatBack = byId["senatintori:square:crane:cab:seat:back"];
  assert.ok(seatBack, "istuimen selkänoja on");
  assert.ok(seatBack.bounds.max[0] < seatBase.bounds.min[0] + 0.01, "selkänoja istuimen länsipuolella");
  for (const side of ["left", "right"]) {
    assert.ok(byId[`senatintori:square:crane:cab:console:${side}`], `ohjauskonsoli ${side} on`);
    assert.ok(byId[`senatintori:square:crane:cab:stick:${side}`], `ohjainsauva ${side} on`);
  }
  const stickL = byId["senatintori:square:crane:cab:stick:left"];
  assert.ok(stickL.bounds.min[1] > 40.75, "ohjainsauva istuinpinnan yläpuolella");
  // Kantavat rakenteet (Mika 2026-12-19: "noi ei ihan ole
  // kantavia"): tornin huippu + vetotangot, tasanteen tuet,
  // tikkaiden kiinnikkeet.
  const apex = byId["senatintori:square:crane:apex"];
  assert.ok(apex, "tornin huippu on");
  const apexFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:apex");
  assert.equal(apexFaces.length, 96, "huippu: 8 palkkia × 12 kolmiota");
  assert.ok(Math.abs(apex.bounds.max[1] - 49.5) < 0.15, `huippu y 49,5, oli ${apex.bounds.max[1]}`);
  const apexPts = apexFaces.flatMap((f) => f.v);
  assert.ok(apexPts.some((p) => Math.abs(p[0] - 167.5) < 0.3 && Math.abs(p[1] - 44.0) < 0.3), "vetotanko puomin kärjessä");
  assert.ok(apexPts.some((p) => Math.abs(p[0] - 142) < 0.3 && Math.abs(p[1] - 38.8) < 0.3), "vetotanko vastapuomin päässä");
  const platBrackets = byId["senatintori:square:crane:platform:brackets"];
  assert.ok(platBrackets, "tasanteen tuet on");
  const platBracketFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:platform:brackets");
  assert.equal(platBracketFaces.length, 36, "tuet: 3 palkkia × 12 kolmiota");
  assert.ok(Math.abs(platBrackets.bounds.max[1] - 40.05) < 0.15, "tuet tasanteen alla");
  assert.ok(Math.abs(platBrackets.bounds.min[1] - 37.0) < 0.15, "tuet ulottuvat maston pinnalle y 37");
  assert.ok(Math.abs(platBrackets.bounds.max[2] - 68.4) < 0.15, "tuet maston pohjoispinnalla");
  const ladderBrackets = byId["senatintori:square:crane:ladder:brackets"];
  assert.ok(ladderBrackets, "tikkaiden kiinnikkeet on");
  const ladderBracketFaces = faces.filter((f) => f.sourceId === "senatintori:square:crane:ladder:brackets");
  assert.equal(ladderBracketFaces.length, 312, "kiinnikkeet: 26 palkkia × 12 kolmiota");
  assert.ok(ladderBracketFaces.every((f) => f.v.every((p) => p[2] >= 68.28 - 0.05 && p[2] <= 68.4 + 0.05)), "kiinnikkeet kiskojen ja maston pinnan välillä");
  // Rajoite (Mika 10:41 EET): kuvien merkkejä EI saa mainostaa
  // — ei HOAS, ei 99, ei muutakaan ulkopuolista tuotemerkkiä
  // nimissä tai tunnisteissa. Mikan oma tuotantoteksti kyltissä
  // (lisäys 2, 11:14 EET) on sallittu, eikä se ole tässä listassa.
  const banned = ["HOAS", "hoas", "99"];
  for (const o of objs) {
    for (const s of [o.sourceId, o.label]) {
      if (!s) continue;
      assert.ok(!banned.some((b) => s.includes(b)), `tuotemerkki mallissa: ${s}`);
    }
  }
  assert.ok(crane.length >= 10, `kurjen osat ${crane.length}`);
});

// --- Ratikkalinja V1 (2026-12-16) -------------------------------------------
// Kaarteet on rakennettu uudelleen tangenttijatkuviksi (aiemmat olivat
// 90° pielessä): päätepiste suoraan keskipisteen pohjois/eteläpuolella
// (Aleksanterinkadun raide) tai itä/länsipuolella (sivukadun raide).
// Laiturit H0405/H0406 ja 4 uutta kaarrepylvästä ovat demossa näkyvissä.
const RATIKKA_CURVES_V1 = {
  'union-south-0': { c: [46.9, 53.6], r: 10, start: [46.9, 43.6], end: [56.9, 53.6] },
  'union-south-1': { c: [50.1, 50.4], r: 10, start: [50.1, 40.4], end: [60.1, 50.4] },
  'maria-north-0': { c: [101.6, 33.6], r: 10, start: [101.6, 43.6], end: [111.6, 33.6] },
  'maria-north-1': { c: [98.4, 30.4], r: 10, start: [98.4, 40.4], end: [108.4, 30.4] },
  'snellman-north-0': { c: [-104.6, 36.6], r: 7, start: [-104.6, 43.6], end: [-111.6, 36.6] },
  'snellman-north-1': { c: [-101.4, 33.4], r: 7, start: [-101.4, 40.4], end: [-108.4, 33.4] },
  // Silmukan pohjoiskulmat (V2/V3, 2026-12-16): lähtö itään/länteen
  // keskipisteestä, pääty pohjoiseen/etelään — tangentti yhä
  // raiteen suuntainen molemmissa päissä.
  'kirkko-north-0': { c: [101.6, -83.1], r: 10, start: [111.6, -83.1], end: [101.6, -93.1] },
  'kirkko-west-0': { c: [-104.6, -86.1], r: 7, start: [-104.6, -93.1], end: [-111.6, -86.1] },
};

test('ratikka V1: kaikki 8 kaarretta tangenttijatkuvia (päätepisteet raiteilla)', () => {
  const w = createSenatintori();
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const [id, e] of Object.entries(RATIKKA_CURVES_V1)) {
    const faces = w.faces().filter((f) => f.sourceId === `senatintori:street:tram-curve:${id}:bed`);
    assert.ok(faces.length > 0, `kaarteen ${id} alusta puuttuu`);
    const verts = faces.flatMap((f) => f.v.map(([x, , z]) => [x, z]));
    // Kaikki kärjet renkaalla r ± 1,1 m keskipisteestä (2 des. pyöristys).
    for (const v of verts) {
      const dev = Math.abs(dist(v, e.c) - e.r);
      assert.ok(dev <= 1.15, `kaare ${id}: kärki ${v} etäisyys keskuksesta ${dist(v, e.c).toFixed(2)} (r ${e.r})`);
    }
    // Alusta ulottuu molemmille raiteille (reuna 1,1 m päätepisteestä).
    const nearStart = Math.min(...verts.map((v) => dist(v, e.start)));
    const nearEnd = Math.min(...verts.map((v) => dist(v, e.end)));
    assert.ok(nearStart <= 1.2, `kaare ${id}: ei ulotu Aleksanterinkadun raiteelle (lähin ${nearStart.toFixed(2)} m)`);
    assert.ok(nearEnd <= 1.2, `kaare ${id}: ei ulotu sivukadun raiteelle (lähin ${nearEnd.toFixed(2)} m)`);
    // Tangenttiehto: lähtö ja pääty suoraan keskipisteen pohjois-,
    // etelä-, itä- tai länsipuolella — silloin tangentti on raiteen
    // suuntainen. (Eteläkulmilla lähtö on pohjois/eteläpuolella,
    // pohjoiskulmilla itä/länsipuolella.)
    const onAxis = (p) => Math.abs(p[0] - e.c[0]) < 0.01 || Math.abs(p[1] - e.c[1]) < 0.01;
    assert.ok(onAxis(e.start), `kaare ${id}: lähtö ei ole keskipisteen akselilla`);
    assert.ok(onAxis(e.end), `kaare ${id}: pääty ei ole keskipisteen akselilla`);
    // Kiskonauha mukana samalla kaarteella.
    const rail = w.faces().filter((f) => f.sourceId === `senatintori:street:tram-curve:${id}:rail`);
    assert.ok(rail.length > 0, `kaarteen ${id} kiskonauha puuttuu`);
  }
});

test('ratikka V1: laiturit H0405/H0406 raiteiden vieressä, korkeus 0,28 m', () => {
  const w = createSenatintori();
  const boundsOf = (sourceId) => {
    const faces = w.faces().filter((f) => f.sourceId === sourceId);
    assert.ok(faces.length > 0, `${sourceId} puuttuu`);
    const vs = faces.flatMap((f) => f.v);
    return {
      minX: Math.min(...vs.map((v) => v[0])), maxX: Math.max(...vs.map((v) => v[0])),
      minZ: Math.min(...vs.map((v) => v[2])), maxZ: Math.max(...vs.map((v) => v[2])),
      maxY: Math.max(...vs.map((v) => v[1])),
    };
  };
  const h0405 = boundsOf('senatintori:street:tram-platform:H0405');
  assert.deepEqual([h0405.minX, h0405.maxX, h0405.minZ, h0405.maxZ], [0, 30, 45, 47]);
  assert.ok(Math.abs(h0405.maxY - 0.28) < 0.01, `H0405 korkeus ${h0405.maxY}`);
  const h0406 = boundsOf('senatintori:street:tram-platform:H0406');
  assert.deepEqual([h0406.minX, h0406.maxX, h0406.minZ, h0406.maxZ], [-5, 25, 37, 39]);
  assert.ok(Math.abs(h0406.maxY - 0.28) < 0.01, `H0406 korkeus ${h0406.maxY}`);
  // Laiturit eivät leikkaa raiteita (reuna 1,4 m keskilinjasta).
  assert.ok(h0405.minZ - 43.6 >= 1.39, 'H0405 liian lähellä eteläistä raidetta');
  assert.ok(40.4 - h0406.maxZ >= 1.39, 'H0406 liian lähellä pohjoista raidetta');
});

test('ratikka V2/V3: silmukan 4 uutta laituria raiteiden vieressä, korkeus 0,28 m', () => {
  const w = createSenatintori();
  const boundsOf = (sourceId) => {
    const faces = w.faces().filter((f) => f.sourceId === sourceId);
    assert.ok(faces.length > 0, `${sourceId} puuttuu`);
    const vs = faces.flatMap((f) => f.v);
    return {
      minX: Math.min(...vs.map((v) => v[0])), maxX: Math.max(...vs.map((v) => v[0])),
      minZ: Math.min(...vs.map((v) => v[2])), maxZ: Math.max(...vs.map((v) => v[2])),
      maxY: Math.max(...vs.map((v) => v[1])),
    };
  };
  const expected = {
    MARIANKATU: [113, 115, -35, -5],
    TUOMIOKIRKKO: [113, 115, -90, -60],
    KIRKKOKATU: [-75, -45, -96.5, -94.5],
    SNELLMANINKATU: [-115, -113, -5, 25],
  };
  for (const [id, box] of Object.entries(expected)) {
    const b = boundsOf(`senatintori:street:tram-platform:${id}`);
    assert.deepEqual([b.minX, b.maxX, b.minZ, b.maxZ], box, `laituri ${id}`);
    assert.ok(Math.abs(b.maxY - 0.28) < 0.01, `${id} korkeus ${b.maxY}`);
  }
  // Katokset ja penkit mukana jokaisella uudella pysäkillä.
  const ids = new Set(w.objects().map((o) => o.sourceId));
  for (const id of Object.keys(expected)) {
    for (const part of ['canopy', 'bench', 'sign']) {
      assert.ok(ids.has(`senatintori:street:tram-stop:${id}:${part}`), `${id}:${part} puuttuu`);
    }
  }
});

test('ratikka V1: 4 uutta kaarrepylvästä (40–43), varret johtimen päällä', () => {
  const w = createSenatintori();
  const objs = w.objects();
  const ids = new Set(objs.map((o) => o.sourceId));
  const poles = [
    { n: 40, x: 105, z: 50.5, armTo: [105, 43.6] },
    { n: 41, x: 117, z: 44, armTo: [108.7, 40.7] },
    { n: 42, x: 117, z: 36, armTo: [111.3, 36.2] },
    { n: 43, x: 117, z: 30, armTo: [111.6, 30] },
  ];
  for (const pole of poles) {
    for (const part of ['base', 'mast', 'arm', 'brace']) {
      assert.ok(ids.has(`senatintori:street:catenary:${pole.n}:${part}`), `pylväs ${pole.n}:${part} puuttuu`);
    }
    // Varren kärki johtimen päällä: varren kasvojen kauimmainen kärki.
    const arm = w.faces().filter((f) => f.sourceId === `senatintori:street:catenary:${pole.n}:arm`);
    assert.ok(arm.length > 0, `pylvään ${pole.n} varsi puuttuu`);
    const vs = arm.flatMap((f) => f.v.map(([x, , z]) => [x, z]));
    const tip = vs.reduce((best, v) => (Math.hypot(v[0] - pole.x, v[1] - pole.z) > Math.hypot(best[0] - pole.x, best[1] - pole.z) ? v : best), vs[0]);
    const tipErr = Math.hypot(tip[0] - pole.armTo[0], tip[1] - pole.armTo[1]);
    assert.ok(tipErr <= 0.6, `pylvään ${pole.n} varren kärki ${tip} ei ole johtimen päällä ${pole.armTo} (virhe ${tipErr.toFixed(2)} m)`);
  }
  assert.equal(objs.filter((o) => o.kind === 'catenary-pole').length, 64 * 4); // 40 + 4 V1 + 20 Kirkkokadun pylvästä V2/V3
  // Kirkkokadun pylväät: pohjoisrivi z -97,5 (9 kpl) + etelärivi z -87 (11 kpl).
  for (const [x, z] of [[-90, -97.5], [90, -97.5], [-90, -87], [90, -87]]) {
    assert.ok(objs.some((o) => o.kind === 'catenary-pole'
      && Math.abs((o.bounds.min[1] + o.bounds.max[1]) / 2 - 0.2) < 0.01
      && Math.abs((o.bounds.min[0] + o.bounds.max[0]) / 2 - x) < 0.01
      && Math.abs((o.bounds.min[2] + o.bounds.max[2]) / 2 - z) < 0.01),
    `Kirkkokadun pylväs (${x}, ${z}) puuttuu`);
  }
});
