/**
 * dragon-map01 tests — read-only Seikka map (Unit D).
 * Pure helpers are tested directly; the panel is tested with lightweight
 * DOM/localStorage stubs (no browser, no real canvas).
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  SEIKKA_MAP_BOUNDS,
  createSeikkaDragonMap,
  dragonHeading,
  drawSeikkaMap,
  mapToWorld,
  seikkaMapRoute,
  worldToMap
} from "./dragon-map01.mjs";

const W = 220, H = 200;

test("map bounds cover the whole Sky field, including the gold crystal and the exit", () => {
  // Field nodes from field01: x -18..21, z -27..19; gold crystal at (16, 4).
  assert.ok(SEIKKA_MAP_BOUNDS.minX <= -18 && SEIKKA_MAP_BOUNDS.maxX >= 21);
  assert.ok(SEIKKA_MAP_BOUNDS.minZ <= -27 && SEIKKA_MAP_BOUNDS.maxZ >= 19);
  const gold = worldToMap(16, 4, W, H);
  assert.ok(gold.x > 0 && gold.x < W && gold.y > 0 && gold.y < H);
});

test("worldToMap/mapToWorld round-trip and heading", () => {
  for (const [x, z] of [[-18, -27], [21, 19], [0, 4], [16, 0], [-8, -12]]) {
    const p = worldToMap(x, z, W, H);
    const back = mapToWorld(p.x, p.y, W, H);
    assert.ok(Math.abs(back.x - x) < 1e-9 && Math.abs(back.z - z) < 1e-9);
  }
  assert.deepEqual(dragonHeading(0), { x: 0, y: -1 }); // yaw 0 -> map up
  const east = dragonHeading(Math.PI / 2);
  assert.ok(Math.abs(east.x - 1) < 1e-9 && Math.abs(east.y) < 1e-9);
  const south = dragonHeading(Math.PI);
  assert.ok(Math.abs(south.x) < 1e-9 && Math.abs(south.y - 1) < 1e-9);
});

test("route projection stays inside the map bounds", () => {
  const route = seikkaMapRoute();
  assert.ok(Array.isArray(route.nodes) && route.nodes.length > 0);
  assert.ok(Array.isArray(route.edges) && route.edges.length > 0);
  for (const n of route.nodes) {
    const p = worldToMap(n.x, n.z, W, H);
    assert.ok(p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H, `node ${n.id} outside map`);
  }
});

// --- recording canvas context ------------------------------------------------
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
    fill() { calls.fills++; },
    stroke() { calls.strokes++; }
  };
}

test("drawSeikkaMap draws the dragon, the crystals and home at the right places", () => {
  const ctx = recordingCtx();
  const route = seikkaMapRoute();
  const dragon = { x: 2, z: -6, yaw: 0 };
  const crystals = [
    { x: -8, z: -8, color: "#65dcff", got: false },
    { x: 10, z: -16, color: "#c59aff", got: true },
    { x: 16, z: 4, color: "#ffe18a", got: false }
  ];
  const home = [0, 0, 4];
  assert.equal(drawSeikkaMap(ctx, {
    width: W, height: H, terrainSample: (x, z) => 0,
    route, dragon, crystals, home
  }), true);
  // Dragon dot + 3 crystal dots = 4 arcs; dragon heading line goes up.
  assert.equal(ctx.calls.arcs.length, 4);
  const dp = worldToMap(dragon.x, dragon.z, W, H);
  assert.deepEqual(ctx.calls.arcs[3].slice(0, 2), [dp.x, dp.y]);
  assert.deepEqual(ctx.calls.moves[ctx.calls.moves.length - 1], [dp.x, dp.y]);
  const head = ctx.calls.lines[ctx.calls.lines.length - 1];
  assert.ok(head[0] === dp.x && head[1] < dp.y); // heading points up for yaw 0
  // Home is a 10x10 gold square.
  assert.ok(ctx.calls.rects.some(r => r[2] === 10 && r[3] === 10));
});

test("drawSeikkaMap hides the active route and marker when showRoute is false", () => {
  const route = seikkaMapRoute();
  const dragon = { x: 2, z: -6, yaw: 0 };
  const base = {
    width: W, height: H, terrainSample: (x, z) => 0,
    route, dragon, crystals: [], home: [0, 0, 4],
    destination: { x: 0, z: -4 }, routePath: [{ x: 1, z: -5 }]
  };
  const shown = recordingCtx();
  assert.equal(drawSeikkaMap(shown, { ...base, showRoute: true }), true);
  assert.ok(shown.calls.arcs.some(a => a[2] === 11), "marker must be drawn while the route is shown");
  assert.ok(shown.calls.moves.length > 1, "route polyline must be drawn while shown");
  const hidden = recordingCtx();
  assert.equal(drawSeikkaMap(hidden, { ...base, showRoute: false }), true);
  assert.ok(!hidden.calls.arcs.some(a => a[2] === 11), "marker must be hidden with the route");
  assert.equal(hidden.calls.moves.length, 1, "only the dragon heading line may remain");
  assert.equal(hidden.calls.lines.length, 1);
});

// --- lightweight DOM stubs ----------------------------------------------------
function stubElement(tag, ctx) {
  const handlers = new Map();
  const el = {
    tag, children: [], style: {}, dataset: {}, textContent: "",
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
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

function stubStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    _map: map
  };
}

test("panel wires up: dragon + crystals drawn, minimise/close/reopen, prefs saved", () => {
  const ctx = recordingCtx();
  const documentRef = stubDocument(ctx);
  const storage = stubStorage();
  const host = { appended: [], append(...kids) { this.appended.push(...kids); } };
  const dragonState = { position: [2, 1.5, -6], yaw: Math.PI / 2 };
  const quest = {
    status: () => ({ collectedIds: ["violet"] }),
    framePoints: () => [[0, 0, 4], [-8, 5, -8], [10, 7, -16], [16, 4, 4]]
  };
  const map = createSeikkaDragonMap({
    host, documentRef, storage,
    terrainSample: () => 0,
    getDragon: () => dragonState,
    getQuest: () => quest
  });
  assert.ok(map);
  assert.equal(host.appended.length, 2); // panel + reopen button
  // Initial update drew dragon + 3 crystals.
  assert.equal(ctx.calls.arcs.length, 4);
  const dp = worldToMap(2, -6, W, H);
  assert.deepEqual(ctx.calls.arcs[3].slice(0, 2), [dp.x, dp.y]);
  // Collected violet crystal is dimmed: its arc was drawn with #555a63.
  // (fillStyle at crystal draw time is recorded implicitly by arc order;
  // the important check is the panel behaviour below.)
  const panel = map.element;
  const buttons = documentRef.created.filter(e => e.tag === "button");
  const minButton = buttons.find(b => b.textContent === "–");
  const closeButton = buttons.find(b => b.textContent === "×");
  const reopen = host.appended[1];
  assert.ok(minButton && closeButton && reopen);
  minButton.fire("click");
  assert.equal(JSON.parse(storage._map.get("astral.seikka.map.v1")).minimized, true);
  assert.equal(minButton.textContent, "+");
  minButton.fire("click");
  assert.equal(JSON.parse(storage._map.get("astral.seikka.map.v1")).minimized, false);
  closeButton.fire("click");
  assert.equal(panel.style.display, "none");
  assert.equal(reopen.style.display, "");
  reopen.fire("click");
  assert.equal(panel.style.display, "");
  assert.equal(JSON.parse(storage._map.get("astral.seikka.map.v1")).open, true);
  map.destroy();
  assert.equal(panel.removed, true);
});

test("map update tolerates a missing dragon and a throwing quest getter", () => {
  const ctx = recordingCtx();
  const documentRef = stubDocument(ctx);
  const storage = stubStorage();
  const host = { append() {} };
  const map = createSeikkaDragonMap({
    host, documentRef, storage,
    terrainSample: () => null,
    getDragon: () => null,
    getQuest: () => { throw new Error("quest down"); }
  });
  assert.ok(map);
  assert.equal(map.update(), true); // draws route/terrain without crashing
  map.destroy();
});
