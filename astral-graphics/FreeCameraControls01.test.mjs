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

test("two-finger centroid translation pans without changing pinch distance", async () => {
  const { createFreeCameraControls } = await import("./FreeCameraControls01.mjs");
  class Vec {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    addInPlace(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    scale(n) { return new Vec(this.x * n, this.y * n, this.z * n); }
  }
  const listeners = new Map();
  const canvas = {
    style: {}, clientHeight: 800, height: 800,
    addEventListener(name, fn) { listeners.set(name, fn); },
    removeEventListener(name) { listeners.delete(name); },
    setPointerCapture() {},
  };
  const camera = {
    position: new Vec(0, 20, 0), rotation: new Vec(),
    detachControl() {},
    getDirection(axis) { return axis.x === 1 ? new Vec(1, 0, 0) : new Vec(0, 0, 1); },
  };
  const controls = createFreeCameraControls({ canvas, camera, Babylon: { Vector3: Vec } });
  const fire = (name, data) => listeners.get(name)({ preventDefault() {}, pointerType: "touch", button: 0, ...data });
  fire("pointerdown", { pointerId: 1, clientX: 100, clientY: 100 });
  fire("pointerdown", { pointerId: 2, clientX: 200, clientY: 100 });
  fire("pointermove", { pointerId: 1, clientX: 110, clientY: 100 });
  fire("pointermove", { pointerId: 2, clientX: 210, clientY: 100 });
  assert.ok(camera.position.x > 0, "centroid movement translates the camera sideways");
  assert.ok(Math.abs(camera.position.z) < 1e-9, "constant finger distance does not dolly");
  const xAfterPan = camera.position.x;
  fire("pointermove", { pointerId: 1, clientX: 90, clientY: 100 });
  fire("pointermove", { pointerId: 2, clientX: 230, clientY: 100 });
  assert.ok(Math.abs(camera.position.x - xAfterPan) < 1e-9, "symmetric pinch has no net pan");
  assert.ok(camera.position.z > 0, "finger-distance change dollies forward");
  controls.dispose();
});

test("Babylon FreeCamera forward axis points toward its setTarget in the right-handed city scene", async () => {
  const { Babylon } = await import("./BabylonRuntime.mjs");
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const engine = new NullEngine();
  const scene = new Babylon.Scene(engine);
  scene.useRightHandedSystem = true;
  const camera = new Babylon.FreeCamera("free-camera-forward-test", new Babylon.Vector3(0, 0, 0), scene);
  const target = new Babylon.Vector3(0, 0, 10);
  camera.setTarget(target);
  const forward = camera.getDirection(new Babylon.Vector3(0, 0, -1));
  const towardTarget = forward.x * target.x + forward.y * target.y + forward.z * target.z;
  assert.ok(towardTarget > 0, `FreeCamera -Z points toward target (dot=${towardTarget})`);
  scene.dispose();
  engine.dispose();
});

test("Babylon FreeCamera rotation updates its real view direction without translating", async () => {
  const { Babylon } = await import("./BabylonRuntime.mjs");
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const engine = new NullEngine();
  const scene = new Babylon.Scene(engine);
  scene.useRightHandedSystem = true;
  const camera = new Babylon.FreeCamera("free-camera-rotation-test", new Babylon.Vector3(0, 0, 0), scene);
  camera.setTarget(new Babylon.Vector3(0, 0, 10));
  const beforePosition = camera.position.clone();
  const beforeDirection = camera.getDirection(new Babylon.Vector3(0, 0, -1)).normalize();
  freeCameraRotateInPlace(camera, 80, 0);
  const afterDirection = camera.getDirection(new Babylon.Vector3(0, 0, -1)).normalize();
  const dot = beforeDirection.x * afterDirection.x + beforeDirection.y * afterDirection.y + beforeDirection.z * afterDirection.z;
  assert.ok(dot < 0.99, "camera's rendered forward direction changes after rotation");
  assert.ok(camera.position.equals(beforePosition), "camera position remains fixed");
  scene.dispose();
  engine.dispose();
});
