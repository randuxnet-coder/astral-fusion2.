import assert from "node:assert/strict";
import { relocateCameraPose } from "./camera-relocation01.mjs";

const source = {
  yaw: 0.73,
  pitch: -0.21,
  roll: 0.08,
  focus: [4, 2, -3],
  distance: 18,
  zoom: 1.7,
  travel: true,
  eye: [10, 5, 7]
};
const before = structuredClone(source);
const next = relocateCameraPose(source, [125, -48, 260]);

assert.deepEqual(source, before, "source pose must not be mutated");
assert.deepEqual(next.eye, [125, 5, 260], "picked X/Z and original camera height");
for (const key of ["yaw", "pitch", "roll", "distance", "zoom"]) {
  assert.equal(next[key], source[key], key + " must be preserved");
}
assert.equal(next.travel, true);
const back = [
  -Math.sin(source.yaw) * Math.cos(source.pitch),
  Math.sin(source.pitch),
  Math.cos(source.yaw) * Math.cos(source.pitch)
];
const reconstructedEye = next.focus.map((value, index) => value + back[index] * next.distance);
for (let i = 0; i < 3; i++) assert.ok(Math.abs(reconstructedEye[i] - next.eye[i]) < 1e-10);

const fromFocusOnly = relocateCameraPose({ ...source, eye: null }, [31, 42]);
assert.deepEqual(fromFocusOnly.eye, [31, source.focus[1] + back[1] * source.distance, 42]);
assert.equal(relocateCameraPose(source, [1, Number.NaN]), null);
assert.equal(relocateCameraPose(source, [1, 2, 3, 4]), null);
assert.equal(relocateCameraPose(null, [1, 2]), null);

console.log("CAMERA-RELOCATE01 PASS");
