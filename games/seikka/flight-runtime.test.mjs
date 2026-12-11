import test from "node:test";
import assert from "node:assert/strict";
import { createSeikkaFlightPilot } from "./flight-runtime.mjs";

test("Seikka pilot applies the existing flight state to the shared dragon actor", () => {
  const calls = [], targets = [];
  const bridge = {
    animate(entries, time) { calls.push({ entries, time }); return { ok: true }; },
    actorCenter() { return [1, 2, 3]; },
    restore() {}
  };
  const camera = { frameUfo(points) { targets.push(points.map(point => point.slice())); return true; } };
  const pilot = createSeikkaFlightPilot({ bridge, camera, actorId: "dragon:test", origin: [1, 2, 3] });
  let result;
  for (let i = 0; i < 100; i++) result = pilot.update({ throttle: 1, lift: 1 }, .05, i * .05);
  assert.equal(result.state.airborne, true);
  assert.equal(calls.at(-1).entries[0].id, "dragon:test");
  assert.equal(calls.at(-1).entries[0].clip, "fly");
  assert.equal(result.rendered.ok, true);
  assert.equal(targets.length, 0);
});

test("pilot uses the shared animation pose and returns to idle after landing", () => {
  const calls = [];
  const bridge = { animate(entries) { calls.push(entries[0]); return { ok: true }; }, actorCenter: () => [0, 0, 0] };
  const camera = { frameUfo: () => true };
  const pilot = createSeikkaFlightPilot({ bridge, camera, actorId: "dragon:test", origin: [0, 0, 0] });
  for (let i = 0; i < 100; i++) pilot.update({ throttle: 1, lift: 1 }, .05, i * .05);
  assert.equal(calls.at(-1).clip, "fly");
  for (let i = 0; i < 160; i++) pilot.update({ lift: -1 }, .05, 5 + i * .05);
  assert.equal(calls.at(-1).clip, "idle");
  assert.equal(pilot.status().state.airborne, false);
});

test("pilot rejects missing shared runtime APIs", () => {
  assert.throws(() => createSeikkaFlightPilot({ bridge: {}, camera: {}, actorId: "x", origin: [0, 0, 0] }), TypeError);
});

test("pilot places the dragon at the shared hub spawn rather than the model insertion point", () => {
  const calls = [];
  const bridge = {
    animate(entries) { calls.push(entries[0]); return { ok: true }; },
    actorCenter: () => [0, -.17, 4]
  };
  const camera = { frameUfo: () => true };
  const pilot = createSeikkaFlightPilot({
    bridge, camera, actorId: "dragon:test",
    origin: [24, 0, 0], spawnPosition: [0, -.17, 4]
  });
  const result = pilot.update({}, 0, 0);
  assert.deepEqual(result.state.position, [0, -.17, 4]);
  assert.deepEqual(calls[0].position, [-24, -.17, 4]);
});

test("pilot reset returns the dragon to its starting hub spawn", () => {
  const calls = [], targets = [];
  const bridge = {
    animate(entries) { calls.push(entries[0]); return { ok: true }; },
    actorCenter: () => [0, -.17, 4], restore() {}
  };
  const camera = { frameUfo(points) { targets.push(points.map(point => point.slice())); return true; } };
  const pilot = createSeikkaFlightPilot({
    bridge, camera, actorId: "dragon:test",
    origin: [24, 0, 0], spawnPosition: [0, -.17, 4]
  });
  pilot.update({ throttle: 1, lift: 1 }, .05, .05);
  const reset = pilot.reset();
  pilot.update({}, 0, 0);
  assert.deepEqual(reset.position, [0, -.17, 4]);
  assert.deepEqual(calls.at(-1).position, [-24, -.17, 4]);
  assert.deepEqual(targets.at(-1), [[0, -.17, 4]]);
});


import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
function loadLegacyFlightScripts() {
  const windowRef = {};
  const context = { window: windowRef, Math };
  for (const file of ["dragon-flight.js", "landing-flight.js"]) {
    const source = readFileSync(resolve(here, "../../board-source/board/liitutaulu", file), "utf8");
    runInNewContext(source, context, { filename: file });
  }
  return windowRef.AstralDragonFlight;
}

test("the preserved free-flight route exposes finite XYZ poses across its full timeline", () => {
  const route = loadLegacyFlightScripts();
  assert.equal(typeof route.curve, "function");
  assert.equal(typeof route.frame, "function");
  for (const time of [0, 0.8, 1.6, 3.1, 4.4, 5.2, 6.3, 7, 8, 9.5]) {
    const pose = route.frame(time);
    assert.equal(pose.pos.length, 3);
    assert.ok(pose.pos.every(Number.isFinite));
    const transformedOrigin = pose.world([0, 0, 0]);
    assert.ok(transformedOrigin.every(Number.isFinite));
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(transformedOrigin[i] - pose.pos[i]) < 1e-8);
  }
});

test("the original flight route remains continuous at every authored keyframe", () => {
  const route = loadLegacyFlightScripts();
  const keys = [0, 1.6, 3.1, 4.4, 5.2, 6.3, 7, 8, 9.5];
  for (const time of keys.slice(1, -1)) {
    const before = route.curve(time - 1e-5);
    const at = route.curve(time);
    const after = route.curve(time + 1e-5);
    for (let axis = 0; axis < 3; axis++) {
      assert.ok(Math.abs(before[axis] - at[axis]) < 1e-3);
      assert.ok(Math.abs(after[axis] - at[axis]) < 1e-3);
    }
  }
});

test("the preserved landing phase lowers the route and folds all four leg chains", () => {
  const route = loadLegacyFlightScripts();
  const airborne = route.frame(9.5);
  const landed = route.frame(11.65);
  assert.ok(landed.pos[1] < airborne.pos[1]);
  const joints = route.legs(11.65);
  assert.equal(joints.length, 12);
  assert.ok(joints.every(([, angle]) => angle === 0));
});
