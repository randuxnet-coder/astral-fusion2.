/**
 * SenaatintoriGroundLight-testit — kirjaston päällä (vaihe 1).
 *
 * Alkuperäinen testi käytti SenaatintoriPreset.mjs:ää +
 * NativeGeometryAdapteria, joita tässä branchissa ei ole:
 * karttapohja on PR #88:n kirjasto. Maan osien yläpintojen
 * normaalit lasketaan suoraan kirjaston faces()-kolmioista
 * (ristitulo, ei adapteria); osien id:t ovat samat kuin presetissä.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import {
  GROUND_EMISSIVE_FACTOR,
  isGroundBrightenedPart,
  groundEmissiveColor,
} from "./SenaatintoriGroundLight.mjs";

function faceNormal(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

test("ground parts face upward: top faces average a +y normal above 0.9", () => {
  const world = createSenatintori();
  const faces = world.faces();
  const byId = new Map(world.objects().map((o) => [o.sourceId, o]));
  for (const id of ["terrain", "ground", "square:slab", "square:apron", "square:park:lawn"]) {
    const sourceId = `senatintori:${id}`;
    const part = byId.get(sourceId);
    assert.ok(part, `${id} exists`);
    const maxY = part.bounds.max[1];
    // Yläpinta = kolmio, jonka kaikki kärjet ovat osan maksimikorkeudella.
    const topNormals = faces
      .filter((f) => f.sourceId === sourceId && f.v.every((p) => Math.abs(p[1] - maxY) < 1e-9))
      .map((f) => faceNormal(f.v[0], f.v[1], f.v[2]));
    assert.ok(topNormals.length > 0, `${id} has top faces`);
    const avgY = topNormals.reduce((sum, n) => sum + n[1], 0) / topNormals.length;
    assert.ok(avgY > 0.9, `${id} top normals average y=${avgY.toFixed(3)}, expected > 0.9`);
  }
});

test("isGroundBrightenedPart matches ground parts only", () => {
  const world = createSenatintori();
  const byId = (id) => world.objects().find((p) => p.sourceId === `senatintori:${id}`);
  for (const id of [
    "ground", "square:slab", "square:apron", "square:park:lawn",
    "square:park:path-ew:0", "square:park:path-ns:-85",
    "street:aleksanterinkatu:walk-north", "street:walk:kirkkokatu:south:2",
  ]) {
    const part = byId(id);
    assert.ok(part, `${id} exists`);
    assert.equal(isGroundBrightenedPart(part), true, `${id} is a ground part`);
  }
  for (const id of [
    "street:aleksanterinkatu", "street:mariankatu",
    "cathedral:body", "city:south:west:body",
    "square:statue-figure:head", "market:tree:layer:1",
  ]) {
    const part = byId(id);
    assert.ok(part, `${id} exists`);
    assert.equal(isGroundBrightenedPart(part), false, `${id} is not a ground part`);
  }
  assert.equal(isGroundBrightenedPart(null), false);
  assert.equal(isGroundBrightenedPart({}), false);
  assert.equal(isGroundBrightenedPart({ sourceId: "senatintori:ground" }), true);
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
  // Vaalennettu maa (korjauskierros 2026-12-15, kohta 2): emissio
  // skaalautuu samalla kertoimella vaaleasta väristä, joten pohja
  // on nyt selvästi kirkkaampi kuin harmaalla #828486:lla.
  const light = groundEmissiveColor("#c9c4b8");
  assert.ok(light.every((v) => v > 0.21), `vaalean maan emissio ${light}`);
  assert.deepEqual(
    groundEmissiveColor("#c9c4b8").map(v => Number(v.toFixed(4))),
    [201 / 255 * 0.30, 196 / 255 * 0.30, 184 / 255 * 0.30].map(v => Number(v.toFixed(4))),
  );
  assert.deepEqual(
    groundEmissiveColor("#d6cfc0").map(v => Number(v.toFixed(4))),
    [214 / 255 * 0.30, 207 / 255 * 0.30, 192 / 255 * 0.30].map(v => Number(v.toFixed(4))),
  );
});
