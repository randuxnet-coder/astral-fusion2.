import test from "node:test";
import assert from "node:assert/strict";
import {
  createSeikkaFlightPilot,
  seikkaStartCameraPose,
  seikkaStartFramePoints,
  SEIKKA_START_CAMERA_MODE,
  SEIKKA_START_CAMERA_PITCH,
  SEIKKA_START_CAMERA_YAW,
  SEIKKA_START_PORTRAIT_DISTANCE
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

// SEIKKA-START-CAMERA02: mirror the board projection
// (02cz-3d.js projectEndpoint: ndcX = x * 3.2 / near / aspect,
// ndcY = y * 3.2 / near) and frameUfo's fit loop (push distance
// x1.18 until every frame point is inside |x| <= .78, |y| <= .66)
// so the portrait strip regression is caught without a browser.
const QUEST_HOME = [0, -0.17, 4];
const QUEST_POINTS = [QUEST_HOME, [-8, 4.83, -8], [10, 6.83, -16], [16, 3.83, 4]];

function projectNdc(point, focus, distance, aspect) {
  const yaw = SEIKKA_START_CAMERA_YAW, pitch = SEIKKA_START_CAMERA_PITCH;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const p = point.map((v, i) => v - focus[i]);
  const x = cy * p[0] + sy * p[2], z = -sy * p[0] + cy * p[2];
  const y = cp * p[1] - sp * z, depth = sp * p[1] + cp * z;
  const near = distance - depth, k = 3.2 / near;
  return { x: x * k / aspect, y: y * k, near };
}

function frameUfoFit(framePoints, aspect) {
  const lo = [0, 1, 2].map(i => Math.min(...framePoints.map(p => p[i])));
  const hi = [0, 1, 2].map(i => Math.max(...framePoints.map(p => p[i])));
  const focus = lo.map((v, i) => (v + hi[i]) / 2);
  let distance = Math.max(3.6, Math.hypot(...hi.map((v, i) => v - lo[i])) * .8);
  for (let i = 0; i < 40; i++) {
    const inside = framePoints.every(p => {
      const q = projectNdc(p, focus, distance, aspect);
      return Math.abs(q.x) <= .78 && Math.abs(q.y) <= .66;
    });
    if (inside) break;
    distance *= 1.18;
  }
  return { focus, distance };
}

// Apparent height of a 2-unit dragon as a fraction of screen height.
const dragonHeightFraction = (focus, distance, aspect) =>
  3.2 / projectNdc(QUEST_HOME, focus, distance, aspect).near;

test("portrait start framing keeps the dragon large and in frame", () => {
  const aspect = 886 / 1920; // phone portrait from the failed test
  // Regression baseline: fitting the whole field in portrait pushed
  // the eye to ~96 units and shrank the dragon to ~3.6% of height.
  const wholeField = frameUfoFit(QUEST_POINTS, aspect);
  assert.ok(wholeField.distance > 90,
    `whole-field portrait fit is the strip bug, got ${wholeField.distance}`);
  assert.ok(dragonHeightFraction(wholeField.focus, wholeField.distance, aspect) < .05);

  const framePoints = seikkaStartFramePoints(QUEST_POINTS, aspect);
  const pose = seikkaStartCameraPose(QUEST_POINTS, aspect);
  assert.equal(pose.distance, SEIKKA_START_PORTRAIT_DISTANCE);
  assert.deepEqual(pose.focus, [-.8, 2.33, 2.8],
    "focus anchors on home, lifted and nudged toward the field");
  // frameUfo must derive exactly this pose from the axis points:
  // bounding-box centre = focus, diagonal * .8 = distance, and the
  // fit loop must not expand (axis points project to centre).
  const fitted = frameUfoFit(framePoints, aspect);
  fitted.focus.forEach((v, i) =>
    assert.ok(Math.abs(v - pose.focus[i]) < 1e-9, `focus axis ${i}`));
  assert.ok(Math.abs(fitted.distance - pose.distance) < 1e-9,
    `fit keeps portrait distance, got ${fitted.distance}`);

  const dragon = projectNdc(QUEST_HOME, pose.focus, pose.distance, aspect);
  assert.ok(Math.abs(dragon.x) < .6 && dragon.y > -.6 && dragon.y < 0,
    `dragon lower-centre in frame, got ${dragon.x}, ${dragon.y}`);
  assert.ok(dragonHeightFraction(pose.focus, pose.distance, aspect) >= .09,
    "dragon is clearly distinguishable, not a speck in a strip");
  const azure = projectNdc(QUEST_POINTS[1], pose.focus, pose.distance, aspect);
  assert.ok(Math.abs(azure.x) <= 1 && Math.abs(azure.y) <= 1,
    `nearest crystal stays in frame, got ${azure.x}, ${azure.y}`);
  assert.ok(pose.eye[1] - QUEST_HOME[1] > 5, "eye stays raised yläviistoon");
});

test("landscape start framing is unchanged whole-field overview", () => {
  const aspect = 1920 / 1080;
  assert.deepEqual(seikkaStartFramePoints(QUEST_POINTS, aspect), QUEST_POINTS,
    "landscape hands frameUfo the original points");
  assert.deepEqual(seikkaStartFramePoints(QUEST_POINTS, undefined), QUEST_POINTS,
    "unknown aspect keeps the original framing");
  const pose = seikkaStartCameraPose(QUEST_POINTS, aspect);
  assert.deepEqual(pose.focus, [4, 3.33, -6]);
  const fitted = frameUfoFit(QUEST_POINTS, aspect);
  assert.ok(fitted.distance > 30 && fitted.distance < 40,
    `landscape fit distance as verified on desktop, got ${fitted.distance}`);
  for (const point of QUEST_POINTS) {
    const q = projectNdc(point, fitted.focus, fitted.distance, aspect);
    assert.ok(Math.abs(q.x) <= .78 && Math.abs(q.y) <= .66,
      `every crystal/home inside the fit margins, got ${q.x}, ${q.y}`);
  }
  assert.ok(dragonHeightFraction(fitted.focus, fitted.distance, aspect) >= .09,
    "dragon apparent size in landscape is the portrait target");
});
