import test from "node:test";
import assert from "node:assert/strict";
import {
  createSeikkaFlightPilot,
  seikkaRenderedDragonCenter,
  seikkaStartCameraPose,
  seikkaStartFramePoints,
  SEIKKA_START_CAMERA_MODE,
  SEIKKA_START_CAMERA_PITCH,
  SEIKKA_START_CAMERA_YAW,
  SEIKKA_START_PORTRAIT_DISTANCE
} from "./flight-runtime.mjs";
import { buildSeikkaField01Geometry } from "./field01-geometry.mjs";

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

function projectNdc(point, focus, distance, aspect, yaw = SEIKKA_START_CAMERA_YAW, pitch = SEIKKA_START_CAMERA_PITCH) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const p = point.map((v, i) => v - focus[i]);
  const x = cy * p[0] + sy * p[2], z = -sy * p[0] + cy * p[2];
  const y = cp * p[1] - sp * z, depth = sp * p[1] + cp * z;
  const near = distance - depth, k = 3.2 / near;
  return { x: x * k / aspect, y: y * k, near };
}

function frameUfoFit(framePoints, aspect, yaw = SEIKKA_START_CAMERA_YAW, pitch = SEIKKA_START_CAMERA_PITCH) {
  const lo = [0, 1, 2].map(i => Math.min(...framePoints.map(p => p[i])));
  const hi = [0, 1, 2].map(i => Math.max(...framePoints.map(p => p[i])));
  const focus = lo.map((v, i) => (v + hi[i]) / 2);
  let distance = Math.max(3.6, Math.hypot(...hi.map((v, i) => v - lo[i])) * .8);
  for (let i = 0; i < 40; i++) {
    const inside = framePoints.every(p => {
      const q = projectNdc(p, focus, distance, aspect, yaw, pitch);
      return Math.abs(q.x) <= .78 && Math.abs(q.y) <= .66;
    });
    if (inside) break;
    distance *= 1.18;
  }
  return { focus, distance };
}

// Apparent height of a 2-unit dragon as a fraction of screen height.
const dragonHeightFraction = (focus, distance, aspect, yaw = SEIKKA_START_CAMERA_YAW, pitch = SEIKKA_START_CAMERA_PITCH) =>
  3.2 / projectNdc(QUEST_HOME, focus, distance, aspect, yaw, pitch).near;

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
  const fitted = frameUfoFit(framePoints, aspect, pose.yaw, pose.pitch);
  fitted.focus.forEach((v, i) =>
    assert.ok(Math.abs(v - pose.focus[i]) < 1e-9, `focus axis ${i}`));
  assert.ok(Math.abs(fitted.distance - pose.distance) < 1e-9,
    `fit keeps portrait distance, got ${fitted.distance}`);

  const dragon = projectNdc(QUEST_HOME, pose.focus, pose.distance, aspect, pose.yaw, pose.pitch);
  assert.ok(Math.abs(dragon.x) < .6 && dragon.y > -.6 && dragon.y < 0,
    `dragon lower-centre in frame, got ${dragon.x}, ${dragon.y}`);
  assert.ok(dragonHeightFraction(pose.focus, pose.distance, aspect, pose.yaw, pose.pitch) >= .09,
    "dragon is clearly distinguishable, not a speck in a strip");
  const azure = projectNdc(QUEST_POINTS[1], pose.focus, pose.distance, aspect, pose.yaw, pose.pitch);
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

test("portrait framing anchors on the rendered dragon, not logical home (CAMERA03)", () => {
  // Production numbers, 2026-12-12: field xmax 22.75 installed before
  // the dragon, so astralInsertDragon shifted it dx=23.88 and the
  // actor origin landed at x ~23.79. Home/spawn is [0, -0.135, 4]
  // (terrain sample(0,4) = -0.535, +0.40). The board placement()
  // clamp (+/-12) cut the pilot offset [-23.79, -0.18, 3.99] to
  // [-12, -0.18, 3.99]: the dragon rendered at x ~11.79.
  const origin = [23.786, 0.047, 0.008];
  const home = [0, -0.135, 4];
  const rendered = seikkaRenderedDragonCenter(origin, home);
  assert.ok(Math.abs(rendered[0] - 11.786) < 1e-9, `rendered x, got ${rendered[0]}`);
  assert.ok(Math.abs(rendered[1] - home[1]) < 1e-9 && Math.abs(rendered[2] - home[2]) < 1e-9,
    "unclamped axes reach home exactly");
  // Within the clamp the rendered centre is the spawn itself.
  assert.deepEqual(seikkaRenderedDragonCenter([-0.094, 0.047, 0.008], home), home);
  assert.equal(seikkaRenderedDragonCenter(null, home), null);

  const aspect = 886 / 1920;
  const points = [home, [-8, 4.865, -8], [10, 6.865, -16], [16, 3.865, 4]];
  // Regression: the CAMERA02 home-anchored pose put the rendered
  // dragon at ndc x ~3.10 — far off-screen, invisible in portrait.
  const oldPose = seikkaStartCameraPose(points, aspect);
  const oldNdc = projectNdc(rendered, oldPose.focus, oldPose.distance, aspect, oldPose.yaw, oldPose.pitch);
  assert.ok(oldNdc.x > 3, `old framing hides the dragon, got ndc x ${oldNdc.x}`);
  // Anchored on the rendered centre the whole dragon (bounds about
  // +/-1 x, -0.5..+0.7 y around the centre) is in frame lower-centre.
  const pose = seikkaStartCameraPose(points, aspect, rendered);
  const fitted = frameUfoFit(seikkaStartFramePoints(points, aspect, rendered), aspect, pose.yaw, pose.pitch);
  assert.ok(Math.abs(fitted.distance - pose.distance) < 1e-9,
    "fit loop keeps the anchored portrait distance");
  for (const dx of [-1, 1]) for (const dy of [-0.5, 0.7]) {
    const q = projectNdc(
      [rendered[0] + dx, rendered[1] + dy, rendered[2]],
      pose.focus, pose.distance, aspect, pose.yaw, pose.pitch);
    assert.ok(Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1,
      `dragon corner ${dx},${dy} in frame, got ${q.x}, ${q.y}`);
  }
  const centre = projectNdc(rendered, pose.focus, pose.distance, aspect, pose.yaw, pose.pitch);
  assert.ok(Math.abs(centre.x) < .6 && centre.y > -.6 && centre.y < 0,
    `dragon lower-centre, got ${centre.x}, ${centre.y}`);
  // Landscape framing ignores the anchor: whole-field points unchanged.
  assert.deepEqual(seikkaStartFramePoints(points, 1920 / 1080, rendered), points);
});

// SEIKKA-START-CAMERA07: the sight line, not the camera pose, hid
// the dragon in portrait. The device diag (2026-12-12) proved the
// pose right (mode=free dist=30/30 focus=-0.8,2.37,2.8) and the
// dragon in frame at screen (208,506) — yet only a green sliver
// showed behind a grey wall. Ray-trace the real field geometry
// (scope "preview", the scope boot installs) from the portrait eye:
// the sight line to the dragon centre hits the east maze wall of
// the raised walkway the dragon's home sits under. The helpers
// below mirror the board projection (02cz-3d.js projectEndpoint)
// and a ray/quad test; they run on the authored XYZ parts, so a
// field change that moves the wall fails these tests instead of
// silently hiding the dragon again.
const FIELD_PARTS = buildSeikkaField01Geometry({ scope: "preview" });
const vecSub = (a, b) => a.map((v, i) => v - b[i]);
const vecAdd = (a, b) => a.map((v, i) => v + b[i]);
const vecMul = (p, k) => p.map(x => x * k);
const vecDot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const vecCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function rayTriangle(origin, dir, a, b, c) {
  const e1 = vecSub(b, a), e2 = vecSub(c, a);
  const p = vecCross(dir, e2), det = vecDot(e1, p);
  if (Math.abs(det) < 1e-10) return null;
  const inv = 1 / det, tvec = vecSub(origin, a);
  const u = vecDot(tvec, p) * inv;
  if (u < -1e-9 || u > 1 + 1e-9) return null;
  const q = vecCross(tvec, e1), v = vecDot(dir, q) * inv;
  if (v < -1e-9 || u + v > 1 + 1e-9) return null;
  const t = vecDot(e2, q) * inv;
  return (t > 1e-9 && t < 1 - 1e-9) ? t : null;
}
function sightLineBlocker(eye, target) {
  const dir = vecSub(target, eye);
  let best = null;
  for (const part of FIELD_PARTS) {
    const [a, b, c, e] = part.points;
    for (const t of [rayTriangle(eye, dir, a, b, c), rayTriangle(eye, dir, a, c, e)]) {
      if (t !== null && (best === null || t < best.t)) best = { t, name: part.name };
    }
  }
  return best;
}
// Dragon bounding box (dragon-d01.js, rotated -90 deg by the pilot):
// world x +/-0.58, y -0.40..+0.61, z -0.90..+0.96 around the centre.
function dragonBoxSamples(centre) {
  const samples = [];
  for (const dx of [-0.58, 0, 0.58])
    for (const dy of [-0.40, 0.10, 0.61])
      for (const dz of [-0.90, 0, 0.96])
        samples.push([centre[0] + dx, centre[1] + dy, centre[2] + dz]);
  samples.push(centre.slice());
  return samples;
}
const eyeForPose = pose =>
  pose.focus.map((v, i) => v + [
    -Math.sin(pose.yaw) * Math.cos(pose.pitch),
    Math.sin(pose.pitch),
    Math.cos(pose.yaw) * Math.cos(pose.pitch)
  ][i] * pose.distance);
const visibleSamples = (pose, centre) => {
  const eye = eyeForPose(pose);
  return dragonBoxSamples(centre).filter(p => !sightLineBlocker(eye, p)).length;
};

test("portrait sight line to the dragon hits the maze wall at the old pose (CAMERA07)", () => {
  const aspect = 886 / 1920;
  const pose = seikkaStartCameraPose(QUEST_POINTS, aspect);
  // The old orientation: yaw -.32, pitch .30 (what frameUfo
  // hard-coded before CAMERA07).
  const oldPose = { ...pose, yaw: -0.32, pitch: 0.30 };
  const eye = eyeForPose(oldPose);
  const blocker = sightLineBlocker(eye, QUEST_HOME);
  assert.ok(blocker, "the centre sight line must hit something at the old pose");
  assert.ok(blocker.name.includes("sokkelon seinä south-arc–sun-court"),
    `the occluder is the maze wall by the walkway, got ${blocker.name}`);
  const visible = visibleSamples(oldPose, QUEST_HOME);
  assert.ok(visible < 12, `old pose shows only a sliver, got ${visible}/28 visible`);
});

test("raising the portrait pitch does not clear the wall (CAMERA07)", () => {
  const aspect = 886 / 1920;
  const pose = seikkaStartCameraPose(QUEST_POINTS, aspect);
  // The dragon sits under the raised walkway: a steeper ray first
  // grazes the wall top, then hits the walkway top face. Raising
  // the angle was the approved direction — the numbers prove it
  // wrong, so the fix below goes flatter instead.
  assert.ok(visibleSamples({ ...pose, yaw: -0.32, pitch: 0.45 }, QUEST_HOME) < 12,
    "pitch .45 still hides most of the dragon");
  assert.ok(visibleSamples({ ...pose, yaw: -0.32, pitch: 0.60 }, QUEST_HOME) <= 2,
    "pitch .60 hides the dragon entirely");
});

test("portrait start pose shows the whole dragon and the azure crystal (CAMERA07)", () => {
  const aspect = 886 / 1920;
  const pose = seikkaStartCameraPose(QUEST_POINTS, aspect);
  assert.equal(pose.yaw, -0.45, `portrait yaw, got ${pose.yaw}`);
  assert.equal(pose.pitch, 0.09, `portrait pitch, got ${pose.pitch}`);
  assert.equal(pose.distance, SEIKKA_START_PORTRAIT_DISTANCE);
  assert.equal(visibleSamples(pose, QUEST_HOME), dragonBoxSamples(QUEST_HOME).length,
    "every corner of the dragon's bounding box must have a clear sight line");
  const dragon = projectNdc(QUEST_HOME, pose.focus, pose.distance, aspect, pose.yaw, pose.pitch);
  assert.ok(Math.abs(dragon.x) < .6 && dragon.y > -.6 && dragon.y < 0,
    `dragon lower-centre in frame, got ${dragon.x}, ${dragon.y}`);
  assert.ok(dragonHeightFraction(pose.focus, pose.distance, aspect, pose.yaw, pose.pitch) >= .09,
    "dragon stays ~11% of screen height, not a speck");
  const azure = projectNdc(QUEST_POINTS[1], pose.focus, pose.distance, aspect, pose.yaw, pose.pitch);
  assert.ok(azure.x < 0 && azure.x > -1 && azure.y > 0 && azure.y < 1,
    `azure crystal stays upper-left in frame, got ${azure.x}, ${azure.y}`);
});

test("landscape start pose keeps the proven overview orientation (CAMERA07)", () => {
  const pose = seikkaStartCameraPose(QUEST_POINTS, 1920 / 1080);
  assert.equal(pose.yaw, SEIKKA_START_CAMERA_YAW);
  assert.equal(pose.pitch, SEIKKA_START_CAMERA_PITCH);
  assert.deepEqual(pose.focus, [4, 3.33, -6]);
});
