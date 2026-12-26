import assert from "node:assert/strict";
import { test } from "node:test";
import { createKarttapohjaControl } from "./KarttapohjaControl01.mjs";

const camera = {
  forward: { x: 0, z: 1 },
  right: { x: -1, z: 0 },
};

test("controller: keyboard and joystick resolve into one normalized world-space walk command", () => {
  const control = createKarttapohjaControl({ joystickResponse: (m) => m });
  control.setKey("KeyW", true);
  assert.deepEqual(control.readWalk(camera), {
    move: { x: 0, z: 1 }, manual: true, run: false,
  });
  control.setKey("KeyW", false);
  assert.equal(control.beginJoystick(7, {
    forward: camera.forward, right: camera.right,
  }), true);
  control.updateJoystick(7, 0.6, -0.8);
  const result = control.readWalk(camera);
  assert.ok(Math.abs(result.move.x + 0.6) < 1e-12);
  assert.ok(Math.abs(result.move.z - 0.8) < 1e-12);
  assert.equal(result.manual, true);
});

test("controller: one pointer owns the stick and release always returns neutral input", () => {
  const control = createKarttapohjaControl();
  assert.equal(control.beginJoystick(1, { forward: camera.forward, right: camera.right }), true);
  assert.equal(control.beginJoystick(2, { forward: camera.forward, right: camera.right }), false);
  assert.equal(control.updateJoystick(2, 1, 0), false);
  assert.equal(control.updateJoystick(1, 2, 0), true);
  assert.deepEqual(control.getJoystickState(), { active: true, pointerId: 1, x: 1, y: 0, basisSet: true });
  assert.equal(control.endJoystick(2), false);
  assert.equal(control.endJoystick(1), true);
  assert.deepEqual(control.readWalk(camera), {
    move: { x: 0, z: 0 }, manual: false, run: false,
  });
});

test("controller: drive mode uses the same keys and stick, with bounded throttle and steering", () => {
  const control = createKarttapohjaControl({ joystickResponse: (m) => m });
  control.setKey("KeyW", true);
  control.setKey("KeyD", true);
  assert.deepEqual(control.readDrive(), { throttle: 1, steer: 1, brake: false });
  control.beginJoystick(3, { forward: camera.forward, right: camera.right });
  control.updateJoystick(3, -1, 1);
  const mixed = control.readDrive();
  assert.ok(mixed.throttle >= -1 && mixed.throttle <= 1);
  assert.ok(mixed.steer >= -1 && mixed.steer <= 1);
  control.setKey("Space", true);
  assert.equal(control.readDrive().brake, true);
  control.reset();
  assert.deepEqual(control.readDrive(), { throttle: 0, steer: 0, brake: false });
});

test("controller: run is based on explicit modifier or deliberate full joystick deflection", () => {
  const control = createKarttapohjaControl({ joystickResponse: (m) => m });
  assert.equal(control.readWalk(camera).run, false);
  control.setKey("ShiftLeft", true);
  assert.equal(control.readWalk(camera).run, true);
  control.reset();
  control.beginJoystick(4, { forward: camera.forward, right: camera.right });
  control.updateJoystick(4, 0.95, 0);
  assert.equal(control.readWalk(camera).run, true);
});

test("controller: ladder and crane scalar axes share keyboard, joystick and held-button resolution", () => {
  const control = createKarttapohjaControl({ joystickResponse: (m) => m });
  control.setKey("KeyW", true);
  control.beginJoystick(9, { forward: camera.forward, right: camera.right });
  control.updateJoystick(9, 0.4, -0.5);
  assert.equal(control.readAxis({
    positiveKeys: ["KeyW"], negativeKeys: ["KeyS"], joystick: "-y",
  }), 1);
  assert.equal(control.readAxis({
    positiveKeys: ["KeyD"], negativeKeys: ["KeyA"], joystick: "x", extra: -0.2,
  }), 0.2);
  assert.equal(control.readAxis({ joystick: "x", extra: 2 }), 1);
});
