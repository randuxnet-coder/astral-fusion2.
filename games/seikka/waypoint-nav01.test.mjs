/**
 * waypoint-nav01 tests — long-press destination steering (pure module).
 *
 * The navigator must fly the dragon to the destination through the planned
 * route legs with the real flight model (stepFlight): no teleport, arrival
 * only when the dragon is actually there, and a detour through the route
 * graph when a terrain ridge blocks the direct segment.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createFlightState, stepFlight } from "./flight-training.mjs";
import { SEIKKA_FIELD01 } from "./field01.mjs";
import {
  WAYPOINT_ARRIVAL_RADIUS,
  createWaypointNavigator,
  planWaypointRoute,
  wrapAngle
} from "./waypoint-nav01.mjs";

test("wrapAngle normalises to [-PI, PI]", () => {
  assert.ok(Math.abs(wrapAngle(Math.PI + 0.5) - (-Math.PI + 0.5)) < 1e-9);
  assert.ok(Math.abs(wrapAngle(-Math.PI - 0.5) - (Math.PI - 0.5)) < 1e-9);
  assert.equal(wrapAngle(0), 0);
  assert.ok(Math.abs(wrapAngle(3 * Math.PI) - Math.PI) < 1e-9);
});

test("planRoute is direct on flat terrain and without a terrain sample", () => {
  const flat = planWaypointRoute({ from: { x: 0, z: 4 }, to: { x: 10, z: -16 }, terrainSample: () => 0 });
  assert.ok(flat && flat.viaGraph === false);
  assert.deepEqual(flat.legs, [{ x: 10, z: -16 }]);
  const noSample = planWaypointRoute({ from: { x: 0, z: 4 }, to: { x: 10, z: -16 } });
  assert.ok(noSample && noSample.viaGraph === false);
});

test("planRoute detours through the graph when a ridge blocks the direct segment", () => {
  // A 10-unit ridge across x in [-2, 2] blocks the straight west-east leg.
  const ridge = (x, z) => (x > -2 && x < 2 ? 10 : 0);
  const planned = planWaypointRoute({ from: { x: -10, z: 4 }, to: { x: 10, z: 4 }, terrainSample: ridge });
  assert.ok(planned && planned.viaGraph === true, "ridge must force a graph detour");
  assert.ok(planned.legs.length > 1, "detour must have intermediate legs");
  assert.deepEqual(planned.legs[planned.legs.length - 1], { x: 10, z: 4 });
  // Every intermediate leg must be a real route-graph node, not an invented point.
  const graphPoints = new Set(SEIKKA_FIELD01.realms[0].nodes.map(n => `${n.xyz[0]},${n.xyz[2]}`));
  for (const leg of planned.legs.slice(0, -1)) {
    assert.ok(graphPoints.has(`${leg.x},${leg.z}`), `leg ${leg.x},${leg.z} must be a graph node`);
  }
});

test("planRoute falls back to direct when the graph cannot connect the ends", () => {
  const ridge = (x, z) => (x > -2 && x < 2 ? 10 : 0);
  const disconnected = {
    nodes: [
      { id: "a", xyz: [-5, 0, 0], kind: "path" },
      { id: "b", xyz: [18, 0, 0], kind: "path" }
    ],
    edges: []
  };
  const planned = planWaypointRoute({ from: { x: -10, z: 4 }, to: { x: 10, z: 4 }, terrainSample: ridge, realm: disconnected });
  assert.ok(planned && planned.viaGraph === false, "unroutable graph must fall back to direct");
  assert.deepEqual(planned.legs, [{ x: 10, z: 4 }]);
});

test("navigator steers straight ahead and turns toward the target", () => {
  const nav = createWaypointNavigator();
  nav.setTarget({ x: 0, z: 4 }, { x: 0, z: -20 });
  const ahead = nav.inputFor({ position: [0, 0, 4], yaw: 0, airborne: false, groundY: 0 });
  assert.ok(ahead && ahead.throttle > 0.9, "straight target must give full throttle");
  assert.ok(Math.abs(ahead.turn) < 1e-9, "straight target must not turn");
  assert.equal(ahead.lift, 1, "grounded dragon must spool lift to take off");

  const east = createWaypointNavigator();
  east.setTarget({ x: 0, z: 4 }, { x: 10, z: 4 });
  const turnEast = east.inputFor({ position: [0, 0, 4], yaw: 0, airborne: true, groundY: 0 });
  assert.ok(turnEast && turnEast.turn > 0, "east target must turn the dragon right (positive yaw)");
  const west = createWaypointNavigator();
  west.setTarget({ x: 0, z: 4 }, { x: -10, z: 4 });
  const turnWest = west.inputFor({ position: [0, 0, 4], yaw: 0, airborne: true, groundY: 0 });
  assert.ok(turnWest && turnWest.turn < 0, "west target must turn the dragon left");
});

test("navigator reports arrival only when the dragon is actually there", () => {
  const nav = createWaypointNavigator();
  nav.setTarget({ x: 0, z: 4 }, { x: 0, z: -20 });
  const far = { position: [0, 3, -14], yaw: 0, airborne: true, groundY: 0 };
  assert.equal(nav.reached(far), false);
  assert.ok(nav.inputFor(far) !== null);
  const near = { position: [0, 3, -19.2], yaw: 0, airborne: true, groundY: 0 };
  assert.equal(nav.reached(near), true);
  assert.equal(nav.inputFor(near), null, "input must stop at arrival");
  assert.equal(nav.active(), false);
  assert.equal(nav.status().done, true, "a finished journey stays reported as done");
});

test("navigator rejects invalid targets", () => {
  const nav = createWaypointNavigator();
  assert.equal(nav.setTarget({ x: 0, z: 4 }, { x: NaN, z: 0 }), null);
  assert.equal(nav.active(), false);
  assert.equal(nav.inputFor({ position: [0, 0, 4], yaw: 0, airborne: false, groundY: 0 }), null);
});

function flyTo(nav, start, seconds = 60) {
  let state = createFlightState(start, 0);
  let maxStep = 0, prev = state.position.slice(), everAirborne = false;
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    const input = nav.inputFor(state);
    if (input === null) break;
    state = stepFlight(state, input, 1 / 60);
    everAirborne = everAirborne || state.airborne;
    maxStep = Math.max(maxStep, Math.hypot(
      state.position[0] - prev[0], state.position[1] - prev[1], state.position[2] - prev[2]));
    prev = state.position.slice();
  }
  return { state, maxStep, everAirborne, done: !nav.active() };
}

test("full flight: the dragon flies itself to a far target with no teleport", () => {
  const nav = createWaypointNavigator({ terrainSample: () => 0 });
  nav.setTarget({ x: 0, z: 4 }, { x: 0, z: -20 });
  const { state, maxStep, everAirborne, done } = flyTo(nav, [0, 0, 4]);
  assert.equal(done, true, "navigator must finish the journey");
  assert.ok(everAirborne, "the dragon must take off on the way");
  assert.ok(maxStep < 0.3, `no teleport: max step per tick ${maxStep}`);
  assert.ok(Math.hypot(state.position[0] - 0, state.position[2] - -20) < WAYPOINT_ARRIVAL_RADIUS,
    `must arrive at the target, ended at ${state.position}`);
});

test("full flight with a ridge: the dragon detours via the route graph and arrives", () => {
  const ridge = (x, z) => (x > -2 && x < 2 ? 10 : 0);
  const nav = createWaypointNavigator({ terrainSample: ridge });
  const planned = nav.setTarget({ x: -10, z: 4 }, { x: 10, z: 4 });
  assert.ok(planned && planned.viaGraph === true, "ridge must plan a graph detour");
  const { state, maxStep, done } = flyTo(nav, [-10, 0, 4]);
  assert.equal(done, true, "detour journey must finish");
  assert.ok(maxStep < 0.3, `no teleport on the detour: max step ${maxStep}`);
  assert.ok(Math.hypot(state.position[0] - 10, state.position[2] - 4) < WAYPOINT_ARRIVAL_RADIUS,
    `must arrive at the detour target, ended at ${state.position}`);
});
