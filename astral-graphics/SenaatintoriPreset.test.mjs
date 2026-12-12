import assert from "node:assert/strict";
import test from "node:test";
import { buildAstralGeometryData } from "./NativeGeometryAdapter.mjs";
import { buildSenaatintoriPreset } from "./SenaatintoriPreset.mjs";

test("builds a native 90 by 60 metre XYZ plaza and real stair geometry", () => {
  const scene=buildSenaatintoriPreset();
  assert.equal(scene.schema,"astral.senatintori.xyz.v1");
  assert.deepEqual(scene.grid,{x:91,z:61,step:1,vertices:91*61});
  assert.equal(scene.parts[0].sourceId,"senatintori:terrain");
  assert.equal(scene.parts[0].points.length,91*61);
  assert.equal(scene.parts[0].skin.faces.length,90*60*2);
  assert.equal(scene.counts.stairs,9);
  assert.equal(scene.counts.stalls,12);
});

test("every scene part passes the native XYZ mesh adapter and IDs are unique", () => {
  const scene=buildSenaatintoriPreset();
  const geometry=buildAstralGeometryData(scene.parts);
  assert.equal(geometry.length,scene.parts.length);
  assert.equal(new Set(geometry.map(p=>p.sourceId)).size,geometry.length);
  assert.ok(geometry.every(p=>p.solid&&p.triangleCount>0));
  assert.ok(geometry.every(p=>p.normals.every(Number.isFinite)));
});

test("the top-down map and collision bounds derive from the same scene objects", () => {
  const scene=buildSenaatintoriPreset();
  const ids=new Set(scene.parts.map(p=>p.sourceId));
  assert.ok(scene.mapFeatures.length>0);
  assert.ok(scene.mapFeatures.every(f=>ids.has(f.id.startsWith("senatintori:")?f.id:`senatintori:${f.id}`)||ids.has(`senatintori:${f.id}`)));
  assert.ok(scene.colliders.some(c=>c.id.startsWith("market:stall:")));
  assert.ok(scene.colliders.some(c=>c.id.startsWith("cathedral:step:")));
  assert.equal(scene.mapFromSameGeometry,true);
});

test("keeps the proposed Helsinki preset choices configurable", () => {
  const scene=buildSenaatintoriPreset({
    variant:"day",stalls:8,treeLights:"none",statue:"none",lamps:6,bareTrees:4,
  });
  assert.equal(scene.options.variant,"day");
  assert.equal(scene.counts.stalls,8);
  assert.equal(scene.mapFeatures.some(f=>f.id==="square:statue-plinth"),false);
  assert.equal(scene.mapFeatures.some(f=>f.id==="market:tree:light:0"),false);
  assert.throws(()=>buildSenaatintoriPreset({stalls:10}),/8 or 12/);
});
