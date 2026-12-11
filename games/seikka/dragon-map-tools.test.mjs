/**
 * dragon-map tools tests — 2D map tools + long-press navigation (v2).
 *
 * Every toolbar button must really do what it says, and a long-press on
 * the canvas must set a destination that the flight runtime steers to.
 * DOM/canvas are lightweight stubs (no browser); the timer-based
 * long-press uses a short longPressMs so the tests stay fast.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  SEIKKA_MAP_LONG_PRESS_MS,
  createSeikkaDragonMap,
  viewBounds,
  worldToMap
} from "./dragon-map01.mjs";

const W = 220, H = 200;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function recordingCtx() {
  const calls = { arcs: [], rects: [], moves: [], lines: [], fills: 0, strokes: 0 };
  return {
    calls,
    clearRect() {},
    set fillStyle(v) { this._fill = v; },
    get fillStyle() { return this._fill; },
    set strokeStyle(v) { this._stroke = v; },
    get strokeStyle() { return this._stroke; },
    set lineWidth(v) { this._lw = v; },
    get lineWidth() { return this._lw; },
    beginPath() {},
    fillRect(x, y, w, h) { calls.rects.push([x, y, w, h]); },
    moveTo(x, y) { calls.moves.push([x, y]); },
    lineTo(x, y) { calls.lines.push([x, y]); },
    arc(x, y, r) { calls.arcs.push([x, y, r]); },
    closePath() {},
    fill() { calls.fills++; },
    stroke() { calls.strokes++; }
  };
}

function stubElement(tag, ctx) {
  const handlers = new Map();
  const el = {
    tag, children: [], style: {}, dataset: {}, textContent: "",
    setAttribute() {},
    append(...kids) { el.children.push(...kids); },
    appendChild(kid) { el.children.push(kid); return kid; },
    remove() { el.removed = true; },
    addEventListener(type, fn) {
      if (!handlers.has(type)) handlers.set(type, []);
      handlers.get(type).push(fn);
    },
    removeEventListener() {},
    fire(type, event = {}) {
      for (const fn of handlers.get(type) || []) fn({ ...event, target: event.target ?? el });
    }
  };
  if (tag === "canvas") {
    el.width = 220; el.height = 200;
    el.getContext = () => ctx;
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 220, height: 200, right: 220, bottom: 200 });
  }
  return el;
}

function stubDocument(ctx) {
  const created = [];
  return {
    created,
    defaultView: { addEventListener() {}, removeEventListener() {} },
    createElement(tag) {
      const el = stubElement(tag, ctx);
      created.push(el);
      return el;
    }
  };
}

function stubStorage(prefs = {}) {
  const map = new Map();
  if (Object.keys(prefs).length) map.set("astral.seikka.map.v1", JSON.stringify(prefs));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    _map: map
  };
}

function setup({
  dragon = { position: [2, 1.5, -6], yaw: 0 },
  prefs = {},
  waypoint = null,
  setWaypoint = null
} = {}) {
  const ctx = recordingCtx();
  const documentRef = stubDocument(ctx);
  const storage = stubStorage(prefs);
  const host = { appended: [], append(...kids) { this.appended.push(...kids); } };
  const dragonState = { ...dragon };
  const quest = {
    status: () => ({ collectedIds: [] }),
    framePoints: () => [[0, 0, 4], [-8, 5, -8], [10, 7, -16], [16, 4, 4]]
  };
  const waypointCalls = [];
  const wp = { current: waypoint };
  // The default runtime stub mirrors production: an accepted waypoint is
  // held by the runtime (getWaypoint returns it) until it is cleared.
  const runtimeSetWaypoint = point => {
    waypointCalls.push(point);
    if (point === null) { wp.current = null; return true; }
    wp.current = { target: { x: point.x, z: point.z }, legs: [{ x: point.x, z: point.z }], index: 0, done: false, viaGraph: false };
    return true;
  };
  const map = createSeikkaDragonMap({
    host, documentRef, storage,
    terrainSample: () => 0,
    getDragon: () => dragonState,
    getQuest: () => quest,
    setWaypoint: setWaypoint || runtimeSetWaypoint,
    getWaypoint: () => wp.current,
    longPressMs: 25
  });
  const tool = name => documentRef.created.find(e => e.tag === "button" && e.dataset.tool === name);
  const canvas = documentRef.created.find(e => e.tag === "canvas");
  return {
    ctx, documentRef, storage, host, dragonState, quest, waypointCalls, wp, map, tool, canvas,
    state: () => map.getState()
  };
}

test("viewBounds: zoom 1 shows the whole field, zoom narrows around the centre", () => {
  const full = viewBounds({ zoom: 1 });
  assert.deepEqual([full.minX, full.maxX, full.minZ, full.maxZ], [-24, 24, -30, 22]);
  const zoomed = viewBounds({ zoom: 2, center: { x: 0, z: 0 } });
  assert.ok(Math.abs((zoomed.maxX - zoomed.minX) - 24) < 1e-9);
  assert.ok(Math.abs((zoomed.maxZ - zoomed.minZ) - 26) < 1e-9);
  // A centre near the edge is clamped so the window never leaves the field.
  const edge = viewBounds({ zoom: 2, center: { x: 24, z: 22 } });
  assert.ok(edge.maxX <= 24 && edge.maxZ <= 22);
  assert.ok(edge.minX >= -24 && edge.minZ >= -30);
});

test("toolbar has all seven real tools", () => {
  const t = setup();
  try {
    for (const name of ["zoom-in", "zoom-out", "center", "crystals", "route", "cancel", "follow"]) {
      assert.ok(t.tool(name), `tool button ${name} must exist`);
    }
    assert.equal(t.state().view.zoom, 1);
    assert.equal(t.state().showCrystals, true);
    assert.equal(t.state().showRoute, true);
    assert.equal(t.state().view.follow, false);
    assert.equal(t.state().longPressNav, true, "long-press navigation is ON by default");
  } finally { t.map.destroy(); }
});

test("zoom in/out changes the view and persists it", () => {
  const t = setup();
  try {
    t.tool("zoom-in").fire("click");
    assert.ok(Math.abs(t.state().view.zoom - 1.5) < 1e-9);
    t.tool("zoom-in").fire("click");
    assert.ok(Math.abs(t.state().view.zoom - 2.25) < 1e-9);
    t.tool("zoom-out").fire("click");
    assert.ok(Math.abs(t.state().view.zoom - 1.5) < 1e-9);
    const prefs = JSON.parse(t.storage._map.get("astral.seikka.map.v1"));
    assert.ok(Math.abs(prefs.zoom - 1.5) < 1e-9, "zoom must be saved in prefs");
  } finally { t.map.destroy(); }
});

test("centre tool moves the view to the dragon", () => {
  const t = setup({ dragon: { position: [10, 2, -16], yaw: 0 } });
  try {
    assert.equal(t.state().view.center, null);
    t.tool("center").fire("click");
    assert.deepEqual(t.state().view.center, { x: 10, z: -16 });
  } finally { t.map.destroy(); }
});

test("crystals toggle really hides the crystals from the drawing", () => {
  const t = setup();
  try {
    t.ctx.calls.arcs.length = 0;
    t.tool("crystals").fire("click");
    assert.equal(t.state().showCrystals, false);
    // One redraw after the toggle: only the dragon dot arc remains.
    assert.equal(t.ctx.calls.arcs.length, 1, "no crystal arcs may be drawn while hidden");
    assert.deepEqual(t.ctx.calls.arcs[0].slice(0, 2),
      [worldToMap(2, -6, W, H).x, worldToMap(2, -6, W, H).y]);
    t.tool("crystals").fire("click");
    assert.equal(t.state().showCrystals, true);
  } finally { t.map.destroy(); }
});

test("route toggle really hides the route graph", () => {
  const t = setup();
  try {
    t.ctx.calls.moves.length = 0;
    t.ctx.calls.lines.length = 0;
    t.tool("route").fire("click");
    assert.equal(t.state().showRoute, false);
    // Only the dragon heading line (one move + one line) may remain.
    assert.equal(t.ctx.calls.moves.length, 1, "no route edges may be drawn while hidden");
    assert.equal(t.ctx.calls.lines.length, 1);
  } finally { t.map.destroy(); }
});

test("follow toggle keeps the view centred on the dragon as it moves", () => {
  const t = setup({ dragon: { position: [2, 1.5, -6], yaw: 0 } });
  try {
    t.tool("follow").fire("click");
    assert.equal(t.state().view.follow, true);
    t.dragonState.position = [10, 2, -16];
    t.map.update();
    assert.deepEqual(t.state().view.center, { x: 10, z: -16 });
    t.dragonState.position = [-8, 1, 8];
    t.map.update();
    assert.deepEqual(t.state().view.center, { x: -8, z: 8 });
  } finally { t.map.destroy(); }
});

test("long-press sets a destination: runtime gets the world point, marker is drawn", async () => {
  const t = setup();
  try {
    // Canvas centre (110, 100) maps to world (0, -4) at zoom 1.
    t.canvas.fire("pointerdown", { pointerId: 1, clientX: 110, clientY: 100 });
    await sleep(60);
    assert.equal(t.waypointCalls.length, 1, "long-press must call setWaypoint once");
    assert.ok(Math.abs(t.waypointCalls[0].x - 0) < 0.01 && Math.abs(t.waypointCalls[0].z - (-4)) < 0.01,
      `destination must be world (0,-4), got ${JSON.stringify(t.waypointCalls[0])}`);
    const dest = t.state().destination;
    assert.ok(dest && Math.abs(dest.x) < 0.01 && Math.abs(dest.z - (-4)) < 0.01);
    // Destination marker: an arc of radius 11 at the destination map point.
    const dp = worldToMap(0, -4, W, H);
    assert.ok(t.ctx.calls.arcs.some(a => Math.abs(a[0] - dp.x) < 1e-9 && Math.abs(a[1] - dp.y) < 1e-9 && a[2] === 11),
      "destination marker must be drawn");
  } finally { t.map.destroy(); }
});

test("long-press does nothing when navigation is turned off in prefs", async () => {
  const t = setup({ prefs: { longPressNav: false } });
  try {
    assert.equal(t.state().longPressNav, false);
    t.canvas.fire("pointerdown", { pointerId: 1, clientX: 110, clientY: 100 });
    await sleep(60);
    assert.equal(t.waypointCalls.length, 0, "disabled long-press must not set a waypoint");
    assert.equal(t.state().destination, null);
  } finally { t.map.destroy(); }
});

test("long-press is cancelled by moving the pointer or by a short press", async () => {
  const t = setup();
  try {
    t.canvas.fire("pointerdown", { pointerId: 1, clientX: 110, clientY: 100 });
    t.canvas.fire("pointermove", { pointerId: 1, clientX: 140, clientY: 100 });
    await sleep(60);
    assert.equal(t.waypointCalls.length, 0, "moving the pointer must cancel the long-press");
    t.canvas.fire("pointerdown", { pointerId: 2, clientX: 110, clientY: 100 });
    await sleep(10);
    t.canvas.fire("pointerup", { pointerId: 2, clientX: 110, clientY: 100 });
    await sleep(60);
    assert.equal(t.waypointCalls.length, 0, "a short press must not set a waypoint");
  } finally { t.map.destroy(); }
});

test("cancel tool clears the destination and tells the runtime", async () => {
  const t = setup();
  try {
    t.canvas.fire("pointerdown", { pointerId: 1, clientX: 110, clientY: 100 });
    await sleep(60);
    assert.ok(t.state().destination, "destination must be set first");
    t.tool("cancel").fire("click");
    assert.equal(t.state().destination, null);
    assert.deepEqual(t.waypointCalls[t.waypointCalls.length - 1], null, "cancel must call setWaypoint(null)");
  } finally { t.map.destroy(); }
});

test("cancel clears the runtime even when the map holds no destination", () => {
  const t = setup();
  try {
    // The runtime is flying a journey the map does not know about (the
    // marker was already cleared): the button must still stop it. In v4
    // this was a no-op and the dragon kept flying.
    t.wp.current = { target: { x: 0, z: -4 }, legs: [{ x: 0, z: -4 }], index: 0, done: false, viaGraph: false };
    t.map.update();
    assert.equal(t.tool("cancel").disabled, false, "cancel must be live while the runtime flies");
    t.tool("cancel").fire("click");
    assert.equal(t.wp.current, null, "cancel must clear the runtime waypoint");
    assert.deepEqual(t.waypointCalls[t.waypointCalls.length - 1], null, "cancel must call setWaypoint(null)");
    assert.equal(t.tool("cancel").disabled, true, "cancel goes quiet once nothing flies");
  } finally { t.map.destroy(); }
});

test("route toggle hides the active navigation route and marker", async () => {
  const t = setup();
  try {
    t.canvas.fire("pointerdown", { pointerId: 1, clientX: 110, clientY: 100 });
    await sleep(60);
    assert.ok(t.state().destination, "destination must be set first");
    // Marker ring (radius 11) is drawn while the route is shown.
    assert.ok(t.ctx.calls.arcs.some(a => a[2] === 11), "destination marker must be drawn");
    t.ctx.calls.arcs.length = 0;
    t.ctx.calls.moves.length = 0;
    t.ctx.calls.lines.length = 0;
    t.tool("route").fire("click");
    assert.equal(t.state().showRoute, false);
    // Only the dragon dot (r5) and heading line may remain: no marker
    // ring, no dashed route, no route graph.
    assert.ok(!t.ctx.calls.arcs.some(a => a[2] === 11), "marker must be hidden with the route");
    assert.equal(t.ctx.calls.moves.length, 1, "only the dragon heading line may remain");
    assert.equal(t.ctx.calls.lines.length, 1);
    // Toggling back on brings the route and marker back.
    t.ctx.calls.arcs.length = 0;
    t.tool("route").fire("click");
    assert.equal(t.state().showRoute, true);
    assert.ok(t.ctx.calls.arcs.some(a => a[2] === 11), "marker must return with the route");
  } finally { t.map.destroy(); }
});

test("follow zooms in so the window really tracks the dragon", () => {
  const t = setup({ dragon: { position: [2, 1.5, -6], yaw: 0 } });
  try {
    // At zoom 1 the whole field is visible: centring on the dragon is a
    // no-op, which is why follow looked broken in the v4 production test.
    const whole = viewBounds({ zoom: 1, center: { x: 10, z: -16 } });
    assert.equal((whole.minX + whole.maxX) / 2, 0, "at zoom 1 the window cannot centre on the dragon");
    t.tool("follow").fire("click");
    assert.equal(t.state().view.follow, true);
    assert.ok(t.state().view.zoom >= 2, "enabling follow must zoom in enough to track");
    t.dragonState.position = [10, 2, -16];
    t.map.update();
    assert.deepEqual(t.state().view.center, { x: 10, z: -16 });
    const window = viewBounds(t.state().view);
    assert.ok(Math.abs((window.minX + window.maxX) / 2 - 10) < 1e-9, "the window must be centred on the dragon");
    assert.ok(Math.abs((window.minZ + window.maxZ) / 2 - (-16)) < 1e-9);
    const prefs = JSON.parse(t.storage._map.get("astral.seikka.map.v1"));
    assert.equal(prefs.follow, true);
    assert.ok(prefs.zoom >= 2, "follow zoom must be saved in prefs");
  } finally { t.map.destroy(); }
});

test("arrival clears the destination marker", async () => {
  const t = setup();
  try {
    t.canvas.fire("pointerdown", { pointerId: 1, clientX: 110, clientY: 100 });
    await sleep(60);
    assert.ok(t.state().destination);
    // The dragon flies onto the destination point.
    t.dragonState.position = [0, 1.5, -4];
    t.map.update();
    assert.equal(t.state().destination, null, "marker must go away on arrival");
  } finally { t.map.destroy(); }
});

test("a waypoint dropped by the runtime clears the stale marker", async () => {
  const wp = { target: { x: 0, z: -4 }, legs: [{ x: 0, z: -4 }], index: 0, done: false, viaGraph: false };
  const t = setup({ waypoint: wp });
  try {
    t.canvas.fire("pointerdown", { pointerId: 1, clientX: 110, clientY: 100 });
    await sleep(60);
    assert.ok(t.state().destination);
    // Manual input took over mid-journey: the runtime dropped the waypoint.
    t.wp.current = null;
    t.map.update();
    assert.equal(t.state().destination, null, "stale marker must not stay after a runtime cancel");
  } finally { t.map.destroy(); }
});

test("long-press is ignored when no runtime accepts the waypoint", async () => {
  const t = setup({ setWaypoint: () => false });
  try {
    t.canvas.fire("pointerdown", { pointerId: 1, clientX: 110, clientY: 100 });
    await sleep(60);
    assert.equal(t.state().destination, null, "a refused waypoint must not leave a marker");
  } finally { t.map.destroy(); }
});

test("default long-press delay is 600 ms", () => {
  assert.equal(SEIKKA_MAP_LONG_PRESS_MS, 600);
});

test("toolbar sits above the canvas so its buttons stay clickable in portrait (v6)", () => {
  const t = setup();
  try {
    // In portrait the camera bar covers the panel's bottom edge, where
    // the toolbar used to sit: its buttons reported "covered" and only
    // worked via keyboard Enter (v5 production test). The toolbar must
    // come first in the panel body, above the canvas.
    const panel = t.map.element;
    const body = panel.children[1];
    assert.deepEqual(body.children.map((c) => c.tag), ["div", "canvas"],
      "toolbar must sit above the canvas in the panel body");
    const toolbar = body.children[0];
    assert.deepEqual(toolbar.children.map((b) => b.dataset.tool),
      ["zoom-in", "zoom-out", "center", "crystals", "route", "cancel", "follow"]);
  } finally { t.map.destroy(); }
});

test("follow centres the dragon exactly even at the field edge (v6)", () => {
  const t = setup({ dragon: { position: [20, 1.5, -28], yaw: 0 } });
  try {
    t.tool("follow").fire("click");
    assert.equal(t.state().view.follow, true);
    t.map.update();
    assert.deepEqual(t.state().view.center, { x: 20, z: -28 });
    const window = viewBounds(t.state().view);
    assert.ok(Math.abs((window.minX + window.maxX) / 2 - 20) < 1e-9,
      "follow must centre on the dragon at the east edge");
    assert.ok(Math.abs((window.minZ + window.maxZ) / 2 - (-28)) < 1e-9,
      "follow must centre on the dragon at the north edge");
    // The drawn dragon dot must sit at the canvas centre.
    t.ctx.calls.arcs.length = 0;
    t.map.update();
    const dots = t.ctx.calls.arcs.filter((a) => a[2] === 5);
    assert.ok(dots.length > 0, "the dragon dot must be drawn");
    const dot = dots[dots.length - 1]; // the dragon is drawn last
    assert.ok(Math.abs(dot[0] - W / 2) < 1e-9 && Math.abs(dot[1] - H / 2) < 1e-9,
      `the dragon dot must be at the canvas centre, got ${JSON.stringify(dot)}`);
  } finally { t.map.destroy(); }
});
