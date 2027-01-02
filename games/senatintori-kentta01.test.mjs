// Taikurin Kaivurin kenttä pelisivulla — puhtaan moduulin testit.
// Ei Babylon-riippuvuutta; näytteistys ajetaan sekä
// vale-maailmalla että oikealla kirjastodatalla.
import test from "node:test";
import assert from "node:assert/strict";
import {
  KAIVURI_KENTTA_RECT, KAIVURI_KENTTA_STEP_M, KAIVURI_KENTTA_BASE_Y,
  KAIVURI_PARK, KAIVURI_REMOTE_RANGE_M,
  KAIVURI_SOIL_CAPACITY_FRONT_M3, KAIVURI_SOIL_CAPACITY_REAR_M3,
  KAIVURI_SOIL_MAX_DEPTH_FRONT_M, KAIVURI_SOIL_MAX_DEPTH_REAR_M,
  KAIVURI_SOIL_BITE_WIDTH_FRONT_M, KAIVURI_SOIL_BITE_WIDTH_REAR_M,
  KAIVURI_SOIL_BITE_RADIUS_X_M, KAIVURI_SOIL_BITE_RADIUS_X_REAR_M,
  KAIVURI_SOIL_BITE_RADIUS_Z_M, KAIVURI_SOIL_BITE_RADIUS_Z_REAR_M,
  KAIVURI_SOIL_BITE_FILL_REAR, KAIVURI_SOIL_DUMP_ANGLE_FRONT_RAD,
  KAIVURI_SOIL_DUMP_ANGLE_REAR_RAD,
  kenttaDimensions, sampleKenttaHeights, kenttaHeightAt,
  alterKenttaHeights, kenttaVertexShade, kenttaVertexColor,
  kaivuriInRemoteRange,
  kaivuriMoundShape, kaivuriGroundYAt,
} from "./senatintori-kentta01.mjs";
import { createSenatintori } from "./astral-world-senatintori01.mjs";
import { SENATINTORI_PELI_KRISTALLIT } from "./senatintori-peli01.mjs";
import { LOOP_LENGTH, positionAt } from "./senatintori-ratikka-silmukka01.mjs";

test("kentän mitat: 230x142 m, 1 m ruudukko, 33 033 kärkeä", () => {
  const dims = kenttaDimensions();
  assert.equal(dims.width, 230);
  assert.equal(dims.height, 142);
  assert.equal(dims.nx, 231);
  assert.equal(dims.nz, 143);
  assert.equal(dims.vertexCount, 231 * 143);
  assert.equal(dims.vertexCount, 33033);
  // Vertailu: hiekkalaatikko 100x100 m / 0,5 m = 40 401 kärkeä.
  assert.ok(dims.vertexCount < 40401, "kenttä on kevyempi kuin hiekkalaatikko");
});

test("maafysiikan takavakiot: hiekkalaatikon takakauha sellaisenaan", () => {
  // Etukauha on leveä (2,46 m, 7,8 m³); takakauha kapea
  // (0,90 m, 2,8 m³, 0,68 m syvä, täyttö 0,82).
  assert.equal(KAIVURI_SOIL_CAPACITY_FRONT_M3, 7.8);
  assert.equal(KAIVURI_SOIL_CAPACITY_REAR_M3, 2.8);
  assert.equal(KAIVURI_SOIL_MAX_DEPTH_FRONT_M, 0.88);
  assert.equal(KAIVURI_SOIL_MAX_DEPTH_REAR_M, 0.68);
  assert.equal(KAIVURI_SOIL_BITE_WIDTH_FRONT_M, 2.46);
  assert.equal(KAIVURI_SOIL_BITE_WIDTH_REAR_M, 0.90);
  assert.equal(KAIVURI_SOIL_BITE_RADIUS_X_M, 1.3);
  assert.equal(KAIVURI_SOIL_BITE_RADIUS_X_REAR_M, 0.52);
  assert.equal(KAIVURI_SOIL_BITE_RADIUS_Z_M, 0.78);
  assert.equal(KAIVURI_SOIL_BITE_RADIUS_Z_REAR_M, 0.48);
  assert.equal(KAIVURI_SOIL_BITE_FILL_REAR, 0.82);
  assert.equal(KAIVURI_SOIL_DUMP_ANGLE_FRONT_RAD, 0.34);
  assert.equal(KAIVURI_SOIL_DUMP_ANGLE_REAR_RAD, 0.30);
  assert.ok(KAIVURI_SOIL_CAPACITY_REAR_M3 < KAIVURI_SOIL_CAPACITY_FRONT_M3,
    "takakauha on pienempi kuin etukauha");
});

test("näytteistys vale-maailmalla: ylin pinta voittaa, tyhjä kohta 0", () => {
  const fake = {
    faces: () => [
      // terrain-levy y=0, 10x10 m kohdassa (0,0)
      { kind: "terrain", v: [[-5, 0, -5], [5, 0, -5], [5, 0, 5]] },
      { kind: "terrain", v: [[-5, 0, -5], [5, 0, 5], [-5, 0, 5]] },
      // katu y=0,07 samalla alueella (päällä)
      { kind: "street", v: [[-5, 0.07, -5], [5, 0.07, -5], [5, 0.07, 5]] },
      { kind: "street", v: [[-5, 0.07, -5], [5, 0.07, 5], [-5, 0.07, 5]] },
      // rakennus y=10 ei ole maanpinta — ei vaikuta
      { kind: "building", v: [[-5, 10, -5], [5, 10, -5], [5, 10, 5]] },
    ],
  };
  const rect = { x0: -10, x1: 10, z0: -10, z1: 10 };
  const dims = kenttaDimensions(rect, 5);
  const { heights: h, coveredCount } = sampleKenttaHeights(fake, rect, 5);
  assert.equal(coveredCount, 9, "9/25 kärkeä on levyjen peitossa");
  // (0,0): kadun päällä 0,07 -> paikallinen 0,01
  const at00 = h[2 * dims.nx + 2];
  assert.ok(Math.abs(at00 - 0.01) < 1e-6, "ylin pinta (katu 0,07) voittaa, paikallinen " + at00);
  // (10,10): ei pintaa -> 0
  const atCorner = h[4 * dims.nx + 4];
  assert.equal(atCorner, 0);
});

test("näytteistys oikealla kirjastodatalla: ei tasainen, vaihtelu 0..0,07 m", () => {
  const world = createSenatintori({ variant: "day" });
  const { heights: h, dims, covered, coveredCount } = sampleKenttaHeights(world);
  assert.equal(h.length, dims.vertexCount);
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < h.length; i++) {
    if (h[i] < min) min = h[i];
    if (h[i] > max) max = h[i];
  }
  // Maailman korkeus = 0,06 + paikallinen; vaihtelun on oltava
  // olemassa (ei tasainen kenttä) mutta pieni.
  assert.ok(min >= -0.07 && max <= 0.02, `paikallinen vaihtelu ${min.toFixed(3)}..${max.toFixed(3)}`);
  assert.ok(max > min, "korkeudet vaihtelevat (ei tasainen kenttä)");
  // Peitto ~56 %: loput ovat rakennuskortteleita, pihoja ja
  // portaiden aluetta, joissa kenttä on rakennusten alla piilossa
  // ja fallback 0,06 m on oikein (mitattu 2026-12-31: 18 655 /
  // 33 033). Avainpisteiden (avoin maa) on oltava peitossa.
  assert.ok(coveredCount > dims.vertexCount * 0.5, `peitto ${coveredCount}/${dims.vertexCount}`);
  const coveredAt = (x, z) => {
    const ix = Math.round(x - KAIVURI_KENTTA_RECT.x0);
    const iz = Math.round(z - KAIVURI_KENTTA_RECT.z0);
    return covered[iz * dims.nx + ix] === 1;
  };
  for (const [name, x, z] of [
    ["pysäköinti", -60, 28], ["keskusta", 0, 0], ["aloitus", 20, 46],
    ["kristalli 1", 3, 11], ["kristalli 2", 11.5, 2], ["kristalli 7", -15, 15],
    ["kristalli 13", -100, 36.6], ["kristalli 5", 15, 46], ["kristalli 6", 114, -20],
    ["kristalli 3", -16, -30], ["karuselli", 14.94, 10.94],
    ["eteläaukio", 0, 28], ["itäaukio", 60, 28],
  ]) {
    assert.equal(coveredAt(x, z), true, name + " (" + x + "," + z + ") on maanpinnan peitossa");
  }
  // Pysäköintipaikka (-60, 28) on maanpinnalla (~0,06 m).
  const parkH = kenttaHeightAt(h, dims, KAIVURI_KENTTA_RECT, KAIVURI_PARK.x, KAIVURI_PARK.z);
  assert.ok(parkH !== null && Math.abs(parkH - 0.06) < 0.02, "pysäköintipaikan korkeus " + parkH);
  // Torin keskusta (0,0) samoin.
  const centerH = kenttaHeightAt(h, dims, KAIVURI_KENTTA_RECT, 0, 0);
  assert.ok(centerH !== null && Math.abs(centerH - 0.06) < 0.02, "keskustan korkeus " + centerH);
});

test("kenttaHeightAt: bilineaarinen + null ulkopuolella", () => {
  const rect = { x0: 0, x1: 2, z0: 0, z1: 2 };
  const dims = kenttaDimensions(rect, 1);
  const h = new Float32Array([0, 0.1, 0, 0, 0.2, 0, 0, 0, 0]);
  // (0,0) = 0,06; (1,0) = 0,16; (0,1) = 0,06; (1,1) = 0,26
  assert.ok(Math.abs(kenttaHeightAt(h, dims, rect, 0, 0) - 0.06) < 1e-6);
  assert.ok(Math.abs(kenttaHeightAt(h, dims, rect, 1, 0) - 0.16) < 1e-6);
  assert.ok(Math.abs(kenttaHeightAt(h, dims, rect, 0.5, 0) - 0.11) < 1e-6);
  assert.equal(kenttaHeightAt(h, dims, rect, 3, 0), null);
  assert.equal(kenttaHeightAt(h, dims, rect, 0, -1), null);
});

test("alterKenttaHeights: kaivu madaltaa keskeltä, reuna vähemmän, rajaus pitää", () => {
  const rect = { x0: -5, x1: 5, z0: -5, z1: 5 };
  const dims = kenttaDimensions(rect, 1);
  const h = new Float32Array(dims.vertexCount);
  const changed = alterKenttaHeights(h, dims, rect, 0, 0, 2, -0.18);
  assert.equal(changed, true);
  const center = h[5 * dims.nx + 5];
  assert.ok(Math.abs(center - (-0.18)) < 1e-6, "keskus -0,18, sai " + center);
  const edge = h[5 * dims.nx + 6]; // 1 m keskuksesta: paino (1-0,5)^2 = 0,25
  assert.ok(Math.abs(edge - (-0.045)) < 1e-6, "1 m päässä -0,045, sai " + edge);
  const far = h[5 * dims.nx + 8]; // 3 m: säteen ulkopuolella
  assert.equal(far, 0);
  // Rajaus: 100 m kaivu ei mene alle -3,5.
  alterKenttaHeights(h, dims, rect, 0, 0, 2, -100);
  assert.ok(h[5 * dims.nx + 5] >= -3.5);
  // Kentän ulkopuolella ei muutosta.
  const h2 = new Float32Array(dims.vertexCount);
  assert.equal(alterKenttaHeights(h2, dims, rect, 100, 100, 2, -0.18), false);
});

test("kaivu rakennuksen alta on sallittu (ei maskia)", () => {
  // Tuomiokirkon jalanjälki on kentän sisällä (portaat x -40..8,
  // z -55..-32); kaivun on toimittava myös siinä — Mika
  // 2026-12-31 18:11 kumosi rajauksen.
  const world = createSenatintori({ variant: "day" });
  const { heights: h, dims } = sampleKenttaHeights(world);
  const before = kenttaHeightAt(h, dims, KAIVURI_KENTTA_RECT, -16, -40);
  assert.ok(before !== null);
  const changed = alterKenttaHeights(h, dims, KAIVURI_KENTTA_RECT, -16, -40, 2.8, -0.18);
  assert.equal(changed, true);
  const after = kenttaHeightAt(h, dims, KAIVURI_KENTTA_RECT, -16, -40);
  assert.ok(after < before, `kirkon portaiden alta kaivettu: ${before.toFixed(3)} -> ${after.toFixed(3)}`);
});

test("kenttaVertexShade: koskematon 1, 0,9 m syvä 0,4, täyttö takaisin 1", () => {
  assert.equal(kenttaVertexShade(0, 0), 1);
  assert.ok(Math.abs(kenttaVertexShade(0, -0.9) - 0.4) < 1e-9);
  assert.ok(Math.abs(kenttaVertexShade(0, -0.45) - 0.7) < 1e-9);
  assert.equal(kenttaVertexShade(0, 0.2), 1, "nostettu maa pysyy vaaleana");
  assert.equal(kenttaVertexShade(-0.5, 0), 1, "täytetty kuoppa palautuu vaaleaksi");
});

test("kaivuriInRemoteRange: kauko-ohjaus 30 m, raja-arvot 29/30/31 m", () => {
  assert.equal(KAIVURI_REMOTE_RANGE_M, 30, "kantama 30 m (Mika 2026-12-31 18:55)");
  const root = { x: KAIVURI_PARK.x, z: KAIVURI_PARK.z };
  assert.equal(kaivuriInRemoteRange(root, { mode: "walk", x: -60, z: 28 }), true, "koneen vieressä");
  assert.equal(kaivuriInRemoteRange(root, { mode: "walk", x: -31, z: 28 }), true, "29 m: kantamalla");
  assert.equal(kaivuriInRemoteRange(root, { mode: "walk", x: -30, z: 28 }), true, "30 m: yhä kantamalla (<=)");
  assert.equal(kaivuriInRemoteRange(root, { mode: "walk", x: -29, z: 28 }), false, "31 m: kantaman ulkopuolella");
  assert.equal(kaivuriInRemoteRange(root, { mode: "drive", x: -60, z: 28 }), false, "autossa ei kauko-ohjata");
  assert.equal(kaivuriInRemoteRange(root, { mode: "ride", x: -60, z: 28 }), false, "ratikassa ei kauko-ohjata");
  assert.equal(kaivuriInRemoteRange(root, { mode: "walk", x: 20, z: 46 }), false, "aloituspiste kaukana");
});

test("kenttaVertexColor: koskematon valkoinen, syvä kuoppa tummanruskea", () => {
  assert.deepEqual(kenttaVertexColor(0, 0), [1, 1, 1, 1]);
  assert.deepEqual(kenttaVertexColor(0, 0.2), [1, 1, 1, 1], "nostettu maa vaalea");
  assert.deepEqual(kenttaVertexColor(-0.5, 0), [1, 1, 1, 1], "täytetty kuoppa vaalea");
  // 0,9 m syvä: shade 0,4, ruskea (0,4 / 0,3 / 0,22) — likiarvo,
  // sillä 0,4*0,75 ja 0,4*0,55 eivät ole tarkkoja binäärissä.
  const deep = kenttaVertexColor(0, -0.9);
  assert.ok(Math.abs(deep[0] - 0.4) < 1e-9);
  assert.ok(Math.abs(deep[1] - 0.3) < 1e-9, "vihreä " + deep[1]);
  assert.ok(Math.abs(deep[2] - 0.22) < 1e-9, "sininen " + deep[2]);
  assert.equal(deep[3], 1);
  // 0,45 m syvä: shade 0,7, f 0,5 -> (0,7 / 0,6125 / 0,5425).
  const half = kenttaVertexColor(0, -0.45);
  assert.ok(Math.abs(half[0] - 0.7) < 1e-9);
  assert.ok(Math.abs(half[1] - 0.6125) < 1e-9, "vihreä " + half[1]);
  assert.ok(Math.abs(half[2] - 0.5425) < 1e-9, "sininen " + half[2]);
  assert.ok(half[0] > half[1] && half[1] > half[2], "ruskea: punainen > vihreä > sininen");
});

test("maakasa: muoto tilavuudesta, koneen maan korkeus (kenttä + portaat + kasa)", () => {
  // Kippauksen pallon muoto: tilavuus 3,5 m³ -> vs = cbrt(3,5).
  const shape = kaivuriMoundShape(3.5);
  const vs = Math.cbrt(3.5);
  assert.ok(Math.abs(shape.rx - 0.5 * (0.62 + 0.34 * vs)) < 1e-9, "rx " + shape.rx);
  assert.ok(Math.abs(shape.h - (0.18 + 0.5 * (0.24 + 0.22 * vs))) < 1e-9, "huippu " + shape.h);
  assert.equal(shape.rz, shape.rx, "pyöreä kasa");
  // Pieni kasa (0,08 m³ minimi) on matala mutta olemassa.
  const small = kaivuriMoundShape(0.01);
  assert.ok(small.h > 0.18 && small.h < 0.5, "pienen kasan huippu " + small.h);

  const fieldYAt = () => 0.06; // tasainen kenttä
  const stepsYAt = (x, z) => (x >= 10 && x <= 12 && z >= 0 && z <= 2 ? 1.2 : null);
  const mounds = [{ x: 0, z: 0, rx: 0.6, rz: 0.6, h: 0.5, volume: 3.5 }];
  // Tasaisella kentällä ilman kasaa/portaita: 0,06.
  assert.ok(Math.abs(kaivuriGroundYAt(fieldYAt, stepsYAt, mounds, 5, 5) - 0.06) < 1e-9);
  // Kasan keskellä: kenttä + huippu.
  assert.ok(Math.abs(kaivuriGroundYAt(fieldYAt, stepsYAt, mounds, 0, 0) - 0.56) < 1e-9, "kasan päällä");
  // Kasan reunalla (dx = 0,5): profiili sqrt(1-0,25) = 0,866.
  const edge = kaivuriGroundYAt(fieldYAt, stepsYAt, mounds, 0.3, 0);
  assert.ok(Math.abs(edge - (0.06 + 0.5 * Math.sqrt(0.75))) < 1e-9, "kasan reuna " + edge);
  // Kasan ulkopuolella (dx = 1,2): vain kenttä.
  assert.ok(Math.abs(kaivuriGroundYAt(fieldYAt, stepsYAt, mounds, 0.72, 0) - 0.06) < 1e-9);
  // Portailla: porras voittaa kentän ja kasan.
  assert.ok(Math.abs(kaivuriGroundYAt(fieldYAt, stepsYAt, mounds, 11, 1) - 1.2) < 1e-9);
  // Kasa portaiden päällä: kasa on portaiden päällä (1,2 + 0,5).
  const moundOnSteps = [{ x: 11, z: 1, rx: 0.6, rz: 0.6, h: 0.5, volume: 3.5 }];
  assert.ok(Math.abs(kaivuriGroundYAt(fieldYAt, stepsYAt, moundOnSteps, 11, 1) - 1.7) < 1e-9,
    "kasa portaiden päällä 1,7, sai " + kaivuriGroundYAt(fieldYAt, stepsYAt, moundOnSteps, 11, 1));
  // Kaikki null -> null (kentän ulkopuolella).
  assert.equal(kaivuriGroundYAt(() => null, () => null, [], 0, 0), null);
  // Kaksi kasaa päällekkäin: korkeampi voittaa.
  const two = [
    { x: 0, z: 0, rx: 0.6, rz: 0.6, h: 0.3, volume: 1 },
    { x: 0.2, z: 0, rx: 0.6, rz: 0.6, h: 0.5, volume: 3.5 },
  ];
  const topTwo = kaivuriGroundYAt(fieldYAt, stepsYAt, two, 0.1, 0);
  assert.ok(topTwo > 0.06 + 0.4 && topTwo <= 0.56, "korkeampi kasa voittaa, " + topTwo);
});

test("pysäköintipaikka (-60, 28) on vapaa: ratikka, kristallit, aloitus", () => {
  const world = createSenatintori({ variant: "day" });
  // Ratikkasilmukka: lähin piste > 3 m (koneen jalanjälki
  // 10,8×2,8 m, kulmat mukaan).
  let loopMin = Infinity;
  for (let s = 0; s < LOOP_LENGTH; s += 2) {
    const p = positionAt(s);
    for (const [cx, cz] of [[-61.4, 22.6], [-58.6, 22.6], [-61.4, 33.4], [-58.6, 33.4]]) {
      loopMin = Math.min(loopMin, Math.hypot(p.x - cx, p.z - cz));
    }
  }
  assert.ok(loopMin > 3, "ratikkaan " + loopMin.toFixed(1) + " m");
  // Kristallit: lähin > 7 m.
  let crysMin = Infinity;
  for (const c of SENATINTORI_PELI_KRISTALLIT) {
    crysMin = Math.min(crysMin, Math.hypot(c.x - KAIVURI_PARK.x, c.z - KAIVURI_PARK.z));
  }
  assert.ok(crysMin > 7, "kristalliin " + crysMin.toFixed(1) + " m");
  // Taikurin aloitus (20, 46): > 8 m.
  assert.ok(Math.hypot(20 - KAIVURI_PARK.x, 46 - KAIVURI_PARK.z) > 8);
  // Kojut: lähin kojualue (x -42,5..45, z -23,3..14,8) on
  // jalanjäljen pohjoisreunasta (z 22,6) yli 7 m.
  const stalls = world.obstacles().filter((o) => o.kind === "stall");
  let stallMin = Infinity;
  for (const s of stalls) {
    const dx = Math.max(s.min[0] - -58.6, -61.4 - s.max[0], 0);
    const dz = Math.max(s.min[2] - 33.4, 22.6 - s.max[2], 0);
    stallMin = Math.min(stallMin, Math.hypot(dx, dz));
  }
  assert.ok(stallMin > 3, "kojuun " + stallMin.toFixed(1) + " m");
});
