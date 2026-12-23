/**
 * Seikka v8 tests — phone performance regression guards after the v7
 * production freeze ("mikään ei liiku") and homepage first-screen fit.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { installSeikkaCameraControlBox } from "./boot.mjs";
import { SEIKKA_FOLLOW_HEAD_ALPHA, createSeikkaHeadAlphaSkin } from "./flight-runtime.mjs";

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
    }
  };
  return el;
}

test("camera box observer is a no-op while visibility is unchanged (v8)", () => {
  const host = stubElement("div");
  host.rect = { left: 0, top: 0, width: 443, height: 960 };
  const bar = stubElement("div");
  bar.id = "astral-camera-nav-bar";
  bar.style.display = "flex";
  host.append(bar);
  const created = [];
  let observerCallback = null;
  class FakeMutationObserver {
    constructor(callback) { observerCallback = callback; }
    observe() {}
    disconnect() {}
  }
  const windowRef = {
    innerWidth: 443,
    innerHeight: 960,
    localStorage: { getItem: () => null, setItem: () => {} },
    MutationObserver: FakeMutationObserver,
    addEventListener() {},
    removeEventListener() {}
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
  const handle = installSeikkaCameraControlBox({ windowRef, documentRef });
  assert.ok(handle);
  assert.equal(typeof observerCallback, "function", "bar style observer is installed");

  let rectCalls = 0;
  const box = handle.element;
  const originalRect = box.getBoundingClientRect.bind(box);
  box.getBoundingClientRect = () => { rectCalls++; return originalRect(); };

  // Style writes that do not change visibility (the board rewrites
  // display/hidden on camera toggles) must not force layout again.
  bar.style.display = "flex";
  observerCallback();
  observerCallback();
  handle.setMinimized(true); // already minimized (v10 default): also a no-op
  assert.equal(rectCalls, 0, "unchanged state does not measure the box");

  // A real visibility change still applies exactly once.
  bar.hidden = true;
  bar.style.display = "none";
  observerCallback();
  assert.ok(rectCalls > 0, "visibility change re-applies state");
  assert.equal(handle.body.style.display, "none");
  const afterChange = rectCalls;
  observerCallback();
  assert.equal(rectCalls, afterChange, "repeated hidden notifications stay no-ops");

  bar.hidden = false;
  bar.style.display = "flex";
  observerCallback();
  assert.equal(handle.body.style.display, "none", "bar returning keeps the minimized box closed");
  handle.setMinimized(false);
  assert.equal(handle.body.style.display, "", "opening the box shows the returned bar");
  handle.destroy();
});

test("no backdrop blur on Seikka overlays over the WebGL canvas (v8)", () => {
  for (const file of ["./boot.mjs", "./flight-runtime.mjs"]) {
    const src = read(file);
    assert.equal(src.includes("backdrop-filter"), false, `${file} must not use backdrop-filter`);
    assert.equal(src.includes("blur("), false, `${file} must not blur overlays`);
  }
  const boot = read("./boot.mjs");
  assert.match(boot, /background:rgba\(8,25,42,\.68\)/, "box stays translucent via rgba");
});

test("head alpha caches part classification and view state per build (v8)", async () => {
  let modeReads = 0;
  let targetReads = 0;
  let sourceIdReads = 0;
  const original = {
    polygons: () => [{ v: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], c: [.4, .8, .6] }]
  };
  const skin = createSeikkaHeadAlphaSkin(original, {
    actorId: "dragon:1",
    getMode: () => { modeReads++; return "follow"; },
    getTarget: () => { targetReads++; return "dragon:1"; }
  });
  const skull = { libraryModel: "astral-dragon-d01" };
  Object.defineProperty(skull, "sourceId", {
    get() { sourceIdReads++; return "dragon-x-skull"; }
  });
  const jaw = { libraryModel: "astral-dragon-d01", sourceId: "dragon-x-jaw" };
  const chest = { libraryModel: "astral-dragon-d01", sourceId: "dragon-x-chest" };

  assert.equal(skin.polygons(chest)[0].a, undefined);
  assert.equal(modeReads, 0, "body parts never read the camera state");
  for (let i = 0; i < 5; i++) {
    assert.equal(skin.polygons(skull)[0].a, SEIKKA_FOLLOW_HEAD_ALPHA);
    assert.equal(skin.polygons(jaw)[0].a, SEIKKA_FOLLOW_HEAD_ALPHA);
  }
  assert.equal(sourceIdReads, 1, "head classification is cached per part object");
  assert.equal(modeReads, 1, "camera mode is read once per synchronous build");
  assert.equal(targetReads, 1, "follow target (status list) is read once per build");

  await Promise.resolve();
  skin.polygons(skull);
  assert.equal(modeReads, 2, "view state is re-read on the next frame");
  assert.equal(targetReads, 2);
});

test("homepage card opens main and compact style keeps it in first screen (v8)", () => {
  const src = read("../../experiments/SEIKKAILU01/online-entry-patch.mjs");
  assert.match(src, /SEIKKA-HOME08/);
  assert.match(src, /seikka-home08/);
  assert.ok(
    src.includes("h=once(h,'<main id=\"sisalto\" class=\"wrap home\">','<main id=\"sisalto\" class=\"wrap home\">'+taikuriCard+senatintoriCard+seikkaCard);"),
    "featured cards are inserted as the first elements of main, Uusi taikuri first, Senaatintori second, Seikka third");
  assert.match(src, /Senaatintori featured card must open main, before the release line/);
  assert.match(src, /Senaatintori featured card must precede the title block/);
  assert.match(src, /Senaatintori card must come before the Seikka card/);
  assert.match(src, /Seikka featured card must be before the release line/);
  assert.match(src, /#astral-qa-warning\{margin:\.5rem auto!important/);
  assert.match(src, /\.seikka-featured\{min-height:0!important;padding:16px!important/);
  assert.match(src, /\.senatintori-featured\{min-height:0!important;padding:16px!important/);
  assert.match(src, /Uusi taikuri card must come before the Senaatintori card/);
  assert.match(src, /\.taikuri-featured\{min-height:0!important;padding:16px!important/);
});
