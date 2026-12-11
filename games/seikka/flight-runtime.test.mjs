import test from "node:test";
import assert from "node:assert/strict";
import {
  createSeikkaFlightPilot,
  seikkaStartCameraPose,
  SEIKKA_START_CAMERA_MODE,
  SEIKKA_START_CAMERA_PITCH
} from "./flight-runtime.mjs";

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

test("start camera is a raised upper-diagonal overview, not behind the head", () => {
  // Real quest framing: home + the three crystal points (offsets from
  // crystal-quest.mjs), home at ground + 0.40 with ground -0.57.
  const home = [0, -0.17, 4];
  const points = [home, [-8, 4.83, -8], [10, 6.83, -16], [16, 3.83, 4]];
  const pose = seikkaStartCameraPose(points);
  assert.equal(pose.mode, "free");
  assert.equal(SEIKKA_START_CAMERA_MODE, "free",
    "install must start in free overview; follow stays a player choice");
  assert.equal(pose.pitch, SEIKKA_START_CAMERA_PITCH);
  assert.ok(pose.pitch >= 0.3, "pitch is raised above the horizon diagonal");
  assert.deepEqual(pose.focus, [4, 3.33, -6],
    "focus is the home + crystals bounding-box centre");
  assert.ok(pose.distance > 20, `overview distance, got ${pose.distance}`);
  // The old follow start sat 0.46 behind the eyes and 0.13 above
  // them; the overview eye is metres above and diagonally offset
  // from the dragon spawn, so the whole dragon fits against the field.
  assert.ok(pose.eye[1] - home[1] > 5,
    `eye must be well above the dragon, got ${pose.eye[1] - home[1]}`);
  assert.ok(Math.abs(pose.eye[0] - home[0]) > 3, "eye is offset sideways (viistoon)");
  assert.ok(pose.eye[2] - home[2] > 10, "eye is behind the field looking across it");
});

test("start camera pose rejects invalid frame points", () => {
  assert.equal(seikkaStartCameraPose(null), null);
  assert.equal(seikkaStartCameraPose([]), null);
  assert.equal(seikkaStartCameraPose([[0, 0, Number.NaN]]), null);
});
