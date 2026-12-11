/**
 * Seikka v10 tests — full-screen flight area.
 *
 * Mika: "Lento alue täytyy saada koko ruutu tilaan." The flight area
 * was squeezed into the middle of the phone screen by browser chrome,
 * the Observatorio link, a half-screen map and the editor menu bar.
 * v10 fills the viewport, adds a ⛶ fullscreen button (user gesture
 * only, fail-safe), hides the editor chrome in game mode, shrinks the
 * map to a small translucent overlay, starts the camera box minimized
 * and keeps the permanent flight controls clear at the edges.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  SEIKKA_EDITOR_CHROME_IDS,
  hideSeikkaEditorChrome,
  installSeikkaCameraControlBox,
  installSeikkaFullscreenButton,
  seikkaCameraBoxDefaultPosition,
  toggleSeikkaFullscreen
} from "./boot.mjs";
import { createSeikkaDragonMap, seikkaMapDefaultLayout } from "./dragon-map01.mjs";

const read = rel => fs.readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

function stubElement(tag) {
  const handlers = new Map();
  const el = {
    tag, children: [], style: {}, dataset: {}, textContent: "", id: "",
    className: "", hidden: false, parentElement: null, removed: false,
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

function windowStub(width = 443, height = 960) {
  const handlers = new Map();
  const dispatched = [];
  return {
    innerWidth: width,
    innerHeight: height,
    dispatched,
    Event: class { constructor(type) { this.type = type; } },
    requestAnimationFrame(cb) { cb(0); return 1; },
    dispatchEvent(event) { dispatched.push(event.type); return true; },
    addEventListener(type, fn) {
      if (!handlers.has(type)) handlers.set(type, []);
      handlers.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      if (handlers.has(type)) handlers.set(type, handlers.get(type).filter(f => f !== fn));
    },
    fire(type, event = {}) {
      for (const fn of handlers.get(type) || []) fn({ ...event, preventDefault() {} });
    }
  };
}

test("fullscreen toggle requests from the gesture and never throws (v10)", async () => {
  const windowRef = windowStub();
  const calls = [];
  const root = {
    requestFullscreen(options) { calls.push(options); return Promise.resolve(); }
  };
  const documentRef = { documentElement: root, fullscreenElement: null };
  assert.equal(toggleSeikkaFullscreen({ windowRef, documentRef }), true);
  assert.deepEqual(calls, [{ navigationUI: "hide" }], "fullscreen requested with hidden browser UI");

  // Browsers without options support: plain retry.
  const plainCalls = [];
  const plainRoot = {
    requestFullscreen(options) {
      plainCalls.push(options);
      if (options) throw new TypeError("options unsupported");
      return Promise.resolve();
    }
  };
  assert.equal(toggleSeikkaFullscreen({
    windowRef, documentRef: { documentElement: plainRoot, fullscreenElement: null }
  }), true);
  assert.equal(plainCalls.length, 2, "falls back to a plain request");

  // Rejected request (no gesture / in-app browser): swallowed.
  const rejecting = { requestFullscreen: () => Promise.reject(new Error("denied")) };
  assert.equal(toggleSeikkaFullscreen({
    windowRef, documentRef: { documentElement: rejecting, fullscreenElement: null }
  }), true);
  await Promise.resolve();

  // Unsupported fullscreen: safe no-op, game keeps full-viewport layout.
  assert.equal(toggleSeikkaFullscreen({
    windowRef, documentRef: { documentElement: {}, fullscreenElement: null }
  }), false);
  assert.equal(toggleSeikkaFullscreen({ windowRef: null, documentRef: null }), false);

  // Already fullscreen: exits instead.
  let exits = 0;
  assert.equal(toggleSeikkaFullscreen({
    windowRef,
    documentRef: {
      documentElement: root,
      fullscreenElement: root,
      exitFullscreen() { exits++; return Promise.resolve(); }
    }
  }), true);
  assert.equal(exits, 1);
});

test("fullscreen button installs once, toggles and resizes the viewport (v10)", () => {
  const windowRef = windowStub();
  const created = [];
  const docHandlers = new Map();
  const body = stubElement("body");
  let requests = 0;
  const root = { requestFullscreen() { requests++; return Promise.resolve(); } };
  const documentRef = {
    defaultView: windowRef,
    body,
    documentElement: { ...root, lang: "fi" },
    fullscreenElement: null,
    getElementById(id) { return created.find(e => e.id === id && !e.removed) || null; },
    createElement(tag) { const el = stubElement(tag); created.push(el); return el; },
    addEventListener(type, fn) {
      if (!docHandlers.has(type)) docHandlers.set(type, []);
      docHandlers.get(type).push(fn);
    }
  };
  // requestFullscreen must live on the root element itself.
  documentRef.documentElement.requestFullscreen = root.requestFullscreen;

  const button = installSeikkaFullscreenButton({ windowRef, documentRef });
  assert.ok(button);
  assert.equal(button.id, "seikka-fullscreen-button");
  assert.equal(button.textContent, "⛶");
  assert.equal(button.attrs["aria-label"], "Koko ruutu");
  assert.equal(button.parentElement, body);
  assert.equal(installSeikkaFullscreenButton({ windowRef, documentRef }), button,
    "second install returns the same button");

  button.fire("click");
  assert.equal(requests, 1, "tap requests fullscreen (user gesture)");

  documentRef.fullscreenElement = documentRef.documentElement;
  for (const fn of docHandlers.get("fullscreenchange") || []) fn();
  assert.equal(button.attrs["aria-label"], "Poistu koko ruudusta");
  assert.equal(button.attrs["aria-pressed"], "true");
  assert.ok(windowRef.dispatched.includes("resize"),
    "entering fullscreen dispatches resize so the canvas/viewport refit");

  windowRef.dispatched.length = 0;
  windowRef.fire("orientationchange");
  assert.ok(windowRef.dispatched.includes("resize"),
    "rotation dispatches resize so the canvas/viewport refit");
});

test("editor chrome hides in game mode, game controls stay (v10)", () => {
  const byId = new Map();
  const mk = (tag, id, text) => {
    const el = stubElement(tag);
    el.id = id;
    el.textContent = text;
    if (id) byId.set(id, el);
    return el;
  };
  const bar = mk("nav", "menu-core01-bar", "Järjestä Kamera Mallit Muokkaa Animoi Esiasetukset");
  const panel = mk("dialog", "menu-core01-panel", "");
  const observatorio = mk("a", "", "Observatorio");
  const otherLink = mk("a", "", "Etusivu");
  const gameButton = mk("button", "seikka-flight-forward", "🐉 ↑ Eteen");
  const all = [bar, panel, observatorio, otherLink, gameButton];
  const documentRef = {
    getElementById: id => byId.get(id) || null,
    querySelectorAll: sel => (sel === "a,button" ? all : [])
  };
  const hidden = hideSeikkaEditorChrome(documentRef);
  assert.equal(bar.style.display, "none", "editor menu bar hidden");
  assert.equal(panel.style.display, "none", "editor panel hidden");
  assert.equal(observatorio.style.display, "none", "Observatorio link hidden by label");
  assert.notEqual(otherLink.style.display, "none", "unrelated links stay");
  assert.notEqual(gameButton.style.display, "none", "game controls stay");
  assert.ok(hidden >= 3);
  assert.ok(SEIKKA_EDITOR_CHROME_IDS.includes("menu-core01-bar"));
  assert.ok(SEIKKA_EDITOR_CHROME_IDS.includes("astral-board-observatory-signature"));
  // Idempotent and fail-safe.
  assert.equal(hideSeikkaEditorChrome(documentRef), 0, "second pass hides nothing new");
  assert.equal(hideSeikkaEditorChrome(null), 0, "missing document is safe");
});

test("camera box starts minimized everywhere, saved open prefs still win (v10)", () => {
  for (const viewport of [
    { width: 360, height: 800 }, { width: 443, height: 960 },
    { width: 886, height: 1920 }, { width: 960, height: 443 },
    { width: 800, height: 360 }, { width: 1024, height: 768 }
  ]) {
    assert.equal(seikkaCameraBoxDefaultPosition(viewport).minimized, true,
      `box minimized by default at ${viewport.width}x${viewport.height}`);
  }

  const setup = prefs => {
    const host = stubElement("div");
    host.rect = { left: 0, top: 0, width: 443, height: 960 };
    const bar = stubElement("div");
    bar.id = "astral-camera-nav-bar";
    bar.style.display = "flex";
    host.append(bar);
    const created = [];
    const windowRef = windowStub(443, 960);
    const store = new Map();
    if (prefs) store.set("astral.seikka.cameraBox.v1", JSON.stringify(prefs));
    const storage = {
      getItem: k => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v)
    };
    windowRef.localStorage = storage;
    const documentRef = {
      defaultView: windowRef,
      body: stubElement("body"),
      documentElement: { lang: "fi", clientWidth: 443, clientHeight: 960 },
      head: { append() {} },
      getElementById(id) {
        if (id === "astral-camera-nav-bar") return bar.parentElement ? bar : null;
        if (id === "seikka-camera-control-box") return created.find(e => e.id === id && !e.removed) || null;
        return null;
      },
      createElement(tag) { const el = stubElement(tag); created.push(el); return el; }
    };
    return installSeikkaCameraControlBox({ windowRef, documentRef, storage });
  };

  const fresh = setup(null);
  assert.equal(fresh.getState().minimized, true, "no prefs: minimized for full-screen flight");
  assert.equal(fresh.body.style.display, "none");
  fresh.destroy();

  const savedOpen = setup({ left: 8, top: 374, minimized: false });
  assert.equal(savedOpen.getState().minimized, false, "saved open preference is respected");
  assert.equal(savedOpen.body.style.display, "");
  savedOpen.destroy();
});

test("map default is a small translucent overlay, not half the screen (v10)", () => {
  assert.deepEqual(seikkaMapDefaultLayout({ width: 443, height: 960 }),
    { width: 132, top: 64, minimized: false }, "portrait phone: 132px map below HUD (v11)");
  assert.deepEqual(seikkaMapDefaultLayout({ width: 886, height: 1920 }),
    { width: 150, top: 64, minimized: false });
  assert.deepEqual(seikkaMapDefaultLayout({ width: 960, height: 443 }),
    { width: 120, top: 64, minimized: true }, "short landscape starts minimized");
  assert.ok(seikkaMapDefaultLayout({ width: 443, height: 960 }).width / 443 < 0.4,
    "map covers under 40% of the portrait width");

  const ctx = {
    clearRect() {}, beginPath() {}, fillRect() {}, moveTo() {}, lineTo() {},
    arc() {}, closePath() {}, fill() {}, stroke() {}, setLineDash() {}
  };
  const created = [];
  const host = stubElement("div");
  host.rect = { left: 0, top: 0, width: 443, height: 960 };
  const windowRef = windowStub(443, 960);
  const documentRef = {
    defaultView: windowRef,
    createElement(tag) {
      const el = stubElement(tag);
      if (tag === "canvas") {
        el.width = 220; el.height = 200;
        el.getContext = () => ctx;
      }
      created.push(el);
      return el;
    }
  };
  const store = new Map();
  const storage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v))
  };
  const map = createSeikkaDragonMap({
    host, documentRef, storage,
    terrainSample: () => 0,
    getDragon: () => ({ position: [0, 1, 4], yaw: 0 }),
    getQuest: () => ({
      status: () => ({ collectedIds: [] }),
      framePoints: () => [[0, 0, 4], [-8, 5, -8], [10, 7, -16], [16, 4, 4]]
    }),
    setWaypoint: () => true,
    getWaypoint: () => null
  });
  assert.ok(map);
  assert.match(map.element.style.cssText, /width:132px/);
  assert.match(map.element.style.cssText, /max-width:min\(132px,36vw\)/);
  assert.match(map.element.style.cssText, /background:rgba\(12,28,44,\.84\)/,
    "map is translucent, flight area shows through");
  assert.equal(map.element.style.cssText.includes("backdrop"), false, "no backdrop blur");
  assert.equal(map.getState().minimized, false, "small map open by default in portrait");
  map.destroy();
});

test("full-screen shell, compact HUD and one-line forward label (v10)", () => {
  const boot = read("./boot.mjs");
  assert.match(boot, /html body #stage,html body #stage\.menu-core02-skin\{position:fixed!important;inset:0!important;left:0!important;top:0!important;right:0!important;bottom:0!important;width:100vw!important;height:100vh!important;height:100dvh!important/,
    "flight area fills the viewport");
  assert.match(boot, /:fullscreen html body #stage/, "fullscreen keeps the stage full-size (v11)");
  assert.match(boot, /#menu-core01-bar,#menu-core01-panel/, "editor bar/panel hidden in game mode");
  assert.match(boot, /installSeikkaFullscreenButton/, "fullscreen button installed by the shell");
  assert.equal(boot.includes("backdrop-filter"), false, "no backdrop blur returns");
  assert.equal(boot.includes("installMenuBarLabelRestore"), false,
    "hidden menu bar needs no label-restore observer");

  const runtime = read("./flight-runtime.mjs");
  assert.match(runtime, /#seikka-flight-hud\{[^}]*max-width:min\(78vw,380px\)/, "readings HUD (P0: no truncation)");
  assert.match(runtime, /#seikka-flight-stick\{[^}]*bottom:max\(16px,env\(safe-area-inset-bottom\)\)/,
    "stick at the bottom edge, safe-area aware");
  assert.match(runtime, /#seikka-flight-actions\{[^}]*bottom:max\(16px,env\(safe-area-inset-bottom\)\)/,
    "permanent buttons at the bottom edge, safe-area aware");
  assert.match(runtime, /#seikka-flight-forward\{width:98px;height:64px;border-radius:999px;font-size:16px;white-space:nowrap/,
    "forward pill is wide enough for one line");
  assert.match(runtime, /🐉 ↑ Eteen/, "short one-line forward label");
  assert.equal(runtime.includes("backdrop-filter"), false);
  const map = read("./dragon-map01.mjs");
  assert.equal(map.includes("backdrop-filter"), false, "map uses rgba translucency only");
});
