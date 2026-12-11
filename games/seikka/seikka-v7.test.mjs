/**
 * Seikka v7 tests — homepage featured entry, draggable translucent
 * camera control box, translucent dragon head in follow view, distinct
 * Eteen labels and portrait map fit.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  SEIKKA_CAMERA_BOX_PREFS_KEY,
  clampSeikkaCameraBoxPosition,
  installSeikkaCameraControlBox,
  seikkaCameraBoxDefaultPosition
} from "./boot.mjs";
import {
  SEIKKA_FOLLOW_HEAD_ALPHA,
  createSeikkaHeadAlphaSkin,
  isSeikkaDragonHeadPart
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

function boxSetup({ width = 443, height = 960, prefs = null } = {}) {
  const host = stubElement("div");
  host.rect = { left: 0, top: 0, width, height };
  const bar = stubElement("div");
  bar.id = "astral-camera-nav-bar";
  bar.style.display = "flex";
  let clicks = 0;
  const follow = stubElement("button");
  follow.textContent = "Seuraa";
  follow.onclick = () => { clicks++; };
  const palauta = stubElement("button");
  palauta.textContent = "👁 4 · Palauta";
  bar.append(follow, palauta);
  host.append(bar);
  const created = [];
  const winHandlers = new Map();
  const store = new Map();
  if (prefs) store.set(SEIKKA_CAMERA_BOX_PREFS_KEY, JSON.stringify(prefs));
  const storage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value)
  };
  let cameraEnabled = null;
  const windowRef = {
    innerWidth: width,
    innerHeight: height,
    localStorage: storage,
    AstralCameraControlsD08e: { enable: value => { cameraEnabled = value; bar.hidden = !value; bar.style.display = value ? "flex" : "none"; return true; } },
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
  const documentRef = {
    defaultView: windowRef,
    getElementById(id) {
      if (id === "astral-camera-nav-bar") return bar;
      if (id === "seikka-camera-control-box") return created.find(e => e.id === id) || null;
      return null;
    },
    createElement(tag) {
      const el = stubElement(tag);
      created.push(el);
      return el;
    }
  };
  const handle = installSeikkaCameraControlBox({ windowRef, documentRef, storage });
  return {
    host, bar, follow, palauta, created, windowRef, documentRef, storage, store, handle,
    clicks: () => clicks,
    cameraEnabled: () => cameraEnabled
  };
}

test("camera box default position avoids map/HUD/thumb controls in portrait and landscape (v7)", () => {
  assert.deepEqual(seikkaCameraBoxDefaultPosition({ width: 443, height: 960 }),
    { left: 8, top: 374, width: 360, minimized: true });
  assert.deepEqual(seikkaCameraBoxDefaultPosition({ width: 886, height: 1920 }),
    { left: 8, top: 374, width: 360, minimized: true });
  const short = seikkaCameraBoxDefaultPosition({ width: 443, height: 700 });
  assert.equal(short.minimized, true);
  assert.equal(short.top, 318);
  const landscape = seikkaCameraBoxDefaultPosition({ width: 960, height: 443 });
  assert.deepEqual(landscape, { left: 300, top: 92, width: 360, minimized: true });
  assert.deepEqual(
    clampSeikkaCameraBoxPosition({ left: 9999, top: -50 }, { width: 443, height: 960 }, { width: 360, height: 240 }),
    { left: 79, top: 4 });
});

test("camera box moves the original bar, drags, minimizes and persists state (v7)", () => {
  const t = boxSetup();
  assert.ok(t.handle);
  const box = t.handle.element;
  assert.equal(box.parentElement, t.host);
  assert.equal(t.bar.parentElement, t.handle.body, "original bar node is moved, not cloned");
  assert.equal(t.bar.style.maxHeight, "none", "Palauta row is not height-capped");
  assert.match(box.style.background, /rgba\(8,25,42,\.68\)/, "box background is translucent");
  t.follow.fire("click");
  assert.equal(t.clicks(), 1, "existing button listener survives the move");

  t.handle.header.fire("pointerdown", { pointerId: 1, clientX: 20, clientY: 390 });
  t.windowRef.fire("pointermove", { pointerId: 1, clientX: 70, clientY: 440 });
  t.windowRef.fire("pointerup", { pointerId: 1 });
  assert.equal(t.handle.getState().left, 58);
  // v10: the box starts minimized (full-screen flight area), so the
  // drag is not held out of the thumb reserve; an open box still is
  // (clamp covered by the v9 geometry test).
  assert.equal(t.handle.getState().top, 424);
  let saved = JSON.parse(t.store.get(SEIKKA_CAMERA_BOX_PREFS_KEY));
  assert.deepEqual(saved, { left: 58, top: 424, minimized: true });

  const minButton = t.handle.header.children[1];
  assert.equal(minButton.textContent, "+", "starts minimized");
  assert.equal(t.handle.body.style.display, "none");
  minButton.fire("click");
  assert.equal(t.handle.getState().minimized, false);
  assert.equal(t.handle.body.style.display, "");
  saved = JSON.parse(t.store.get(SEIKKA_CAMERA_BOX_PREFS_KEY));
  assert.equal(saved.minimized, false);
  minButton.fire("click");
  assert.equal(t.handle.getState().minimized, true);
  assert.equal(t.handle.body.style.display, "none");
  t.handle.destroy();
  assert.equal(t.bar.parentElement, t.host, "destroy returns the bar to its host");
});

test("camera box restores saved position and reopens a hidden bar (v7)", () => {
  const t = boxSetup({ prefs: { left: 30, top: 500, minimized: true } });
  assert.deepEqual(t.handle.getState(), { left: 30, top: 500, minimized: true, barVisible: true });
  t.bar.hidden = true;
  t.bar.style.display = "none";
  t.handle.setMinimized(true); // syncs the hidden-bar state into the box
  const minButton = t.handle.header.children[1];
  assert.equal(minButton.textContent, "+");
  minButton.fire("click");
  assert.equal(t.cameraEnabled(), true);
  assert.equal(t.handle.getState().minimized, false);
  assert.equal(t.handle.body.style.display, "");
  t.handle.destroy();
});

test("dragon head is translucent only in follow view on this dragon (v7)", async () => {
  // xyz-skin.js polygons() returns a fresh array of fresh face objects
  // on every call; mirror that here (v8 stamps alpha in place).
  const original = {
    fit: () => ({ kind: "solid" }),
    polygons: () => [{ v: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], c: [.4, .8, .6] }]
  };
  let mode = "follow";
  let target = "dragon:1";
  const skin = createSeikkaHeadAlphaSkin(original, {
    actorId: "dragon:1",
    getMode: () => mode,
    getTarget: () => target
  });
  const skull = { libraryModel: "astral-dragon-d01", sourceId: "dragon-x-skull" };
  const jaw = { libraryModel: "astral-dragon-d01", sourceId: "dragon-x-jaw" };
  const chest = { libraryModel: "astral-dragon-d01", sourceId: "dragon-x-chest" };
  assert.equal(isSeikkaDragonHeadPart(skull), true);
  assert.equal(isSeikkaDragonHeadPart(jaw), true);
  assert.equal(isSeikkaDragonHeadPart(chest), false);

  const faded = skin.polygons(skull);
  assert.equal(faded[0].a, SEIKKA_FOLLOW_HEAD_ALPHA);
  assert.equal(skin.polygons(chest)[0].a, undefined, "body stays solid");

  for (const other of ["free", "eyes", "legacy"]) {
    mode = other;
    await Promise.resolve(); // view-state cache clears between frames
    assert.equal(skin.polygons(skull)[0].a, undefined, `${other} keeps the head solid`);
  }
  mode = "follow";
  target = "dragon:other";
  await Promise.resolve();
  assert.equal(skin.polygons(skull)[0].a, undefined, "following another actor keeps this head solid");
  target = "dragon:1";
  await Promise.resolve();
  assert.equal(skin.polygons(jaw)[0].a, SEIKKA_FOLLOW_HEAD_ALPHA);
});

test("homepage Seikka featured card precedes choices and adventure guide (v7)", () => {
  const src = read("../../experiments/SEIKKAILU01/online-entry-patch.mjs");
  assert.match(src, /SEIKK-HOME07|SEIKKA-HOME07/);
  assert.match(src, /class="scene-card seikka-featured" id="astral-seikka-game"/);
  assert.match(src, /min-height:168px/);
  assert.match(src, /▶ Pelaa Seikkaa/);
  assert.ok(src.indexOf('id="astral-seikka-game"') < src.indexOf('id="astral-adventure-guide"') ||
    src.includes("Seikka featured card must precede the adventure guide"));
  assert.match(src, /Seikka featured card must precede the main choices/);
  assert.match(src, /adventure\s*\n?\s*\/\/ guide card stays in the scene list/);
});

test("Eteen flight button is labelled apart from camera movement buttons (v7)", () => {
  const src = read("./flight-runtime.mjs");
  assert.match(src, /🐉 ↑ Eteen/, "short one-line label (v10)");
  assert.match(src, /Lennä lohikäärmeellä eteen, pidä pohjassa/);
  assert.match(src, /dataset\.seikkaFlightForward/);
  assert.match(src, /Kamera: /);
  assert.match(src, /dataset\.seikkaCameraMove/);
});

test("portrait map default fits above the camera box and clamps on drag/resize (v7)", () => {
  const src = read("./dragon-map01.mjs");
  assert.match(src, /seikkaMapDefaultLayout/, "small translucent map default (v10)");
  assert.match(src, /36vw/, "map never covers half the portrait width (v11 cap)");
  assert.match(src, /SEIKKA-MAP-FIT07/);
  assert.match(src, /function clampPanelIntoHost\(\)/);
  assert.match(src, /view\.addEventListener\?\.\("resize", onMapResize\)/);
  const boot = read("./boot.mjs");
  assert.match(boot, /#seikka-camera-control-box #astral-camera-nav-bar\{display:flex!important/);
  assert.match(boot, /max-height:none!important;overflow:visible!important;flex-wrap:wrap!important/);
});
