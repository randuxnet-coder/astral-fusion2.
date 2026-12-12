import assert from "node:assert/strict";
import test from "node:test";
import { buildAstralGeometryData } from "./NativeGeometryAdapter.mjs";
import { buildSenaatintoriPreset } from "./SenaatintoriPreset.mjs";

test("builds a 76 by 62 metre XYZ plaza on a 77 by 63 vertex grid", () => {
  const scene = buildSenaatintoriPreset();
  assert.equal(scene.schema, "astral.senatintori.xyz.v1");
  assert.deepEqual(scene.field, { plazaWidth: 76, plazaDepth: 62, plazaCenter: [0, 0, 1] });
  assert.deepEqual(scene.grid, { x: 77, z: 63, step: 1, vertices: 77 * 63 });
  assert.equal(scene.parts[0].sourceId, "senatintori:terrain");
  assert.equal(scene.parts[0].points.length, 77 * 63);
  assert.equal(scene.parts[0].skin.faces.length, 76 * 62 * 2);
  assert.equal(scene.counts.stairs, 9);
  assert.equal(scene.counts.stalls, 39);
  assert.equal(scene.counts.lamps, 24);
  assert.equal(scene.counts.benches, 6);
  assert.equal(scene.counts.trees, 16);
  assert.equal(scene.counts.buildings, 14);
  assert.equal(scene.counts.signs, 7);
  assert.equal(scene.counts.crystals, 3);
  assert.equal(scene.counts.chunks, 6);
  // Astral z = -Space z: kirkko on pohjoisessa (-z), Aleksanterinkatu etelässä (+z).
  assert.ok(scene.bounds.min[2] < -140, "far-north buildings are inside the bounds");
  assert.ok(scene.bounds.max[2] > 130, "the southern ground is inside the bounds");
  assert.equal(scene.bounds.max[1], 54, "the cathedral cross tops the scene at 54 m");
});

test("the plaza slab is exactly 76 by 62 metres", () => {
  const scene = buildSenaatintoriPreset();
  const slab = scene.parts.find(p => p.sourceId === "senatintori:square:slab");
  const xs = slab.points.map(p => p[0]), zs = slab.points.map(p => p[2]);
  assert.equal(Math.max(...xs) - Math.min(...xs), 76);
  assert.equal(Math.max(...zs) - Math.min(...zs), 62);
});

test("the cathedral cross reaches 54 m and the main dome 47.04 m", () => {
  const scene = buildSenaatintoriPreset();
  const ymax = sourceId => Math.max(...scene.parts
    .find(p => p.sourceId === sourceId).points.map(p => p[1]));
  assert.equal(ymax("senatintori:cathedral:cross").toFixed(2), "54.00");
  assert.equal(ymax("senatintori:cathedral:dome").toFixed(2), "47.04");
  const statueTop = ymax("senatintori:square:statue-figure:head");
  assert.ok(statueTop > 9.5 && statueTop < 9.7, `statue top is ${statueTop}`);
  assert.equal(ymax("senatintori:square:carousel:roof").toFixed(2), "5.30");
});

test("every scene part passes the native XYZ mesh adapter and IDs are unique", () => {
  const scene = buildSenaatintoriPreset();
  const geometry = buildAstralGeometryData(scene.parts);
  assert.equal(geometry.length, scene.parts.length);
  assert.equal(new Set(geometry.map(p => p.sourceId)).size, geometry.length);
  assert.ok(geometry.every(p => p.solid && p.triangleCount > 0));
  assert.ok(geometry.every(p => p.normals.every(Number.isFinite)));
});

test("the top-down map and collision bounds derive from the same scene objects", () => {
  const scene = buildSenaatintoriPreset();
  const ids = new Set(scene.parts.map(p => p.sourceId));
  assert.ok(scene.mapFeatures.length > 0);
  assert.ok(scene.mapFeatures.every(f => ids.has(f.id.startsWith("senatintori:") ? f.id : `senatintori:${f.id}`) || ids.has(`senatintori:${f.id}`)));
  assert.ok(scene.colliders.some(c => c.id.startsWith("market:stall:")));
  assert.ok(scene.colliders.some(c => c.id.startsWith("cathedral:step:")));
  assert.equal(scene.mapFromSameGeometry, true);
});

test("every part belongs to exactly one chunk and chunk part lists match", () => {
  const scene = buildSenaatintoriPreset();
  const chunkIds = new Set(scene.chunks.map(c => c.id));
  assert.deepEqual([...chunkIds].sort(), ["etela", "ita", "kirkko", "lansi", "plaza", "pohjoinen"]);
  for (const part of scene.parts) {
    assert.ok(part.chunk === "always" || chunkIds.has(part.chunk), `part ${part.sourceId} has chunk ${part.chunk}`);
  }
  for (const chunk of scene.chunks) {
    assert.equal(chunk.partCount, chunk.partIds.length);
    assert.ok(chunk.partIds.every(id => scene.parts.some(p => p.sourceId === id && p.chunk === chunk.id)));
  }
  const counted = scene.chunks.reduce((n, c) => n + c.partCount, 0);
  const always = scene.parts.filter(p => p.chunk === "always").length;
  assert.equal(counted + always, scene.parts.length);
  assert.ok(scene.mapFeatures.every(f => f.chunkId === "always" || chunkIds.has(f.chunkId)));
});

test("crystals sit above the statue, the carousel roof and the main dome", () => {
  const scene = buildSenaatintoriPreset();
  assert.deepEqual(
    scene.crystals.map(c => [c.id, c.position]),
    [
      ["crystal:blue", [3, 10.5, 5]],
      ["crystal:gold", [15, 6.2, 11]],
      ["crystal:violet", [-16, 47.9, -72]],
    ],
  );
  for (const crystal of scene.crystals) {
    const part = scene.parts.find(p => p.sourceId === crystal.sourceId);
    assert.ok(part, `crystal part ${crystal.sourceId} exists`);
    assert.equal(part.kind, "crystal");
    assert.equal(part.chunk, "always");
    assert.equal(part.emissive, true);
    assert.equal(crystal.collectRadius, 2.5);
  }
  // Kristallit eivät ole törmäysesteitä: ne kerätään läheisyydestä lentäen.
  assert.ok(scene.colliders.every(c => !c.id.startsWith("crystal:")));
});

test("the default preset is daylight from Kit's model, not the night test image", () => {
  const scene = buildSenaatintoriPreset();
  assert.equal(scene.options.variant, "day");
  const byId = id => scene.parts.find(p => p.sourceId === `senatintori:${id}`);
  // Päivän paletti: vaalea maa/kivetys, valkoinen kirkko, keltaiset
  // rakennukset, vihreä kuusi. Yöpaletin tumma maa (#4a4540) ei saa vuotaa.
  assert.equal(byId("terrain").color, "#8a7f72");
  assert.equal(byId("ground").color, "#8a7f72");
  assert.equal(byId("square:slab").color, "#8a7f72");
  assert.equal(byId("cathedral:body").color, "#e8e4da");
  assert.equal(byId("city:south:west:body").color, "#d8b45c");
  assert.equal(byId("market:tree:layer:1").color, "#39704f");
  // Yövariantti säilyy valittavana, mutta ei ole oletus.
  const night = buildSenaatintoriPreset({ variant: "night" });
  assert.equal(night.options.variant, "night");
  assert.equal(night.parts.find(p => p.sourceId === "senatintori:terrain").color, "#4a4540");
  assert.equal(night.counts.parts, scene.counts.parts, "lighting must not change the part count");
});

test("keeps the Helsinki preset choices configurable", () => {
  const scene = buildSenaatintoriPreset({
    variant: "day", treeLights: "none", statue: "none",
  });
  assert.equal(scene.options.variant, "day");
  assert.equal(scene.counts.stalls, 39);
  assert.equal(scene.mapFeatures.some(f => f.id === "square:statue-base:0"), false);
  assert.equal(scene.mapFeatures.some(f => f.id === "market:tree:light:0"), false);
  assert.equal(scene.mapFeatures.some(f => f.id === "square:statue-figure:head"), false);
  const pedestal = buildSenaatintoriPreset({ statue: "pedestal" });
  assert.equal(pedestal.mapFeatures.some(f => f.id === "square:statue-base:0"), true);
  assert.equal(pedestal.mapFeatures.some(f => f.id === "square:statue-figure:head"), false);
  assert.throws(() => buildSenaatintoriPreset({ variant: "dusk" }), /Unknown Senaatintori lighting variant/);
  assert.throws(() => buildSenaatintoriPreset({ statue: "full-figure-only" }), /Invalid statue option/);
});
