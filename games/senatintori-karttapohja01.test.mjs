/**
 * S1-sopivuustarkistus + adapteri + ruudukko + kehystys — node-testit.
 * Kaikki lasketaan kirjaston oikeasta geometriasta (ei dokumentaatiota).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createSenatintori } from "./astral-world-senatintori01.mjs";
import { checkSenatintoriS1 } from "./senatintori-s1-check01.mjs";
import {
  MAX_BUCKET_VERTICES,
  batchLibraryFaces,
  cameraArcParams,
  createKarttapohjaBatches,
  describeBatches,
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
  KARTTAPOHJA_LANDMARKS,
  frameKarttapohjaStart,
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
  assert.equal(report.counts.triangles, 75112);
  assert.equal(report.counts.parts, 1782);
  // G0 on avoin Mikan päätös, ei tämän tarkistuksen tulos.
  assert.ok(report.openDecisions.join(" ").includes("G0"));
});

// --- Adapteri ---------------------------------------------------------------
test("adapteri: erät kattavat kaikki kolmiot, ei rappeutuneita, Uint16-raja pitää", () => {
  const { world, batched, summary } = createKarttapohjaBatches();
  assert.equal(batched.triangleCount, 75112);
  assert.equal(batched.skippedDegenerate, 0);
  assert.equal(summary.triangleCount, 75112);
  assert.equal(batched.vertexCount, 75112 * 3);
  assert.ok(summary.meshCount > 0 && summary.meshCount < 500,
    `meshCount ${summary.meshCount} (68 väriä × maa/pinta × 7 lohkoa, yläraja 500)`);
  assert.ok(summary.maxVerticesPerMesh <= MAX_BUCKET_VERTICES);
  assert.ok(summary.groundMeshCount > 0, "maa-erät erotettu omikseen");
  for (const bucket of batched.buckets) {
    assert.equal(bucket.positions.length, bucket.vertexCount * 3);
    assert.equal(bucket.normals.length, bucket.vertexCount * 3);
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
  assert.ok(world.describe().counts.parts === 1782);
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

test("ruudukko: kaikki 1782 osaa saavat omistajasolun, nimetyt lohkot kuvautuvat soluihin", () => {
  const world = createSenatintori();
  const assigned = assignLibraryPartsToCells(world);
  assert.equal(assigned.totalParts, 1782);
  let counted = 0;
  for (const ids of assigned.cells.values()) counted += ids.length;
  assert.equal(counted, 1782, "jokainen osa täsmälleen yhdessä solussa, kokonaisena");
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
