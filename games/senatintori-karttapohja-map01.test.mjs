/**
 * Senaatintori-karttapohjan apuikkuna — node-testit.
 * Puhtaat apurit suoraan; paneeli kevyillä DOM/localStorage-stubeilla
 * (ei selainta, ei oikeaa canvasia), kuten dragon-map01.test.mjs.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  KARTTAPOHJA_MAP_BOUNDS,
  KARTTAPOHJA_MAP_CAMERA_MARKER,
  createSenatintoriKarttapohjaMap,
  drawKarttapohjaCameraMarker,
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
import { KARTTAPOHJA_CAMERA_CANDIDATES } from "./senatintori-framing01.mjs";

const W = 660, H = 580;

// Demon kameranäkymät (main-karttapohja-demo.mjs VIEWS): kehystyksen
// ehdokkaiden lisäksi nämä ovat ne näkymät, joita apuikkunan
// napit oikeasti vaihtavat — kartion on osoitettava oikein
// jokaisessa, ei vain oletuksessa.
const DEMO_VIEWS = Object.freeze([
  { id: "demo-square", position: [0, 10, 62], target: [0, 6, -20] },
  { id: "demo-church", position: [45, 28, 35], target: [-16, 18, -72] },
  { id: "demo-top", position: [0, 265, 5], target: [0, 0, -5] },
]);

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
    set globalAlpha(v) { this._alpha = v; },
    get globalAlpha() { return this._alpha; },
    save() { calls.saves = (calls.saves || 0) + 1; },
    restore() {},
    beginPath() { calls.paths++; },
    closePath() {},
    fillRect(x, y, w, h) { calls.rects.push([x, y, w, h]); },
    moveTo(x, y) { calls.moves.push([x, y]); },
    lineTo(x, y) { calls.lines.push([x, y]); },
    arc(x, y, r, start = 0, end = Math.PI * 2) { calls.arcs.push([x, y, r, start, end]); },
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
    // Kristalleja ei lueta näkymään (poistettu 2026-12-15) — fakeWorld
    // ei tarjoa crystals():ia lainkaan; kirjasto (createSenatintori)
    // tarjoaa yhä, ja sen testi on kirjastotesteissä.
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

test("drawKarttapohjaMap: kerrokset ja kameramerkki piirtyvät, kristalleja ei", () => {
  // Korjauskierros 2026-12-15, kohta 6: kristalleja ei piirretä.
  const ctx = recordingCtx();
  const layers = { base: {}, tracks: {}, park: {} };
  drawKarttapohjaMap(ctx, {
    width: W, height: H, layers,
    camera: { position: [0, 120, 185], target: [0, 5, -10] },
    showTracks: true, showPark: true, showGrid: true, view: {},
  });
  assert.equal(ctx.calls.images, 3, "base + tracks + park");
  // Kameramerkki: sektori (1 kaari) + piste (2 kaarta), ei kristalleja.
  assert.equal(ctx.calls.arcs.length, 3, "sektori + kameramerkin piste, ei kristalleja");
  assert.ok(ctx.calls.strokes >= 2, "ruudukko + kartion ääriviiva");
  // Kerrokset piilossa, ei kameraa: vain pohja, ei merkkiä.
  const ctx2 = recordingCtx();
  drawKarttapohjaMap(ctx2, {
    width: W, height: H, layers,
    showTracks: false, showPark: false, showGrid: false, view: {},
  });
  assert.equal(ctx2.calls.images, 1);
  assert.equal(ctx2.calls.arcs.length, 0);
});

test("drawKarttapohjaCameraMarker: kartio osoittaa katselusuuntaan ja erottuu", () => {
  // Korjauskierros 2026-12-15, kohta 4: aiempi 5 px piste + 14 px
  // viiva oli ~1 px näytöllä 150 px ikkunassa — merkki ei näkynyt.
  // Korjauskierros 2026-12-15 (2), kohta 2: pelkkä 46 px kolmio
  // näytti samalta kuin merkki itse — sektorin on oltava
  // puoliläpinäkyvä, ~60° ja merkkiä selvästi pidempi.
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.coneLength >= 40, "kartio riittävän pitkä");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.dotRadius >= 6, "piste riittävän iso");
  assert.equal(KARTTAPOHJA_MAP_CAMERA_MARKER.color, "#ff453a");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.coneRadius >= 90,
    "sektorin säde selvästi kolmiota pidempi");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.coneRadius > KARTTAPOHJA_MAP_CAMERA_MARKER.coneLength * 2,
    "sektori erottuu kolmiosta");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.coneAlpha > 0 && KARTTAPOHJA_MAP_CAMERA_MARKER.coneAlpha < 1,
    "sektori puoliläpinäkyvä");
  assert.ok(Math.abs(KARTTAPOHJA_MAP_CAMERA_MARKER.coneHalfAngle - Math.PI / 6) < 1e-9,
    "sektorin kulma 60°");
  const ctx = recordingCtx();
  // Kamera etelässä (z=185) katsomassa pohjoiseen: kartio ylöspäin.
  const drawn = drawKarttapohjaCameraMarker(ctx, {
    width: W, height: H,
    camera: { position: [0, 120, 185], target: [0, 5, -10] }, view: {},
  });
  assert.equal(drawn, true);
  // 3 kaarta: sektori + pisteen 2 kaarta. Sektori piirretään
  // ensimmäisenä, sen keskipiste on kameran kohdalla ja säde
  // on merkin coneRadius.
  assert.equal(ctx.calls.arcs.length, 3);
  const apex = ctx.calls.moves[0];
  assert.ok(apex, "kartion kärki on kameran kohdalla");
  assert.deepEqual(
    [ctx.calls.arcs[0][0], ctx.calls.arcs[0][1], ctx.calls.arcs[0][2]],
    [apex[0], apex[1], KARTTAPOHJA_MAP_CAMERA_MARKER.coneRadius],
    "sektori: keskipiste = kameran paikka, säde = coneRadius",
  );
  // Kartion reunat päättyvät kärjen yläpuolelle (pohjoinen on ylös).
  assert.ok(ctx.calls.lines.length >= 2, "kartion reunat");
  for (const [, ly] of ctx.calls.lines) assert.ok(ly < apex[1], "kartio aukeaa pohjoiseen");
  const coneLen = Math.hypot(ctx.calls.lines[0][0] - apex[0], ctx.calls.lines[0][1] - apex[1]);
  assert.ok(Math.abs(coneLen - KARTTAPOHJA_MAP_CAMERA_MARKER.coneLength) < 1e-9);
  // Ilman kameraa ei piirretä mitään.
  const ctx2 = recordingCtx();
  assert.equal(drawKarttapohjaCameraMarker(ctx2, { width: W, height: H, camera: null, view: {} }), false);
  assert.equal(ctx2.calls.arcs.length, 0);
});

test("drawKarttapohjaCameraMarker: kartio osoittaa kameran katselusuuntaan KAIKISSA näkymissä", () => {
  // Korjauskierros 2026-12-15 (3), kohta 2: selaimessa sektori
  // näytti osoittavan kaakkoon oletusnäkymässä (~180° väärin),
  // vaikka kamera katsoi luoteeseen kohti kirkkoa. Muunnos on
  // mitattu tässä joka näkymälle erikseen — se on oikein
  // kaikissa (pistetulo 1,0): kaakko-havainto syntyi siitä,
  // että epäonnistuneet koonmuutosvedot olivat kiertäneet
  // 3D-kameraa ennen kuin kartiota katsottiin, ja kartio
  // seurasi uskollisesti kiertynyttä kameraa (ks. kohta 1).
  // Tämä testi lukitsee muunnoksen, jotta aito etumerkkivirhe
  // jäisi jatkossa kiinni ennen selainta.
  const normAngle = (a) => {
    let r = a % (Math.PI * 2);
    if (r > Math.PI) r -= Math.PI * 2;
    if (r < -Math.PI) r += Math.PI * 2;
    return r;
  };
  const views = [
    ...KARTTAPOHJA_CAMERA_CANDIDATES.map((c) => ({ id: c.id, position: c.position, target: c.target })),
    ...DEMO_VIEWS,
  ];
  assert.ok(views.length >= 8, "kaikki näkymät testataan");
  for (const { id, position, target } of views) {
    const ctx = recordingCtx();
    const drawn = drawKarttapohjaCameraMarker(ctx, {
      width: W, height: H, camera: { position, target }, view: {},
    });
    assert.equal(drawn, true, `${id}: merkki piirtyy`);
    // 1) Suuntavektori = kohde - paikka, kartan tasossa (x itään,
    // z etelään näytöllä): pistetulo 1,0 tarkoittaa samaa suuntaa.
    const h = karttapohjaHeading(karttapohjaCameraYaw(position, target));
    const dx = target[0] - position[0], dz = target[2] - position[2];
    const len = Math.hypot(dx, dz);
    assert.ok(len > 0, `${id}: kamera ei ole kohteen päällä`);
    const dot = h.x * (dx / len) + h.y * (dz / len);
    assert.ok(dot > 0.999, `${id}: suuntavektori osoittaa kohteeseen (dot ${dot})`);
    // 2) Sektorin kaaren keskilinja = suuntakulma.
    const sector = ctx.calls.arcs.find((a) => a[2] === KARTTAPOHJA_MAP_CAMERA_MARKER.coneRadius);
    assert.ok(sector, `${id}: sektori piirtyy`);
    const mid = normAngle((sector[3] + sector[4]) / 2);
    const want = normAngle(Math.atan2(h.y, h.x));
    assert.ok(Math.abs(normAngle(mid - want)) < 1e-9,
      `${id}: sektorin keskilinja ${(mid * 180 / Math.PI).toFixed(1)}° != suunta ${(want * 180 / Math.PI).toFixed(1)}°`);
    // 3) Kolmion keskilinja = suuntavektori.
    assert.ok(ctx.calls.lines.length >= 2, `${id}: kolmion reunat`);
    const apex = ctx.calls.moves[0];
    const midEdge = [
      (ctx.calls.lines[0][0] + ctx.calls.lines[1][0]) / 2 - apex[0],
      (ctx.calls.lines[0][1] + ctx.calls.lines[1][1]) / 2 - apex[1],
    ];
    const midLen = Math.hypot(midEdge[0], midEdge[1]);
    const triDot = (midEdge[0] * h.x + midEdge[1] * h.y) / midLen;
    assert.ok(triDot > 0.999, `${id}: kolmio osoittaa katselusuuntaan (dot ${triDot})`);
  }
  // Oletusnäkymä erikseen: kamera katsoo luoteeseen kohti kirkkoa.
  const def = karttapohjaHeading(karttapohjaCameraYaw([95, 110, 70], [-8, 20, -35]));
  assert.ok(def.x < -0.5 && def.y < -0.5,
    `oletusnäkymä luoteeseen, ei kaakkoon: (${def.x.toFixed(2)}, ${def.y.toFixed(2)})`);
});

// --- stub-DOM -----------------------------------------------------------------
// Oikea DOM jäsentää style.cssText-asetuksen yksittäisiksi
// ominaisuuksiksi (style.width, style.left, ...); stubin on
// tehtävä sama, muuten paneelin alkuleveys on NaN eikä
// getState().width toimi ennen ensimmäistä suoraa asetusta.
function stubStyle() {
  const style = {};
  Object.defineProperty(style, "cssText", {
    set(text) {
      this._cssText = String(text);
      for (const decl of String(text).split(";")) {
        const i = decl.indexOf(":");
        if (i < 0) continue;
        const key = decl.slice(0, i).trim();
        const value = decl.slice(i + 1).trim();
        if (key) this[key] = value;
      }
    },
    get() { return this._cssText || ""; },
    enumerable: true,
  });
  return style;
}

function stubElement(tag) {
  const el = {
    tagName: (tag || "div").toUpperCase(),
    style: stubStyle(),
    dataset: {},
    children: [],
    parent: null,
    listeners: {},
    setAttribute() {},
    append(...kids) { for (const k of kids) { k.parent = el; this.children.push(k); } },
    addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); },
    removeEventListener(name, fn) {
      if (!this.listeners[name]) return;
      this.listeners[name] = this.listeners[name].filter((f) => f !== fn);
    },
    fire(name, event = {}) {
      for (const f of [...(this.listeners[name] || [])]) f(event);
    },
    contains(other) {
      let cur = other;
      while (cur) { if (cur === el) return true; cur = cur.parent; }
      return false;
    },
    setPointerCapture() {},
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
  // defaultView on toimiva kuuntelijarekisteri (kuten oikea
  // window): koonmuutos- ja raahausvedot kuunnellaan ikkunalla,
  // joten testin on ammuttava liike sinne, ei kahvalle.
  const defaultView = stubElement("window");
  defaultView.innerWidth = 1024;
  defaultView.innerHeight = 768;
  return {
    elements,
    createElement: (tag) => {
      const el = stubElement(tag);
      elements.push(el);
      return el;
    },
    defaultView,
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

test("paneeli: kerros/ruudukko-napit vaihtavat tilaa", () => {
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  assert.equal(tools["crystals"], undefined, "kristallinappia ei ole (poistettu 2026-12-15)");
  assert.equal(map.getState().showTracks, true);
  tools["tracks"].click();
  assert.equal(map.getState().showTracks, false);
  tools["grid"].click();
  assert.equal(map.getState().showGrid, true);
  tools["zoom-in"].click();
  assert.ok(map.getState().view.zoom > 1);
  map.destroy();
});

test("paneeli: kahvan veto muuttaa leveyttä eikä siirrä ikkunaa", () => {
  // Korjauskierros 2026-12-15 (2), kohta 1: edellinen toteutus
  // kuunteli liikettä kahvalla (pointer-capture) — selaimessa
  // osoitin poistuu 28 px kahvan päältä heti vedon alussa,
  // eikä koko muuttunut, vaikka node-testi meni läpi (se ampui
  // tapahtumat suoraan kahvalle). Nyt veto kuunnellaan
  // ikkunalla, kuten toimiva raahaus — testi ampuu liikkeen
  // ikkunalle, ei kahvalle, eli se olisi jäänyt vanhasta
  // toteutuksesta kiinni.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const view = documentRef.defaultView;
  const panel = map.element;
  const handle = documentRef.elements.find((el) => el.textContent === "⤢");
  assert.ok(handle, "koonmuutoskahva on");
  assert.ok(handle.style.width === "36px" || String(handle.style.cssText).includes("36px"),
    "kahva on isompi kuin aiempi 28 px");
  const leftBefore = panel.style.left;
  handle.fire("pointerdown", {
    clientX: 150, clientY: 200, pointerId: 1,
    preventDefault() {}, stopPropagation() {},
  });
  // Veto +40 px: liike tulee IKKUNALLE (selaimen tapahtumavirta).
  view.fire("pointermove", { clientX: 190, clientY: 200 });
  assert.equal(map.getState().width, 190, "leveys kasvoi 150 -> 190 px");
  assert.equal(panel.style.left, leftBefore, "ikkuna ei siirtynyt vedon aikana");
  view.fire("pointerup", {});
  assert.equal(JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"]).width, 190,
    "leveys tallentui");
  // Yläraja: 40 % isännästä (1024 px -> 410 px).
  handle.fire("pointerdown", {
    clientX: 190, clientY: 200, pointerId: 1,
    preventDefault() {}, stopPropagation() {},
  });
  view.fire("pointermove", { clientX: 900, clientY: 200 });
  assert.equal(map.getState().width, 410, "leveys rajautuu 40 % isännästä");
  view.fire("pointerup", {});
  // Delegointi: jos kahvan oma kuuntelija ei osu, paneelin
  // pointerdown (kohteena kahva) aloittaa vedon yhä.
  panel.fire("pointerdown", {
    target: handle, clientX: 410, clientY: 200, preventDefault() {},
  });
  view.fire("pointermove", { clientX: 310, clientY: 200 });
  assert.equal(map.getState().width, 310, "delegoitu veto pienentää leveyttä");
  assert.equal(panel.style.left, leftBefore, "delegoitu veto ei siirrä ikkunaa");
  view.fire("pointerup", {});
  // Vedon päätyttyä liike ei enää muuta kokoa (kuuntelijat pois).
  view.fire("pointermove", { clientX: 500, clientY: 200 });
  assert.equal(map.getState().width, 310, "päästön jälkeinen liike ei muuta kokoa");
  map.destroy();
});

test("paneeli: koon muutos Koko-napeilla (+/−) toimii ilman vetoa", () => {
  // Korjauskierros 2026-12-15 (3), kohta 1: vaihtoehtoinen
  // koon muutos siltä varalta, että kahvaveto ei toimi
  // selaimessa. Napit ovat aina näkyvässä zoom-klusterissa.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  assert.ok(tools["size-minus"] && tools["size-plus"], "Koko-napit ovat");
  assert.equal(map.getState().width, 150, "oletusleveys 150 px");
  tools["size-plus"].click();
  assert.equal(map.getState().width, 188, "150 × 1,25 = 188 px");
  tools["size-plus"].click();
  assert.equal(map.getState().width, 235, "188 × 1,25 = 235 px");
  tools["size-minus"].click();
  assert.equal(map.getState().width, 188, "235 ÷ 1,25 = 188 px");
  assert.equal(JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"]).width, 188,
    "napin koko tallentui");
  // Alaraja 100 px: toistuva pienennys ei mene alle.
  for (let i = 0; i < 10; i++) tools["size-minus"].click();
  assert.equal(map.getState().width, 100, "minimi 100 px");
  // Yläraja 40 % isännästä (1024 px -> 410 px).
  for (let i = 0; i < 12; i++) tools["size-plus"].click();
  assert.equal(map.getState().width, 410, "maksimi 40 % isännästä");
  map.destroy();
});

test("paneeli: ohjaimet piilossa oletuksena, zoom aina näkyvissä", () => {
  // Korjauskierros 2026-12-15, kohta 7: ei pysyvää nappiriviä.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  assert.ok(tools["toggle-controls"], "⋯-nappi on otsikossa");
  assert.ok(tools["zoom-in"] && tools["zoom-out"], "zoom-napit ovat");
  // Ohjainkääre on bodyn ensimmäinen lapsi; piilossa oletuksena.
  const body = panel.children.find((c) => c.children.some((k) => k.tagName === "CANVAS"));
  const controlsWrap = body.children[0];
  assert.equal(controlsWrap.style.display, "none", "ohjaimet piilossa oletuksena");
  // Hover näyttää, poistuminen piilottaa.
  panel.fire("mouseenter", {});
  assert.notEqual(controlsWrap.style.display, "none", "hover näyttää ohjaimet");
  panel.fire("mouseleave", {});
  assert.equal(controlsWrap.style.display, "none", "hoverin loppu piilottaa ohjaimet");
  // ⋯ kiinnittää näkyviin myös hoverin jälkeen.
  tools["toggle-controls"].click();
  assert.equal(map.getState().controlsPinned, true);
  assert.notEqual(controlsWrap.style.display, "none", "kiinnitetyt ohjaimet näkyvät");
  panel.fire("mouseenter", {});
  panel.fire("mouseleave", {});
  assert.notEqual(controlsWrap.style.display, "none", "kiinnitetyt ohjaimet pysyvät");
  tools["toggle-controls"].click();
  assert.equal(map.getState().controlsPinned, false);
  assert.equal(controlsWrap.style.display, "none", "kiinnityksen poisto piilottaa");
  // Zoom toimii yhä piilotetuilla ohjaimilla.
  tools["zoom-in"].click();
  assert.ok(map.getState().view.zoom > 1);
  map.destroy();
});

test("paneeli: ilman isäntää tai documenttia palauttaa null", () => {
  assert.equal(createSenatintoriKarttapohjaMap({ host: null }), null);
  assert.equal(createSenatintoriKarttapohjaMap({ host: stubElement("div"), documentRef: null }), null);
});
