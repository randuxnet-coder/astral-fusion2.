/**
 * flight-controls tests — sustained flight input must sustain flight.
 *
 * Browser test 2026-12-11 (production d8977f50) found the joystick, the
 * arrow keys and the "Eteen" button all weak: a pull/tap gave speed 0.1-0.2
 * briefly, and the Kaasu HUD always showed 0%. These tests drive the real
 * installSeikkaFlightRuntime with a stub DOM and a manual rAF driver.
 *
 * Root causes established from the code (see the v3 report):
 * - "Eteen" is a one-step camera move (cameraMove), not flight input.
 * - The stick only accepts pointermove events whose pointerId matches the
 *   pointerdown id; any driver that re-ids moves (or delivers them to the
 *   window with another id) leaves the throttle at the press-point value.
 * - The bottom menu chrome (#menu-core01-status + #menu-core01-bar,
 *   z-index 10000) covers the stick's centre, so drags starting there
 *   never reach the stick at all (layout fix in boot.mjs).
 * - ArrowUp is lift-only, so it only spools at 0.6 and never gives full
 *   forward thrust.
 * - The Kaasu HUD shows the raw input throttle, not the effective one
 *   (lift spool 0.6 during a Nouse hold reads as 0%).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { installSeikkaFlightRuntime } from "./flight-runtime.mjs";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function stubElement(tag) {
  const handlers = new Map();
  const el = {
    tag, children: [], style: {}, dataset: {}, textContent: "", id: "",
    rect: { left: 0, top: 0, width: 104, height: 104 },
    setAttribute() {},
    append(...kids) { el.children.push(...kids); },
    appendChild(kid) { el.children.push(kid); return kid; },
    remove() { el.removed = true; },
    getBoundingClientRect() {
      return { ...el.rect, right: el.rect.left + el.rect.width, bottom: el.rect.top + el.rect.height };
    },
    setPointerCapture() {},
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
      const full = { ...event, target: el, preventDefault() {} };
      for (const fn of handlers.get(type) || []) fn(full);
      // Real browsers invoke the onclick property on click; the stub must too,
      // otherwise the Eteen camera-move regression would pass vacuously.
      if (type === "click" && typeof el.onclick === "function") el.onclick(full);
    },
    querySelectorAll(sel) {
      return sel === "button" ? el.children.filter(c => c.tag === "button") : [];
    }
  };
  return el;
}

function listeners() {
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
    fire(type, event = {}) {
      for (const fn of map.get(type) || []) fn({ ...event, preventDefault() {} });
    }
  };
}

function setup() {
  const created = [];
  const rafQueue = [];
  let stamp = 0;
  const winL = listeners();
  const docL = listeners();
  const host = stubElement("div");
  const canvas = stubElement("canvas");
  canvas.parentElement = host;
  const cameraBar = stubElement("div");
  cameraBar.id = "astral-camera-nav-bar";
  const eteen = stubElement("button");
  eteen.textContent = "↑ Eteen";
  let cameraMoved = false;
  eteen.onclick = () => { cameraMoved = true; };
  cameraBar.append(eteen);
  const documentRef = {
    created,
    documentElement: { lang: "fi" },
    head: { append() {} },
    body: { append() {} },
    getElementById(id) {
      if (id === "astral-3d-canvas") return canvas;
      if (id === "astral-camera-nav-bar") return cameraBar;
      return null;
    },
    createElement(tag) {
      const el = stubElement(tag);
      created.push(el);
      return el;
    },
    addEventListener: (t, f) => docL.add(t, f),
    removeEventListener: (t, f) => docL.remove(t, f),
    fire: (t, e) => docL.fire(t, e)
  };
  const windowRef = {
    AstralAnimationBridge: {
      entities: () => [{ dragon: true, id: "dragon:1" }],
      animate: () => ({}),
      actorCenter: () => [0, 0, 0],
      restore: () => {}
    },
    AstralCameraControlsD08e: { enable: () => true, frameUfo: () => true },
    AstralTerrainD14B: { sample: () => 0 },
    requestAnimationFrame(cb) { rafQueue.push(cb); return rafQueue.length; },
    cancelAnimationFrame() {},
    addEventListener: (t, f) => winL.add(t, f),
    removeEventListener: (t, f) => winL.remove(t, f),
    fire: (t, e) => winL.fire(t, e)
  };
  const installed = installSeikkaFlightRuntime({ windowRef, documentRef, questRuntime: null });
  assert.equal(installed.ok, true, "flight runtime must install in the stub");
  const runtime = windowRef.AstralSeikkaFlightRuntime;
  assert.ok(runtime && typeof runtime.status === "function", "runtime handle must be exposed on window");
  const byId = id => created.find(e => e.id === id);
  const stick = byId("seikka-flight-stick");
  const knob = byId("seikka-flight-knob");
  const actions = byId("seikka-flight-actions");
  const climb = byId("seikka-flight-climb");
  const forward = byId("seikka-flight-forward");
  const descend = byId("seikka-flight-descend");
  assert.ok(stick && knob && climb && forward && descend, "permanent flight controls must be created");
  stick.rect = { left: 100, top: 500, width: 104, height: 104 };
  const centre = { x: 152, y: 552 };
  function step(ms = 1000 / 60) {
    stamp += ms;
    for (const cb of rafQueue.splice(0)) cb(stamp);
  }
  function run(seconds) {
    const n = Math.round(seconds * 60);
    for (let i = 0; i < n; i++) step();
  }
  function hudText() {
    const s = created.find(e => typeof e.textContent === "string" && e.textContent.includes("Kaasu"));
    return s ? s.textContent : "";
  }
  function speed() {
    const m = hudText().match(/Nopeus ([0-9.]+)/);
    return m ? parseFloat(m[1]) : NaN;
  }
  function throttleShown() {
    const m = hudText().match(/Kaasu ([0-9]+)%/);
    return m ? parseInt(m[1], 10) : NaN;
  }
  function state() {
    return runtime.status().state;
  }
  return {
    runtime, documentRef, windowRef, host, created, stick, actions, climb, forward, descend, eteen,
    cameraMoved: () => cameraMoved,
    centre, step, run, hudText, speed, throttleShown, state,
    stop() { runtime.stop(false); }
  };
}

test("joystick hold sustains speed: continuous pull gives continuous speed", () => {
  const t = setup();
  try {
    t.stick.fire("pointerdown", { pointerId: 7, clientX: t.centre.x, clientY: t.centre.y });
    for (let i = 0; i < 120; i++) {
      t.stick.fire("pointermove", { pointerId: 7, clientX: t.centre.x, clientY: 520 });
      t.step();
    }
    assert.ok(t.speed() > 2, `held stick must sustain speed, got ${t.speed()} (${t.hudText()})`);
    // Spawn is at z=4, so "moved forward" means clearly below the spawn.
    assert.ok(t.state().position[2] < 2, "dragon must have moved forward");
  } finally { t.stop(); }
});

test("joystick keeps steering when move events arrive with another pointer id", () => {
  const t = setup();
  try {
    t.stick.fire("pointerdown", { pointerId: 7, clientX: t.centre.x, clientY: t.centre.y });
    for (let i = 0; i < 120; i++) {
      // Some drivers/browsers deliver moves to the window with a fresh id.
      t.windowRef.fire("pointermove", { pointerId: 99, clientX: t.centre.x, clientY: 520 });
      t.step();
    }
    assert.ok(t.speed() > 2, `re-idded moves must still steer, got ${t.speed()} (${t.hudText()})`);
  } finally { t.stop(); }
});

test("ArrowUp hold flies forward continuously, not just a brief spool", () => {
  const t = setup();
  try {
    t.documentRef.fire("keydown", { key: "ArrowUp" });
    t.run(1);
    assert.ok(t.speed() > 3, `1 s ArrowUp hold must give strong speed, got ${t.speed()}`);
    t.run(1);
    assert.equal(t.state().airborne, true, "ArrowUp hold must take off");
    assert.ok(t.state().position[2] < 2, "ArrowUp hold must move the dragon forward");
  } finally { t.stop(); }
});

test("W hold accelerates (regression guard)", () => {
  const t = setup();
  try {
    t.documentRef.fire("keydown", { key: "w" });
    t.run(2);
    assert.ok(t.speed() > 4, `W hold must accelerate, got ${t.speed()}`);
  } finally { t.stop(); }
});

test("Nouse hold shows real throttle in the HUD (lift spool counts as Kaasu)", () => {
  const t = setup();
  try {
    t.climb.fire("pointerdown", { pointerId: 3, clientX: 0, clientY: 0 });
    t.run(1);
    assert.ok(t.speed() > 0.5, `Nouse hold must spool the engine, got ${t.speed()}`);
    assert.ok(t.throttleShown() > 0, `HUD Kaasu must not read 0% while spooling, got ${t.throttleShown()}%`);
    assert.ok(t.throttleShown() >= 50, `HUD Kaasu must show the spool (~60%), got ${t.throttleShown()}%`);
  } finally { t.stop(); }
});

test("permanent Lennä eteen hold flies the dragon forward instead of moving the camera", () => {
  const t = setup();
  try {
    t.forward.fire("pointerdown", { pointerId: 5, clientX: 0, clientY: 0 });
    t.run(2);
    assert.ok(t.speed() > 2, `Lennä eteen hold must fly forward, got ${t.speed()} (${t.hudText()})`);
    assert.ok(t.state().position[2] < 2, "Lennä eteen hold must move the dragon forward");
    t.forward.fire("pointerup", { pointerId: 5, clientX: 0, clientY: 0 });
    assert.equal(t.cameraMoved(), false, "flight-forward must not move the camera");
    // The camera bar's own Eteen is a camera move again (v9): exactly
    // one flight-forward button exists, beside the stick.
    t.eteen.fire("click", {});
    assert.equal(t.cameraMoved(), true, "camera Eteen keeps its camera action");
  } finally { t.stop(); }
});

test("Lennä eteen release drops the thrust: Kaasu returns to 0%", () => {
  const t = setup();
  try {
    t.forward.fire("pointerdown", { pointerId: 5, clientX: 0, clientY: 0 });
    t.run(1);
    assert.equal(t.throttleShown(), 100, `Lennä eteen hold must show full Kaasu, got ${t.throttleShown()}%`);
    t.forward.fire("pointerup", { pointerId: 5, clientX: 0, clientY: 0 });
    t.run(0.2);
    assert.equal(t.throttleShown(), 0, `Kaasu must drop to 0% after release, got ${t.throttleShown()}%`);
  } finally { t.stop(); }
});

test("repeated ArrowUp presses sustain flight: taps accumulate into takeoff", async () => {
  // Production browser test (98b7a77) found the real cause: the browser
  // test tool cannot hold a key, it sends keydown/keyup pairs, and a bare
  // key Set drops the input between presses, so speed never builds past
  // ~3 and the dragon never takes off. A key must stay live for the
  // release grace after each tap, so the next tap refreshes it.
  const t = setup();
  try {
    for (let i = 0; i < 10; i++) {
      t.documentRef.fire("keydown", { key: "ArrowUp" });
      t.documentRef.fire("keyup", { key: "ArrowUp" });
      t.run(0.2);
      await sleep(50);
    }
    assert.ok(t.speed() > 3, `repeated ArrowUp taps must sustain speed, got ${t.speed()} (${t.hudText()})`);
    assert.equal(t.state().airborne, true, "repeated taps must take off");
    assert.ok(t.state().position[2] < 2, "repeated taps must move the dragon forward");
  } finally { t.stop(); }
});

test("key input ends after the release grace window", async () => {
  const t = setup();
  try {
    t.documentRef.fire("keydown", { key: "ArrowUp" });
    t.run(0.5);
    assert.ok(t.speed() > 1, `ArrowUp must accelerate, got ${t.speed()}`);
    t.documentRef.fire("keyup", { key: "ArrowUp" });
    await sleep(450); // longer than the 350 ms grace
    t.step();
    assert.equal(t.throttleShown(), 0, `Kaasu must drop to 0% after the grace window, got ${t.throttleShown()}%`);
  } finally { t.stop(); }
});

test("Nouse hold shows real throttle in the HUD while airborne (not just on the ground)", () => {
  // Production browser test (98b7a77): at altitude 62.9 -> 90.1 the HUD
  // still read 0% because the lift spool only counted while grounded.
  // Lift is engine work at any altitude, so a Nouse hold must read ~60%.
  const t = setup();
  try {
    t.forward.fire("pointerdown", { pointerId: 5, clientX: 0, clientY: 0 });
    t.run(2);
    assert.equal(t.state().airborne, true, "Lennä eteen hold must take off first");
    t.forward.fire("pointerup", { pointerId: 5, clientX: 0, clientY: 0 });
    const heightBefore = t.state().position[1];
    t.climb.fire("pointerdown", { pointerId: 3, clientX: 0, clientY: 0 });
    t.run(1);
    assert.ok(t.state().position[1] > heightBefore, "Nouse hold must climb while airborne");
    assert.ok(t.throttleShown() >= 50, `HUD Kaasu must show the climb (~60%), got ${t.throttleShown()}%`);
    t.climb.fire("pointerup", { pointerId: 3, clientX: 0, clientY: 0 });
  } finally { t.stop(); }
});
