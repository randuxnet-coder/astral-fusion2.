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
  const camera = { trackTarget(point) { targets.push(point.slice()); return true; } };
  const pilot = createSeikkaFlightPilot({ bridge, camera, actorId: "dragon:test", origin: [1, 2, 3] });
  let result;
  for (let i = 0; i < 100; i++) result = pilot.update({ throttle: 1, lift: 1 }, .05, i * .05);
  assert.equal(result.state.airborne, true);
  assert.equal(calls.at(-1).entries[0].id, "dragon:test");
  assert.equal(calls.at(-1).entries[0].clip, "fly");
  assert.equal(result.cameraTracked, true);
  assert.deepEqual(targets.at(-1), [1, 2, 3]);
});

test("pilot uses the shared animation pose and returns to idle after landing", () => {
  const calls = [];
  const bridge = { animate(entries) { calls.push(entries[0]); return { ok: true }; }, actorCenter: () => [0, 0, 0] };
  const camera = { trackTarget: () => true };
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
  const camera = { trackTarget: () => true };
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
  const camera = { trackTarget(point) { targets.push(point.slice()); return true; } };
  const pilot = createSeikkaFlightPilot({
    bridge, camera, actorId: "dragon:test",
    origin: [24, 0, 0], spawnPosition: [0, -.17, 4]
  });
  pilot.update({ throttle: 1, lift: 1 }, .05, .05);
  const reset = pilot.reset();
  pilot.update({}, 0, 0);
  assert.deepEqual(reset.position, [0, -.17, 4]);
  assert.deepEqual(calls.at(-1).position, [-24, -.17, 4]);
  assert.deepEqual(targets.at(-1), [0, -.17, 4]);
});
