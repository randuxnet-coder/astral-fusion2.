/**
 * boot map-open tests — the dragon map must actually OPEN from boot.
 *
 * The structural test (seikka-production-fixes.test.mjs) only checks the
 * import string exists in boot.mjs. These tests run launchSeikkaPreview
 * with stubbed DOM/window and verify the guarded dynamic import really
 * creates the map panel, shows it, and that the dragon dot follows the
 * live flight state on the 100 ms update tick.
 *
 * The map handle is exposed on window as AstralSeikkaDragonMap (see
 * boot.mjs) so the test can destroy it and clear its interval; without
 * destroy() the node --test run would hang on the live timer.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { launchSeikkaPreview } from "./boot.mjs";
import { worldToMap } from "./dragon-map01.mjs";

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
  }
  return el;
}

function setup(initialDragon = { position: [2, 1.5, -6], yaw: 0 }) {
  const ctx = recordingCtx();
  const host = { appended: [], append(...kids) { this.appended.push(...kids); } };
  const flightState = { ...initialDragon };
  const windowRef = {
    Astral3MFEditorD12: { addParts: () => true, invalidate: () => {} },
    AstralBoard3D: { getStatus: () => ({ active: true, webglReady: true }) },
    AstralTerrainD14B: { sample: () => 0 },
    AstralSeikkaFlightRuntime: { status: () => ({ state: { ...flightState } }) }
  };
  const toggle = stubElement("button", ctx);
  toggle.click = () => {};
  const canvas = stubElement("canvas", ctx);
  canvas.parentElement = host;
  const created = [];
  const documentRef = {
    created,
    defaultView: { addEventListener() {}, removeEventListener() {} },
    head: { append() {} },
    body: { append() {} },
    getElementById(id) {
      if (id === "board-3d-toggle") return toggle;
      if (id === "astral-3d-canvas") return canvas;
      return null;
    },
    createElement(tag) {
      const el = stubElement(tag, ctx);
      created.push(el);
      return el;
    }
  };
  return {
    ctx, host, flightState, windowRef, documentRef, canvas,
    launch() {
      return launchSeikkaPreview({
        windowRef, documentRef,
        geometryInstaller: () => ({ ok: true }),
        watermarkInstaller: () => ({}),
        flightInstaller: () => ({ ok: true })
      });
    }
  };
}

test("boot opens the dragon map: panel visible, dragon dot drawn from flight state", async () => {
  const t = setup({ position: [2, 1.5, -6], yaw: 0 });
  const result = t.launch();
  assert.equal(result.ok, true);
  await sleep(50); // let the guarded dynamic import resolve
  const map = t.windowRef.AstralSeikkaDragonMap;
  assert.ok(map, "AstralSeikkaDragonMap handle must be exposed by boot");
  assert.equal(t.host.appended.length, 2); // panel + reopen button
  const panel = map.element;
  const reopen = t.host.appended[1];
  assert.equal(panel.style.display, "", "panel must be open by default");
  assert.equal(reopen.style.display, "none", "reopen button hidden while open");
  // Exactly one initial draw: 3 crystal arcs + 1 dragon arc.
  assert.equal(t.ctx.calls.arcs.length, 4);
  const dp = worldToMap(2, -6, W, H);
  assert.deepEqual(t.ctx.calls.arcs[3].slice(0, 2), [dp.x, dp.y]);
  map.destroy();
});

test("map dragon dot follows the flight state on the update tick", async () => {
  const t = setup({ position: [2, 1.5, -6], yaw: 0 });
  const result = t.launch();
  assert.equal(result.ok, true);
  await sleep(50);
  const map = t.windowRef.AstralSeikkaDragonMap;
  assert.ok(map);
  assert.equal(t.ctx.calls.arcs.length, 4);
  // Move the dragon; the 100 ms interval must redraw it at the new spot.
  t.flightState.position = [10, 2, -16];
  t.flightState.yaw = Math.PI / 2;
  await sleep(160);
  assert.ok(t.ctx.calls.arcs.length >= 8, "interval tick must have redrawn");
  const dp = worldToMap(10, -16, W, H);
  const last = t.ctx.calls.arcs[t.ctx.calls.arcs.length - 1];
  assert.deepEqual(last.slice(0, 2), [dp.x, dp.y]);
  map.destroy();
});
