import assert from "node:assert/strict";
import { test } from "node:test";
import { createWizardWalkControl } from "./WizardWalkControl01.mjs";

const camera = { forward: { x: 0, z: 1 }, right: { x: 1, z: 0 } };

test("näppäimet tuottavat kameran suuntaisen kävelyn", () => {
  const c = createWizardWalkControl();
  c.keyDown("KeyW");
  assert.deepEqual(c.read(camera), { move: { x: 0, z: 1 }, active: true, run: false });
  c.keyUp("KeyW");
  assert.deepEqual(c.read(camera).move, { x: 0, z: 0 });
});

test("paikalliset akselit yhdistävät näppäimet ja analogisen joystickin", () => {
  const c = createWizardWalkControl({ response: (m) => m * m });
  c.keyDown("KeyW");
  c.keyDown("KeyD");
  assert.deepEqual(c.readAxes(), { x: 1, y: 1, active: true, run: false });
  c.keyUp("KeyW");
  c.keyUp("KeyD");
  c.pointerDown(21);
  c.pointerMove(21, 0.5, -0.5);
  const axes = c.readAxes();
  const expected = Math.hypot(0.5, 0.5) * 0.5;
  assert.ok(Math.abs(axes.x - expected) < 1e-12);
  assert.ok(Math.abs(axes.y - expected) < 1e-12);
  assert.equal(axes.active, true);
  c.reset();
  assert.deepEqual(c.readAxes(), { x: 0, y: 0, active: false, run: false });
});

test("yksi kosketusosoitin omistaa joystickin vapautukseen asti", () => {
  const c = createWizardWalkControl();
  assert.equal(c.pointerDown(12), true);
  assert.equal(c.pointerDown(13), false);
  assert.equal(c.pointerMove(13, 1, 0), false);
  assert.equal(c.pointerMove(12, 0, -1), true);
  assert.deepEqual(c.read(camera).move, { x: 0, z: 1 });
  assert.equal(c.pointerUp(13), false);
  assert.equal(c.pointerUp(12), true);
  assert.deepEqual(c.read(camera), { move: { x: 0, z: 0 }, active: false, run: false });
});

test("yhdistetty syöte normalisoidaan eikä vinokävely nopeudu", () => {
  const c = createWizardWalkControl();
  c.keyDown("KeyW");
  c.keyDown("KeyD");
  const { move } = c.read(camera);
  assert.ok(Math.abs(Math.hypot(move.x, move.z) - 1) < 1e-12);
});

test("kosketusvaste, juoksu ja reset ovat deterministisiä", () => {
  const c = createWizardWalkControl({ response: (m) => m * m });
  c.pointerDown(2);
  c.pointerMove(2, 0.5, 0);
  assert.ok(Math.abs(c.read(camera).move.x - 0.25) < 1e-12);
  c.pointerMove(2, 1, 0);
  assert.equal(c.read(camera).run, true);
  c.reset();
  assert.deepEqual(c.getState(), { pointerId: null, x: 0, y: 0, keys: [] });
});

test("väärä osoitin ei voi vapauttaa aktiivista kosketusta", () => {
  const c = createWizardWalkControl();
  c.pointerDown(4);
  c.pointerMove(4, 0.4, 0.2);
  assert.equal(c.pointerUp(5), false);
  assert.equal(c.getState().pointerId, 4);
});

test("legacy-lukijat ja ohjain käyttävät samaa näppäinjoukkoa", () => {
  const c = createWizardWalkControl();
  assert.ok(c.keys instanceof Set);
  c.keyDown("KeyW");
  assert.equal(c.keys.has("KeyW"), true);
  c.keys.add("KeyA");
  const move = c.read(camera).move;
  assert.ok(Math.abs(move.x + Math.SQRT1_2) < 1e-12);
  assert.ok(Math.abs(move.z - Math.SQRT1_2) < 1e-12);
  c.reset();
  assert.equal(c.keys.size, 0);
});
