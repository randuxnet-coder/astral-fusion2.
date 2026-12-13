import assert from "node:assert/strict";
import test from "node:test";
import { buildAstralPartGeometry } from "./NativeGeometryAdapter.mjs";
import { buildSenaatintoriPreset } from "./SenaatintoriPreset.mjs";
import {
  GROUND_EMISSIVE_FACTOR,
  isGroundBrightenedPart,
  groundEmissiveColor,
} from "./SenaatintoriGroundLight.mjs";

const byId = (scene, id) => scene.parts.find(p => p.sourceId === `senatintori:${id}`);

test("ground parts face upward: top vertices average a +y normal above 0.9", () => {
  const scene = buildSenaatintoriPreset();
  for (const id of ["terrain", "ground", "square:slab", "square:apron", "square:park:lawn"]) {
    const part = byId(scene, id);
    assert.ok(part, `${id} exists`);
    const geometry = buildAstralPartGeometry(part);
    const maxY = Math.max(...part.points.map(p => p[1]));
    const top = part.points.map((p, i) => (p[1] === maxY ? i : -1)).filter(i => i >= 0);
    assert.ok(top.length > 0, `${id} has top vertices`);
    const avgY = top.reduce((sum, i) => sum + geometry.normals[i * 3 + 1], 0) / top.length;
    assert.ok(avgY > 0.9, `${id} top normals average y=${avgY.toFixed(3)}, expected > 0.9`);
  }
});

test("isGroundBrightenedPart matches ground parts only", () => {
  const scene = buildSenaatintoriPreset();
  for (const id of [
    "terrain", "ground", "square:slab", "square:apron", "square:park:lawn",
    "square:park:path-ew:0", "square:park:path-ns:-85",
    "street:aleksanterinkatu:walk-north", "street:walk:kirkkokatu:south:2",
  ]) {
    const part = byId(scene, id);
    assert.ok(part, `${id} exists`);
    assert.equal(isGroundBrightenedPart(part), true, `${id} is a ground part`);
  }
  for (const id of [
    "street:aleksanterinkatu", "street:mariankatu",
    "cathedral:body", "city:south:west:body",
    "square:statue-figure:head", "market:tree:layer:1",
  ]) {
    const part = byId(scene, id);
    assert.ok(part, `${id} exists`);
    assert.equal(isGroundBrightenedPart(part), false, `${id} is not a ground part`);
  }
  assert.equal(isGroundBrightenedPart(null), false);
  assert.equal(isGroundBrightenedPart({}), false);
  assert.equal(isGroundBrightenedPart({ sourceId: "senatintori:ground" }), true);
  assert.equal(isGroundBrightenedPart({ sourceId: "senatintori:terrain" }), true);
  assert.equal(isGroundBrightenedPart({ sourceId: "dragon-instance:spine" }), false);
});

test("the ground emissive factor is 0.30 and scales the diffuse colour", () => {
  assert.equal(GROUND_EMISSIVE_FACTOR, 0.30);
  assert.deepEqual(
    groundEmissiveColor("#828486").map(v => Number(v.toFixed(4))),
    [130 / 255 * 0.30, 132 / 255 * 0.30, 134 / 255 * 0.30].map(v => Number(v.toFixed(4))),
  );
  assert.deepEqual(groundEmissiveColor("#ffffff"), [0.30, 0.30, 0.30]);
  assert.deepEqual(groundEmissiveColor("#000000"), [0, 0, 0]);
});
