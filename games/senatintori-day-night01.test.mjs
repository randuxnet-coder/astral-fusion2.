/**
 * Senaatintori-karttapohjan päivä/yö-valaistuksen testit
 * (korjauskierros 5, 2026-12-16).
 *
 * Ydin (astral-day-night-weather01) on testattu omalla
 * tiedostollaan (17 testiä); tässä testataan karttapohjan
 * sovitus: Babylon-kartoitus, esiasetukset, hehkupisteet
 * kirjaston metadatasta ja yövalojen mesh-data.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  SENATINTORI_DAY_NIGHT_DEFAULTS,
  SENATINTORI_LIGHT_ANCHORS,
  SENATINTORI_TIME_PRESETS,
  buildGlowPointMeshData,
  clockBacklightEmissive,
  createSenatintoriDayNight,
  senatintoriGlowPoints,
  senatintoriLightAt,
  tiltSunDirection,
} from "./senatintori-day-night01.mjs";
import { lightAt } from "./astral-day-night-weather01.mjs";
import { createSenatintori } from "./astral-world-senatintori01.mjs";

test("esiasetukset: aamu/keskipäivä/ilta/yö, oletus keskipäivä", () => {
  assert.deepEqual(Object.keys(SENATINTORI_TIME_PRESETS), ["aamu", "keskipäivä", "ilta", "yö"]);
  assert.equal(SENATINTORI_TIME_PRESETS.aamu.hour, 7.5);
  assert.equal(SENATINTORI_TIME_PRESETS.keskipäivä.hour, 12);
  assert.equal(SENATINTORI_TIME_PRESETS.ilta.hour, 18.5);
  assert.equal(SENATINTORI_TIME_PRESETS.yö.hour, 23);
  assert.equal(SENATINTORI_DAY_NIGHT_DEFAULTS.hour, 12);
  assert.equal(SENATINTORI_DAY_NIGHT_DEFAULTS.hoursPerSecond, 0, "automaattikierto oletuksena pois");
});

test("keskipäivä: aurinko korkealla, hemi ja aurinko päiväarvoissa, yövalot pois", () => {
  const s = senatintoriLightAt(12);
  assert.equal(s.phase, "day");
  assert.equal(s.isNight, false);
  assert.equal(s.nightGlow, 0, "yövalot pois päivällä");
  assert.equal(s.groundGlow, 1, "maan emissiivinen pohja täysillä");
  assert.equal(s.hemiIntensity, SENATINTORI_LIGHT_ANCHORS.hemiDay);
  assert.equal(s.sunIntensity, SENATINTORI_LIGHT_ANCHORS.sunDay);
  // Aurinko keskipäivällä: kallistettu max 60° (korjauskierros 7,
  // kohta 3), jotta pystysuorat pinnat saavat suuntavaloa —
  // suoraan päälaen yllä (90°) ne jäisivät pelkän hemisfäärin
  // varaan ja pilarit lukivat tasaisina laattoina. Zeniitissä
  // atsimuutti on määrittelemätön, joten kallistus putoaa
  // etelään (aurinko etelässä, valo kulkee pohjoiseen).
  assert.ok(Math.abs(s.sunDirection[0]) < 1e-9);
  assert.ok(Math.abs(s.sunDirection[1] + Math.sin(Math.PI / 3)) < 1e-9, "korkeus 60°");
  assert.ok(Math.abs(s.sunDirection[2] + Math.cos(Math.PI / 3)) < 1e-9, "etelästä pohjoiseen");
  assert.ok(Math.abs(Math.hypot(...s.sunDirection) - 1) < 1e-9, "yksikkövektori");
  assert.ok(s.skyColor[2] > s.skyColor[0], "taivas sininen");
  assert.equal(s.stars, 0);
});

test("yö: kuuvalo, hemi yöarvossa, yövalot täysillä, tähdet näkyvät", () => {
  const s = senatintoriLightAt(23);
  assert.equal(s.phase, "night");
  assert.equal(s.isNight, true);
  assert.equal(s.nightGlow, 1, "yövalot täysillä");
  assert.equal(s.groundGlow, 0, "maan emissiivinen pohja pois");
  assert.equal(s.hemiIntensity, SENATINTORI_LIGHT_ANCHORS.hemiNight);
  assert.ok(s.sunIntensity > 0 && s.sunIntensity <= SENATINTORI_LIGHT_ANCHORS.moonNight,
    `kuunvalo ${s.sunIntensity}`);
  assert.ok(s.stars > 0, "tähtiä");
  assert.ok(s.skyColor[0] < 0.1 && s.skyColor[2] < 0.2, "taivas tumma");
  // Aamu ja ilta ovat välitiloja: yövalot pois aamulla, osittain illalla.
  assert.equal(senatintoriLightAt(7.5).nightGlow, 0, "aamulla valot pois");
  const dusk = senatintoriLightAt(18.5);
  assert.equal(dusk.phase, "dusk");
  assert.ok(dusk.nightGlow > 0.5, `illalla valot syttyneet ${dusk.nightGlow}`);
  assert.ok(dusk.sunIntensity < SENATINTORI_LIGHT_ANCHORS.sunDay, "aurinko himmenee illalla");
});

test("auringon suunta seuraa kellonaikaa ja kiertää taivaan poikki", () => {
  // Ytimen akselikonventio tulee D14i:stä (atsimuutti
  // 2πh/24 + 0,85): aamulla aurinko on -x-suunnalla, joten
  // Babylonin valonsuunta (-sun) on +x; iltapäivällä suunta
  // on kääntynyt +z-puolelle. Tärkeintä on, että suunta
  // liikkuu kellonajan mukana eikä ole vakio.
  const morning = senatintoriLightAt(9);
  const afternoon = senatintoriLightAt(15);
  assert.ok(morning.sunDirection[0] > 0.5, `aamun suunta x ${morning.sunDirection[0]}`);
  assert.ok(afternoon.sunDirection[2] > 0.5, `iltapäivän suunta z ${afternoon.sunDirection[2]}`);
  assert.ok(morning.sunDirection[1] < 0 && afternoon.sunDirection[1] < 0, "aurinko ylhäällä");
  for (const h of [7.5, 9, 12, 15]) {
    const d = senatintoriLightAt(h).sunDirection;
    assert.ok(Math.abs(Math.hypot(...d) - 1) < 1e-9, `yksikkövektori klo ${h}`);
  }
});

test("hehkupisteet: 283 pistettä kirjaston metadatasta (28 lamppua + 20 puuvaloa + 163 nauhaa + 72 kehää)", () => {
  const world = createSenatintori();
  const points = senatintoriGlowPoints(world);
  // Huom: tehtävänannossa sanottu 281 on 2 vähemmän kuin
  // metadata sisältää — 283 on metadatan summa, ei kovakoodattu.
  const kinds = { lamp: 0, tree: 0, string: 0, carousel: 0 };
  for (const p of points) kinds[p.kind]++;
  assert.equal(kinds.lamp, 28, "lamppupallot");
  assert.equal(kinds.tree, 20, "puuvalot");
  assert.equal(kinds.string, 163, "valonauhan lamput");
  assert.equal(kinds.carousel, 72, "karusellin kehävalot");
  assert.equal(points.length, 283);
  for (const p of points) {
    assert.equal(p.position.length, 3);
    assert.ok(p.position.every(Number.isFinite), "äärelliset koordinaatit");
  }
  // Kaikki pisteet kirjaston alueella (osien rajoista laskettu).
  const objs = world.objects();
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const o of objs) {
    for (let i = 0; i < 3; i++) {
      mn[i] = Math.min(mn[i], o.bounds.min[i]);
      mx[i] = Math.max(mx[i], o.bounds.max[i]);
    }
  }
  for (const p of points) {
    assert.ok(p.position.every((v, i) => v >= mn[i] - 1 && v <= mx[i] + 1), "piste kirjaston alueella");
  }
  // Karusellin kehä: 2 rengasta, säteet 3,6 / 4,05 keskuksen (15, 11) ympärillä.
  const carousel = points.filter((p) => p.kind === "carousel");
  const radii = new Set(carousel.map((p) => Math.hypot(p.position[0] - 15, p.position[2] - 11).toFixed(2)));
  assert.deepEqual([...radii].sort(), ["3.60", "4.05"]);
  assert.throws(() => senatintoriGlowPoints(null), TypeError);
  assert.throws(() => senatintoriGlowPoints({}), TypeError);
});

test("yövalojen mesh: 8 kolmiota / piste, kaikki normaalit yksikköjä", () => {
  const world = createSenatintori();
  const points = senatintoriGlowPoints(world);
  const mesh = buildGlowPointMeshData(points);
  assert.equal(mesh.pointCount, 283);
  assert.equal(mesh.triangleCount, 283 * 8, "oktaedri 8 kolmiota / piste");
  assert.equal(mesh.indices.length, 283 * 8 * 3);
  assert.equal(mesh.positions.length, 283 * 8 * 3 * 3);
  assert.equal(mesh.normals.length, mesh.positions.length);
  for (let i = 0; i < mesh.normals.length; i += 3) {
    const len = Math.hypot(mesh.normals[i], mesh.normals[i + 1], mesh.normals[i + 2]);
    assert.ok(Math.abs(len - 1) < 1e-9, `normaali ${i / 3} yksikkö`);
  }
  // Indeksit peräkkäiset kolmikot (flat shading).
  for (let t = 0; t < mesh.triangleCount; t++) {
    assert.equal(mesh.indices[t * 3], t * 3);
    assert.equal(mesh.indices[t * 3 + 1], t * 3 + 1);
    assert.equal(mesh.indices[t * 3 + 2], t * 3 + 2);
  }
  assert.throws(() => buildGlowPointMeshData(points, 0), TypeError);
  assert.throws(() => buildGlowPointMeshData(null), TypeError);
});

test("kello: setPreset, setAuto ja advance vaihtavat tilaa", () => {
  const clock = createSenatintoriDayNight();
  assert.equal(clock.hour, 12);
  assert.equal(clock.phase, "day");
  assert.equal(clock.setPreset("yö"), true);
  assert.equal(clock.hour, 23);
  assert.equal(clock.state().nightGlow, 1);
  assert.equal(clock.setPreset("ei-ole"), false, "tuntematon esiasetus ei kelpaa");
  assert.equal(clock.hour, 23, "tunti ennallaan");
  assert.equal(clock.setHour(25), false, "virheellinen tunti hylätään");
  assert.equal(clock.hour, 23);
  assert.equal(clock.setHour(7.5), true);
  assert.equal(clock.phase, "day", "7.5 on päivää (aamu 5–7, päivä 7–17)");
  assert.equal(createSenatintoriDayNight({ hour: 6 }).phase, "dawn", "6 on aamunkoittoa");
  // Automaattikierto: 4 s * 0,25 h/s = 1 h eteenpäin.
  clock.setAuto(true);
  assert.equal(clock.hoursPerSecond, 0.25);
  clock.advance(4);
  assert.ok(Math.abs(clock.hour - 8.5) < 1e-9, `kello eteni ${clock.hour}`);
  clock.setAuto(false);
  assert.equal(clock.hoursPerSecond, 0);
  clock.advance(10);
  assert.ok(Math.abs(clock.hour - 8.5) < 1e-9, "pysähtyy kun kierto pois");
});

test("kallistus (korjauskierros 7, kohta 3): korkeus max 60°, atsimuutti säilyy, yksikkövektori", () => {
  const alt = ([, y]) => Math.asin(Math.max(-1, Math.min(1, y)));
  // Zeniitti (keskipäivä): putoaa etelään, korkeus 60°.
  const noon = tiltSunDirection([0, 1, 0]);
  assert.ok(Math.abs(Math.hypot(...noon) - 1) < 1e-9, "yksikkövektori");
  assert.ok(Math.abs(alt(noon) - Math.PI / 3) < 1e-9, `korkeus 60°, oli ${alt(noon)}`);
  assert.ok(Math.abs(noon[0]) < 1e-9 && Math.abs(noon[2] - 0.5) < 1e-9, "etelään");
  // Matala aurinko ei muutu: atsimuutti ja korkeus säilyvät.
  const low = tiltSunDirection([0.5, 0.2, 0.3]);
  const lowLen = Math.hypot(0.5, 0.2, 0.3);
  assert.ok(Math.abs(low[0] - 0.5 / lowLen) < 1e-9 && Math.abs(low[1] - 0.2 / lowLen) < 1e-9
    && Math.abs(low[2] - 0.3 / lowLen) < 1e-9, "matala suunta ennallaan");
  // Kaikilla esiasetuksilla kallistettu korkeus <= 60° ja yksikkövektori.
  for (const { hour } of Object.values(SENATINTORI_TIME_PRESETS)) {
    const d = senatintoriLightAt(hour).sunDirection;
    assert.ok(Math.abs(Math.hypot(...d) - 1) < 1e-9, `yksikkövektori klo ${hour}`);
    const toLight = [-d[0], -d[1], -d[2]];
    assert.ok(alt(toLight) <= Math.PI / 3 + 1e-9, `korkeus <= 60° klo ${hour}`);
  }
});

test("pilarit (korjauskierros 7, kohta 3): lieriöllä näkyvä varjostusgradientti kaikilla esiasetuksilla", () => {
  // Pylvään pinnan normaali kulmassa φ (etelä = 0): n = (sin φ, 0, cos φ).
  // Suuntavalon osuus = max(0, n·toLight). Ilman kallistusta
  // keskipäivän zeniitti antaa kaikille vaakasuorille normaaleille
  // 0 — lieriö lukee tasaisena laattana. Kallistuksen jälkeen
  // gradientti (kirkkain − himmein) on näkyvä joka esiasetuksella.
  const gradient = (toLight) => {
    let min = Infinity, max = -Infinity;
    for (let deg = 0; deg < 360; deg += 5) {
      const phi = deg * Math.PI / 180;
      const f = Math.max(0, Math.sin(phi) * toLight[0] + Math.cos(phi) * toLight[2]);
      min = Math.min(min, f); max = Math.max(max, f);
    }
    return max - min;
  };
  // Ennen korjausta: ytimen suunta keskipäivällä on zeniitti → gradientti 0.
  const coreNoon = lightAt(12).direction;
  assert.ok(gradient(coreNoon) < 1e-9, "ydin keskipäivällä: ei gradienttia (syy)");
  for (const [name, { hour }] of Object.entries(SENATINTORI_TIME_PRESETS)) {
    const d = senatintoriLightAt(hour).sunDirection;
    const g = gradient([-d[0], -d[1], -d[2]]);
    assert.ok(g >= 0.25, `${name} klo ${hour}: gradientti ${g.toFixed(3)} >= 0,25`);
  }
});

test("kellon taustavalo (korjauskierros 7, kohta 6): päivällä himmeä, yöllä kirkas", () => {
  assert.equal(clockBacklightEmissive(0), 0.15, "päivällä himmeä");
  assert.equal(clockBacklightEmissive(1), 1, "yöllä kirkas");
  assert.ok(Math.abs(clockBacklightEmissive(0.5) - 0.575) < 1e-9, "puolivälissä");
  assert.equal(clockBacklightEmissive(2), 1, "rajoitettu ylhäältä");
  assert.equal(clockBacklightEmissive(-1), 0.15, "rajoitettu alhaalta");
});
