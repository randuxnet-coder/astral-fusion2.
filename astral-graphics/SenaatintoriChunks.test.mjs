import assert from "node:assert/strict";
import test from "node:test";
import { buildSenaatintoriPreset } from "./SenaatintoriPreset.mjs";
import {
  CHUNK_VISIBILITY,
  applyChunkVisibility,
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

test("distance bands map to full, reduced and hidden", () => {
  assert.equal(lodForDistance(0), CHUNK_VISIBILITY.FULL);
  assert.equal(lodForDistance(120), CHUNK_VISIBILITY.FULL);
  assert.equal(lodForDistance(121), CHUNK_VISIBILITY.REDUCED);
  assert.equal(lodForDistance(220), CHUNK_VISIBILITY.REDUCED);
  assert.equal(lodForDistance(221), CHUNK_VISIBILITY.HIDDEN);
});

test("a camera above the plaza sees every chunk in full", () => {
  const scene = buildSenaatintoriPreset();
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
  const scene = buildSenaatintoriPreset();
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
  const scene = buildSenaatintoriPreset();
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
  const scene = buildSenaatintoriPreset();
  for (const camera of [PLAZA_CAMERA, SOUTH_CAMERA, EAST_CAMERA, [0, 5, -400], [-400, 80, 400]]) {
    const { visible } = visiblePartIds(scene, camera);
    assert.ok(scene.crystals.every(c => visible.has(c.sourceId)), `crystals visible from ${camera}`);
  }
});

test("rejects a missing preset or a non-finite camera position", () => {
  const scene = buildSenaatintoriPreset();
  assert.throws(() => selectChunkVisibility(null, PLAZA_CAMERA), /preset/);
  assert.throws(() => selectChunkVisibility(scene, [0, 1]), /camera position/);
  assert.throws(() => selectChunkVisibility(scene, [0, Number.NaN, 0]), /camera position/);
});

test("applyChunkVisibility toggles mesh visibility on a mounted city handle", () => {
  const scene = buildSenaatintoriPreset();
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
