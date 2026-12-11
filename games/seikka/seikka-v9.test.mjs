/**
 * Seikka v9 tests — control problems after v7/v8.
 *
 * Mika: "Sinulla oli ohjaus napit pienenä, joten et voinut nousta, ne
 * tärkeimmät ohjaimet tarvitaan pysyviksi ohjan painikkeeksi joystikin
 * rinnalle." v7 moved the whole camera bar — including the rewired
 * flight-forward button — into the minimizable camera box, which
 * starts minimized in narrow portrait, so the primary flight control
 * was hidden/small. v9 makes Nouse / Lennä eteen / Laskeudu permanent
 * large buttons beside the stick, keeps only camera controls in the
 * box, and hardens the two v7 additions that could break the game:
 * the AstralSkin wrapper and the camera-box installation.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  clampSeikkaCameraBoxPosition,
  installSeikkaCameraControlBox,
  seikkaCameraBoxDefaultPosition
} from "./boot.mjs";
import {
  SEIKKA_FOLLOW_HEAD_ALPHA,
  createSeikkaHeadAlphaSkin,
  installSeikkaFlightRuntime
} from "./flight-runtime.mjs";

const read = rel => fs.readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

function stubElement(tag) {
  const handlers = new Map();
  const el = {
    tag, children: [], style: {}, dataset: {}, textContent: "", id: "",
    className: "", hidden: false, parentElement: null,
    rect: { left: 0, top: 0, width: 320, height: 240 },
    attrs: {},
    setAttribute(name, value) { el.attrs[name] = String(value); },
    getAttribute(name) { return el.attrs[name] ?? null; },
    append(...kids) {
      for (const kid of kids) {
        if (kid.parentElement) {
          kid.parentElement.children = kid.parentElement.children.filter(c => c !== kid);
        }
        kid.parentElement = el;
        el.children.push(kid);
      }
    },
    appendChild(kid) { el.append(kid); return kid; },
    insertBefore(kid, before) {
      if (kid.parentElement) {
        kid.parentElement.children = kid.parentElement.children.filter(c => c !== kid);
      }
      kid.parentElement = el;
      const index = before ? el.children.indexOf(before) : -1;
      if (index < 0) el.children.push(kid);
      else el.children.splice(index, 0, kid);
      return kid;
    },
    remove() {
      if (el.parentElement) {
        el.parentElement.children = el.parentElement.children.filter(c => c !== el);
      }
      el.parentElement = null;
      el.removed = true;
    },
    getBoundingClientRect() {
      return { ...el.rect, right: el.rect.left + el.rect.width, bottom: el.rect.top + el.rect.height };
    },
    setPointerCapture() {},
    addEventListener(type, fn) {
      if (!handlers.has(type)) handlers.set(type, []);
      handlers.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      if (handlers.has(type)) handlers.set(type, handlers.get(type).filter(f => f !== fn));
    },
    fire(type, event = {}) {
      const full = { ...event, target: event.target ?? el, preventDefault() {} };
      for (const fn of handlers.get(type) || []) fn(full);
      if (type === "click" && typeof el.onclick === "function") el.onclick(full);
    },
    querySelectorAll(sel) {
      return sel === "button" ? el.children.filter(c => c.tag === "button") : [];
    }
  };
  return el;
}

function fakeObserverClass(instances) {
  return class FakeMutationObserver {
    constructor(callback) {
      this.callback = callback;
      this.disconnected = false;
      instances.push(this);
    }
    observe() {}
    disconnect() { this.disconnected = true; }
  };
}

function boxSetup({ width = 360, height = 800, withBar = true } = {}) {
  const host = stubElement("div");
  host.rect = { left: 0, top: 0, width, height };
  const bar = stubElement("div");
  bar.id = "astral-camera-nav-bar";
  bar.style.display = "flex";
  const eteen = stubElement("button");
  eteen.textContent = "↑ Eteen";
  let cameraClicks = 0;
  eteen.onclick = () => { cameraClicks++; };
  const palauta = stubElement("button");
  palauta.textContent = "👁 4 · Palauta";
  bar.append(eteen, palauta);
  if (withBar) host.append(bar);
  const created = [];
  const observers = [];
  const winHandlers = new Map();
  const store = new Map();
  const storage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value)
  };
  const windowRef = {
    innerWidth: width,
    innerHeight: height,
    localStorage: storage,
    MutationObserver: fakeObserverClass(observers),
    addEventListener(type, fn) {
      if (!winHandlers.has(type)) winHandlers.set(type, []);
      winHandlers.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      if (winHandlers.has(type)) winHandlers.set(type, winHandlers.get(type).filter(f => f !== fn));
    },
    fire(type, event = {}) {
      for (const fn of winHandlers.get(type) || []) fn({ ...event, preventDefault() {} });
    }
  };
  const body = stubElement("body");
  const documentRef = {
    defaultView: windowRef,
    body,
    documentElement: { lang: "fi", clientWidth: width, clientHeight: height },
    head: { append() {} },
    addEventListener() {},
    removeEventListener() {},
    getElementById(id) {
      if (id === "astral-camera-nav-bar") return bar.parentElement ? bar : null;
      if (id === "seikka-camera-control-box") return created.find(e => e.id === id && !e.removed) || null;
      return null;
    },
    createElement(tag) {
      const el = stubElement(tag);
      created.push(el);
      return el;
    }
  };
  return {
    host, bar, eteen, palauta, created, observers, windowRef, documentRef, storage, store,
    cameraClicks: () => cameraClicks
  };
}

test("AstralSkin wrapper preserves prototype methods, getters, private state and this (v9)", () => {
  class Skin {
    #secret = 41;
    get secret() { return this.#secret; }
    fit() { return this.#secret + 1; }
    tower() { return this.fit(); }
    uSample() { return "sample:" + this.#secret; }
    polygons() { return [{ v: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], c: [.4, .8, .6] }]; }
  }
  const original = new Skin();
  Object.defineProperty(original, "hiddenValue", { value: 7, enumerable: false });
  Object.freeze(original);
  const skin = createSeikkaHeadAlphaSkin(original, {
    actorId: "dragon:1",
    getMode: () => "follow",
    getTarget: () => "dragon:1"
  });
  assert.notEqual(skin, original);
  assert.equal(skin.__seikkaHeadAlpha07, true);
  assert.equal(skin instanceof Skin, true, "prototype chain is preserved");
  assert.equal("fit" in skin, true);
  assert.equal(skin.fit(), 42, "prototype method keeps its this/private state");
  assert.equal(skin.tower(), 42, "method calling another method still works");
  assert.equal(skin.uSample(), "sample:41");
  assert.equal(skin.secret, 41, "getter forwards to the original");
  assert.equal(skin.hiddenValue, 7, "non-enumerable property survives");
  const skull = { libraryModel: "astral-dragon-d01", sourceId: "dragon-x-skull" };
  assert.equal(skin.polygons(skull)[0].a, SEIKKA_FOLLOW_HEAD_ALPHA, "follow head alpha still applies");
});

test("AstralSkin wrapper can never throw into the draw path (v9)", () => {
  const skull = { libraryModel: "astral-dragon-d01", sourceId: "dragon-x-skull" };
  const follow = { actorId: "dragon:1", getMode: () => "follow", getTarget: () => "dragon:1" };

  const throwing = createSeikkaHeadAlphaSkin(
    { polygons() { throw new Error("skin exploded"); } }, follow);
  assert.deepEqual(throwing.polygons(skull), [], "original throw yields no faces, not a crash");

  const faces = [{ v: [], c: [] }];
  const skin = createSeikkaHeadAlphaSkin({ polygons: () => faces }, follow);
  const evilPart = { libraryModel: "astral-dragon-d01" };
  Object.defineProperty(evilPart, "sourceId", { get() { throw new Error("getter"); } });
  assert.equal(skin.polygons(evilPart), faces, "throwing sourceId getter returns original faces");
  assert.equal(faces[0].a, undefined);

  const badView = createSeikkaHeadAlphaSkin(
    { polygons: () => faces },
    { actorId: "dragon:1", getMode() { throw new Error("mode"); }, getTarget: () => "dragon:1" });
  assert.equal(badView.polygons(skull), faces, "throwing getMode returns original faces");
  assert.equal(faces[0].a, undefined);

  const frozenFaces = [Object.freeze({ v: [], c: [] }), { v: [], c: [] }];
  const frozenSkin = createSeikkaHeadAlphaSkin({ polygons: () => frozenFaces }, follow);
  assert.equal(frozenSkin.polygons(skull), frozenFaces);
  assert.equal(frozenFaces[0].a, undefined, "frozen face untouched");
  assert.equal(frozenFaces[1].a, undefined, "no partial stamping before the frozen face");

  const locked = [{ v: [], c: [] }];
  Object.defineProperty(locked[0], "a", { value: 1, writable: false });
  const lockedSkin = createSeikkaHeadAlphaSkin({ polygons: () => locked }, follow);
  assert.equal(lockedSkin.polygons(skull), locked);
  assert.equal(locked[0].a, 1, "non-writable alpha untouched");
});

test("permanent Nouse/Lennä eteen/Laskeudu stay visible and working when the camera box is minimized (v9)", () => {
  const t = boxSetup({ width: 360, height: 800 });
  const canvas = stubElement("canvas");
  canvas.parentElement = t.host;
  const rafQueue = [];
  let stamp = 0;
  Object.assign(t.windowRef, {
    AstralAnimationBridge: {
      entities: () => [{ dragon: true, id: "dragon:1" }],
      animate: () => ({}),
      actorCenter: () => [0, 0, 0],
      restore: () => {}
    },
    AstralCameraControlsD08e: { enable: () => true, frameUfo: () => true },
    AstralTerrainD14B: { sample: () => 0 },
    requestAnimationFrame(cb) { rafQueue.push(cb); return rafQueue.length; },
    cancelAnimationFrame() {}
  });
  const flightDocument = {
    ...t.documentRef,
    getElementById(id) {
      if (id === "astral-3d-canvas") return canvas;
      return t.documentRef.getElementById(id);
    }
  };
  const installed = installSeikkaFlightRuntime({
    windowRef: t.windowRef, documentRef: flightDocument, questRuntime: null
  });
  assert.equal(installed.ok, true);
  const byId = id => t.created.find(e => e.id === id);
  const actions = byId("seikka-flight-actions");
  const climb = byId("seikka-flight-climb");
  const forward = byId("seikka-flight-forward");
  const descend = byId("seikka-flight-descend");
  assert.deepEqual(actions.children.map(e => e.id),
    ["seikka-flight-climb", "seikka-flight-forward", "seikka-flight-descend"],
    "permanent flight column beside the stick");
  assert.equal(actions.parentElement, t.host);
  assert.match(forward.textContent, /🐉 ↑ Eteen/, "short one-line label (v10)");
  assert.match(forward.attrs["aria-label"] || "", /Lennä lohikäärmeellä eteen/);
  assert.equal(forward.dataset.seikkaFlightForward, "1");
  assert.equal(t.eteen.textContent, "↑ Eteen", "camera Eteen keeps its own label");
  assert.equal(t.eteen.dataset.seikkaCameraMove, "1");
  assert.equal(t.eteen.dataset.seikkaFlightForward, undefined, "no second flight-forward in the box");
  assert.match(t.eteen.attrs["aria-label"] || "", /^Kamera: /);

  const box = installSeikkaCameraControlBox({
    windowRef: t.windowRef, documentRef: t.documentRef, storage: t.storage
  });
  assert.ok(box);
  assert.equal(t.bar.parentElement, box.body, "only the camera bar moves into the box");
  box.setMinimized(true);
  assert.equal(box.body.style.display, "none");
  for (const button of [climb, forward, descend]) {
    assert.equal(button.parentElement, actions, "permanent button is not in the box");
    assert.notEqual(button.style.display, "none", "minimizing the box never hides flight controls");
  }

  const step = () => { stamp += 1000 / 60; for (const cb of rafQueue.splice(0)) cb(stamp); };
  const hud = () => t.created.find(e => typeof e.textContent === "string" && e.textContent.includes("Kaasu"))?.textContent || "";
  forward.fire("pointerdown", { pointerId: 5 });
  for (let i = 0; i < 60; i++) step();
  assert.match(hud(), /Kaasu 100%/, "Lennä eteen hold gives full throttle while box is minimized");
  forward.fire("pointerup", { pointerId: 5 });
  for (let i = 0; i < 12; i++) step();
  assert.match(hud(), /Kaasu 0%/, "release cuts the throttle");
  climb.fire("pointerdown", { pointerId: 3 });
  for (let i = 0; i < 30; i++) step();
  assert.match(hud(), /Kaasu 60%/, "Nouse hold spools the engine");
  t.windowRef.fire("blur");
  for (let i = 0; i < 12; i++) step();
  assert.match(hud(), /Kaasu 0%/, "window blur releases held input");
  t.eteen.fire("click");
  assert.equal(t.cameraClicks(), 1, "camera Eteen still performs its camera action");
  box.destroy();
  t.windowRef.AstralSeikkaFlightRuntime.stop(false);
});

test("camera box installs when the bar appears late, without blocking boot (v9)", () => {
  const t = boxSetup({ withBar: false });
  const pending = installSeikkaCameraControlBox({
    windowRef: t.windowRef, documentRef: t.documentRef, storage: t.storage
  });
  assert.ok(pending, "pending handle keeps boot result handling working");
  assert.equal(pending.getState().pending, true);
  assert.equal(pending.getState().minimized, true);
  assert.equal(
    installSeikkaCameraControlBox({ windowRef: t.windowRef, documentRef: t.documentRef, storage: t.storage }),
    pending, "repeated install returns the same pending handle");
  assert.equal(t.observers.length, 1, "one retry observer");

  t.host.append(t.bar);
  t.observers[0].callback();
  const real = t.windowRef.AstralSeikkaCameraControlBox;
  assert.notEqual(real, pending);
  assert.equal(t.bar.parentElement, real.body, "bar is boxed once it appears");
  assert.equal(t.observers[0].disconnected, true, "retry observer disconnects after install");
  assert.equal(pending.getState().pending, undefined, "pending handle delegates to the real box");
  pending.destroy();
  assert.equal(t.bar.parentElement, t.host, "destroy returns the bar");
});

test("camera box installation failure rolls back and never throws (v9)", () => {
  const t = boxSetup();
  const realInsert = t.host.insertBefore.bind(t.host);
  t.host.insertBefore = (kid, before) => {
    realInsert(kid, before);
    throw new Error("DOM exploded mid-install");
  };
  let handle;
  assert.doesNotThrow(() => {
    handle = installSeikkaCameraControlBox({
      windowRef: t.windowRef, documentRef: t.documentRef, storage: t.storage
    });
  });
  assert.ok(handle, "failed install degrades to a pending handle, not a boot crash");
  assert.equal(t.bar.parentElement, t.host, "bar rolled back to its host");
  assert.equal(t.bar.style.position ?? "", "", "bar style restored");
  assert.equal(t.host.children.some(e => e.id === "seikka-camera-control-box"), false,
    "partial box removed");
  handle.destroy();

  const broken = boxSetup();
  broken.documentRef.createElement = () => { throw new Error("no DOM"); };
  assert.doesNotThrow(() => installSeikkaCameraControlBox({
    windowRef: broken.windowRef, documentRef: broken.documentRef, storage: broken.storage
  }));
  assert.equal(broken.bar.parentElement, broken.host, "bar untouched when creation fails");
});

test("camera box defaults and clamp never cover the permanent thumb controls (v9)", () => {
  assert.deepEqual(seikkaCameraBoxDefaultPosition({ width: 360, height: 800 }),
    { left: 8, top: 318, width: 220, minimized: true },
    "360x800 starts minimized below the map");
  assert.deepEqual(seikkaCameraBoxDefaultPosition({ width: 443, height: 960 }),
    { left: 8, top: 374, width: 360, minimized: true });
  assert.deepEqual(seikkaCameraBoxDefaultPosition({ width: 886, height: 1920 }),
    { left: 8, top: 374, width: 360, minimized: true });
  assert.deepEqual(seikkaCameraBoxDefaultPosition({ width: 960, height: 443 }),
    { left: 300, top: 92, width: 360, minimized: true },
    "landscape box is centred, not over the flight column");
  assert.equal(seikkaCameraBoxDefaultPosition({ width: 800, height: 360 }).minimized, true);

  const overlaps = (a, b) => a.left < b.left + b.width && a.left + a.width > b.left &&
    a.top < b.top + b.height && a.top + a.height > b.top;
  for (const viewport of [
    { width: 360, height: 800 }, { width: 443, height: 960 },
    { width: 886, height: 1920 }, { width: 960, height: 443 }
  ]) {
    const pos = seikkaCameraBoxDefaultPosition(viewport);
    const box = { ...pos, height: pos.minimized ? 44 : 240 };
    // v10: editor bar hidden, controls at the bottom edge; forward
    // pill is 98px wide, column is 64*3 + 2*10 gaps = 212 tall.
    const actions = {
      left: viewport.width - 16 - 98,
      top: viewport.height - 16 - 212,
      width: 98, height: 212
    };
    const stick = {
      left: 16,
      top: viewport.height - 16 - 104,
      width: 104, height: 104
    };
    assert.equal(overlaps(box, actions), false,
      `default box must not cover flight column at ${viewport.width}x${viewport.height}`);
    assert.equal(overlaps(box, stick), false,
      `default box must not cover joystick at ${viewport.width}x${viewport.height}`);
  }

  assert.deepEqual(
    clampSeikkaCameraBoxPosition({ left: 8, top: 700 }, { width: 360, height: 800 }, { width: 344, height: 240 }),
    { left: 8, top: 226 }, "saved open position is pulled out of the thumb reserve");
  assert.deepEqual(
    clampSeikkaCameraBoxPosition({ left: 588, top: 300 }, { width: 960, height: 443 }, { width: 360, height: 240 }),
    { left: 482, top: 199 }, "saved landscape position is pulled off the flight column");
  assert.equal(
    clampSeikkaCameraBoxPosition({ left: 8, top: 700 }, { width: 360, height: 800 },
      { width: 220, height: 44 }, { minimized: true }).top,
    700, "minimized box may sit lower; flight controls render above it");
});

test("camera box drag ends on lost pointer capture and window blur (v9)", () => {
  const t = boxSetup({ width: 443, height: 960 });
  const handle = installSeikkaCameraControlBox({
    windowRef: t.windowRef, documentRef: t.documentRef, storage: t.storage
  });
  handle.header.fire("pointerdown", { pointerId: 1, clientX: 20, clientY: 390 });
  t.windowRef.fire("pointermove", { pointerId: 1, clientX: 40, clientY: 390 });
  assert.equal(handle.getState().left, 28);
  handle.header.fire("lostpointercapture", { pointerId: 1 });
  t.windowRef.fire("pointermove", { pointerId: 1, clientX: 200, clientY: 390 });
  assert.equal(handle.getState().left, 28, "drag does not stick after lost capture");

  handle.header.fire("pointerdown", { pointerId: 2, clientX: 40, clientY: 390 });
  t.windowRef.fire("blur");
  t.windowRef.fire("pointermove", { pointerId: 2, clientX: 200, clientY: 390 });
  assert.equal(handle.getState().left, 28, "drag does not stick after blur");
  handle.destroy();
});

test("boot guards the camera box and flight controls render above it (v9)", () => {
  const boot = read("./boot.mjs");
  assert.match(boot, /try \{ cameraControlBox = installSeikkaCameraControlBox/);
  assert.ok(
    boot.indexOf("installSeikkaCameraControlBox({ windowRef, documentRef })") <
    boot.indexOf("addSeikkaCrystalGeometry(editor, crystalQuest)"),
    "crystal geometry still installs after the guarded box");
  const runtime = read("./flight-runtime.mjs");
  assert.match(runtime, /#seikka-flight-stick\{[^}]*z-index:140/);
  assert.match(runtime, /#seikka-flight-actions\{[^}]*z-index:140/);
  assert.match(runtime, /#seikka-flight-actions button\{width:64px;height:64px/);
  assert.match(runtime, /#seikka-flight-actions #seikka-flight-forward\{width:98px;height:64px/);
  assert.ok(runtime.includes("#seikka-flight-actions button{width:58px;height:58px}"),
    "narrow screens keep 58px permanent buttons");
  assert.match(boot, /z-index:138/, "camera box below flight controls, above map (v11)");
  const map = read("./dragon-map01.mjs");
  assert.match(map, /z-index:130/, "map below the camera box so its pill stays clickable (v11)");
});
