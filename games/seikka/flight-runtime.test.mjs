import test from "node:test";
import assert from "node:assert/strict";
import { createSeikkaFlightPilot } from "./flight-runtime.mjs";

function stubPilot() {
  const captured = [];
  const bridge = {
    animate: entries => { captured.push(entries[0]); return {}; },
    actorCenter: () => [0, 0, 0]
  };
  const camera = { frameUfo: () => true };
  const pilot = createSeikkaFlightPilot({
    bridge, camera, actorId: "dragon:1",
    origin: [0, 0, 0], spawnPosition: [0, 0, 0], framePoints: [[0, 0, 0]]
  });
  return { pilot, captured };
}

test("airborne render drift stays bounded on very long flights", () => {
  const { pilot, captured } = stubPilot();
  for (let i = 0; i < 180; i++) pilot.update({ throttle: 1, lift: 1 }, 1 / 60, i / 60);
  const result = pilot.update({ throttle: 0.5, lift: 0 }, 1 / 60, 3600);
  assert.equal(result.state.airborne, true);
  const entry = captured[captured.length - 1];
  assert.ok(entry, "pilot renders the dragon entry");
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(entry.position[i] - result.state.position[i]) <= 1.2,
      `render offset on axis ${i} stays bounded, got ${entry.position[i] - result.state.position[i]}`);
  }
  assert.ok(result.state.position.every(Number.isFinite));
});

test("pilot status reports the logical flight state", () => {
  const { pilot } = stubPilot();
  const status = pilot.status();
  assert.equal(status.actorId, "dragon:1");
  assert.deepEqual(status.state.position, [0, 0, 0]);
  assert.equal(status.state.airborne, false);
});
