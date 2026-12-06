import test from "node:test";
import assert from "node:assert/strict";
import {
  PUPU_REACTOR_COORDINATES,
  mapPupupeliDistanceToReactor,
  mapPupupeliPointToReactor,
  mapPupupeliRootToReactor
} from "./pupupeli-reactor-coordinate-map.mjs";

test("playfield center maps to reactor scene origin", () => {
  assert.deepEqual(mapPupupeliPointToReactor([0, 0, 12]), [0, 0, 0]);
  assert.equal(PUPU_REACTOR_COORDINATES.status, "INITIAL_VISUAL_MAPPING_NOT_DEVICE_VALIDATED");
});

test("game distances and character scales use the same visual scale", () => {
  assert.equal(mapPupupeliDistanceToReactor(8), 0.64);
  assert.deepEqual(mapPupupeliRootToReactor({
    position: [1, 0.5, 13.15], rotation: [0, 0, 0, 1], scale: [1, 1, 1]
  }), {
    position: [0.08, 0.04, 0.092], rotation: [0, 0, 0, 1], scale: [0.08, 0.08, 0.08]
  });
});

test("coordinate map rejects malformed vectors and distances", () => {
  assert.throws(() => mapPupupeliPointToReactor([0, 1]), /point-invalid/);
  assert.throws(() => mapPupupeliDistanceToReactor(0), /distance-invalid/);
  assert.throws(() => mapPupupeliRootToReactor({ position: [0, 0, 0], scale: [0, 1, 1] }), /scale-invalid/);
});
