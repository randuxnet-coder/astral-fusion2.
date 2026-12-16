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
  KARTTAPOHJA_OBSERVATORY_URL,
  createSenatintoriKarttapohjaMap,
  drawKarttapohjaCameraMarker,
  drawKarttapohjaMap,
  karttapohjaCameraPositionFromArc,
  karttapohjaCameraYaw,
  karttapohjaCameraYawFromAlpha,
  karttapohjaHeading,
  karttapohjaMapClampPosition,
  karttapohjaMapClampWidth,
  karttapohjaMapDefaultLayout,
  karttapohjaMapToWorld,
  karttapohjaMarkerHeading,
  karttapohjaPanelTopFloor,
  karttapohjaQuantizeHour,
  karttapohjaViewBounds,
  karttapohjaWorldToMap,
  renderKarttapohjaLayers,
} from "./senatintori-karttapohja-map01.mjs";
import { resetKarttapohjaCamera } from "./senatintori-karttapohja-adapter01.mjs";
import { createSenatintori } from "./astral-world-senatintori01.mjs";
import { KARTTAPOHJA_CAMERA_CANDIDATES } from "./senatintori-framing01.mjs";

const W = 660, H = 580;

// Demon kameranäkymät (main-karttapohja-demo.mjs VIEWS): kehystyksen
// ehdokkaiden lisäksi nämä ovat ne näkymät, joita apuikkunan
// napit oikeasti vaihtavat — kartion on osoitettava oikein
// jokaisessa, ei vain oletuksessa.
const DEMO_VIEWS = Object.freeze([
  { id: "demo-square", position: [13, 2.2, -12], target: [-14, 7, 6] },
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

test("oletuslayout: lukittu koko, pystynäkymässä 132 px, top 140", () => {
  // Korjauskierros 4, kohta 6: oletuskoko on lukittu (200 px),
  // ei näkymäkohtainen 120/132/150 eikä tallennetusta leveydestä
  // riippuva; top 140, jotta sivun ylätunniste ei peitä
  // ikkunan yläreunaa.
  assert.deepEqual(karttapohjaMapDefaultLayout({ width: 390, height: 844 }).width, 132);
  assert.deepEqual(karttapohjaMapDefaultLayout({ width: 1024, height: 768 }).width, 200);
  assert.deepEqual(karttapohjaMapDefaultLayout({ width: 1024, height: 768 }).top, 140);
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
  // Korjauskierros 6, kohta 2: kolmio korvattiin varsineen
  // nuolella (varsi + kapea kärki) — lähes tasasivuinen
  // kolmio luki 0,2-kertaisessa skaalassa läiskänä, ei nuolena.
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.arrowLength >= 60, "nuoli riittävän pitkä");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.dotRadius >= 6, "piste riittävän iso");
  assert.equal(KARTTAPOHJA_MAP_CAMERA_MARKER.color, "#ff453a");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.coneRadius >= 90,
    "sektorin säde selvästi nuolta pidempi");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.coneRadius > KARTTAPOHJA_MAP_CAMERA_MARKER.arrowLength,
    "sektori erottuu nuolesta");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.coneAlpha > 0 && KARTTAPOHJA_MAP_CAMERA_MARKER.coneAlpha < 1,
    "sektori puoliläpinäkyvä");
  assert.ok(Math.abs(KARTTAPOHJA_MAP_CAMERA_MARKER.coneHalfAngle - Math.PI / 6) < 1e-9,
    "sektorin kulma 60°");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.arrowHeadLength < KARTTAPOHJA_MAP_CAMERA_MARKER.arrowLength / 2,
    "kärki on nuolen pää, ei koko nuoli");
  assert.ok(KARTTAPOHJA_MAP_CAMERA_MARKER.arrowHeadHalfWidth * 2 < KARTTAPOHJA_MAP_CAMERA_MARKER.arrowHeadLength,
    "kärki on kapea, ei tasasivuinen");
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
  // Nuoli (korjauskierros 6, kohta 2): varsi kamerapisteestä
  // (moves[1]) kärjen kantaan (lines[0]) + kapea kärki
  // (moves[2] = kärki, lines[1..2] = kärjen kulmat). Kärki on
  // kameran yläpuolella (pohjoinen on ylös) arrowLengthin
  // päässä; varsi tekee suunnasta yksiselitteisen.
  assert.deepEqual(ctx.calls.moves[1], apex, "varsi lähtee kamerapisteestä");
  const tip = ctx.calls.moves[2];
  assert.ok(tip, "nuolen kärki piirtyy");
  assert.ok(tip[1] < apex[1], "nuolen kärki katselun suunnassa (pohjoiseen)");
  const tipLen = Math.hypot(tip[0] - apex[0], tip[1] - apex[1]);
  assert.ok(Math.abs(tipLen - KARTTAPOHJA_MAP_CAMERA_MARKER.arrowLength) < 1e-9,
    "kärki arrowLengthin päässä kamerasta");
  // Varren pää (kärjen kanta) on arrowLength - arrowHeadLength
  // päässä kamerasta, ja kärki on 2×arrowHeadHalfWidth leveä.
  const headBase = ctx.calls.lines[0];
  const headBaseLen = Math.hypot(headBase[0] - apex[0], headBase[1] - apex[1]);
  assert.ok(Math.abs(headBaseLen - (KARTTAPOHJA_MAP_CAMERA_MARKER.arrowLength
    - KARTTAPOHJA_MAP_CAMERA_MARKER.arrowHeadLength)) < 1e-9,
    "kärjen kanta arrowLength - arrowHeadLength päässä kamerasta");
  const headWidth = Math.hypot(
    ctx.calls.lines[1][0] - ctx.calls.lines[2][0],
    ctx.calls.lines[1][1] - ctx.calls.lines[2][1]);
  assert.ok(Math.abs(headWidth - 2 * KARTTAPOHJA_MAP_CAMERA_MARKER.arrowHeadHalfWidth) < 1e-9,
    "kärjen leveys 2×arrowHeadHalfWidth");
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
    // 3) Nuolen keskilinja = suuntavektori: kärki (moves[2])
    // miinus varren pää / kärjen kanta (lines[0]).
    // Korjauskierros 6, kohta 2: varsi + kapea kärki —
    // kärjen pituus on arrowHeadLength, varsi ulottuu
    // kamerapisteestä kärjen kantaan.
    assert.ok(ctx.calls.lines.length >= 3, `${id}: nuolen varsi + kärki`);
    const tip = ctx.calls.moves[2];
    assert.ok(tip, `${id}: nuolen kärki`);
    const headBase = ctx.calls.lines[0];
    const midEdge = [tip[0] - headBase[0], tip[1] - headBase[1]];
    const midLen = Math.hypot(midEdge[0], midEdge[1]);
    assert.ok(Math.abs(midLen - KARTTAPOHJA_MAP_CAMERA_MARKER.arrowHeadLength) < 1e-9,
      `${id}: kärjen pituus on arrowHeadLength`);
    const triDot = (midEdge[0] * h.x + midEdge[1] * h.y) / midLen;
    assert.ok(triDot > 0.999, `${id}: nuoli osoittaa katselusuuntaan (dot ${triDot})`);
    // 4) KARTAN piirto­suunta (korjauskierros 6, kohta 2):
    // kierroksen 5 testi tarkisti vain 3D-suunnan (pistetulo
    // h:hon) — siksi se meni läpi vaikka selain näytti
    // nuolen väärin. Nyt myös kartalle piirretty suunta:
    // kohteen karttakoordinaatti miinus kameran
    // karttakoordinaatti on sama suunta kuin h, sektori ja
    // nuoli — kaikki kolme sopivat keskenään kartalla.
    const pMap = karttapohjaWorldToMap(position[0], position[2], W, H, karttapohjaViewBounds({}));
    const tMap = karttapohjaWorldToMap(target[0], target[2], W, H, karttapohjaViewBounds({}));
    const mapDir = [tMap.x - pMap.x, tMap.y - pMap.y];
    const mapLen = Math.hypot(mapDir[0], mapDir[1]);
    assert.ok(mapLen > 0, `${id}: kohde erottuu kamerasta kartalla`);
    const mapDot = (mapDir[0] * h.x + mapDir[1] * h.y) / mapLen;
    assert.ok(mapDot > 0.999, `${id}: kartalle piirretty suunta = katselusuunta (dot ${mapDot})`);
    const secDot = (Math.cos(mid) * h.x + Math.sin(mid) * h.y);
    assert.ok(secDot > 0.999, `${id}: sektori = nuoli = karttasuunta`);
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

test("paneeli: koonmuutoskahvaa ei ole (poistettu korjauskierroksella 5)", () => {
  // Korjauskierros 5, kohta 5: kahvaveto epäonnistui selaimessa
  // viidellä eri toteutuksella — rikkinäistä ohjainta ei
  // jätetä näkyviin. Ainoa koon muutos on Koko-napit.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  assert.equal(documentRef.elements.find((el) => el.textContent === "⤢"), undefined,
    "kahvaelementtiä ei luoda");
  assert.equal(documentRef.elements.find((el) => el.getAttribute?.("aria-label") === "Muuta ikkunan kokoa"),
    undefined, "kahvan aria-merkintää ei ole");
  // Koko-napit ovat yhä ainoa koon muutos ja toimivat.
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  assert.ok(tools["size-minus"] && tools["size-plus"], "Koko-napit ovat");
  assert.equal(map.getState().width, 200);
  tools["size-plus"].click();
  assert.equal(map.getState().width, 250, "Koko-napit toimivat ilman kahvaa");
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
  assert.equal(map.getState().width, 200, "oletusleveys 200 px (korjauskierros 4, kohta 6)");
  tools["size-plus"].click();
  assert.equal(map.getState().width, 250, "200 × 1,25 = 250 px");
  tools["size-plus"].click();
  assert.equal(map.getState().width, 313, "250 × 1,25 = 313 px");
  tools["size-minus"].click();
  assert.equal(map.getState().width, 250, "313 ÷ 1,25 = 250 px");
  // Koko ei tallennu latausten yli (korjauskierros 4, kohta 6).
  assert.equal(JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"] || "{}").width, undefined,
    "napin koko ei tallennu");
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

test("paneeli: oletuskoko on lukittu latausten välillä (kohta 6)", () => {
  // Korjauskierros 4, kohta 6: aiemmin oletuskoko vaihteli
  // (280×290 vs 155×190), koska tallennettu leveys palautui.
  // Nyt joka lataus alkaa 200 px:stä, vaikka varastossa olisi
  // vanha 280 px leveys.
  const documentRef = stubDocument();
  const storage = stubStorage();
  storage.setItem("astral.senatintori.karttapohja.map.v1", JSON.stringify({ width: 280 }));
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  assert.equal(map.getState().width, 200, "vanha tallennettu 280 px ei vaikuta oletukseen");
  map.destroy();
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  assert.equal(map2.getState().width, 200, "tuore lataus: sama 200 px");
  map2.destroy();
});

test("paneeli: oletus-top mitataan ylätunnisteen alta (kohta 6)", () => {
  // #hud on kiinteä ylätunniste; ikkunan on alettava sen
  // alareunan alta, ei top 64 px kohdalta sen päältä.
  // Huom: stubin getBoundingClientRect palauttaa jokaiselle
  // elementille 1024×768, joten paneelin mitat korjataan
  // tyylistä johdetuiksi — muuten clampPanelIntoHost
  // puristaisi 768 px korkean paneelin top-arvoksi 4 px.
  const documentRef = stubDocument();
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  documentRef.querySelector = () => ({ getBoundingClientRect: () => ({ bottom: 200 }) });
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  assert.equal(map.element.style.top, "208px", "top = HUD:n alareuna + 8 px");
  map.destroy();
  // Ilman HUD:ia top on layoutin 140 px.
  const documentRef2 = stubDocument();
  documentRef2.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef: documentRef2, storage: stubStorage(),
  });
  assert.equal(map2.element.style.top, "140px", "ilman HUD:ia top 140 px");
  map2.destroy();
});

test("paneeli: tallennettu top rajataan ylätunnisteen alle (kohta 6)", () => {
  // Korjauskierros 5, kohta 6: vanha tallennettu top (64 px)
  // vei otsikkorivin #hud:n alle. Nyt top on vähintään
  // HUD:n alareuna + 8 px myös tallennetusta arvosta.
  const documentRef = stubDocument();
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  documentRef.querySelector = () => ({ getBoundingClientRect: () => ({ bottom: 200 }) });
  const storage = stubStorage();
  storage.setItem("astral.senatintori.karttapohja.map.v1", JSON.stringify({ top: 50, left: 8 }));
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  assert.equal(map.element.style.top, "208px", "tallennettu 50 px -> HUD:n alle 208 px");
  map.destroy();
  // Tallennettu top HUD:n alla säilyy sellaisenaan.
  const storage2 = stubStorage();
  storage2.setItem("astral.senatintori.karttapohja.map.v1", JSON.stringify({ top: 300, left: 8 }));
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: storage2,
  });
  assert.equal(map2.element.style.top, "300px", "tallennettu 300 px säilyy");
  map2.destroy();
});

test("paneeli: aikaohjaimet — esiasetukset, liukusäädin, kierto ja setTimeOfDay", () => {
  // Korjauskierros 5, valaistus: kellonajan ohjaus apuikkunaan.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const changes = [];
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
    timeOfDay: { hour: 12, auto: false, onChange: (t) => changes.push(t) },
  });
  assert.deepEqual(map.getState().time, { hour: 12, auto: false }, "oletus keskipäivä, kierto pois");
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  for (const tool of ["time-morning", "time-noon", "time-evening", "time-night", "time-auto", "time-slider", "time-label"]) {
    assert.ok(tools[tool], `${tool} puuttuu`);
  }
  // Kellonajan teksti on alussa 12:00.
  assert.equal(tools["time-label"].textContent, "12:00");
  // Esiasetukset asettavat tunnin ja ilmoittavat demolle.
  tools["time-night"].click();
  assert.equal(map.getState().time.hour, 23);
  assert.equal(tools["time-label"].textContent, "23:00");
  assert.deepEqual(changes[changes.length - 1], { hour: 23, auto: false });
  tools["time-morning"].click();
  assert.equal(map.getState().time.hour, 7.5);
  assert.equal(tools["time-label"].textContent, "07:30");
  // Liukusäädin: arvo -> tunti, kierto pysähtyy.
  tools["time-slider"].value = "18.5";
  tools["time-slider"].fire("input", {});
  assert.equal(map.getState().time.hour, 18.5);
  assert.equal(tools["time-label"].textContent, "18:30");
  assert.deepEqual(changes[changes.length - 1], { hour: 18.5, auto: false });
  // Kierto päälle/pois.
  tools["time-auto"].click();
  assert.equal(map.getState().time.auto, true);
  assert.equal(tools["time-auto"].textContent, "⏸ Kierto");
  assert.deepEqual(changes[changes.length - 1], { hour: 18.5, auto: true });
  tools["time-auto"].click();
  assert.equal(map.getState().time.auto, false);
  // Demon päivitys: setTimeOfDay päivittää UI:n ilmoittamatta
  // takaisin (ei uutta onChange-kutsua).
  const before = changes.length;
  assert.equal(map.setTimeOfDay(3.25, true), true);
  assert.equal(map.getState().time.hour, 3.25);
  assert.equal(tools["time-label"].textContent, "03:15");
  assert.equal(tools["time-slider"].value, "3.25");
  assert.equal(changes.length, before, "setTimeOfDay ei ilmoita takaisin");
  assert.equal(map.setTimeOfDay("ei-tunti"), false, "virheellinen tunti hylätään");
  assert.equal(map.getState().time.hour, 3.25);
  // Aika tallentuu prefseihin.
  map.destroy();
  assert.equal(JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"]).timeHour, 3.25);
});

test("aika: näyttö, liukusäädin ja kohtaus samalla 0,25 h ruudukolla (korjauskierros 6, sivuhuomio)", () => {
  // Ennen: kierto eteni 0,0625 h askelin, joten näyttö
  // (tarkka aika, esim. 12:49) ja liukusäätimen nuppi
  // (askeleeseen pyöristetty, 12:45) olivat eri mieltä
  // kierron aikana. Nyt koko kohtaus elää 0,25 h
  // ruudukolla: setTimeOfDay pyöristää, joten näyttö ≡
  // nuppi ≡ kohtaus aina.
  assert.equal(karttapohjaQuantizeHour(12.816), 12.75);
  assert.equal(karttapohjaQuantizeHour(12.9), 13);
  assert.equal(karttapohjaQuantizeHour(0.1), 0);
  assert.equal(karttapohjaQuantizeHour(24), 24);
  assert.equal(karttapohjaQuantizeHour(23.999), 24);
  assert.equal(karttapohjaQuantizeHour(NaN), 12);
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  // 12:49 -> 12:45 (ruudukko), näyttö ja nuppi samaa mieltä.
  assert.equal(map.setTimeOfDay(12.816), true);
  assert.equal(map.getState().time.hour, 12.75);
  assert.equal(tools["time-label"].textContent, "12:45");
  assert.equal(tools["time-slider"].value, "12.75");
  // 23:60-vika: 23,999 -> 24 -> "00:00", ei "23:60".
  assert.equal(map.setTimeOfDay(23.999), true);
  assert.equal(map.getState().time.hour, 24);
  assert.equal(tools["time-label"].textContent, "00:00");
  assert.equal(tools["time-slider"].value, "24");
  map.destroy();
});

test("HUD-lattia: apuikkuna ei mene ylätunnisteen alle (korjauskierros 6, sivuhuomio)", () => {
  // Kapeassa pystyikkunassa #hud kasvaa (teksti rivittyy
  // kolmelle riville) — lattia on tunnisteen alareuna + 8 px,
  // ei luonnissa mitattu top-arvo.
  assert.equal(karttapohjaPanelTopFloor(120, 140), 140);
  assert.equal(karttapohjaPanelTopFloor(160, 140), 168);
  assert.equal(karttapohjaPanelTopFloor(132.4, 140), 141);
  assert.equal(karttapohjaPanelTopFloor(null, 140), 140);
  assert.equal(karttapohjaPanelTopFloor(undefined, 140), 140);
  assert.equal(karttapohjaPanelTopFloor(0, 140), 140);
});

test("paneeli: zoom- ja Koko-napit eri riveillä, kartan alla normaalivirtauksessa (kohta 6)", () => {
  // Korjauskierros 5, kohta 6: aiemmin säiliö oli absoluuttinen
  // (bottom:6px, right:42px) paneelin lapsi — napit menivät
  // kartan päälle ja "Koko"-teksti leikkautui. Nyt säiliö on
  // bodyn lapsi canvasin jälkeen normaalivirtauksessa, joten
  // se vie oman rivinsä eikä voi peittää karttaa.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  const body = panel.children.find((c) => c.children.some((k) => k.tagName === "CANVAS"));
  assert.ok(body, "body on");
  const canvasIndex = body.children.findIndex((c) => c.tagName === "CANVAS");
  const bottom = body.children[canvasIndex + 1];
  assert.ok(bottom, "alacontrollien säiliö on canvasin jälkeen bodyssa");
  assert.equal(bottom.style.position, undefined, "säiliö ei ole absoluuttinen");
  assert.equal(bottom.style.right, undefined, "ei right-rajausta kahvaa varten (kahvaa ei ole)");
  assert.equal(bottom.children.length, 3, "kolme riviä: zoom + Koko + observatorio");
  const [zoomRow, sizeRow, observatoryRow] = bottom.children;
  const toolsIn = (row) => row.children.filter((el) => el.dataset?.tool).map((el) => el.dataset.tool);
  assert.deepEqual(toolsIn(zoomRow), ["zoom-in", "zoom-out"], "zoom-rivi");
  assert.deepEqual(toolsIn(sizeRow), ["size-minus", "size-plus"], "Koko-rivi");
  assert.deepEqual(toolsIn(observatoryRow), ["observatory-link"], "observatorio-rivi");
  assert.ok(sizeRow.children.some((el) => el.textContent === "Koko"), "Koko-teksti omalla rivillään");
  assert.equal(zoomRow.style["flex-wrap"], "wrap", "zoom-rivi rivittyy");
  assert.equal(sizeRow.style["flex-wrap"], "wrap", "Koko-rivi rivittyy");
  map.destroy();
});

test("paneeli: nosturin kyltti -> observatorio -linkki apuikkunassa (korjauskierros 7, lisäys 2)", () => {
  // Mika 2026-12-16 11:14 EET: kylttiä klikkaamalla siirrytään
  // observatorioon. Sama linkki on apuikkunassa aina näkyvissä
  // (kuten zoom/Koko), jotta observatorioon pääsee myös silloin,
  // kun 3D-kyltti ei ole näkyvissä. Kohde on observatorio-
  // sovellus reposta (dist/observatorio/index.html), polku
  // /observatorio/ — sama sekä esikatselussa että tuotannossa.
  assert.equal(KARTTAPOHJA_OBSERVATORY_URL, "/observatorio/");
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  const findLink = (el) => {
    if (el.tagName === "A" && el.dataset?.tool === "observatory-link") return el;
    for (const child of el.children || []) {
      const found = findLink(child);
      if (found) return found;
    }
    return null;
  };
  const link = findLink(panel);
  assert.ok(link, "observatorio-linkki on paneelissa");
  assert.ok(String(link.href).endsWith("/observatorio/"), `linkin kohde: ${link.href}`);
  assert.ok(link.textContent.includes("Observatorio"), "linkin teksti mainitsee observatorion");
  assert.ok(link.textContent.includes("Nosturin kyltti"), "linkin teksti mainitsee nosturin kyltin");
  map.destroy();
});

// --- Korjauskierros 7, kohta 1: nuoli/kiila seuraavat 3D-kameraa -----------

// Babylon 9.39 ArcRotateCamera -semantiikkaa mallintava feikki:
// `position` on JOHDETTU vektori, jonka Babylon laskee vasta
// `_getViewMatrix`:issa (ruudun yhteydessä); suorat kirjoitukset
// alpha/beta/radius/target -kenttiin EIVÄT päivitä sitä, ja
// `_checkLimits` rajaa betan/radiuksen vasta ruudussa. Tämä on
// se mekanismi, joka rikkoi merkin: heti näkymän vaihdon jälkeen
// `position` on vielä edellisen näkymän arvo. Feikki on
// ristiintarkistettu oikealla ArcRotateCamera-luokalla Nodessa
// (stub-scene): vakaan tilan virhe 0,0°, heti vaihdon jälkeen
// position-pohjainen virhe 59,6°.
class FakeArcCamera {
  constructor({ alpha, beta, radius, target, lowerBeta = 0.02, upperBeta = 1.45, lowerRadius = 60, upperRadius = 300 }) {
    this.alpha = alpha; this.beta = beta; this.radius = radius;
    this.target = { x: target[0], y: target[1], z: target[2] };
    this.lowerBeta = lowerBeta; this.upperBeta = upperBeta;
    this.lowerRadius = lowerRadius; this.upperRadius = upperRadius;
    this.inertialAlphaOffset = 0; this.inertialBetaOffset = 0; this.inertialRadiusOffset = 0;
    this.position = { x: 0, y: 0, z: 0 };
    this._syncPosition();
  }
  _syncPosition() {
    const sb = Math.sin(this.beta);
    this.position.x = this.target.x + this.radius * Math.cos(this.alpha) * sb;
    this.position.y = this.target.y + this.radius * Math.cos(this.beta);
    this.position.z = this.target.z + this.radius * Math.sin(this.alpha) * sb;
  }
  // Yksi Babylon-ruutu: inertia + rajat + positionin päivitys.
  frame() {
    this.alpha += this.inertialAlphaOffset;
    this.beta += this.inertialBetaOffset;
    this.radius += this.inertialRadiusOffset;
    this.inertialAlphaOffset *= 0.9; this.inertialBetaOffset *= 0.9; this.inertialRadiusOffset *= 0.9;
    this.beta = Math.max(this.lowerBeta, Math.min(this.upperBeta, this.beta));
    this.radius = Math.max(this.lowerRadius, Math.min(this.upperRadius, this.radius));
    this._syncPosition();
  }
  stopInterpolation() {}
  // Babylon setTarget(..., cloneAlphaBetaRadius=true): EI rakenna
  // kulmia uudelleen — alpha/beta/radius säilyvät.
  setTarget(t) { this.target.x = t.x; this.target.y = t.y; this.target.z = t.z; }
}

// Demon getCamera sellaisena kuin se on main-karttapohja-demo.mjs:ssä.
function demoGetCamera(cam) {
  return {
    position: [cam.position.x, cam.position.y, cam.position.z],
    target: [cam.target.x, cam.target.y, cam.target.z],
    alpha: cam.alpha, beta: cam.beta, radius: cam.radius,
  };
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

test("nuoli/kiila (korjauskierros 7, kohta 1): seuraavat kameraa näkymän vaihdon + zoomin jälkeen", () => {
  const TOL_DEG = 0.5, TOL = TOL_DEG * Math.PI / 180;
  const cam = new FakeArcCamera({
    alpha: -Math.PI / 2.8, beta: Math.PI / 3.15, radius: 165, target: [0, 6, 10],
  });
  cam.frame();
  const expectFromAlpha = (alpha) => {
    const h = karttapohjaHeading(karttapohjaCameraYawFromAlpha(alpha));
    return Math.atan2(h.y, h.x);
  };
  const checkMarker = (label, view = {}) => {
    const ctx = recordingCtx();
    assert.equal(drawKarttapohjaCameraMarker(ctx, {
      width: W, height: H, camera: demoGetCamera(cam), view,
    }), true, `${label}: merkki piirtyy`);
    const apex = ctx.calls.moves[0];
    const tip = ctx.calls.moves[2];
    const drawnAngle = Math.atan2(tip[1] - apex[1], tip[0] - apex[0]);
    const expected = expectFromAlpha(cam.alpha);
    assert.ok(Math.abs(angleDiff(drawnAngle, expected)) < TOL,
      `${label}: nuoli ${drawnAngle.toFixed(3)} vs totuus ${expected.toFixed(3)} (alpha ${cam.alpha.toFixed(3)})`);
    const wedgeMid = (ctx.calls.arcs[0][3] + ctx.calls.arcs[0][4]) / 2;
    assert.ok(Math.abs(angleDiff(wedgeMid, expected)) < TOL,
      `${label}: kiila ${wedgeMid.toFixed(3)} vs totuus ${expected.toFixed(3)}`);
    // Piste on arc-parametreista johdetussa paikassa (ei vanhassa).
    const arcPos = karttapohjaCameraPositionFromArc(demoGetCamera(cam));
    const want = karttapohjaWorldToMap(arcPos[0], arcPos[2], W, H, karttapohjaViewBounds(view));
    assert.ok(Math.abs(apex[0] - want.x) < 1 && Math.abs(apex[1] - want.y) < 1,
      `${label}: piste arc-paikassa`);
  };
  // 1) Vakaa tila: oletuskehystys.
  checkMarker("oletus");
  // 2) Näkymän vaihto Kirkolta — HETI, ilman ruutua (position
  //    on vielä vanha; vanha position-pohjainen lasku olisi
  //    näyttänyt 59,6° väärin). Tämä on regression ydin.
  resetKarttapohjaCamera(cam, [45, 28, 35], [-16, 18, -72]);
  checkMarker("Kirkolta heti vaihdon jälkeen");
  // 3) Ruutujen jälkeen sama suunta pysyy.
  for (let i = 0; i < 5; i++) cam.frame();
  checkMarker("Kirkolta ruutujen jälkeen");
  // 4) Rullan zoom ulos rajaan (300) ja sisään rajaan (60).
  cam.inertialRadiusOffset = 200; for (let i = 0; i < 10; i++) cam.frame();
  assert.ok(Math.abs(cam.radius - 300) < 1e-9, "zoom ulos rajaan 300");
  checkMarker("Kirkolta zoom ulos");
  cam.inertialRadiusOffset = -300; for (let i = 0; i < 10; i++) cam.frame();
  assert.ok(Math.abs(cam.radius - 60) < 1e-9, "zoom sisään rajaan 60");
  checkMarker("Kirkolta zoom sisään");
  // 5) Näkymän vaihto Torin keskeltä + kartan zoom (1,5 ja 4):
  //    zoomaus ei saa vääristää suuntaa.
  resetKarttapohjaCamera(cam, [0, 8, 30], [0, 4, -20]);
  checkMarker("Torin keskeltä heti", { zoom: 1.5 });
  for (let i = 0; i < 5; i++) cam.frame();
  checkMarker("Torin keskeltä zoom 1,5", { zoom: 1.5 });
  checkMarker("Torin keskeltä zoom 4", { zoom: 4 });
  // 6) Vedolla kiertäminen (alpha muuttuu inertian kautta).
  cam.inertialAlphaOffset = 0.5; for (let i = 0; i < 10; i++) cam.frame();
  checkMarker("vedolla kierretty");
  // 7) Vanha polku on todella rikki tässä tilanteessa:
  //    position/target-yaw heti vaihdon jälkeen (ilman ruutua)
  //    eroaa alpha-totuudesta — siksi arc-pohja tarvitaan.
  const cam2 = new FakeArcCamera({
    alpha: -Math.PI / 2.8, beta: Math.PI / 3.15, radius: 165, target: [0, 6, 10],
  });
  cam2.frame();
  resetKarttapohjaCamera(cam2, [45, 28, 35], [-16, 18, -72]);
  const stale = karttapohjaMarkerHeading({
    position: [cam2.position.x, cam2.position.y, cam2.position.z],
    target: [cam2.target.x, cam2.target.y, cam2.target.z],
  });
  const truth = karttapohjaCameraYawFromAlpha(cam2.alpha);
  assert.ok(Math.abs(angleDiff(stale.yaw, truth)) > 0.5,
    "vanhan position-polun virhe on todellinen (regression syy)");
});

test("nuoli/kiila (korjauskierros 8): arc-parametrit täsmäävät oikean Babylonin ArcRotateCameraan oikeakätisessä scenessä", async () => {
  // Kierroksen 7 arc-kompensaatio viritettiin peilattua renderiä
  // vasten — tarkistus oikealla Babylonilla (NullEngine):
  // useRightHandedSystem ei saa muuttaa kameran paikkaa eikä
  // katselusuuntaa maailmassa, joten kompensaatio pätee yhä
  // eikä sitä korjata. Negatiivinen vertailu LH-scenessä:
  // kaava on sama molemmissa, koska paikka/kohde ovat
  // maailmakoordinaatteja, eivät ruutukoordinaatteja.
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const { Scene } = await import("@babylonjs/core/scene.js");
  const { ArcRotateCamera } = await import("@babylonjs/core/Cameras/arcRotateCamera.js");
  const { Vector3 } = await import("@babylonjs/core/Maths/math.vector.js");
  for (const rightHanded of [true, false]) {
    const engine = new NullEngine({ renderWidth: 800, renderHeight: 600 });
    const scene = new Scene(engine);
    if (rightHanded) scene.useRightHandedSystem = true;
    for (const alpha of [0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 2, 2.5]) {
      const camera = new ArcRotateCamera("cam", alpha, 1.1, 80, new Vector3(5, 2, -3), scene);
      scene.activeCamera = camera;
      scene.render();
      const arc = { alpha, beta: 1.1, radius: 80, target: [5, 2, -3] };
      const pos = karttapohjaCameraPositionFromArc(arc);
      const actual = [camera.position.x, camera.position.y, camera.position.z];
      const err = Math.hypot(pos[0] - actual[0], pos[1] - actual[1], pos[2] - actual[2]);
      assert.ok(err < 1e-9, `RH=${rightHanded} alpha=${alpha.toFixed(2)}: kameran paikka arc-kaavasta (virhe ${err})`);
      const yawArc = karttapohjaCameraYawFromAlpha(alpha);
      const yawPos = karttapohjaCameraYaw(actual, [5, 2, -3]);
      assert.ok(Math.abs(angleDiff(yawArc, yawPos)) < 1e-9,
        `RH=${rightHanded} alpha=${alpha.toFixed(2)}: yaw alphasta ${yawArc.toFixed(4)} = yaw paikasta ${yawPos.toFixed(4)}`);
      // Merkki vanhalla positionilla: arc-parametrit voittavat.
      const marker = karttapohjaMarkerHeading({ ...arc, position: [999, 999, 999] });
      assert.ok(Math.abs(angleDiff(marker.yaw, yawArc)) < 1e-9,
        `RH=${rightHanded} alpha=${alpha.toFixed(2)}: merkki arc-suunnassa`);
      assert.ok(Math.hypot(marker.position[0] - actual[0], marker.position[1] - actual[1], marker.position[2] - actual[2]) < 1e-9,
        `RH=${rightHanded} alpha=${alpha.toFixed(2)}: merkki arc-paikassa`);
      camera.dispose();
    }
    engine.dispose();
  }
});
