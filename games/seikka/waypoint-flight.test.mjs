/**
 * waypoint-flight tests — the flight runtime steers to a map waypoint.
 *
 * Drives the real installSeikkaFlightRuntime with a stub DOM and a manual
 * rAF driver (same harness shape as flight-controls.test.mjs): a waypoint
 * set from the map must fly the dragon there with no teleport, and any
 * manual input (stick, keys, Nouse) must take over mid-journey.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { installSeikkaFlightRuntime } from "./flight-runtime.mjs";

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
  assert.ok(runtime && typeof runtime.setWaypoint === "function", "runtime must expose setWaypoint");
  const byId = id => created.find(e => e.id === id);
  const stick = byId("seikka-flight-stick");
  const actions = byId("seikka-flight-actions");
  const climb = actions.children[0];
  assert.ok(stick && climb, "flight HUD controls must be created");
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
  function state() {
    return runtime.status().state;
  }
  return {
    runtime, documentRef, windowRef, stick, climb, centre, step, run, state,
    stop() { runtime.stop(false); }
  };
}

test("waypoint flies the dragon to the target and arrives, with no teleport", () => {
  const t = setup();
  try {
    // Spawn is [0, 0.4, 4]; target 24 units ahead (north, yaw 0 flies -Z).
    assert.equal(t.runtime.setWaypoint({ x: 0, z: -20 }), true);
    let maxStep = 0, prev = t.state().position.slice(), arrived = false;
    for (let i = 0; i < 60 * 20; i++) {
      t.step();
      const p = t.state().position;
      maxStep = Math.max(maxStep, Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]));
      prev = p.slice();
      if (t.runtime.waypoint() === null) { arrived = true; break; }
    }
    assert.equal(arrived, true, "the dragon must arrive at the waypoint");
    assert.ok(maxStep < 0.3, `no teleport: max step per tick ${maxStep}`);
    const end = t.state().position;
    assert.ok(Math.hypot(end[0] - 0, end[2] - -20) < 1.5, `must end at the target, ended at ${end}`);
  } finally { t.stop(); }
});

test("stick input cancels the waypoint mid-journey", () => {
  const t = setup();
  try {
    assert.equal(t.runtime.setWaypoint({ x: 0, z: -20 }), true);
    t.run(1);
    assert.ok(t.runtime.waypoint() !== null, "waypoint must be active after 1 s");
    t.stick.fire("pointerdown", { pointerId: 7, clientX: t.centre.x, clientY: t.centre.y });
    t.stick.fire("pointermove", { pointerId: 7, clientX: t.centre.x, clientY: 520 });
    t.step();
    assert.equal(t.runtime.waypoint(), null, "stick input must cancel the waypoint");
  } finally { t.stop(); }
});

test("arrow-key input cancels the waypoint mid-journey", () => {
  const t = setup();
  try {
    assert.equal(t.runtime.setWaypoint({ x: 0, z: -20 }), true);
    t.run(1);
    t.documentRef.fire("keydown", { key: "ArrowUp" });
    t.step();
    assert.equal(t.runtime.waypoint(), null, "arrow-key input must cancel the waypoint");
    t.documentRef.fire("keyup", { key: "ArrowUp" });
  } finally { t.stop(); }
});

test("Nouse cancels the waypoint mid-journey", () => {
  const t = setup();
  try {
    assert.equal(t.runtime.setWaypoint({ x: 0, z: -20 }), true);
    t.run(1);
    t.climb.fire("pointerdown", { pointerId: 3, clientX: 0, clientY: 0 });
    t.step();
    assert.equal(t.runtime.waypoint(), null, "Nouse must cancel the waypoint");
    t.climb.fire("pointerup", { pointerId: 3, clientX: 0, clientY: 0 });
  } finally { t.stop(); }
});

test("a new waypoint replaces the old one, clearWaypoint stops the journey", () => {
  const t = setup();
  try {
    assert.equal(t.runtime.setWaypoint({ x: 0, z: -20 }), true);
    assert.equal(t.runtime.setWaypoint({ x: 10, z: 10 }), true);
    assert.deepEqual(t.runtime.waypoint().target, { x: 10, z: 10 });
    assert.equal(t.runtime.clearWaypoint(), true);
    assert.equal(t.runtime.waypoint(), null);
  } finally { t.stop(); }
});

test("invalid waypoints are refused", () => {
  const t = setup();
  try {
    assert.equal(t.runtime.setWaypoint(null), false);
    assert.equal(t.runtime.setWaypoint({ x: NaN, z: 0 }), false);
    assert.equal(t.runtime.setWaypoint({ x: 0 }), false);
    assert.equal(t.runtime.waypoint(), null);
  } finally { t.stop(); }
});
