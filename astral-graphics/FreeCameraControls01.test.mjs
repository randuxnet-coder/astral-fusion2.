import assert from "node:assert/strict";
import test from "node:test";
import {
  FREE_CAMERA_MAX_RADIUS, FREE_CAMERA_MIN_RADIUS,
  freeCameraDollyRadius, freeCameraPanScale, freeCameraRotateInPlace,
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


test("one-finger rotation changes direction without moving camera position", () => {
  const camera = {
    alpha: 0.8, beta: 1.1, radius: 25,
    target: { x: 10, y: 4, z: -7 },
    position: { x: 0, y: 0, z: 0 },
    getViewMatrix() {
      const sinBeta = Math.sin(this.beta);
      this.position = {
        x: this.target.x + this.radius * Math.cos(this.alpha) * sinBeta,
        y: this.target.y + this.radius * Math.cos(this.beta),
        z: this.target.z + this.radius * Math.sin(this.alpha) * sinBeta,
      };
    },
  };
  camera.getViewMatrix();
  camera.position.clone = function () { return { x: this.x, y: this.y, z: this.z }; };
  const before = { ...camera.position };
  const oldAlpha = camera.alpha;
  freeCameraRotateInPlace(camera, 60, -18, 0.0045);
  assert.notEqual(camera.alpha, oldAlpha);
  assert.ok(Math.abs(camera.position.x - before.x) < 1e-9);
  assert.ok(Math.abs(camera.position.y - before.y) < 1e-9);
  assert.ok(Math.abs(camera.position.z - before.z) < 1e-9);
});
