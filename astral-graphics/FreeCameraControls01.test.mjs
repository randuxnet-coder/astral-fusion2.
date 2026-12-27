import assert from "node:assert/strict";
import test from "node:test";
import {
  FREE_CAMERA_MAX_RADIUS, FREE_CAMERA_MIN_RADIUS,
  freeCameraDollyRadius, freeCameraPanScale,
} from "./FreeCameraControls01.mjs";

test("pinch dolly moves physically toward and away from the view target", () => {
  assert.equal(freeCameraDollyRadius(100, 100, 200), 50);
  assert.equal(freeCameraDollyRadius(100, 200, 100), 200);
});

test("dolly distance is bounded only by practical near/far safety limits", () => {
  assert.equal(freeCameraDollyRadius(1, 1, 10000), FREE_CAMERA_MIN_RADIUS);
  assert.equal(freeCameraDollyRadius(90000, 1, 0.001), FREE_CAMERA_MAX_RADIUS);
});

test("pan sensitivity grows slowly and remains bounded at great distances", () => {
  const near = freeCameraPanScale(2, 800);
  const far = freeCameraPanScale(100000, 800);
  assert.ok(far > near);
  assert.ok(far <= 0.12);
  assert.ok(near > 0);
});
