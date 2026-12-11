/**
 * Seikka crystal-collection freeze (v6).
 *
 * The v5 production browser test found the game freezing after the first
 * crystal was collected: 0/3 -> 1/3, then every reading locked and the
 * dragon and the map dot stopped completely (only a reload helped).
 *
 * Root cause (read from board-source/board/liitutaulu/02cz-3d.js, which
 * this test does NOT touch): the 3D board's AnimationBridge caches the
 * dragon's stroke indices when the flight starts, and collecting a
 * crystal deletes its 4 faces from the editor's shared stroke list. A
 * face stored BEFORE the dragon shifts the dragon's indices down by 4,
 * so the next animate() writes to a stale (out-of-bounds) index and
 * throws. The flight loop had no guard, so the rAF chain died and the
 * whole game froze.
 *
 * The fix has two layers, both covered here:
 *   1. boot installs the crystal geometry AFTER the flight runtime, so
 *      the dragon's parts sit before the crystal faces in the stroke
 *      list and deleting a crystal face cannot shift the dragon.
 *   2. the flight tick survives a throwing quest step / pilot update and
 *      keeps the rAF chain alive (defence in depth).
 *
 * The stub bridge below is a faithful miniature of the real
 * AnimationBridge: resolve() derives the dragon indices fresh from the
 * current stroke list, but the preview captured at flight start keeps
 * the ORIGINAL indices and sceneFromBaseline writes to those cached
 * indices — exactly the mechanism that froze production.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { launchSeikkaPreview } from "./boot.mjs";
import { installSeikkaFlightRuntime } from "./flight-runtime.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
    stroke() { calls.strokes++; },
    setLineDash() {}
  };
}

function stubElement(tag, label) {
  const handlers = new Map();
  const el = {
    tag, children: [], style: {}, dataset: {}, textContent: label ?? "",
    className: "", innerHTML: "", id: "",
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
    },
    click() { el.fire("click"); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    setPointerCapture() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 200, height: 200 }; }
  };
  if (tag === "canvas") {
    el.width = 220; el.height = 200;
    el._ctx = recordingCtx();
    el.getContext = () => el._ctx;
  }
  return el;
}

function setup() {
  const strokes = [];
  let selectedObject = -1;
  let changedCalls = 0;
  // The editor: addParts validates parts like the real one (4 points),
  // and the delete button splices the selected stroke out of the shared
  // list — the operation that shifted the dragon's indices in production.
  const editor = {
    addParts(parts) {
      for (const part of parts) {
        if (!part || !Array.isArray(part.points) || part.points.length !== 4) return false;
        strokes.push(part);
      }
      return true;
    },
    invalidate() {}
  };
  const skinEditor = {
    objects: () => strokes.map((s) => s.name || s.sourceId || "?"),
    select(index) { selectedObject = index; }
  };
  const deleteButton = stubElement("button", "Poista valittu");
  deleteButton.click = () => {
    if (selectedObject < 0 || !strokes[selectedObject]) return;
    strokes.splice(selectedObject, 1);
    selectedObject = -1;
    changedCalls++;
  };
  // Faithful miniature of the 02cz-3d.js AnimationBridge.
  const bridge = {
    _preview: null,
    entities() {
      return strokes.some((s) => typeof s.sourceId === "string" && s.sourceId.startsWith("dragon:"))
        ? [{ dragon: true, id: "dragon:1" }] : [];
    },
    actorCenter: () => [0, 0, 0],
    restore() { this._preview = null; },
    animate(entries) {
      const id = entries[0]?.id;
      // resolve(): fresh indices from the CURRENT stroke list.
      const indices = [];
      strokes.forEach((s, i) => {
        if (typeof s.sourceId === "string" && s.sourceId.startsWith("dragon:")) indices.push(i);
      });
      if (!indices.length) return { ok: false, reason: "empty" };
      // start(): the preview is captured ONCE, by kind + ids.
      if (!this._preview || this._preview.id !== id) {
        this._preview = {
          id,
          original: indices.map((i) => ({ index: i, points: strokes[i].points.map((p) => p.slice()) }))
        };
      }
      const original = this._preview.original;
      const base = new Map(original.map((o) => [o.index, o.points]));
      // sceneFromBaseline(): writes to the CACHED indices — throws when a
      // crystal face deleted before the dragon shifted them out of range.
      for (const { index, points } of original) {
        strokes[index].points = points.map((p) => p.slice());
      }
      // parts mapping: clone(base.get(index)) for the FRESH indices.
      for (const i of indices) {
        const pts = base.get(i);
        pts.map((p) => p.slice());
      }
      return { ok: true };
    }
  };
  const created = [];
  const board = stubElement("div", "board");
  const canvas = stubElement("canvas", "3d");
  canvas.parentElement = board;
  const cameraBar = stubElement("div", "camera bar");
  const eteenButton = stubElement("button", "↑ Eteen");
  cameraBar.children.push(eteenButton);
  cameraBar.querySelectorAll = () => [eteenButton];
  const toggleButton = stubElement("button", "3D");
  const documentRef = {
    created,
    createElement(tag, label) {
      const el = stubElement(tag, label);
      created.push(el);
      return el;
    },
    getElementById(id) {
      if (id === "board-3d-toggle") return toggleButton;
      if (id === "astral-3d-canvas") return canvas;
      if (id === "astral-camera-nav-bar") return cameraBar;
      return null;
    },
    querySelectorAll(sel) {
      return sel === "button" ? [...created.filter((el) => el.tag === "button"), deleteButton] : [];
    },
    head: { append() {} },
    documentElement: { lang: "fi" },
    addEventListener() {},
    removeEventListener() {},
    body: stubElement("body", "")
  };
  let stamp = 0;
  const rafQueue = [];
  let rafInvocations = 0;
  const windowRef = {
    Astral3MFEditorD12: editor,
    AstralBoard3D: { getStatus: () => ({ active: true, webglReady: true }) },
    AstralAnimationBridge: bridge,
    AstralCameraControlsD08e: { enable: () => true, frameUfo: () => true },
    AstralTerrainD14B: { sample: () => 0 },
    AstralSkinEditor: skinEditor,
    requestAnimationFrame(cb) { rafQueue.push(cb); return rafQueue.length; },
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    astralInsertDragon() {
      for (let n = 0; n < 71; n++) {
        strokes.push({
          sourceId: `dragon:1-part-${n}`,
          name: `Dragon part ${n}`,
          points: [[0, 0, 0], [0.1, 0, 0], [0, 0.1, 0], [0, 0, 0.1]]
            .map((p) => p.map((v, i) => v + (n % 7) * 0.01 + i * 0.001))
        });
      }
      return true;
    }
  };
  const previousStorage = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  function step() {
    stamp += 1000 / 60;
    const callbacks = rafQueue.splice(0);
    for (const cb of callbacks) { rafInvocations++; cb(stamp); }
  }
  function hudText() {
    const hud = created.find((el) => el.id === "seikka-flight-hud");
    return hud?.children?.[1]?.textContent ?? "";
  }
  function cleanup() {
    try { windowRef.AstralSeikkaDragonMap?.destroy(); } catch {}
    try { windowRef.AstralSeikkaFlightRuntime?.stop?.(false); } catch {}
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
  return {
    strokes, editor, bridge, windowRef, documentRef, created,
    get rafInvocations() { return rafInvocations; },
    get changedCalls() { return changedCalls; },
    step, hudText, cleanup,
    launch: () => launchSeikkaPreview({
      windowRef, documentRef,
      geometryInstaller: () => ({ ok: true }),
      watermarkInstaller: () => ({})
    }),
    installFlight: (questRuntime) => installSeikkaFlightRuntime({ windowRef, documentRef, questRuntime })
  };
}

test("collecting a crystal mid-flight does not freeze the game (v6)", async () => {
  const t = setup();
  try {
    const result = t.launch();
    assert.equal(result.ok, true, "launch must succeed");
    await sleep(50); // let the dynamic map import resolve
    const runtime = t.windowRef.AstralSeikkaFlightRuntime;
    assert.ok(runtime, "the flight runtime must be installed");
    // The gold crystal [16, 4.4, 4] is reachable by a pure waypoint
    // flight: the same flight model + navigator pass within 2.38 of it
    // (collect radius 2.7) with no manual climb.
    assert.equal(runtime.setWaypoint({ x: 16, z: 4 }), true);
    let collected = false;
    for (let i = 0; i < 60 * 30 && !collected; i++) {
      t.step();
      collected = /💎 1\/3/.test(t.hudText());
    }
    assert.ok(collected, "the dragon must collect the gold crystal within 30 s (HUD: " + t.hudText() + ")");
    assert.equal(t.changedCalls, 4, "collecting one crystal deletes exactly its 4 faces");
    // The loop must keep ticking AND the displayed state must keep
    // advancing: in the frozen production build the HUD text locked at
    // the collection frame (same speed / throttle / altitude forever).
    const hudAtCollection = t.hudText();
    const ticksBefore = t.rafInvocations;
    for (let i = 0; i < 60; i++) t.step();
    assert.equal(t.rafInvocations, ticksBefore + 60, "the rAF loop must keep ticking after the collection");
    assert.notEqual(t.hudText(), hudAtCollection,
      "the HUD must keep updating after the collection (was frozen at: " + hudAtCollection + ")");
    assert.ok(/💎 1\/3/.test(t.hudText()), "the HUD must still show 1/3 after the collection");
    // The map must still draw after the collection too.
    const map = t.windowRef.AstralSeikkaDragonMap;
    if (map) {
      map.update();
      const mapCanvas = t.created.find((el) => el.tag === "canvas" && el._ctx && el !== t.documentRef.getElementById("astral-3d-canvas"));
      assert.ok(mapCanvas?._ctx.calls.arcs.length > 0, "the map must still draw the dragon after the collection");
    }
  } finally {
    t.cleanup();
  }
});

test("a throwing quest step cannot kill the flight loop (v6 hardening)", () => {
  const t = setup();
  try {
    const throwingQuest = {
      step: () => { throw new Error("quest boom"); },
      framePoints: () => [[0, 0.4, 4]]
    };
    const installed = t.installFlight(throwingQuest);
    assert.equal(installed.ok, true, "the runtime must install with a throwing quest");
    const ticksBefore = t.rafInvocations;
    for (let i = 0; i < 60; i++) t.step();
    assert.equal(t.rafInvocations, ticksBefore + 60,
      "the rAF loop must keep ticking while the quest step throws");
    assert.ok(t.hudText().length > 0, "the HUD must keep updating while the quest step throws");
  } finally {
    t.cleanup();
  }
});

test("a throwing bridge update cannot kill the flight loop (v6 hardening)", () => {
  const t = setup();
  try {
    // The bridge throws on every animate(): the stale-index failure the
    // old boot order produced. The loop must survive; the displayed
    // state freezes (last good state is kept) — that is why the boot
    // order fix above is the real fix and this is only defence in depth.
    t.bridge.animate = () => { throw new Error("stale dragon index"); };
    const installed = t.installFlight(null);
    assert.equal(installed.ok, true, "the runtime must install with a throwing bridge");
    const ticksBefore = t.rafInvocations;
    for (let i = 0; i < 60; i++) t.step();
    assert.equal(t.rafInvocations, ticksBefore + 60,
      "the rAF loop must keep ticking while the bridge update throws");
  } finally {
    t.cleanup();
  }
});
