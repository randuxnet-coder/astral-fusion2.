/**
 * Senaatintori-karttapohjan apuikkuna — node-testit.
 * Puhtaat apurit suoraan; paneeli kevyillä DOM/localStorage-stubeilla
 * (ei selainta, ei oikeaa canvasia), kuten dragon-map01.test.mjs.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  KARTTAPOHJA_MAP_BOUNDS,
  createSenatintoriKarttapohjaMap,
  drawKarttapohjaMap,
  karttapohjaCameraYaw,
  karttapohjaHeading,
  karttapohjaMapClampPosition,
  karttapohjaMapClampWidth,
  karttapohjaMapDefaultLayout,
  karttapohjaMapToWorld,
  karttapohjaViewBounds,
  karttapohjaWorldToMap,
  renderKarttapohjaLayers,
} from "./senatintori-karttapohja-map01.mjs";
import { createSenatintori } from "./astral-world-senatintori01.mjs";

const W = 660, H = 580;

test("kartan rajat kattavat koko rakennetun alueen ja kristallit", () => {
  const world = createSenatintori();
  assert.deepEqual(KARTTAPOHJA_MAP_BOUNDS, { minX: -165, maxX: 165, minZ: -151, maxZ: 139 });
  assert.ok(KARTTAPOHJA_MAP_BOUNDS.minX <= world.describe().bounds.min[0]);
  assert.ok(KARTTAPOHJA_MAP_BOUNDS.maxX >= world.describe().bounds.max[0]);
  for (const c of world.crystals()) {
    const p = karttapohjaWorldToMap(c.position[0], c.position[2], W, H);
    assert.ok(p.x > 0 && p.x < W && p.y > 0 && p.y < H, `${c.id} kartalla`);
  }
});

test("worldToMap/mapToWorld -kierros ja kameran suunta", () => {
  for (const [x, z] of [[-165, -151], [165, 139], [0, 0], [3, 5], [-16, -72], [15, 11]]) {
    const p = karttapohjaWorldToMap(x, z, W, H);
    const back = karttapohjaMapToWorld(p.x, p.y, W, H);
    assert.ok(Math.abs(back.x - x) < 1e-9 && Math.abs(back.z - z) < 1e-9);
  }
  // Pohjoinen on ylös: kamera etelässä katsomassa pohjoiseen (-z).
  assert.equal(karttapohjaCameraYaw([0, 10, 50], [0, 10, 0]), 0);
  const h = karttapohjaHeading(0);
  assert.deepEqual(h, { x: 0, y: -1 });
  const east = karttapohjaHeading(karttapohjaCameraYaw([0, 10, 0], [50, 10, 0]));
  assert.ok(Math.abs(east.x - 1) < 1e-9 && Math.abs(east.y) < 1e-9);
});

test("oletuslayout: pieni, pystynäkymässä 132 px", () => {
  assert.deepEqual(karttapohjaMapDefaultLayout({ width: 390, height: 844 }).width, 132);
  assert.deepEqual(karttapohjaMapDefaultLayout({ width: 1024, height: 768 }).width, 150);
  assert.equal(karttapohjaMapDefaultLayout({ width: 900, height: 400 }).minimized, true);
});

test("leveyden rajaus: min 100 px, max 40 % isännästä", () => {
  assert.equal(karttapohjaMapClampWidth(50, { width: 1000 }), 100);
  assert.equal(karttapohjaMapClampWidth(500, { width: 1000 }), 400);
  assert.equal(karttapohjaMapClampWidth(200, { width: 1000 }), 200);
});

test("viewBounds: zoom 1 koko kartta, zoom rajaa ikkunan", () => {
  const full = karttapohjaViewBounds({ zoom: 1 });
  assert.deepEqual([full.minX, full.maxX, full.minZ, full.maxZ],
    [-165, 165, -151, 139]);
  const z2 = karttapohjaViewBounds({ zoom: 2, center: { x: 0, z: 0 } });
  assert.ok(Math.abs((z2.maxX - z2.minX) - 165) < 1e-9);
  assert.ok(Math.abs((z2.maxZ - z2.minZ) - 145) < 1e-9);
});

// --- tallentava canvas-konteksti ---------------------------------------------
function recordingCtx() {
  const calls = { arcs: [], rects: [], moves: [], lines: [], fills: 0, strokes: 0, images: 0, paths: 0 };
  return {
    calls,
    clearRect() {},
    set fillStyle(v) { this._fill = v; },
    get fillStyle() { return this._fill; },
    set strokeStyle(v) { this._stroke = v; },
    get strokeStyle() { return this._stroke; },
    set lineWidth(v) { this._lw = v; },
    get lineWidth() { return this._lw; },
    beginPath() { calls.paths++; },
    closePath() {},
    fillRect(x, y, w, h) { calls.rects.push([x, y, w, h]); },
    moveTo(x, y) { calls.moves.push([x, y]); },
    lineTo(x, y) { calls.lines.push([x, y]); },
    arc(x, y, r) { calls.arcs.push([x, y, r]); },
    drawImage() { calls.images++; },
    fill() { calls.fills++; },
    stroke() { calls.strokes++; },
  };
}

function fakeWorld() {
  return {
    faces: () => [
      { v: [[-10, 0, -10], [10, 0, -10], [10, 0, 10]], c: [0.5, 0.5, 0.5], kind: "ground", chunk: "always" },
      { v: [[-10, 0, -10], [10, 0, 10], [-10, 0, 10]], c: [0.5, 0.5, 0.5], kind: "ground", chunk: "always" },
      { v: [[0, 0, 0], [2, 0, 0], [2, 0, 2]], c: [0.1, 0.1, 0.1], kind: "tram-track", chunk: "plaza" },
      { v: [[20, 0, 20], [22, 0, 20], [22, 0, 22]], c: [0.2, 0.6, 0.2], kind: "park", chunk: "etela" },
    ],
    crystals: () => [
      { id: "crystal:blue", position: [3, 10.5, 5] },
      { id: "crystal:gold", position: [15, 6.2, 11] },
      { id: "crystal:violet", position: [-16, 47.9, -72] },
    ],
  };
}

test("renderKarttapohjaLayers: kerrokset erotellaan lajin mukaan", () => {
  const ctxs = [];
  const documentRef = {
    createElement: () => {
      const ctx = recordingCtx();
      ctxs.push(ctx);
      return { width: 0, height: 0, getContext: () => ctx };
    },
  };
  const layers = renderKarttapohjaLayers(documentRef, fakeWorld(), 100, 100);
  assert.ok(layers.base && layers.tracks && layers.park);
  // base: 2 maa-kolmiota (2 täyttöä); tracks: 1; park: 1.
  assert.equal(ctxs[0].calls.fills, 2);
  assert.equal(ctxs[1].calls.fills, 1);
  assert.equal(ctxs[2].calls.fills, 1);
});

test("drawKarttapohjaMap: kerrokset, kristallit ja kameramerkki piirtyvät", () => {
  const ctx = recordingCtx();
  const layers = { base: {}, tracks: {}, park: {} };
  const crystals = fakeWorld().crystals();
  drawKarttapohjaMap(ctx, {
    width: W, height: H, layers, crystals,
    camera: { position: [0, 120, 185], target: [0, 5, -10] },
    showCrystals: true, showTracks: true, showPark: true, showGrid: true, view: {},
  });
  assert.equal(ctx.calls.images, 3, "base + tracks + park");
  assert.equal(ctx.calls.arcs.length, 4, "3 kristallia + kameramerkki");
  assert.ok(ctx.calls.strokes >= 2, "ruudukko + kameranuoli");
  // Kerros piilossa: vain pohja.
  const ctx2 = recordingCtx();
  drawKarttapohjaMap(ctx2, {
    width: W, height: H, layers, crystals,
    showCrystals: false, showTracks: false, showPark: false, showGrid: false, view: {},
  });
  assert.equal(ctx2.calls.images, 1);
  assert.equal(ctx2.calls.arcs.length, 0);
});

// --- stub-DOM -----------------------------------------------------------------
function stubElement(tag) {
  const el = {
    tagName: (tag || "div").toUpperCase(),
    style: {},
    dataset: {},
    children: [],
    listeners: {},
    setAttribute() {},
    append(...kids) { this.children.push(...kids); },
    addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); },
    removeEventListener(name, fn) {
      if (!this.listeners[name]) return;
      this.listeners[name] = this.listeners[name].filter((f) => f !== fn);
    },
    remove() { this.removed = true; },
    getBoundingClientRect: () => ({ width: 1024, height: 768, left: 0, top: 0 }),
    getContext: () => recordingCtx(),
    click() { (this.listeners.click || []).forEach((f) => f({})); },
  };
  return el;
}

function stubStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
}

function stubDocument() {
  const elements = [];
  return {
    elements,
    createElement: (tag) => {
      const el = stubElement(tag);
      elements.push(el);
      return el;
    },
    defaultView: {
      innerWidth: 1024,
      innerHeight: 768,
      addEventListener() {},
      removeEventListener() {},
    },
  };
}

test("paneeli: aukeaa, pienenee, sulkeutuu, kameranäkymät kutsuvat setCameraView'ta", () => {
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const views = [];
  const map = createSenatintoriKarttapohjaMap({
    host,
    world: fakeWorld(),
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
    setCameraView: (name) => views.push(name),
    documentRef,
    storage,
  });
  assert.ok(map, "paneeli luotiin");
  assert.equal(map.getState().open, true);
  assert.equal(map.getState().minimized, false);
  // Etsi näkymäpainikkeet (dataset.tool) ja klikkaa ne.
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  for (const name of ["view-square", "view-church", "view-top", "view-start"]) {
    assert.ok(tools[name], `${name}-painike puuttuu`);
    tools[name].click();
  }
  assert.deepEqual(views, ["square", "church", "top", "start"]);
  // Pienennä + avaa: tila tallentuu.
  map.setMinimized(true);
  assert.equal(map.getState().minimized, true);
  assert.equal(JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"]).minimized, true);
  map.setMinimized(false);
  map.setOpen(false);
  assert.equal(map.getState().open, false);
  map.destroy();
});

test("paneeli: kristalli/kerros/ruudukko-napit vaihtavat tilaa", () => {
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  assert.equal(map.getState().showTracks, true);
  tools["tracks"].click();
  assert.equal(map.getState().showTracks, false);
  tools["grid"].click();
  assert.equal(map.getState().showGrid, true);
  tools["zoom-in"].click();
  assert.ok(map.getState().view.zoom > 1);
  map.destroy();
});

test("paneeli: ilman isäntää tai documenttia palauttaa null", () => {
  assert.equal(createSenatintoriKarttapohjaMap({ host: null }), null);
  assert.equal(createSenatintoriKarttapohjaMap({ host: stubElement("div"), documentRef: null }), null);
});
