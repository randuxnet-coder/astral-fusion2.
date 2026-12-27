import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
  REAPER_ACTIONS,
  REAPER_ID,
  stepReaperCharacter,
  createReaperRenderer,
} from "./Viikatemies01.mjs";

test("Viikatemies has an independent character identity and action set", () => {
  assert.equal(REAPER_ID, "viikatemies");
  assert.deepEqual(Object.keys(REAPER_ACTIONS).sort(), ["hoodRat", "scythe"]);
});

test("Viikatemies moves its own world root from input, not from a wizard rig", () => {
  const next = stepReaperCharacter(
    { x: 2, z: 3, y: 0.06, yaw: 0, walkPhase: 0, walkAmp: 0, mode: "walk" },
    { move: { x: 0, z: 1 } },
    0.1,
    { groundYAt: () => 0.12 },
  );
  assert.ok(next.z > 3);
  assert.equal(next.x, 2);
  assert.equal(next.y, 0.12);
  assert.equal(next.moving, true);
  assert.ok(next.walkPhase > 0);
});

test("Viikatemies movement uses the shared collision result without bypassing it", () => {
  const next = stepReaperCharacter(
    { x: 2, z: 3, y: 0.06, yaw: 0, walkPhase: 0, walkAmp: 0 },
    { move: { x: 1, z: 0 } },
    0.1,
    { resolveMove: () => ({ x: 2, z: 3 }), groundYAt: () => 0.06 },
  );
  assert.equal(next.x, 2);
  assert.equal(next.z, 3);
  assert.equal(next.moving, false);
});

test("Viikatemies scythe and hood-rat actions are independent timed states", () => {
  const scythe = stepReaperCharacter(
    { x: 0, z: 0, y: 0.06 },
    { move: { x: 0, z: 0 }, action: "scythe" },
    0.05,
  );
  assert.equal(scythe.action.kind, "scythe");
  const rat = stepReaperCharacter(
    { ...scythe, action: null },
    { move: { x: 0, z: 0 }, action: "hoodRat" },
    0.05,
  );
  assert.equal(rat.action.kind, "hoodRat");
  const finished = stepReaperCharacter(rat, { move: { x: 0, z: 0 } }, 0.1);
  assert.ok(finished.action.t > rat.action.t);
});

test("Viikatemies renderer has no Taikuri or rabbit model dependency", () => {
  const source = readFileSync(new URL("./Viikatemies01.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(source, /from ["'][^"']*(?:taikuri|wizard|rabbit)[^"']*["']/i);
  assert.doesNotMatch(source, /rabbitRoot/);
});

test("Viikatemies actions finish and return to the idle state", () => {
  let state = { x: 0, z: 0, y: 0.06, action: { kind: "scythe", t: 0 } };
  for (let i = 0; i < 20; i++) state = stepReaperCharacter(state, { move: { x: 0, z: 0 } }, 0.1);
  assert.equal(state.action, null);
});


test("angel takeoff rises smoothly from the ground over 1.8 seconds", () => {
  const start = {
    x: 2, z: 3, y: 0.06, mode: "fly", airborne: true,
    flightTakeoff: { fromY: 0.06, targetY: 3.56, elapsed: 0, duration: 1.8 },
  };
  const first = stepReaperCharacter(start, { move: { x: 0, z: 0 }, mode: "fly" }, 0.1, { groundYAt: () => 0.06 });
  assert.ok(first.y > start.y, "takeoff begins by rising");
  assert.ok(first.y < 0.5, `first 100 ms must not jump metres: y=${first.y}`);
  assert.ok(first.flightTakeoff?.elapsed > 0, "takeoff progress is retained between frames");
  let state = first;
  for (let i = 0; i < 17; i++) state = stepReaperCharacter(state, { move: { x: 0, z: 0 }, mode: "fly" }, 0.1, { groundYAt: () => 0.06 });
  assert.ok(Math.abs(state.y - 3.56) < 1e-8, `takeoff reaches target smoothly: y=${state.y}`);
  assert.equal(state.flightTakeoff, null, "takeoff transition ends at the target altitude");
});

test("angel flight mode moves horizontally, climbs, and keeps a stable airborne state", () => {
  let resolverArgs = null;
  const start = { x: 2, z: 3, y: 3.5, yaw: 0, walkPhase: 0, walkAmp: 0, mode: "fly" };
  const next = stepReaperCharacter(
    start,
    { move: { x: 0, z: 1 }, mode: "fly", vertical: 1 },
    0.1,
    {
      groundYAt: () => 0.06,
      resolveMove: (...args) => {
        resolverArgs = args;
        return { x: args[2], z: args[3] };
      },
    },
  );
  assert.ok(next.z > start.z + 0.5, "flight advances horizontally faster than walking");
  assert.ok(Math.abs(next.y - 3.9) < 1e-9, "vertical input raises flight altitude");
  assert.equal(next.mode, "fly");
  assert.equal(next.airborne, true);
  assert.equal(resolverArgs[4], "fly", "shared collision resolver knows this is flight");
  assert.equal(resolverArgs[5], start.y, "collision resolver receives flight altitude");
});

test("angel flight respects the shared collision result and cannot descend below its flight floor", () => {
  const blocked = stepReaperCharacter(
    { x: 2, z: 3, y: 3.5, mode: "fly" },
    { move: { x: 1, z: 0 }, mode: "fly", vertical: -1 },
    0.1,
    { groundYAt: () => 0.06, resolveMove: () => ({ x: 2, z: 3 }) },
  );
  assert.equal(blocked.x, 2);
  assert.equal(blocked.z, 3);
  assert.ok(blocked.y >= 2.56 - 1e-9);
  assert.equal(blocked.mode, "fly");
});

test("Viikatemies exports an independent seated passenger renderer", () => {
  assert.equal(typeof createReaperRenderer, "function");
  const source = readFileSync(new URL("./Viikatemies01.mjs", import.meta.url), "utf8");
  assert.match(source, /export function createReaperRenderer/);
  assert.match(source, /mode === "passenger"/);
  assert.match(source, /leftLeg\.position\.y = seated \? 0\.76/);
});


test("Viikatemies has seated tram/crane poses and a climbing reach animation", () => {
  const source = readFileSync(new URL("./Viikatemies01.mjs", import.meta.url), "utf8");
  assert.match(source, /mode === "passenger" \|\| driving \|\| mode === "ride" \|\| operatingCrane/);
  assert.match(source, /else if \(operatingCrane\)/);
  assert.match(source, /else if \(climbing\)/);
  assert.match(source, /aimArmAt\(leftArm, \[-0\.31, 1\.28, 0\], \[-0\.22, 1\.02, 0\.42\]\)/);
});
