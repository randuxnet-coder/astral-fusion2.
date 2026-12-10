import test from "node:test";
import assert from "node:assert/strict";
import { createSeikkaFlightState, stepSeikkaFlight, SEIKKA_FLIGHT01 } from "./flight01.mjs";

test("flight lesson starts grounded at the requested XYZ position", () => {
  const state = createSeikkaFlightState({ position: [2, 1.5, -3], heading: Math.PI / 2 });
  assert.deepEqual(state.position, [2, 1.5, -3]); assert.equal(state.phase, "grounded");
  assert.equal(state.completed, false);
});
test("takeoff requires runway speed and an explicit takeoff input", () => {
  let state = createSeikkaFlightState();
  state = stepSeikkaFlight(state, { takeoff: true }, 1 / 60); assert.equal(state.phase, "grounded");
  for (let i = 0; i < 80; i++) state = stepSeikkaFlight(state, { throttle: 1 }, 1 / 60);
  assert.ok(state.speed >= SEIKKA_FLIGHT01.takeoffSpeed);
  state = stepSeikkaFlight(state, { takeoff: true }, 1 / 60);
  assert.equal(state.phase, "airborne"); assert.equal(state.lesson.takeoff, true);
});
test("airborne steering turns the aircraft and moves it in XYZ", () => {
  let state = createSeikkaFlightState();
  for (let i = 0; i < 90; i++) state = stepSeikkaFlight(state, { throttle: 1 }, 1 / 60);
  state = stepSeikkaFlight(state, { takeoff: true }, 1 / 60); const start = state.position.slice();
  for (let i = 0; i < 90; i++) state = stepSeikkaFlight(state, { throttle: .4, turn: 1, lift: 1 }, 1 / 60);
  assert.notEqual(state.heading, 0); assert.notDeepEqual(state.position, start);
  assert.equal(state.lesson.turn, true); assert.equal(state.lesson.climb, true);
});
test("landing input brings the aircraft down and completes the four-step lesson", () => {
  let state = createSeikkaFlightState();
  for (let i = 0; i < 90; i++) state = stepSeikkaFlight(state, { throttle: 1 }, 1 / 60);
  state = stepSeikkaFlight(state, { takeoff: true }, 1 / 60);
  for (let i = 0; i < 150; i++) state = stepSeikkaFlight(state, { throttle: .4, turn: 1, lift: 1 }, 1 / 60);
  assert.equal(state.lesson.climb, true);
  for (let i = 0; i < 180; i++) state = stepSeikkaFlight(state, { land: true }, 1 / 60);
  assert.equal(state.phase, "grounded"); assert.equal(state.lesson.land, true);
  assert.equal(state.completed, true);
});
test("simulation clamps inputs and rejects invalid state", () => {
  let state = createSeikkaFlightState();
  state = stepSeikkaFlight(state, { throttle: 99, turn: -99, lift: 99 }, 4);
  assert.ok(state.speed <= SEIKKA_FLIGHT01.maxSpeed);
  assert.throws(() => createSeikkaFlightState({ position: [0, NaN, 0] }), TypeError);
  assert.throws(() => stepSeikkaFlight(state, {}, -1), RangeError);
});
