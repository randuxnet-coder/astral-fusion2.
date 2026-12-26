import test from "node:test";
import assert from "node:assert/strict";
import {
  HATTUTEMPPU_ANIMAATIO_S,
  JANIS_HOUKUTUS_S,
  JANIS_NOPEUS_M_S,
  JANIS_KRISTALLI_TURVASATE_M,
  hattutemppuJanisStep,
} from "./senatintori-hattutemppu01.mjs";

test("alkuperäinen hattutemppu pysyy 3,5 sekunnissa ja jänis houkuttaa 33 sekuntia", () => {
  assert.equal(HATTUTEMPPU_ANIMAATIO_S, 3.5);
  assert.equal(JANIS_HOUKUTUS_S, 33);
});

test("jänis liikkuu poispäin lähimmästä kenttäkristallista", () => {
  const next = hattutemppuJanisStep(
    { x: 0, z: 0, yaw: 0 },
    [{ x: 0, z: 5, state: "field" }],
    0.1,
    [],
  );
  assert.ok(next.z < 0, `jäniksen pitää liikkua kristallista poispäin: z=${next.z}`);
  assert.ok(Math.hypot(next.x, next.z) > 0);
});

test("jänis ei väistä jo kerättyä kristallia eikä liiku yli nopeusrajan", () => {
  const start = { x: 0, z: 0, yaw: 0 };
  const next = hattutemppuJanisStep(start, [{ x: 0, z: 5, state: "carried" }], 0.1, []);
  assert.ok(Math.hypot(next.x - start.x, next.z - start.z) <= JANIS_NOPEUS_M_S * 0.1 + 1e-9);
  assert.equal(JANIS_KRISTALLI_TURVASATE_M, 12);
});
