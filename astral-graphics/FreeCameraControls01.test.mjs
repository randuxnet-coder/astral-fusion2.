import assert from "node:assert/strict";
import test from "node:test";
import {
  FREE_CAMERA_ROTATION_LIMIT, freeCameraDollyDelta, freeCameraPanDelta,
  freeCameraPanScale, freeCameraRotateInPlace,
} from "./FreeCameraControls01.mjs";

test("one-finger rotation changes orientation only, never camera position", () => {
  const camera = { rotation: { x: 0.2, y: 0.8, z: 0 }, position: { x: 12, y: 4, z: -9 } };
  const before = { ...camera.position };
  const yaw = camera.rotation.y;
  freeCameraRotateInPlace(camera, 60, -18);
  assert.notEqual(camera.rotation.y, yaw);
  assert.deepEqual(camera.position, before);
});

test("pitch is clamped before the camera can flip over", () => {
  const camera = { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 2, z: 0 } };
  freeCameraRotateInPlace(camera, 0, 100000);
  assert.equal(camera.rotation.x, FREE_CAMERA_ROTATION_LIMIT);
});

test("two-finger pan translates camera in world-up and horizontal camera-right only", () => {
  const delta = freeCameraPanDelta({ x: 1, y: 0.8, z: 0 }, 10, -20, 0.1);
  assert.ok(Math.abs(delta.x - 1) < 1e-12);
  assert.equal(delta.y, 2);
  assert.equal(delta.z, 0);
});

test("pan sensitivity scales with camera altitude but remains bounded", () => {
  const low = freeCameraPanScale(2, 800);
  const high = freeCameraPanScale(100000, 800);
  assert.ok(high > low);
  assert.ok(high <= 0.12);
});

test("pinch dolly is independent of centroid pan and moves along view direction", () => {
  const toward = freeCameraDollyDelta({ x: 0, y: 0, z: 1 }, 100, 120, 20);
  const away = freeCameraDollyDelta({ x: 0, y: 0, z: 1 }, 120, 100, 20);
  assert.ok(toward.z > 0);
  assert.ok(away.z < 0);
  assert.equal(toward.x, 0);
  assert.equal(toward.y, 0);
});

test("invalid pinch distances do not move the camera", () => {
  assert.deepEqual(freeCameraDollyDelta({ x: 1, y: 0, z: 0 }, 0, 10, 4), { x: 0, y: 0, z: 0 });
});
