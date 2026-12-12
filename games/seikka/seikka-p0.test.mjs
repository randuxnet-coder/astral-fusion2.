/**
 * Seikka P0 regression tests (issue #69).
 *
 * These drive the REAL install path (installSeikkaFlightRuntime and
 * launchSeikkaPreview with the real flight installer) against a stub
 * DOM and faithful bridge/camera doubles. They exist because the audit
 * found: boot ignored flight.ok, install left side effects behind on
 * failure, loop errors were swallowed, stop/restart returned the
 * stopped instance, touch long-press on the map did not move the
 * dragon on a phone, and the violet crystal was unreachable by
 * waypoint autopilot altitude.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { launchSeikkaPreview } from "./boot.mjs";
import { installSeikkaFlightRuntime } from "./flight-runtime.mjs";
import { createSeikkaDragonMap } from "./dragon-map01.mjs";
import { createWaypointNavigator } from "./waypoint-nav01.mjs";
import { createFlightState, stepFlight } from "./flight-training.mjs";
import { createSeikkaCrystalQuest } from "./crystal-quest.mjs";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const HOME = [0, 0.4, 4];
const CRYSTAL_POINTS = [
  HOME,
  [-8, 5.4, -8],   // azure
  [10, 7.4, -16],  // violet
  [16, 4.4, 4]     // gold
];

function recordingCtx() {
  return {
    clearRect() {}, beginPath() {}, fillRect() {}, moveTo() {}, lineTo() {},
    arc() {}, closePath() {}, fill() {}, stroke() {},
    set fillStyle(v) {}, get fillStyle() { return ""; },
    set strokeStyle(v) {}, get strokeStyle() { return ""; },
    set lineWidth(v) {}, get lineWidth() { return 1; }
  };
}

function stubElement(tag, ctx) {
  const handlers = new Map();
  const el = {
    tag, children: [], style: {}, dataset: {}, textContent: "", id: "",
    removed: false, captured: [],
    setAttribute() {},
    append(...kids) { el.children.push(...kids); },
    appendChild(kid) { el.children.push(kid); return kid; },
    remove() { el.removed = true; },
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 220, height: 200, right: 220, bottom: 200 };
    },
    setPointerCapture(id) { el.captured.push(id); },
    releasePointerCapture() {},
    addEventListener(type, fn) {
      if (!handlers.has(type)) handlers.set(type, []);
      handlers.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      if (!handlers.has(type)) return;
      handlers.set(type, handlers.get(type).filter(f => f !== fn));
    },
    fire(type, event = {}) {
      const full = {
        ...event,
        target: event.target ?? el,
        preventDefault() { full.defaultPrevented = true; }
      };
      for (const fn of handlers.get(type) || []) fn(full);
      return full;
    },
    querySelectorAll(sel) {
      return sel === "button" ? el.children.filter(c => c.tag === "button") : [];
    }
  };
  if (tag === "canvas") {
    el.width = 220; el.height = 200;
    el.getContext = () => ctx;
  }
  return el;
}

function listenerRegistry() {
  const map = new Map();
  return {
    add(type, fn) {
      if (!map.has(type)) map.set(type, []);
      map.get(type).push(fn);
    },
    remove(type, fn) {
      if (!map.has(type)) return;
      map.set(type, map.get(type).filter(f => f !== fn));
    },
    count(type) { return (map.get(type) || []).length; },
    fire(type, event = {}) {
      for (const fn of map.get(type) || []) fn({ ...event, preventDefault() {} });
    }
  };
}

function setupFlight({
  canvasPresent = true,
  frameResult = true,
  animate = () => ({}),
  questRuntime = null,
  hostAppendThrows = false,
  documentAddThrowsOn = null
} = {}) {
  const ctx = recordingCtx();
  const created = [];
  const rafQueue = [];
  let stamp = 0;
  const winL = listenerRegistry();
  const docL = listenerRegistry();
  const host = stubElement("div", ctx);
  if (hostAppendThrows) host.append = () => { throw new Error("host append failed"); };
  const canvas = stubElement("canvas", ctx);
  canvas.parentElement = host;
  const documentRef = {
    created,
    documentElement: { lang: "fi" },
    defaultView: { addEventListener() {}, removeEventListener() {} },
    head: stubElement("head", ctx),
    body: stubElement("body", ctx),
    getElementById(id) {
      if (id === "astral-3d-canvas") return canvasPresent ? canvas : null;
      return created.find(e => e.id === id) || null;
    },
    createElement(tag) {
      const el = stubElement(tag, ctx);
      created.push(el);
      return el;
    },
    addEventListener(type, fn) {
      if (type === documentAddThrowsOn) throw new Error("document addEventListener failed: " + type);
      docL.add(type, fn);
    },
    removeEventListener: (t, f) => docL.remove(t, f),
    fire: (t, e) => docL.fire(t, e)
  };
  const calls = { enable: [], frame: 0, reset: 0, restore: 0, mode: [], animate: 0 };
  const skin = { polygons: () => [] };
  const consoleErrors = [];
  const windowRef = {
    AstralAnimationBridge: {
      entities: () => [{ dragon: true, id: "dragon:1" }],
      animate: (...args) => { calls.animate++; return animate(...args); },
      actorCenter: () => [0, 0, 0],
      restore: () => { calls.restore++; }
    },
    AstralCameraControlsD08e: {
      enable: value => { calls.enable.push(value); return true; },
      frameUfo: () => { calls.frame++; return frameResult; },
      reset: () => { calls.reset++; },
      status: () => ({ navigation: false })
    },
    AstralViewModesD14A: {
      mode: () => calls.mode.length ? calls.mode[calls.mode.length - 1] : "free",
      setMode: mode => { calls.mode.push(mode); },
      status: () => ({ target: "dragon:1" })
    },
    AstralSkin: skin,
    AstralTerrainD14B: { sample: () => 0 },
    console: { error: (...args) => consoleErrors.push(args.join(" ")) },
    requestAnimationFrame(cb) { rafQueue.push(cb); return rafQueue.length; },
    cancelAnimationFrame() {},
    addEventListener: (t, f) => winL.add(t, f),
    removeEventListener: (t, f) => winL.remove(t, f),
    fire: (t, e) => winL.fire(t, e)
  };
  return {
    ctx, created, host, canvas, documentRef, windowRef, calls, skin,
    consoleErrors, winL, docL, rafQueue,
    install: () => installSeikkaFlightRuntime({ windowRef, documentRef, questRuntime }),
    step(ms = 1000 / 60) {
      stamp += ms;
      for (const cb of rafQueue.splice(0)) cb(stamp);
    },
    hudStatus() {
      const hud = created.find(e => e.id === "seikka-flight-hud");
      return hud?.children?.[1]?.textContent || "";
    }
  };
}

test("P0: missing canvas fails before any shared state is touched", () => {
  const t = setupFlight({ canvasPresent: false });
  const result = t.install();
  assert.equal(result.ok, false);
  assert.equal(result.reason, "flight-canvas-unavailable");
  assert.deepEqual(t.calls.enable, [], "camera must not be enabled");
  assert.equal(t.calls.frame, 0, "camera must not be framed");
  assert.deepEqual(t.calls.mode, [], "view mode must not change");
  assert.equal(t.windowRef.AstralSkin, t.skin, "head-alpha wrapper must not be installed");
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime, undefined, "no global runtime may remain");
  assert.equal(t.created.length, 0, "no DOM may be created before preflight passes");
});

test("P0: camera frame failure rolls back camera, view mode, skin and DOM", () => {
  const t = setupFlight({ frameResult: false });
  const result = t.install();
  assert.equal(result.ok, false);
  assert.equal(result.reason, "free-camera-frame-failed");
  assert.deepEqual(t.calls.enable, [true, false], "camera navigation must be restored to off");
  assert.equal(t.calls.reset, 1, "camera must be reset on rollback");
  assert.deepEqual(t.calls.mode, ["free", "free"],
    "CAMERA04: mode switch runs before framing (saved-pose restore is consumed first) and rollback restores the previous mode");
  assert.equal(t.windowRef.AstralSkin, t.skin, "head-alpha wrapper must be removed");
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime, undefined);
  for (const id of ["seikka-flight-control-style", "seikka-flight-hud", "seikka-flight-stop",
                    "seikka-flight-stick", "seikka-flight-actions"]) {
    const el = t.created.find(e => e.id === id);
    if (el) assert.equal(el.removed, true, id + " must be removed on rollback");
  }
});

test("P0: a throw during install rolls back listeners, DOM and camera", () => {
  const t = setupFlight({ documentAddThrowsOn: "keydown" });
  const result = t.install();
  assert.equal(result.ok, false);
  assert.equal(result.reason, "flight-runtime-install-failed");
  assert.ok(result.diagnostic?.message.includes("keydown"), "diagnostic must name the failure");
  assert.equal(t.winL.count("pointermove"), 0, "window pointermove listener must be removed");
  assert.equal(t.winL.count("blur"), 0, "window blur listener must be removed");
  assert.deepEqual(t.calls.enable, [true, false]);
  assert.equal(t.windowRef.AstralSkin, t.skin);
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime, undefined);
  const hud = t.created.find(e => e.id === "seikka-flight-hud");
  assert.equal(hud.removed, true, "HUD must be removed on rollback");
});

test("P0: host append failure is atomic too", () => {
  const t = setupFlight({ hostAppendThrows: true });
  const result = t.install();
  assert.equal(result.ok, false);
  assert.equal(result.reason, "flight-runtime-install-failed");
  assert.deepEqual(t.calls.enable, [true, false]);
  assert.deepEqual(t.calls.mode, ["free", "free"],
    "install starts in the free overview and rollback restores the previous mode");
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime, undefined);
});

test("P0: stop drops the global handle and restart installs a fresh runtime", () => {
  const t = setupFlight();
  assert.equal(t.install().ok, true);
  const first = t.windowRef.AstralSeikkaFlightRuntime;
  t.step();
  first.stop(false);
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime, undefined,
    "stop must delete the global handle");
  assert.equal(first.status().ok, false);
  // Restart without a page reload.
  assert.equal(t.install().ok, true, "restart must install again");
  const second = t.windowRef.AstralSeikkaFlightRuntime;
  assert.ok(second && second !== first, "restart must create a new instance");
  assert.equal(second.status().ok, true);
  assert.equal(second.setWaypoint({ x: 0, z: -20 }), true, "restarted runtime must accept waypoints");
  t.step();
  second.stop(false);
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime, undefined);
});

test("P0: a legacy stopped global instance does not block install", () => {
  const t = setupFlight();
  t.windowRef.AstralSeikkaFlightRuntime = { status: () => ({ ok: false }), stop() {} };
  assert.equal(t.install().ok, true);
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime.status().ok, true);
  t.windowRef.AstralSeikkaFlightRuntime.stop(false);
});

test("P0: AnimationBridge failure is diagnosed, visible and loop survives", () => {
  const t = setupFlight({ animate: () => ({ ok: false, reason: "limits" }) });
  assert.equal(t.install().ok, true);
  const runtime = t.windowRef.AstralSeikkaFlightRuntime;
  t.step(); t.step(); t.step();
  const status = runtime.status();
  assert.equal(status.ok, true, "loop must survive bridge failures");
  assert.ok(status.diagnostic.count >= 3, "every failure must be counted");
  assert.equal(status.diagnostic.last.code, "animation-bridge");
  assert.ok(t.hudStatus().includes("⚠ animation-bridge"),
    "fresh error must be visible in the HUD, got: " + t.hudStatus());
  assert.equal(t.consoleErrors.length, 1, "console logging must be throttled");
  assert.ok(t.rafQueue.length > 0, "next frame must still be scheduled");
  runtime.stop(false);
});

test("P0: quest step failure is diagnosed instead of swallowed", () => {
  const questRuntime = {
    framePoints: () => CRYSTAL_POINTS,
    step: () => { throw new Error("quest boom"); },
    status: () => ({ collected: 0, total: 3, remaining: ["azure"], complete: false })
  };
  const t = setupFlight({ questRuntime });
  assert.equal(t.install().ok, true);
  t.step();
  const diagnostic = t.windowRef.AstralSeikkaFlightRuntime.status().diagnostic;
  assert.equal(diagnostic.last.code, "quest-update");
  assert.ok(diagnostic.last.message.includes("quest boom"));
  assert.ok(t.hudStatus().includes("⚠ quest-update"));
  t.windowRef.AstralSeikkaFlightRuntime.stop(false);
});

test("P0: HUD readings row is short enough not to truncate the crystal count", () => {
  const questRuntime = {
    framePoints: () => CRYSTAL_POINTS,
    step: () => ({ collected: 1, total: 3, remaining: ["violet", "gold"], complete: false }),
    status: () => ({ collected: 1, total: 3, remaining: ["violet", "gold"], complete: false })
  };
  const t = setupFlight({ questRuntime });
  assert.equal(t.install().ok, true);
  t.step();
  const text = t.hudStatus();
  assert.ok(text.includes("💎 1/3"), "crystal count must be present: " + text);
  assert.ok(!text.includes("etsi taivaalta"), "long quest sentence must not overflow the pill");
  assert.ok(text.length <= 64, "readings row must stay short, got " + text.length + ": " + text);
  const style = t.created.find(e => e.id === "seikka-flight-control-style");
  assert.ok(style.textContent.includes("max-width:min(78vw,380px)"), "HUD pill must be wide enough");
  t.windowRef.AstralSeikkaFlightRuntime.stop(false);
});

function setupBoot({ canvasPresent = true, addParts = () => true } = {}) {
  const t = setupFlight({ canvasPresent });
  const toggle = stubElement("button", t.ctx);
  toggle.click = () => {};
  const baseGet = t.documentRef.getElementById.bind(t.documentRef);
  t.documentRef.getElementById = id => id === "board-3d-toggle" ? toggle : baseGet(id);
  t.windowRef.Astral3MFEditorD12 = { addParts, invalidate: () => {} };
  t.windowRef.AstralBoard3D = { getStatus: () => ({ active: true, webglReady: true }) };
  return {
    ...t,
    launch: () => launchSeikkaPreview({
      windowRef: t.windowRef,
      documentRef: t.documentRef,
      geometryInstaller: () => ({ ok: true }),
      watermarkInstaller: () => ({})
      // flightInstaller intentionally omitted: the real installer runs.
    })
  };
}

test("P0: boot does not report success when the real flight install fails", () => {
  const t = setupBoot({ canvasPresent: false });
  const result = t.launch();
  assert.equal(result.ok, false, "boot must not claim success without flight");
  assert.equal(result.reason, "flight-canvas-unavailable");
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime, undefined);
});

test("P0: boot stops the flight runtime if crystal geometry insertion fails", () => {
  const t = setupBoot({ addParts: () => false });
  const result = t.launch();
  assert.equal(result.ok, false);
  assert.equal(result.reason, "crystal-geometry-insertion-failed");
  assert.equal(t.windowRef.AstralSeikkaFlightRuntime, undefined,
    "a failed boot must not leave a half-started runtime");
});

test("P0: boot succeeds end-to-end with the real flight installer and opens the map", async () => {
  const t = setupBoot();
  const result = t.launch();
  assert.equal(result.ok, true);
  assert.equal(result.flight.ok, true);
  assert.ok(t.windowRef.AstralSeikkaFlightRuntime, "runtime handle must exist");
  await sleep(50);
  const map = t.windowRef.AstralSeikkaDragonMap;
  assert.ok(map, "map must open from boot");
  map.destroy();
  t.windowRef.AstralSeikkaFlightRuntime.stop(false);
});

// --- map touch long-press ---------------------------------------------------

function setupMap({ setWaypoint = null } = {}) {
  const ctx = recordingCtx();
  const created = [];
  const documentRef = {
    created,
    defaultView: { addEventListener() {}, removeEventListener() {} },
    createElement(tag) {
      const el = stubElement(tag, ctx);
      created.push(el);
      return el;
    }
  };
  const host = stubElement("div", ctx);
  const calls = [];
  let wp = null;
  const map = createSeikkaDragonMap({
    host, documentRef,
    storage: { getItem: () => null, setItem: () => {} },
    terrainSample: () => 0,
    getDragon: () => ({ position: [0, 0.4, 4], yaw: 0 }),
    getQuest: () => ({
      status: () => ({ collectedIds: [] }),
      framePoints: () => CRYSTAL_POINTS
    }),
    setWaypoint: setWaypoint || (point => {
      calls.push(point);
      wp = point ? { target: point, legs: [point], index: 0, done: false } : null;
      return true;
    }),
    getWaypoint: () => wp,
    longPressMs: 25
  });
  const canvas = created.find(e => e.tag === "canvas");
  const title = created.find(e => e.tag === "span");
  const cancel = created.find(e => e.dataset.tool === "cancel");
  return { map, canvas, title, cancel, calls, created };
}

test("P0: touch long-press survives fingertip drift and carries crystal height", async () => {
  const t = setupMap();
  try {
    assert.ok(t.canvas.style.cssText.includes("touch-action:none"),
      "canvas itself must opt out of browser touch gestures");
    assert.ok(t.canvas.style.cssText.includes("-webkit-touch-callout:none"),
      "canvas must opt out of the long-press callout");
    // Violet crystal marker at world (10,-16) -> canvas ~(156,54).
    const down = t.canvas.fire("pointerdown", {
      pointerId: 11, pointerType: "touch", isPrimary: true, clientX: 156, clientY: 54
    });
    assert.equal(down.defaultPrevented, true, "touch press must claim the gesture");
    assert.deepEqual(t.canvas.captured, [11], "press must capture the pointer");
    // Fingertip centroid drift (18px) and sliding off the small canvas
    // must not cancel a touch long-press; a second finger neither.
    t.canvas.fire("pointermove", { pointerId: 11, pointerType: "touch", clientX: 174, clientY: 54 });
    t.canvas.fire("pointerleave", { pointerId: 11, pointerType: "touch", clientX: 174, clientY: 54 });
    t.canvas.fire("pointerdown", { pointerId: 12, pointerType: "touch", isPrimary: false, clientX: 60, clientY: 60 });
    t.canvas.fire("pointerup", { pointerId: 12, pointerType: "touch", clientX: 60, clientY: 60 });
    await sleep(70);
    assert.equal(t.calls.length, 1, "touch long-press must set exactly one waypoint");
    assert.ok(Math.abs(t.calls[0].x - 10) < 0.5 && Math.abs(t.calls[0].z - -16) < 0.5,
      "waypoint must be the violet crystal, got " + JSON.stringify(t.calls[0]));
    assert.equal(t.calls[0].y, 7.4, "waypoint must carry the crystal height");
    assert.equal(t.map.getState().destination.y, 7.4);
  } finally { t.map.destroy(); }
});

test("P0: touch long-press still cancels on a real drag; mouse threshold unchanged", async () => {
  const t = setupMap();
  try {
    t.canvas.fire("pointerdown", { pointerId: 21, pointerType: "touch", isPrimary: true, clientX: 110, clientY: 100 });
    t.canvas.fire("pointermove", { pointerId: 21, pointerType: "touch", clientX: 150, clientY: 100 });
    await sleep(70);
    assert.equal(t.calls.length, 0, "a 40px touch drag must cancel the long-press");
    t.canvas.fire("pointerdown", { pointerId: 22, pointerType: "mouse", button: 0, clientX: 110, clientY: 100 });
    t.canvas.fire("pointermove", { pointerId: 22, pointerType: "mouse", buttons: 1, clientX: 124, clientY: 100 });
    await sleep(70);
    assert.equal(t.calls.length, 0, "a 14px mouse move must still cancel");
    const menu = t.canvas.fire("contextmenu", {});
    assert.equal(menu.defaultPrevented, true, "context menu must be prevented on the map");
  } finally { t.map.destroy(); }
});

test("P0: a refused waypoint gives visible feedback on the map", async () => {
  const t = setupMap({ setWaypoint: () => false });
  try {
    t.canvas.fire("pointerdown", { pointerId: 31, pointerType: "touch", isPrimary: true, clientX: 110, clientY: 100 });
    await sleep(70);
    assert.equal(t.map.getState().destination, null);
    assert.ok(t.title.textContent.includes("Ei kelpaa"),
      "refusal must be visible, title was: " + t.title.textContent);
    assert.ok(t.canvas.style.outline.includes("#ff8a7a"));
  } finally { t.map.destroy(); }
});

test("P0: map title and cancel label fit the small panel", () => {
  const t = setupMap();
  try {
    assert.equal(t.title.textContent, "🐉 Kartta");
    assert.ok(t.cancel.style.cssText.includes("flex:0 0 auto"));
    assert.ok(t.cancel.style.cssText.includes("white-space:nowrap"),
      "Peruuta must not shrink/clip in the toolbar");
  } finally { t.map.destroy(); }
});

// --- autopilot altitude -----------------------------------------------------

function flyNavigatorTo(target, start = [0, 0.4, 4]) {
  const nav = createWaypointNavigator({ terrainSample: () => 0 });
  nav.setTarget({ x: start[0], y: start[1], z: start[2] }, target);
  const quest = createSeikkaCrystalQuest({ home: HOME });
  let state = createFlightState(start, 0);
  let minDistance = Infinity;
  for (let i = 0; i < 60 * 60 && nav.active(); i++) {
    const input = nav.inputFor(state);
    if (!input) break;
    state = stepFlight(state, input, 1 / 60);
    quest.step(state.position, { landed: false });
    if (Number.isFinite(target.y)) {
      minDistance = Math.min(minDistance, Math.hypot(
        state.position[0] - target.x,
        state.position[1] - target.y,
        state.position[2] - target.z));
    }
  }
  return { state, nav, quest, minDistance };
}

test("P0: autopilot collects every crystal including violet at altitude", () => {
  const targets = [
    ["azure", { x: -8, y: 5.4, z: -8 }],
    ["violet", { x: 10, y: 7.4, z: -16 }],
    ["gold", { x: 16, y: 4.4, z: 4 }]
  ];
  for (const [id, target] of targets) {
    const { nav, quest, minDistance } = flyNavigatorTo(target);
    assert.ok(minDistance <= 2.7,
      id + " must enter the collect radius, closest was " + minDistance.toFixed(2));
    assert.ok(quest.status().collectedIds.includes(id), id + " must be collected");
    assert.equal(nav.active(), false, id + " journey must finish");
  }
});

test("P0: setting a waypoint from altitude does not drop the dragon", () => {
  const nav = createWaypointNavigator({ terrainSample: () => 0 });
  nav.setTarget({ x: 0, y: 18, z: 4 }, { x: 16, y: 4.4, z: 4 });
  let state = { ...createFlightState([0, 18, 4], 0), airborne: true, groundY: 0.4 };
  const first = nav.inputFor(state);
  assert.ok(first.lift > -0.3,
    "first autopilot input must not command a dive, lift was " + first.lift);
  for (let i = 0; i < 60; i++) state = stepFlight(state, nav.inputFor(state), 1 / 60);
  assert.ok(state.position[1] > 16,
    "altitude must descend gradually, was " + state.position[1].toFixed(2) + " after 1s");
});

test("P0: runtime enriches an XZ waypoint near a crystal with its height", () => {
  const questRuntime = {
    framePoints: () => CRYSTAL_POINTS,
    step: () => ({ collected: 0, total: 3, remaining: ["azure", "violet", "gold"], complete: false }),
    status: () => ({ collected: 0, total: 3, remaining: ["azure", "violet", "gold"], complete: false })
  };
  const t = setupFlight({ questRuntime });
  assert.equal(t.install().ok, true);
  const runtime = t.windowRef.AstralSeikkaFlightRuntime;
  assert.equal(runtime.setWaypoint({ x: 10, z: -16 }), true);
  assert.equal(runtime.waypoint().target.y, 7.4, "violet height must be attached");
  assert.equal(runtime.setWaypoint({ x: 0, z: -20, y: NaN }), false, "invalid height must be refused");
  runtime.stop(false);
});

// SEIKKA-START-CAMERA04 (portrait round 3): the board's
// d14CameraSetMode('free') restores a saved free-camera pose
// (d14SavedFreeCamera) over the current pose. Install used to
// frameUfo first and setMode('free') after, so a saved close-up pose
// (created on the device's saved-workspace boot path; a fresh profile
// never creates one) replaced the deterministic start framing and the
// dragon was off-screen in portrait, also after reload. This double
// mirrors the board contract faithfully: leaving free saves the pose,
// entering free restores and clears it, frameUfo derives focus from
// the points' bbox centre and distance from the diagonal.
function boardCameraDouble(savedPose) {
  const state = {
    mode: "follow",
    saved: savedPose,
    pose: { focus: [0, 0, 0], distance: 3.6, yaw: 0, pitch: 0 }
  };
  return {
    state,
    camera: {
      enable: () => true,
      reset: () => {},
      status: () => ({ navigation: true, travel: true,
        focus: state.pose.focus.slice(), distance: state.pose.distance,
        eye: [0, 0, 0] }),
      frameUfo(points) {
        const lo = [0, 1, 2].map(i => Math.min(...points.map(p => p[i])));
        const hi = [0, 1, 2].map(i => Math.max(...points.map(p => p[i])));
        state.pose = {
          focus: lo.map((v, i) => (v + hi[i]) / 2),
          distance: Math.max(3.6, Math.hypot(...hi.map((v, i) => v - lo[i])) * .8),
          yaw: -.32, pitch: .30
        };
        return true;
      }
    },
    viewModes: {
      mode: () => state.mode,
      status: () => ({ target: state.chosen || "dragon:1" }),
      choose(id) { state.chosen = id; return true; },
      setMode(mode) {
        if (mode !== "free" && state.mode === "free" && !state.saved) {
          state.saved = { ...state.pose, focus: state.pose.focus.slice() };
        }
        state.mode = mode;
        if (mode === "free" && state.saved) {
          state.pose = state.saved;
          state.saved = null;
        }
        return true;
      }
    }
  };
}

const SAVED_CLOSEUP = { focus: [11, 0.5, 0], distance: 3.6, yaw: 0.9, pitch: -0.1 };

function installWithSavedPose({ innerWidth, innerHeight }) {
  const questRuntime = {
    framePoints: () => CRYSTAL_POINTS,
    step: () => ({ collected: 0, total: 3, remaining: ["azure", "violet", "gold"], complete: false }),
    status: () => ({ collected: 0, total: 3, remaining: ["azure", "violet", "gold"], complete: false })
  };
  const t = setupFlight({ questRuntime });
  const board = boardCameraDouble({ ...SAVED_CLOSEUP, focus: SAVED_CLOSEUP.focus.slice() });
  t.windowRef.AstralCameraControlsD08e = board.camera;
  t.windowRef.AstralViewModesD14A = board.viewModes;
  t.windowRef.innerWidth = innerWidth;
  t.windowRef.innerHeight = innerHeight;
  const result = t.install();
  assert.equal(result.ok, true);
  return { t, board };
}

test("CAMERA04: saved free pose cannot override the portrait start framing", () => {
  // Canvas stub rect is 220x200 (landscape-ish); the window is the
  // portrait phone. Window aspect must win.
  const { t, board } = installWithSavedPose({ innerWidth: 886, innerHeight: 1920 });
  assert.equal(board.state.mode, "free");
  assert.equal(board.state.saved, null, "saved pose is consumed by the mode switch");
  assert.ok(Math.abs(board.state.pose.distance - 30) < 1e-9,
    "portrait start distance must be 30, was " + board.state.pose.distance);
  assert.deepEqual(board.state.pose.focus.map(v => Math.round(v * 10) / 10), [-0.8, 2.9, 2.8],
    "focus anchors on the rendered dragon home, not the saved close-up");
  assert.equal(board.state.pose.yaw, -.32);
  assert.equal(board.state.pose.pitch, .30);
  t.windowRef.AstralSeikkaFlightRuntime.stop(false);
});

test("CAMERA04: saved free pose cannot override the landscape start framing", () => {
  const { t, board } = installWithSavedPose({ innerWidth: 1920, innerHeight: 1080 });
  assert.equal(board.state.mode, "free");
  assert.ok(board.state.pose.distance > 20,
    "landscape overview distance must survive, was " + board.state.pose.distance);
  assert.deepEqual(board.state.pose.focus.map(v => Math.round(v * 10) / 10), [4, 3.9, -6],
    "focus is the whole-field centre, not the saved close-up");
  t.windowRef.AstralSeikkaFlightRuntime.stop(false);
});

test("CAMERA04: Palauta restores the start framing in Seikka", () => {
  const { t, board } = installWithSavedPose({ innerWidth: 886, innerHeight: 1920 });
  const runtime = t.windowRef.AstralSeikkaFlightRuntime;
  // Player switches to follow and the camera ends up close again.
  board.viewModes.setMode("follow");
  board.state.pose = { ...SAVED_CLOSEUP, focus: SAVED_CLOSEUP.focus.slice() };
  assert.equal(runtime.restoreStartCamera(), true);
  assert.equal(board.state.mode, "free");
  assert.ok(Math.abs(board.state.pose.distance - 30) < 1e-9,
    "Palauta must restore portrait start distance, was " + board.state.pose.distance);
  assert.deepEqual(board.state.pose.focus.map(v => Math.round(v * 10) / 10), [-0.8, 2.9, 2.8]);
  runtime.stop(false);
});

// SEIKKA-START-CAMERA05 (portrait round 4): CAMERA04 shipped and the
// device still showed the close labyrinth; Seuraa and Palauta did not
// change the view. frameUfo's final pose is deterministic, so the
// production state itself must be observable and the framing must
// self-correct. These tests simulate the two remaining mechanisms:
// an async path re-posing the camera after install, and a canvas
// rect that disagrees with the window (saved menu-skin layout
// cropping the render). Both fail on the CAMERA04 code.
test("CAMERA05: guard re-asserts framing after an async camera override", async () => {
  const { t, board } = installWithSavedPose({ innerWidth: 886, innerHeight: 1920 });
  const runtime = t.windowRef.AstralSeikkaFlightRuntime;
  assert.ok(Math.abs(board.state.pose.distance - 30) < 1e-9);
  // Async boot/restore path re-poses the camera after install.
  board.state.pose = { ...SAVED_CLOSEUP, focus: SAVED_CLOSEUP.focus.slice() };
  await sleep(450);
  assert.ok(Math.abs(board.state.pose.distance - 30) < 1e-9,
    "guard must restore portrait start distance, was " + board.state.pose.distance);
  assert.deepEqual(board.state.pose.focus.map(v => Math.round(v * 10) / 10), [-0.8, 2.9, 2.8]);
  const types = runtime.status().cameraDiag.map(e => e.type);
  assert.ok(types.includes("guard-check"), "guard checks are recorded: " + types.join(","));
  runtime.stop(false);
});

test("CAMERA05: user camera input ends the guard", async () => {
  const { t, board } = installWithSavedPose({ innerWidth: 886, innerHeight: 1920 });
  const runtime = t.windowRef.AstralSeikkaFlightRuntime;
  t.canvas.fire("pointerdown", { pointerId: 1 });
  board.state.pose = { ...SAVED_CLOSEUP, focus: SAVED_CLOSEUP.focus.slice() };
  await sleep(450);
  assert.equal(board.state.pose.distance, 3.6,
    "guard must not fight the player's own camera move");
  runtime.stop(false);
});

test("CAMERA05: canvas rect mismatch forces shell layout and re-frames", () => {
  const questRuntime = {
    framePoints: () => CRYSTAL_POINTS,
    step: () => ({ collected: 0, total: 3, remaining: ["azure", "violet", "gold"], complete: false }),
    status: () => ({ collected: 0, total: 3, remaining: ["azure", "violet", "gold"], complete: false })
  };
  const t = setupFlight({ questRuntime });
  const board = boardCameraDouble(null);
  t.windowRef.AstralCameraControlsD08e = board.camera;
  t.windowRef.AstralViewModesD14A = board.viewModes;
  t.windowRef.innerWidth = 886;
  t.windowRef.innerHeight = 1920;
  // Saved menu-skin layout: canvas rect is a wide landscape box that
  // overflows the portrait window, cropping the render.
  t.canvas.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 1600, height: 900, right: 1600, bottom: 900 });
  const forced = [];
  for (const el of [t.host, t.canvas]) {
    el.style = { setProperty: (k, v, p) => forced.push([k, v, p]) };
  }
  assert.equal(t.install().ok, true);
  assert.ok(forced.some(([k, v, p]) => k === "width" && v === "100%" && p === "important"),
    "shell layout must be forced inline !important: " + JSON.stringify(forced));
  const diag = t.windowRef.AstralSeikkaFlightRuntime.status().cameraDiag;
  const retry = diag.find(e => e.type === "frame-retry");
  assert.ok(retry && retry.cropped === true && retry.forced === true,
    "diagnostics must record the cropped rect and the forced layout");
  t.windowRef.AstralSeikkaFlightRuntime.stop(false);
});

test("CAMERA05: diagnostics expose production camera state and dragon target", () => {
  const { t, board } = installWithSavedPose({ innerWidth: 886, innerHeight: 1920 });
  const runtime = t.windowRef.AstralSeikkaFlightRuntime;
  assert.equal(board.state.chosen, "dragon:1",
    "Seuraa/Silmistä must target the Seikka dragon");
  const status = runtime.status();
  const types = status.cameraDiag.map(e => e.type);
  for (const type of ["frame-before", "frame-after", "choose-target", "installed"]) {
    assert.ok(types.includes(type), "diag must record " + type + ": " + types.join(","));
  }
  const before = status.cameraDiag.find(e => e.type === "frame-before");
  assert.equal(before.aspectSource, "window");
  assert.ok(Math.abs(before.aspect - 886 / 1920) < 1e-9);
  assert.equal(before.snapshot.window.innerWidth, 886);
  assert.equal(before.intended.distance, 30);
  const hook = t.windowRef.AstralSeikkaCameraDiag();
  assert.equal(hook.snapshot.mode, "free");
  assert.ok(Math.abs(hook.snapshot.camera.distance - 30) < 1e-9);
  runtime.stop(false);
  assert.equal(t.windowRef.AstralSeikkaCameraDiag, undefined,
    "diagnostics hook is removed on stop");
});
