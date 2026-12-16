/**
 * SenaatintoriChunks-testit — kirjaston päällä (vaihe 1).
 *
 * Alkuperäinen testi käytti SenaatintoriPreset.mjs:ää, jota tässä
 * branchissa ei ole: karttapohja on PR #88:n kirjasto, ei preset.
 * Kirjasto muunnetaan preset-muotoon (chunks + parts + crystals)
 * sen omilla objects()/chunks()/crystals()-kutsuilla; lohkot,
 * rajat ja osien id:t ovat samat kuin presetissä (kirjasto on
 * generoitu siitä), joten odotukset säilyvät.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import {
  CHUNK_VISIBILITY,
  applyChunkVisibility,
  chunkLodDistance,
  lodForDistance,
  selectChunkVisibility,
  visiblePartIds,
} from "./SenaatintoriChunks.mjs";

// Kamera torin yllä: kaikki kuusi lohkoa ovat lähellä.
const PLAZA_CAMERA = [0, 25, 0];
// Kamera etelässä, 150 m päässä: pohjoinen lohko on kaukana, etelä lähellä.
const SOUTH_CAMERA = [0, 20, 150];
// Kamera kaukana idässä, korkealla.
const EAST_CAMERA = [400, 60, 0];

/** Kirjasto preset-muotoon: { chunks: [{id, bounds, partIds}], parts, crystals }. */
function libraryAsPreset(world = createSenatintori()) {
  const parts = world.objects();
  // 'always' EI ole chunks-listalla: selectChunkVisibility pitää sen
  // aina FULL-tilassa (kuten presetissä); muuten etäinen kamera
  // piilottaisi maaston ja kristallit sen rajauslaatikon etäisyyden takia.
  const chunks = world.chunks()
    .filter((c) => c.id !== "always")
    .map((c) => ({
      ...c,
      partIds: parts.filter((p) => p.chunk === c.id).map((p) => p.sourceId),
    }));
  return { chunks, parts, crystals: world.crystals() };
}

test("distance bands map to full, reduced and hidden", () => {
  assert.equal(lodForDistance(0), CHUNK_VISIBILITY.FULL);
  assert.equal(lodForDistance(120), CHUNK_VISIBILITY.FULL);
  assert.equal(lodForDistance(121), CHUNK_VISIBILITY.REDUCED);
  assert.equal(lodForDistance(220), CHUNK_VISIBILITY.REDUCED);
  assert.equal(lodForDistance(221), CHUNK_VISIBILITY.HIDDEN);
});

test("a camera above the plaza sees every chunk in full", () => {
  const scene = libraryAsPreset();
  const states = selectChunkVisibility(scene, PLAZA_CAMERA);
  assert.equal(states.get("always"), CHUNK_VISIBILITY.FULL);
  for (const chunk of scene.chunks) {
    assert.equal(states.get(chunk.id), CHUNK_VISIBILITY.FULL, chunk.id);
  }
  const { visible, hidden } = visiblePartIds(scene, PLAZA_CAMERA);
  assert.equal(hidden.size, 0);
  assert.equal(visible.size, scene.parts.length);
});

test("a far southern camera hides the north chunk and reduces the middle ones", () => {
  const scene = libraryAsPreset();
  const states = selectChunkVisibility(scene, SOUTH_CAMERA);
  assert.equal(states.get("etela"), CHUNK_VISIBILITY.FULL);
  assert.equal(states.get("pohjoinen"), CHUNK_VISIBILITY.HIDDEN);
  assert.equal(states.get("kirkko"), CHUNK_VISIBILITY.REDUCED);
  const { visible, hidden } = visiblePartIds(scene, SOUTH_CAMERA);
  const northIds = new Set(scene.chunks.find(c => c.id === "pohjoinen").partIds);
  assert.ok([...northIds].every(id => hidden.has(id)), "every northern part is hidden");
  assert.ok([...northIds].every(id => !visible.has(id)));
  assert.ok(hidden.size > northIds.size, "reduced chunks also hide detail parts");
});

test("reduced LOD hides detail kinds but keeps structures and crystals", () => {
  // Kamera 200 m idässä: kirkko on kevennetyllä etäisyydellä, länsi piilossa.
  const scene = libraryAsPreset();
  const camera = [200, 40, 0];
  const states = selectChunkVisibility(scene, camera);
  assert.equal(states.get("kirkko"), CHUNK_VISIBILITY.REDUCED);
  assert.equal(states.get("lansi"), CHUNK_VISIBILITY.HIDDEN);
  const { visible, hidden } = visiblePartIds(scene, camera);
  const detailHidden = scene.parts.filter(p => hidden.has(p.sourceId));
  assert.ok(detailHidden.length > 0);
  assert.ok(detailHidden.every(p => p.chunk !== "always"), "always-loaded parts stay visible");
  assert.ok(detailHidden.some(p => p.kind === "window"), "windows are detail parts");
  assert.ok(scene.crystals.every(c => visible.has(c.sourceId)), "crystals are always visible");
  assert.ok(visible.has("senatintori:terrain"), "terrain stays visible");
  assert.ok(visible.has("senatintori:cathedral:body"), "the cathedral body stays visible when reduced");
  assert.ok(hidden.has("senatintori:cathedral:window-front:0"), "cathedral windows hide when reduced");
  assert.ok(hidden.has("senatintori:cathedral:cross"), "the gold cross is a detail part and hides when reduced");
});

test("crystals are always visible from any camera position", () => {
  const scene = libraryAsPreset();
  for (const camera of [PLAZA_CAMERA, SOUTH_CAMERA, EAST_CAMERA, [0, 5, -400], [-400, 80, 400]]) {
    const { visible } = visiblePartIds(scene, camera);
    assert.ok(scene.crystals.every(c => visible.has(c.sourceId)), `crystals visible from ${camera}`);
  }
});

test("far fill blocks stay visible from a camera next to them", () => {
  const scene = libraryAsPreset();
  // Kamera itäisten täytekorttelien vieressä: itä lohko täysi.
  const east = visiblePartIds(scene, [150, 10, 0]);
  assert.equal(east.states.get("ita"), CHUNK_VISIBILITY.FULL);
  assert.ok(east.visible.has("senatintori:city:fill:29:body"), "fill block at (75, -56) is visible from the east");
  assert.ok(east.visible.has("senatintori:street:tram-track-branch:0:rail:0"), "Mariankatu track is visible from the east");
  assert.ok(east.visible.has("senatintori:street:tram-track-branch:0:bed"), "Mariankatu track bed is visible from the east");
  // Kamera luoteisten korttelien vieressä: länsi ja pohjoinen täysi.
  const northWest = visiblePartIds(scene, [-150, 10, -120]);
  assert.equal(northWest.states.get("lansi"), CHUNK_VISIBILITY.FULL);
  assert.equal(northWest.states.get("pohjoinen"), CHUNK_VISIBILITY.FULL);
  assert.ok(northWest.visible.has("senatintori:city:fill:22:body"), "fill block at (-75, -56) is visible from the north-west");
  assert.ok(northWest.visible.has("senatintori:city:fill:40:body"), "far-north fill block is visible from the north-west");
  // Kamera eteläisten korttelien vieressä: etelä täysi, puisto näkyvissä.
  const south = visiblePartIds(scene, [0, 10, 130]);
  assert.equal(south.states.get("etela"), CHUNK_VISIBILITY.FULL);
  assert.ok(south.visible.has("senatintori:square:park:lawn"), "the Esplanade lawn is visible from the south");
  assert.ok(south.visible.has("senatintori:square:crane:mast-lattice"), "the crane lattice mast is visible from the south");
});

test("reduced LOD hides the new small detail kinds but keeps structures", () => {
  const scene = libraryAsPreset();
  const camera = [200, 40, 0];
  const { visible, hidden } = visiblePartIds(scene, camera);
  assert.ok(hidden.has("senatintori:square:person:0:body"), "people hide when reduced");
  assert.ok(hidden.has("senatintori:market:light-string:0"), "light strings hide when reduced");
  assert.ok(visible.has("senatintori:city:fill:0:body"), "fill blocks stay visible when reduced");
  assert.ok(visible.has("senatintori:street:catenary:0:mast"), "catenary poles stay visible when reduced");
});

test("focusPosition: korkealta yleiskatsauskameralta katsottavat lohkot pysyvät näkyvissä", () => {
  // Korjauskierros 2026-12-15, kohta 5: paikkaan perustuva LOD
  // piilotti kirkon oletusnäkymästä (etäisyys 225 m -> hidden) ja
  // lähes koko kaupungin ylhäältä-näkymästä (240–262 m), vaikka
  // lohkot olivat kuvan keskellä — siksi seinät "puuttuivat".
  // Katsomispisteeseen (kameran target) mitattuna ne pysyvät.
  const scene = libraryAsPreset();
  const overview = selectChunkVisibility(scene, [0, 120, 185], { focusPosition: [0, 5, -10] });
  assert.equal(overview.get("kirkko"), CHUNK_VISIBILITY.FULL);
  assert.equal(overview.get("pohjoinen"), CHUNK_VISIBILITY.FULL);
  assert.equal(overview.get("plaza"), CHUNK_VISIBILITY.FULL);
  const topDown = selectChunkVisibility(scene, [0, 265, 5], { focusPosition: [0, 0, -5] });
  for (const chunk of scene.chunks) {
    assert.equal(topDown.get(chunk.id), CHUNK_VISIBILITY.FULL, `${chunk.id} ylhäältä`);
  }
  // Ilman focusPositionia käytös on ennallaan (paikkaan perustuva):
  // oletusnäkymästä kirkko piiloutuu — tämä on se vanha vika, joka
  // korjataan antamalla focus demossa, ei muuttamalla oletusta.
  const unfocused = selectChunkVisibility(scene, [0, 120, 185]);
  assert.equal(unfocused.get("kirkko"), CHUNK_VISIBILITY.HIDDEN);
  assert.equal(unfocused.get("pohjoinen"), CHUNK_VISIBILITY.HIDDEN);
  // focusPosition kulkee visiblePartIds/applyChunkVisibility läpi.
  const { visible } = visiblePartIds(scene, [0, 265, 5], { focusPosition: [0, 0, -5] });
  assert.ok(visible.has("senatintori:cathedral:body"), "kirkko näkyvissä ylhäältä focusilla");
  assert.ok(visible.has("senatintori:city:south:middle:body"), "etelärakennus näkyvissä ylhäältä focusilla");
  assert.throws(() => selectChunkVisibility(scene, [0, 120, 185], { focusPosition: [0, 1] }), /focus position/);
  assert.throws(() => selectChunkVisibility(scene, [0, 120, 185], { focusPosition: [0, Number.NaN, 0] }), /focus position/);
});

test("rejects a missing preset or a non-finite camera position", () => {
  const scene = libraryAsPreset();
  assert.throws(() => selectChunkVisibility(null, PLAZA_CAMERA), /preset/);
  assert.throws(() => selectChunkVisibility(scene, [0, 1]), /camera position/);
  assert.throws(() => selectChunkVisibility(scene, [0, Number.NaN, 0]), /camera position/);
});

test("applyChunkVisibility toggles mesh visibility on a mounted city handle", () => {
  const scene = libraryAsPreset();
  const meshes = new Map();
  const handle = {
    get(sourceId) {
      if (!meshes.has(sourceId)) meshes.set(sourceId, { mesh: { isVisible: true }, lineMesh: null });
      return meshes.get(sourceId);
    },
  };
  const south = applyChunkVisibility(handle, scene, SOUTH_CAMERA);
  assert.ok(south.hidden > 0);
  assert.equal(south.visible + south.hidden, scene.parts.length);
  const northMesh = meshes.get(scene.chunks.find(c => c.id === "pohjoinen").partIds[0]).mesh;
  assert.equal(northMesh.isVisible, false);
  const crystalMesh = meshes.get("senatintori:crystal:blue").mesh;
  assert.equal(crystalMesh.isVisible, true);
  const plaza = applyChunkVisibility(handle, scene, PLAZA_CAMERA);
  assert.equal(plaza.hidden, 0);
  assert.ok([...meshes.values()].every(item => item.mesh.isVisible), "returning restores visibility");
  assert.throws(() => applyChunkVisibility(null, scene, PLAZA_CAMERA), /mounted city parts handle/);
});

test("chunkLodDistance: kameran vieressä oleva lohko ei piiloudu, vaikka katse on kaukana", () => {
  // Korjauskierros 2026-12-15 (2), kohta 5: pelkkä focus-etäisyys
  // piilotti kameran takana olevan lohkon. Kamera pohjoisrakennuksen
  // vieressä (-16, 10, -120), katse etelään (0, 50, 130): focusista
  // pohjoiseen lohkoon on ~220 m (hidden), kamerasta 0 m (full) —
  // minimi pitää sen näkyvissä. Kaukana molemmista oleva lohko
  // piiloutuu yhä.
  const scene = libraryAsPreset();
  const north = scene.chunks.find((c) => c.id === "pohjoinen");
  assert.ok(chunkLodDistance([-16, 10, -120], [0, 50, 130], north.bounds) < 120,
    "kamera pohjoislohkon sisällä -> etäisyys pieni");
  const states = selectChunkVisibility(scene, [-16, 10, -120], { focusPosition: [0, 50, 130] });
  assert.equal(states.get("pohjoinen"), CHUNK_VISIBILITY.FULL,
    "pohjoinen näkyvissä kameran vieressä, vaikka focus on etelässä");
  const { visible } = visiblePartIds(scene, [-16, 10, -120], { focusPosition: [0, 50, 130] });
  assert.ok(visible.has("senatintori:city:far-north:middle:body"),
    "Säätytalo näkyvissä kameran vieressä");
  // Kaukana molemmista: kamera ja focus idässä -> länsi piilossa.
  const farEast = selectChunkVisibility(scene, [400, 60, 0], { focusPosition: [400, 60, 0] });
  assert.equal(farEast.get("lansi"), CHUNK_VISIBILITY.HIDDEN);
  // Seinäkasvot läheltä: kamera eteläisen rakennuksen vieressä
  // (0, 10, 62) — etelälohko on full myös focusilla torin keskellä.
  const southWall = selectChunkVisibility(scene, [0, 10, 62], { focusPosition: [0, 7, 0] });
  assert.equal(southWall.get("etela"), CHUNK_VISIBILITY.FULL);
});
