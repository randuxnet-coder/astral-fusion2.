import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
  REAPER_ACTIONS,
  REAPER_ID,
  stepReaperCharacter,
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
