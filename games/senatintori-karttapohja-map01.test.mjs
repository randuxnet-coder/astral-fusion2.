/**
 * Senaatintori-karttapohjan apuikkuna — node-testit.
 * Puhtaat apurit suoraan; paneeli kevyillä DOM/localStorage-stubeilla
 * (ei selainta, ei oikeaa canvasia), kuten dragon-map01.test.mjs.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  KARTTAPOHJA_DOUBLE_TAP_MS,
  KARTTAPOHJA_DRAG_MOVE_PX,
  KARTTAPOHJA_LONG_PRESS_MS,
  KARTTAPOHJA_MAP_BOUNDS,
  KARTTAPOHJA_MAP_CAMERA_MARKER,
  KARTTAPOHJA_MAP_CANVAS_MIN_HEIGHT,
  KARTTAPOHJA_MAP_EXPANDED_MIN_WIDTH,
  KARTTAPOHJA_MINI_MAP_DEFAULT_WIDTH,
  KARTTAPOHJA_OBSERVATORY_URL,
  KARTTAPOHJA_PANEL_DEFAULT_TOP,
  KARTTAPOHJA_WALK_ARRIVE_M,
  createSenatintoriKarttapohjaMap,
  drawKarttapohjaBearing,
  drawKarttapohjaCameraMarker,
  drawKarttapohjaGameMarkers,
  drawKarttapohjaMap,
  karttapohjaBearing,
  karttapohjaCameraOcclusion,
  karttapohjaCameraOcclusionBoxes,
  karttapohjaCameraOcclusionCap,
  karttapohjaCameraRadiusStep,
  karttapohjaCameraPositionFromArc,
  karttapohjaCameraSafety,
  karttapohjaCameraYaw,
  karttapohjaCameraYawFromAlpha,
  karttapohjaClampIntoVisibleRect,
  karttapohjaClampPanel,
  karttapohjaCompassLabel,
  karttapohjaControlsHoverEnabled,
  karttapohjaControlsTopLayout,
  karttapohjaDefaultMini3dLayout,
  karttapohjaFullscreenBounds,
  karttapohjaHeading,
  karttapohjaHoldProgress,
  karttapohjaHudFloorLayout,
  karttapohjaInvulnerabilityScale,
  karttapohjaJoystickResponse,
  karttapohjaPovCameraClamp,
  karttapohjaMapClampPosition,
  karttapohjaMapDefaultLayout,
  karttapohjaMapToWorld,
  karttapohjaMarkerHeading,
  karttapohjaPanelCanvasHeight,
  karttapohjaPanelDefaultTopFromTitle,
  KARTTAPOHJA_PANEL_TITLE_BOTTOM_GAP,
  karttapohjaPanelExceedsVisible,
  karttapohjaPanelFitTop,
  karttapohjaPanelTopFloor,
  karttapohjaQuantizeHour,
  karttapohjaRecoverPanelPosition,
  karttapohjaSnapWalkTarget,
  karttapohjaViewBounds,
  karttapohjaVisibleRect,
  karttapohjaWalkDirection,
  karttapohjaWorldToMap,
  karttapohjaYawToCompassDeg,
  readKarttapohjaPrefs,
  renderKarttapohjaLayers,
  writeKarttapohjaPrefs,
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

test("oletuslayout: lukittu koko 200 px myös pystynäkymässä, top 84 (yhden rivin tunniste)", () => {
  // Korjauskierros 4, kohta 6: oletuskoko on lukittu (200 px),
  // ei näkymäkohtainen 120/132/150 eikä tallennetusta leveydestä
  // riippuva; top 84 = yhden rivin ylätunnisteen alla (Mika
  // 2026-12-24 08:46: oletuksena aivan ylhäällä). Aiempi 140
  // oletti ~120 px tunnistetta ja vei ikkunan liian alas, joten
  // kartta leikkautui ruudun ulkopuolelle. Minikartta-pienennys
  // 2026-12-23: kapealla 132 px oli liian pieni luettavaksi,
  // joten oletus on 200 px myös pystynäkymässä — ilman kromia
  // paneeli on silti pieni.
  assert.deepEqual(karttapohjaMapDefaultLayout({ width: 390, height: 844 }).width, 200);
  assert.deepEqual(karttapohjaMapDefaultLayout({ width: 1024, height: 768 }).width, 200);
  // Korjauskierros 4b (Mika 2026-12-24 09:17 — "kirjaimellisesti"):
  // oletus aivan ruudun yläreunassa, top = 4 — ei tunnisteen alla (84).
  assert.deepEqual(karttapohjaMapDefaultLayout({ width: 1024, height: 768 }).top, 4);
  assert.equal(KARTTAPOHJA_PANEL_DEFAULT_TOP, 4, "oletus-topin vakio 4 px");
  assert.equal(karttapohjaMapDefaultLayout({ width: 900, height: 400 }).minimized, true);
});

test("käyttäjän leveys: ei rajaa — tallennettu leveys palaa sellaisenaan (korjauskierros 4b)", () => {
  // Leveyden rajaus (min 100 px / max 40 % / [132, 280]) poistettiin:
  // käyttäjä saa tehdä ikkunasta minkä kokoisen vain, ja koko
  // säilyy myös latausten yli. Oletus on yhä 200 px.
  assert.equal(KARTTAPOHJA_MINI_MAP_DEFAULT_WIDTH, 200);
});

test("latausajan palautus: kokonaan ulkopuolella -> oletus, osittain näkyvissä -> jää (korjauskierros 4b)", () => {
  const rect = { left: 0, top: 0, width: 886, height: 1920, scale: 1 };
  const def = { left: 8, top: 4 };
  // Kokonaan ulkopuolella joka suuntaan -> oletus.
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: -300, top: 100, width: 200, height: 220 }, rect, def), def, "kokonaan vasemmalla");
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 900, top: 100, width: 200, height: 220 }, rect, def), def, "kokonaan oikealla");
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: -300, width: 200, height: 220 }, rect, def), def, "kokonaan ylhäällä");
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: 2000, width: 200, height: 220 }, rect, def), def, "kokonaan alhaalla");
  // Osittain näkyvissä joka suuntaan -> jää siihen minne käyttäjä sen jätti.
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: -100, top: 100, width: 200, height: 220 }, rect, def), { left: -100, top: 100 }, "osittain vasemmalla");
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 800, top: 100, width: 200, height: 220 }, rect, def), { left: 800, top: 100 }, "osittain oikealla");
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: -100, width: 200, height: 220 }, rect, def), { left: 8, top: -100 }, "osittain ylhäällä");
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: 1800, width: 200, height: 220 }, rect, def), { left: 8, top: 1800 }, "osittain alhaalla");
  // Kokonaan sisällä -> jää. Epäkelpo -> oletus.
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: 4, width: 200, height: 220 }, rect, def), { left: 8, top: 4 }, "sisällä");
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: NaN, top: 4, width: 200, height: 220 }, rect, def), def, "epäkelpo left");
});

test("latausajan ylikokopalautus: näkyvää aluetta suurempi -> oletus (korjauskierros 5)", () => {
  // Selaintarkistus 2026-12-24 09:50–10:21: Koko + kasvatti
  // paneelin lähes koko ruudun levyiseksi ja ruudun yli
  // korkeaksi; sen jälkeen Koko −, Sulje ja Laajenna olivat
  // ruudun ulkopuolella. Korjaus on palautumistie, ei raja:
  // ylikokoinen tallennettu paneeli palautuu oletukseen
  // latauksessa — istunnon aikaista kasvattamista ei rajata.
  const rect = { left: 0, top: 0, width: 886, height: 1920, scale: 1 };
  const def = { left: 8, top: 4 };
  // Leveys yli näkyvän alueen -> oletus (myös osittain näkyvissä oleva sijainti).
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: 100, width: 900, height: 220 }, rect, def), def, "leveys > vw");
  // Korkeus yli näkyvän alueen -> oletus.
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: 100, width: 200, height: 2000 }, rect, def), def, "korkeus > vh");
  // Molemmat yli -> oletus.
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: 100, width: 900, height: 2000 }, rect, def), def, "molemmat yli");
  // Täsmälleen näkyvän kokoinen EI ole ylikoko (raja on >).
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 0, top: 0, width: 886, height: 1920 }, rect, def), { left: 0, top: 0 }, "tasan näkyvän kokoinen jää");
  // Vanhat tapaukset yhä läpi: osittain näkyvissä oleva, sopivan kokoinen jää.
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: -100, top: 100, width: 200, height: 220 }, rect, def), { left: -100, top: 100 }, "osittain näkyvissä jää");
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 900, top: 100, width: 200, height: 220 }, rect, def), def, "kokonaan ulkopuolella yhä oletus");
  // opts.oversize = false: istunnon aikainen rajaus ei palauta
  // ylikokoa (korjauskierros 4b: kirjaimellinen vapaus istunnossa).
  assert.deepEqual(karttapohjaRecoverPanelPosition({ left: 8, top: 100, width: 900, height: 220 }, rect, def, { oversize: false }), { left: 8, top: 100 }, "oversize:false jättää istunnossa");
  // Exceeds-apuri suoraan.
  assert.equal(karttapohjaPanelExceedsVisible({ width: 900, height: 220 }, rect), true, "leveys yli");
  assert.equal(karttapohjaPanelExceedsVisible({ width: 200, height: 2000 }, rect), true, "korkeus yli");
  assert.equal(karttapohjaPanelExceedsVisible({ width: 886, height: 1920 }, rect), false, "tasan näkyvä ei ylitä");
  assert.equal(karttapohjaPanelExceedsVisible({ width: 200, height: 220 }, rect), false, "sopiva ei ylitä");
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

test("drawKarttapohjaMap: pelin kristallit + ihmiset piirtyvät kartalle", () => {
  const ctx = recordingCtx();
  const layers = { base: {}, tracks: {}, park: {} };
  const game = {
    crystals: [{ x: 3, z: 11, color: "#35c8ff" }, { x: -16, z: -30, color: "#b45cff" }],
    people: [{ x: 0, z: 0 }, { x: 20, z: 46 }],
  };
  drawKarttapohjaMap(ctx, {
    width: W, height: H, layers,
    showTracks: false, showPark: false, showGrid: false, view: {}, game,
  });
  // 2 kristallia: timantti = 3 polkua + 3 siirtoa + 9 viivaa +
  // 2 täyttöä + 1 ääriviiva per kristalli; 2 ihmistä = 2 polkua
  // + 2 kaarta (täyttö + ääriviiva kumpikin).
  assert.equal(ctx.calls.paths, 10, "kristallien timantit + ihmisten pisteet");
  assert.equal(ctx.calls.moves.length, 6);
  assert.equal(ctx.calls.lines.length, 18, "timanttien sivut");
  assert.equal(ctx.calls.arcs.length, 4, "ihmisten pisteet (2 × täyttö + ääriviiva)");
  assert.ok(ctx.calls.fills >= 4, "timanttien + ihmisten täytöt");
  // Ilman peliä ei merkkejä (vanha käytös säilyy).
  const ctx2 = recordingCtx();
  drawKarttapohjaMap(ctx2, {
    width: W, height: H, layers,
    showTracks: false, showPark: false, showGrid: false, view: {},
  });
  assert.equal(ctx2.calls.paths, 0);
  assert.equal(ctx2.calls.arcs.length, 0);
});

test("drawKarttapohjaMap: jahtaava ihminen saa varoitusrenkaan, jäässä oleva erottuu", () => {
  // Kehityskierros 1: jahtaava (chasing) piirretään punaisella
  // varoitusrenkaalla (säde 8 px), jäässä oleva (frozen)
  // vaaleansinisenä — pelaaja näkee tilanteen kartalta.
  // Korjauskierros 3 (kohta i): jäässä oleva saa valkoisen
  // ulkorenkaan r=9 (erottuu jahtirenkaasta r=8 ja normaalista
  // r=5) — 2D:ssä mustat pisteet eivät kertoneet jäädytyksestä.
  const ctx = recordingCtx();
  const layers = { base: {}, tracks: {}, park: {} };
  const game = {
    crystals: [],
    people: [
      { x: 0, z: 0, chasing: true, frozen: false },
      { x: 20, z: 46, chasing: false, frozen: true },
    ],
  };
  drawKarttapohjaMap(ctx, {
    width: W, height: H, layers,
    showTracks: false, showPark: false, showGrid: false, view: {}, game,
  });
  // 2 ihmistä = 4 polkua + 4 kaarta (täyttö + ääriviiva kumpikin).
  assert.equal(ctx.calls.paths, 4);
  assert.equal(ctx.calls.arcs.length, 4);
  const radii = ctx.calls.arcs.map((a) => a[2]).sort((a, b) => a - b);
  assert.deepEqual(radii, [5, 5, 8, 9], "jahtaavan varoitusrengas 8 px, jäädytetyn valkoinen 9 px, täytöt 5 px");
  // Ilman lippuja vanha käytös: kaikki 5 px.
  const ctx2 = recordingCtx();
  drawKarttapohjaMap(ctx2, {
    width: W, height: H, layers,
    showTracks: false, showPark: false, showGrid: false, view: {},
    game: { crystals: [], people: [{ x: 0, z: 0 }, { x: 20, z: 46 }] },
  });
  assert.deepEqual(ctx2.calls.arcs.map((a) => a[2]).sort((a, b) => a - b), [5, 5, 5, 5]);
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

test("karttapohjaCameraSafety: kohde kartan ulkopuolella → taikurin luo, beta ei horisontin alle, säde rajoihin (korjauskierros 2)", () => {
  // Harmaa tyhjiö raahauksen jälkeen: kohde oli siirtynyt
  // kartan ulkopuolelle (Babylonin oletus-pan, ei rajoja).
  const far = karttapohjaCameraSafety({
    beta: 1.2, radius: 9, target: [500, 1.1, 500], wizard: { x: 20, z: 46 },
  });
  assert.deepEqual(far.target, [20, 1.1, 46], "kartan ulkopuolinen kohde takaisin taikurin luo");
  // Kartan sisällä oleva kohde säilyy (vapaa katselu).
  const near = karttapohjaCameraSafety({
    beta: 1.2, radius: 9, target: [-16, 18, -72], wizard: { x: 20, z: 46 },
  });
  assert.deepEqual(near.target, [-16, 18, -72], "kirkon kohde säilyy");
  // Beta horisontin alle → rajataan (ei POV:ssa).
  const beta = karttapohjaCameraSafety({ beta: 2.5, radius: 9, target: [0, 1, 0], wizard: { x: 0, z: 0 } });
  assert.ok(beta.beta <= Math.PI / 2 - 0.02, "beta rajataan horisontin yläpuolelle");
  // POV:ssa katse ylös (beta > π/2) on sallittu.
  const pov = karttapohjaCameraSafety({ beta: 2.5, radius: 3, target: [0, 1, 0], wizard: { x: 0, z: 0 }, pov: true });
  assert.equal(pov.beta, 2.5, "POV:n beta koskematon");
  // Säde rajoihin.
  const radius = karttapohjaCameraSafety({ beta: 1, radius: 500, target: [0, 1, 0], wizard: { x: 0, z: 0 } });
  assert.equal(radius.radius, 300);
  const radiusLow = karttapohjaCameraSafety({ beta: 1, radius: 0.2, target: [0, 1, 0], wizard: { x: 0, z: 0 } });
  assert.equal(radiusLow.radius, 1);
});

test("karttapohjaCameraOcclusionBoxes: rakennus säteen tiellä lyhentää, vapaa näköyhteys ei (korjauskierros 6, kohta 7)", () => {
  // Selaintarkistus 2026-12-24 11:11–11:42: taikuri katosi
  // rakennusten/ratikan taakse ilman kamerareaktiota — okkluusio
  // kattoi vain 45 pylvästä (demo cameraPoles), ei rakennuksia
  // lainkaan. Laatikko-osuma käyttää samaa slab-testiä kuin
  // pylväät (t = osuus matkasta kohteesta kameraan).
  // Rakennus puolivälissä: kamera (0,4,0) -> taikuri (0,1.7,18),
  // laatikko z [8,10] x [-5,5] y [0,13]: t ≈ 8/18 ≈ 0.44.
  const hit = karttapohjaCameraOcclusionBoxes({
    camera: [0, 4, 0], wizard: { x: 0, y: 1.7, z: 18 },
    boxes: [{ min: [-5, 0, 8], max: [5, 13, 10] }],
  });
  assert.ok(hit, "rakennus säteen tiellä osuu");
  assert.ok(Math.abs(hit.t - 8 / 18) < 0.02, `t ≈ 0.44, saatiin ${hit.t}`);
  assert.equal(hit.box.min[2], 8, "osunut laatikko palautetaan");
  // Vapaa näköyhteys: laatikko sivussa (x [20,30]) -> ei osumaa.
  const free = karttapohjaCameraOcclusionBoxes({
    camera: [0, 4, 0], wizard: { x: 0, y: 1.7, z: 18 },
    boxes: [{ min: [20, 0, 8], max: [30, 13, 10] }],
  });
  assert.equal(free, null, "sivussa oleva laatikko ei osu");
  // Ei laatikoita -> null.
  assert.equal(karttapohjaCameraOcclusionBoxes({
    camera: [0, 4, 0], wizard: { x: 0, y: 1.7, z: 18 }, boxes: [],
  }), null, "tyhjä laatikkolista -> null");
  // Kamera laatikon sisällä: palautetaan ulostulo-t (0 < t < 1).
  const insideCam = karttapohjaCameraOcclusionBoxes({
    camera: [0, 4, 9], wizard: { x: 0, y: 1.7, z: 18 },
    boxes: [{ min: [-5, 0, 8], max: [5, 13, 10] }],
  });
  assert.ok(insideCam && insideCam.t > 0 && insideCam.t < 1, `kamera laatikossa -> ulostulo-t, saatiin ${insideCam?.t}`);
  // Taikuri laatikon sisällä: säde tulee laatikkoon ennen taikuria.
  const insideWiz = karttapohjaCameraOcclusionBoxes({
    camera: [0, 4, 0], wizard: { x: 0, y: 1.7, z: 9 },
    boxes: [{ min: [-5, 0, 8], max: [5, 13, 10] }],
  });
  assert.ok(insideWiz && insideWiz.t > 0 && insideWiz.t < 1, `taikuri laatikossa -> sisäänmeno-t, saatiin ${insideWiz?.t}`);
  // Säde laatikon OHI yläpuolelta (kamera korkea, taikuri matala,
  // laatikko matala): ei osumaa.
  const over = karttapohjaCameraOcclusionBoxes({
    camera: [0, 20, 0], wizard: { x: 0, y: 1.7, z: 18 },
    boxes: [{ min: [-5, 0, 8], max: [5, 3, 10] }],
  });
  assert.equal(over, null, "matala laatikko säteen alla -> ei osumaa");
});

test("karttapohjaCameraOcclusionCap: säteen katto pylväästä + laatikosta, rajoittavin voittaa (korjauskierros 6, kohta 7)", () => {
  // Demon ruutukoodi korvataan katto-pohjaisella palautuksella:
  // cap = minimi kaikista pylväs- + laatikko-osumista,
  // cap = max(2, (1 - t) * etäisyys - 0.5); rajoittavin = suurin t.
  // Palautus on { cap, t, kind, pole|box } tai null.
  const camera = [0, 4, 0];
  const wizard = { x: 0, y: 1.7, z: 18 };
  const dist = Math.hypot(0 - 0, 4 - 1.7, 0 - 18); // ≈ 18.15 (wizard on objekti {x,y,z}, kamera taulukko [x,y,z])
  // Vapaa näköyhteys -> null (ei kattoa).
  assert.equal(karttapohjaCameraOcclusionCap({ camera, wizard, poles: [], boxes: [] }), null, "vapaa -> null");
  // Pylväs t=0.5 (pylväs kohteessa (0,0,9), r 0.15): cap ≈ (1-0.5)*18.15-0.5 ≈ 8.6.
  const poleCap = karttapohjaCameraOcclusionCap({
    camera, wizard, poles: [{ x: 0, z: 9, r: 0.15 }], boxes: [],
  });
  assert.ok(poleCap && poleCap.kind === "pole", "pylväs osuu");
  assert.ok(Math.abs(poleCap.cap - ((1 - 0.5) * dist - 0.5)) < 0.6, `pylväs cap ≈ 8.6, saatiin ${poleCap.cap}`);
  assert.ok(Math.abs(poleCap.t - 0.5) < 0.02, `pylväs t ≈ 0.5, saatiin ${poleCap.t}`);
  // Rakennus t≈0.44: cap ≈ (1-0.44)*18.15-0.5 ≈ 9.6.
  const boxCap = karttapohjaCameraOcclusionCap({
    camera, wizard, poles: [], boxes: [{ min: [-5, 0, 8], max: [5, 13, 10] }],
  });
  assert.ok(boxCap && boxCap.kind === "box", "laatikko osuu");
  assert.ok(Math.abs(boxCap.cap - ((1 - 8 / 18) * dist - 0.5)) < 0.6, `laatikko cap ≈ 9.6, saatiin ${boxCap.cap}`);
  // Pylväs + laatikko: rajoittavin (suurin t) voittaa — pylväs
  // t=0.5 on rajoittavampi kuin laatikko t=0.44, joten cap on
  // pylvään cap, ei laatikon.
  const bothCap = karttapohjaCameraOcclusionCap({
    camera, wizard,
    poles: [{ x: 0, z: 9, r: 0.15 }],
    boxes: [{ min: [-5, 0, 8], max: [5, 13, 10] }],
  });
  assert.ok(bothCap && bothCap.kind === "pole", `rajoittavin on pylväs, saatiin ${bothCap?.kind}`);
  assert.ok(Math.abs(bothCap.cap - poleCap.cap) < 0.01, `rajoittavin voittaa, saatiin ${bothCap.cap} (pylväs ${poleCap.cap})`);
  // Hyvin lähellä oleva este (t≈0.92): cap ei mene alle 2 m.
  const closeCap = karttapohjaCameraOcclusionCap({
    camera, wizard, poles: [{ x: 0, z: 16.5, r: 0.15 }], boxes: [],
  });
  assert.equal(closeCap.cap, 2, "katto lattia 2 m");
});

// --- stub-DOM -----------------------------------------------------------------
// Oikea DOM jäsentää style.cssText-asetuksen yksittäisiksi
// ominaisuuksiksi (style.width, style.left, ...); stubin on
// tehtävä sama, muuten paneelin alkuleveys on NaN eikä
// getState().width toimi ennen ensimmäistä suoraa asetusta.
// Kebab-case tallentuu sekä sellaisenaan (style["flex-wrap"])
// että camelCasena (style.minHeight), kuten oikeassa DOMissa.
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
        if (!key) continue;
        this[key] = value;
        const camel = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        if (camel !== key) this[camel] = value;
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
  // ⤢ on nyt laajennusnapin merkki (minikartta-pienennys
  // 2026-12-23), ei koonmuutoskahva: kahva oli VETOelementti,
  // tämä on klikattava nappi (tool toggle-expand).
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const expand = documentRef.elements.find((el) => el.dataset?.tool === "toggle-expand");
  assert.ok(expand, "⤢-laajennusnappi on");
  assert.equal(expand.tagName, "BUTTON", "laajennus on nappi, ei vetokahva");
  assert.equal(expand.textContent, "⤢", "laajennusnapin merkki on ⤢");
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
  // Alaraja poistettu (korjauskierros 4b): toistuva pienennys
  // menee alle 100 px:n — 250 px:stä 10 klikkausta -> 27 px.
  for (let i = 0; i < 10; i++) tools["size-minus"].click();
  assert.equal(map.getState().width, 27, "ei alarajaa — 27 px pysyy");
  // Yläraja poistettu (korjauskierros 4b): 13 suurennusta
  // 27 px:stä -> 508 px, yli 40 % isännästä (1024 px -> 410 px).
  for (let i = 0; i < 13; i++) tools["size-plus"].click();
  assert.equal(map.getState().width, 508, "ei ylärajaa — 508 px pysyy");
  map.destroy();
});

test("paneeli: ohjaimet piilossa oletuksena (minikartta), ⤢ laajentaa, ⋯ kiinnittää, zoom toimii", () => {
  // Minikartta-pienennys 2026-12-23: oletus on VAIN kartta —
  // otsikko, kompassi-/suuntimarivit ja ohjainalue piilossa;
  // kartan kulmissa minikompassi + ⤢-laajennusnappi. Ohjaimet
  // (kerrokset/näkymät/aika + zoom/koko) ovat rullattavassa
  // ohjainalueessa laajennetussa paneelissa. Zoom-napit
  // ovat olemassa ja toimivat, vaikka ovat laajennetussa alueessa.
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
  assert.ok(tools["toggle-expand"], "⤢-nappi on kartan kulmassa");
  assert.ok(tools["compass-mini"], "minikompassi on kartan kulmassa");
  assert.ok(tools["zoom-in"] && tools["zoom-out"], "zoom-napit ovat");
  // Otsikko + kompassi-/suuntimarivit piilossa minissä.
  const header = panel.children[0];
  const body = panel.children.find((c) => c.children.some((k) => k.dataset?.tool === "canvas-wrap"));
  const compassRow = body.children.find((c) => c.dataset?.tool === "compass-row");
  const bearingRow = body.children.find((c) => c.dataset?.tool === "bearing-row");
  assert.equal(header.style.display, "none", "otsikko piilossa minissä");
  assert.equal(compassRow.style.display, "none", "kompassirivi piilossa minissä");
  assert.equal(bearingRow.style.display, "none", "suuntimarivi piilossa minissä");
  assert.notEqual(tools["compass-mini"].style.display, "none", "minikompassi näkyy minissä");
  assert.notEqual(tools["toggle-expand"].style.display, "none", "⤢ näkyy minissä");
  // Ohjainalue (controls-scroll) on bodyn viimeinen lapsi;
  // piilossa oletuksena.
  const scroll = body.children.find((c) => c.dataset?.tool === "controls-scroll");
  assert.ok(scroll, "rullattava ohjainalue on");
  assert.equal(scroll.style.display, "none", "ohjaimet piilossa oletuksena");
  assert.equal(scroll.style.overflowY, "auto", "ohjainalue rullaa sisäisesti");
  // Kartta on kääreessä bodyn lapsena, ohjainalueen yläpuolella (ei rullaa pois).
  const wrap = body.children.find((c) => c.dataset?.tool === "canvas-wrap");
  assert.ok(wrap, "kartan kääre on bodyn lapsi");
  const canvas = wrap.children.find((c) => c.tagName === "CANVAS");
  assert.ok(canvas, "kartta on kääreen sisällä");
  assert.ok(body.children.indexOf(wrap) < body.children.indexOf(scroll), "kartta ohjainalueen yläpuolella");
  // Hover ei näytä ohjaimia minissä (leveäkään 1024) — mini on vain kartta.
  panel.fire("mouseenter", {});
  assert.equal(scroll.style.display, "none", "hover ei näytä ohjaimia minissä");
  panel.fire("mouseleave", {});
  // ⋯ minissä kiinnittää tilan, mutta ohjaimet näkyvät vasta laajennetussa.
  tools["toggle-controls"].click();
  assert.equal(map.getState().controlsPinned, true);
  assert.equal(scroll.style.display, "none", "kiinnitys ei näytä ohjaimia minissä");
  // ⤢ laajentaa: otsikko + rivit esiin, kiinnitetyt ohjaimet näkyvät.
  tools["toggle-expand"].click();
  assert.equal(map.getState().expanded, true, "laajennettu");
  assert.equal(header.style.display, "flex", "otsikko näkyy laajennetussa");
  assert.equal(compassRow.style.display, "flex", "kompassirivi näkyy laajennetussa");
  assert.notEqual(scroll.style.display, "none", "kiinnitetyt ohjaimet näkyvät laajennetussa");
  assert.equal(tools["toggle-expand"].textContent, "⤡", "nappi muuttuu pienennysnapiksi");
  // ⤡ pienentää takaisin miniksi.
  tools["toggle-expand"].click();
  assert.equal(map.getState().expanded, false, "pienennetty");
  assert.equal(header.style.display, "none", "otsikko piilossa taas");
  assert.equal(scroll.style.display, "none", "ohjaimet piilossa taas");
  // ⋯ poisto + hover laajennetussa: hover näyttää, poistuminen piilottaa.
  tools["toggle-controls"].click();
  assert.equal(map.getState().controlsPinned, false);
  tools["toggle-expand"].click();
  panel.fire("mouseenter", {});
  assert.notEqual(scroll.style.display, "none", "hover näyttää ohjaimet laajennetussa leveällä");
  panel.fire("mouseleave", {});
  assert.equal(scroll.style.display, "none", "hoverin loppu piilottaa ohjaimet");
  // Zoom toimii yhä piilotetuilla ohjaimilla.
  tools["zoom-in"].click();
  assert.ok(map.getState().view.zoom > 1);
  map.destroy();
});

test("paneeli: minikartta oletuksena myös tallennetulla controlsPinned:true:llä", () => {
  // Tallennettu kiinnitys ei saa palauttaa laajennettua paneelia:
  // oletus on aina pelkkä minikartta (2026-12-23, minikartta).
  const storage = stubStorage();
  writeKarttapohjaPrefs(storage, { controlsPinned: true });
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  assert.equal(map.getState().controlsPinned, false, "tallennettu kiinnitys ei palautu");
  const panel = map.element;
  const body = panel.children.find((c) => c.children.some((k) => k.dataset?.tool === "canvas-wrap"));
  const scroll = body.children.find((c) => c.dataset?.tool === "controls-scroll");
  assert.equal(scroll.style.display, "none", "ohjaimet piilossa latauksessa");
  map.destroy();
});

test("paneeli: hover ei laajenna minikarttaa, laajennetussa hover toimii leveällä", () => {
  // Minikartta-pienennys 2026-12-23: hover ei laajenna enää
  // edes leveällä — mini on vain kartta, ja kosketus laukaisee
  // mouseenterin kapealla. Laajennetussa paneelissa hover
  // näyttää ohjaimet yhä leveällä (ei kapealla).
  assert.equal(karttapohjaControlsHoverEnabled({ width: 390 }), false);
  assert.equal(karttapohjaControlsHoverEnabled({ width: 520 }), false);
  assert.equal(karttapohjaControlsHoverEnabled({ width: 521 }), true);
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  const panel = map.element;
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const body = panel.children.find((c) => c.children.some((k) => k.dataset?.tool === "canvas-wrap"));
  const scroll = body.children.find((c) => c.dataset?.tool === "controls-scroll");
  // Minissä hover ei näytä ohjaimia kapealla eikä leveällä.
  documentRef.defaultView.innerWidth = 390;
  panel.fire("mouseenter", {});
  assert.equal(scroll.style.display, "none", "hover ei laajenna minikarttaa kapealla");
  documentRef.defaultView.innerWidth = 1024;
  panel.fire("mouseenter", {});
  assert.equal(scroll.style.display, "none", "hover ei laajenna minikarttaa leveälläkään");
  panel.fire("mouseleave", {});
  // Laajennetussa hover ei näytä kapealla, näyttää leveällä.
  tools["toggle-expand"].click();
  documentRef.defaultView.innerWidth = 390;
  panel.fire("mouseenter", {});
  assert.equal(scroll.style.display, "none", "hover ei näytä ohjaimia laajennetussa kapealla");
  documentRef.defaultView.innerWidth = 1024;
  panel.fire("mouseenter", {});
  assert.notEqual(scroll.style.display, "none", "hover näyttää ohjaimet laajennetussa leveällä");
  panel.fire("mouseleave", {});
  assert.equal(scroll.style.display, "none", "hoverin loppu piilottaa ohjaimet");
  map.destroy();
});

test("paneeli: laajennettuna leveys ≥190 px, kartta ei kutistu juovaksi, ohjainalue rullaa", () => {
  const documentRef = stubDocument();
  // Stub-mitat tyylistä johdetuiksi (kuten "oletus-top"-testi):
  // muuten paneelin rect on 1024×768 eikä laajennuksen
  // maxHeight-lasku vastaa todellista puhelinta. #controls
  // (top 700) ja #hud (bottom 140) tarvitaan, jotta
  // laajennetun paneelin maxHeight-haara ajetaan.
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  documentRef.querySelector = (sel) => {
    if (sel === "#hud") return { getBoundingClientRect: () => ({ bottom: 140 }) };
    if (sel === "#controls") return { getBoundingClientRect: () => ({ top: 700 }) };
    return null;
  };
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  const panel = map.element;
  const buttons = documentRef.elements.filter((el) => el.dataset?.tool);
  const tools = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  const body = panel.children.find((c) => c.children.some((k) => k.dataset?.tool === "canvas-wrap"));
  const wrap = body.children.find((c) => c.dataset?.tool === "canvas-wrap");
  const canvas = wrap.children.find((c) => c.tagName === "CANVAS");
  const scroll = body.children.find((c) => c.dataset?.tool === "controls-scroll");
  // Laajennettu paneeli (2026-12-23, minikartta-pienennys):
  // ensin ⤢, sitten ⋯ — minissä ⋯ ei levennä paneelia.
  tools["toggle-expand"].click();
  assert.equal(map.getState().expanded, true, "laajennettu ennen ⋯-klikkausta");
  tools["toggle-controls"].click();
  assert.equal(map.getState().controlsPinned, true);
  assert.ok(parseInt(panel.style.width, 10) >= KARTTAPOHJA_MAP_EXPANDED_MIN_WIDTH, `leveys ${panel.style.width}`);
  assert.ok(panel.style.maxHeight && panel.style.maxHeight.endsWith("px"), `maxHeight ${panel.style.maxHeight}`);
  assert.notEqual(scroll.style.display, "none", "ohjainalue näkyy laajennettuna");
  assert.equal(scroll.style.overflowY, "auto", "ohjainalue rullaa sisäisesti");
  assert.equal(canvas.style.flex, "0 0 auto", "kartta ei kutistu");
  assert.equal(KARTTAPOHJA_MAP_CANVAS_MIN_HEIGHT, 160, "canvasin minimikorkeus 160 px (ei 48 px juova)");
  map.destroy();
});

test("paneeli: kiinnitetty otsikko + koon nollaus ⟲ palauttaa koon/sijainnin (korjauskierros 5)", () => {
  // Selaintarkistus 2026-12-24 09:50–10:21: valtavan paneelin
  // Koko −, Sulje ja Laajenna olivat ruudun ulkopuolella.
  // (a) Otsikkorivi on sticky paneelin vieritysalueen sisällä,
  // (b) ⟲ palauttaa koon + sijainnin yhdellä napautuksella.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  const header = panel.children[0];
  // (a) Kiinnitetty otsikko minissäkin (tyyli pysyy, vaikka
  // otsikko on piilossa minitilassa) + paneeli vierittyy.
  assert.equal(header.style.position, "sticky", "otsikko on sticky");
  assert.equal(header.style.top, "0", "otsikko kiinnittyy paneelin yläreunaan");
  assert.equal(header.style.zIndex, "3", "otsikko pysyy sisällön päällä");
  assert.equal(panel.style.overflow, "auto", "paneeli vierittyy");
  // Laajennetussa sama: otsikko näkyy ja on yhä sticky.
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  tools["toggle-expand"].click();
  assert.equal(map.getState().expanded, true, "laajennettu");
  assert.equal(header.style.display, "flex", "otsikko näkyy laajennetussa");
  assert.equal(header.style.position, "sticky", "sticky myös laajennetussa");
  // (b) Nollausnappi on otsikkorivillä, 44 px, ja palauttaa koon + sijainnin.
  const reset = tools["size-reset"];
  assert.ok(reset, "⟲-nappi on");
  assert.equal(reset.textContent, "⟲", "napin merkki on ⟲");
  assert.equal(reset.tagName, "BUTTON", "nollaus on nappi");
  assert.equal(reset.style.minWidth, "44px", "nappi 44 px leveä");
  assert.equal(reset.style.minHeight, "44px", "nappi 44 px korkea");
  // Kasvata + siirrä, sitten nollaa.
  tools["size-plus"].click();
  tools["size-plus"].click();
  assert.equal(map.getState().width, 313, "313 px ennen nollausta");
  panel.style.left = "500px";
  panel.style.top = "600px";
  reset.click();
  assert.equal(map.getState().expanded, false, "⟲ palauttaa miniksi (korjauskierros 6, kohta 6: laajennus nollataan, muuten koko ei muutu näkyvästi)");
  assert.equal(map.getState().width, 200, "koko palautui 200 px");
  assert.equal(panel.style.left, "8px", "sijainti palautui left 8");
  assert.equal(panel.style.top, "4px", "sijainti palautui top 4");
  assert.equal(JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"]).mini2d.width, 200, "oletuskoko tallentui prefseihin");
  assert.deepEqual(JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"]).mini2d.left, 8, "oletussijainti tallentui prefseihin");
  map.destroy();
});

test("paneeli: latauksessa ylikokoinen tallennettu paneeli palautuu oletuskokoon + -sijaintiin (korjauskierros 5)", () => {
  // Tallennettu leveys 1200 px > 1024 px näkymä -> oletus 200 px + {left: 8, top: 4}.
  const storage = stubStorage();
  writeKarttapohjaPrefs(storage, { mini2d: { left: 100, top: 200, width: 1200 } });
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  assert.equal(map.getState().width, 200, "ylikokoinen leveys palautui 200 px");
  assert.equal(panel.style.left, "8px", "sijainti palautui left 8");
  assert.equal(panel.style.top, "4px", "sijainti palautui top 4");
  map.destroy();
  // Sopivan kokoinen tallennettu paneeli jää (leveys 500 < 1024).
  const storage2 = stubStorage();
  writeKarttapohjaPrefs(storage2, { mini2d: { left: 100, top: 200, width: 500 } });
  const documentRef2 = stubDocument();
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef: documentRef2, storage: storage2,
  });
  assert.equal(map2.getState().width, 500, "sopiva tallennettu leveys jää");
  assert.equal(map2.element.style.left, "100px", "sopiva tallennettu sijainti jää");
  assert.equal(map2.element.style.top, "200px", "sopiva tallennettu top jää");
  map2.destroy();
});

test("paneeli: otsikkonapit ⋯/–/× ovat ≥44 px (kosketettava)", () => {
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  const headerButtons = documentRef.elements.filter((el) => el.tagName === "BUTTON" && ["⋯", "–", "×"].includes(el.textContent));
  assert.equal(headerButtons.length, 3, "kolme otsikkonappia");
  for (const b of headerButtons) {
    assert.equal(b.style.minWidth, "44px", `${b.textContent} min-width`);
    assert.equal(b.style.minHeight, "44px", `${b.textContent} min-height`);
  }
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

// --- 2026-12-23, minikartta-pienennys (Mika 18:45) ---
// Apuikkuna vei oletuksena puolet ruudusta (otsikko + ⋯/–/× +
// iso vaihtopainike + kompassi + kartta). Nyt oletus on VAIN
// minikartta (~200×200 px): ei kromia, kompassi pienenä
// kartan kulmassa, laajennus yhdestä ⤢-napista.

test("minikartta: oletus on vain kartta, ≤220 px leveä, ei isoa kromia", () => {
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  assert.equal(map.getState().expanded, false, "oletus on mini");
  assert.equal(map.getState().width, 200, "mini 200 px");
  assert.ok(parseInt(map.element.style.width, 10) <= 220, "paneeli ≤220 px");
  assert.equal(map.element.style.maxWidth, undefined, "minillä ei ole enimmäisleveyttä — käyttäjä saa tehdä ikkunasta minkä kokoisen vain (korjauskierros 4b)");
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  assert.equal(tools["toggle-expand"].style.minWidth, "44px", "⤢ vähintään 44 px");
  assert.equal(tools["toggle-expand"].style.minHeight, "44px", "⤢ vähintään 44 px");
  assert.equal(tools["compass-mini"].style.width, "40px", "minikompassi 40 px");
  map.destroy();
});

test("minikartta: tallennettu koko + sijainti palautuvat sellaisenaan, laajennus ei (korjauskierros 4b)", () => {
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
  const storage = stubStorage();
  writeKarttapohjaPrefs(storage, { mini2d: { left: 60, top: 200, width: 240 } });
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  assert.equal(map.getState().width, 240, "tallennettu 240 px palautuu");
  assert.equal(map.element.style.left, "60px", "tallennettu sijainti palautuu");
  assert.equal(map.element.style.top, "200px", "tallennettu sijainti palautuu");
  assert.equal(map.getState().expanded, false, "laajennus ei palautu");
  map.destroy();
  // Rajaus poistettu (korjauskierros 4b): leveä 500 px ja
  // kapea 100 px palautuvat sellaisenaan, ei [132, 280] -rajausta.
  const storage2 = stubStorage();
  writeKarttapohjaPrefs(storage2, { mini2d: { left: 8, top: 140, width: 500 } });
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef: stubDocument(), storage: storage2,
  });
  assert.equal(map2.getState().width, 500, "500 px palautuu sellaisenaan");
  map2.destroy();
  const storage3 = stubStorage();
  writeKarttapohjaPrefs(storage3, { mini2d: { left: 8, top: 140, width: 100 } });
  const map3 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef: stubDocument(), storage: storage3,
  });
  assert.equal(map3.getState().width, 100, "100 px palautuu sellaisenaan");
  map3.destroy();
});

test("minikartta: oletus ei peitä joystickia puhelimen pystymitalla (390×844)", () => {
  // Mikan 2026-12-23 18:45 kuvakaappaus: apuikkuna vei puolet
  // ruudusta ja joystick jäi sen taakse. Minissä paneeli on
  // vain kartta (~200×176 + reunat) aivan ylhäällä (top 4,
  // korjauskierros 4b — yhden rivin inforivin päällä) —
  // sen alareuna jää selvästi #controls-rivin (top 560)
  // yläpuolelle, joten joystick (vasen alakulma) näkyy.
  const documentRef = stubDocument();
  documentRef.defaultView.innerWidth = 390;
  documentRef.defaultView.innerHeight = 844;
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  documentRef.querySelector = (sel) => {
    if (sel === "#hud") return { getBoundingClientRect: () => ({ bottom: 180 }) };
    if (sel === "#controls") return { getBoundingClientRect: () => ({ top: 560 }) };
    return null;
  };
  const host = stubElement("div");
  host.getBoundingClientRect = () => ({ width: 390, height: 844, left: 0, top: 0 });
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  const panel = map.element;
  const top = parseInt(panel.style.top, 10);
  assert.equal(top, 4, "oletus-top aivan ruudun yläreunassa (korjauskierros 4b)");
  // Näkyvä korkeus: vain kartta (200×176) + Koko-rivi (~32 px,
  // korjauskierros 6, kohta 6: +-nappi on aina näkyvissä) +
  // bodyn alareuna 6 px; otsikko/kompassi/suuntima/ohjaimet piilossa.
  const canvasH = Math.round(200 * H / W);
  const panelBottom = top + canvasH + 32 + 6;
  assert.ok(panelBottom < 560, `paneelin alareuna ${panelBottom} on #controls-rivin (560) yläpuolella`);
  assert.ok(panelBottom <= 400, `mini vie korkeintaan ~400 px 844 px ruudusta, ei puolta ruutua`);
  map.destroy();
});

test("minikartta: kompassikiekosta raahaus siirtää paneelia ja tallentaa sijainnin", () => {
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
  const storage = stubStorage();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const left0 = parseInt(panel.style.left, 10);
  const top0 = parseInt(panel.style.top, 10);
  // Raahaus alkaa kompassikiekosta (otsikko on piilossa minissä).
  tools["compass-mini"].fire("pointerdown", { clientX: 100, clientY: 150, target: tools["compass-mini"], preventDefault: () => {} });
  documentRef.defaultView.fire("pointermove", { clientX: 140, clientY: 180 });
  documentRef.defaultView.fire("pointerup", {});
  const left1 = parseInt(panel.style.left, 10);
  const top1 = parseInt(panel.style.top, 10);
  assert.equal(left1, left0 + 40, "paneeli siirtyi 40 px oikealle");
  assert.equal(top1, top0 + 30, "paneeli siirtyi 30 px alas");
  const prefs = readKarttapohjaPrefs(storage);
  assert.equal(prefs.mini2d.left, left1, "sijainti tallentui prefseihin");
  assert.equal(prefs.mini2d.top, top1, "sijainti tallentui prefseihin");
  assert.equal(prefs.mini2d.width, 200, "leveys säilyi prefseissä");
  map.destroy();
});

test("minikartta: suuntimakupla näkyy minissä ja tyhjentää kohteen", () => {
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getWizard: () => ({ x: 20, z: 46 }),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  assert.equal(tools["bearing-pill"].style.display, "none", "kupla piilossa ilman kohdetta");
  tapCanvas(canvas, 330, 290);
  assert.ok(map.getState().bearing, "kohde asetettu");
  assert.notEqual(tools["bearing-pill"].style.display, "none", "kupla näkyy minissä");
  assert.ok(tools["bearing-pill"].textContent.includes("°"), "kuplassa on suuntiman lukema");
  // Laajennetussa kupla piilossa (rivi näyttää lukeman sen sijaan).
  tools["toggle-expand"].click();
  assert.equal(tools["bearing-pill"].style.display, "none", "kupla piilossa laajennetussa");
  tools["toggle-expand"].click();
  assert.notEqual(tools["bearing-pill"].style.display, "none", "kupla näkyy taas minissä");
  // Kuplan napautus tyhjentää kohteen.
  tools["bearing-pill"].click();
  assert.equal(map.getState().bearing, null, "kohde tyhjeni kuplasta");
  assert.equal(tools["bearing-pill"].style.display, "none", "kupla piilossa tyhjennyksen jälkeen");
  map.destroy();
});

test("minikartta: vaihto toimii ministä tuplanapautuksella, paluu minikarttaan", () => {
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
    getWizard: () => ({ x: 20, z: 46 }),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  assert.equal(map.getState().expanded, false, "oletus on mini");
  // Tuplanapautus karttaan vaihtaa (kuten ennen).
  tapCanvas(canvas, 330, 290);
  tapCanvas(canvas, 330, 290);
  assert.equal(map.getState().swapped, true, "tuplanapautus vaihtaa ministä");
  // Koko ruudulla kromi näkyy (otsikko + kompassirivi), minin peittoelementit piilossa.
  const header = map.element.children[0];
  assert.equal(header.style.display, "flex", "otsikko näkyy koko ruudulla");
  assert.equal(tools["toggle-expand"].style.display, "none", "⤢ piilossa koko ruudulla");
  assert.equal(tools["compass-mini"].style.display, "none", "minikompassi piilossa koko ruudulla");
  // Vaihto takaisin isosta napista: palataan miniin.
  tools["swap"].click();
  assert.equal(map.getState().swapped, false, "vaihto takaisin");
  assert.equal(map.getState().expanded, false, "palattiin miniin");
  assert.equal(map.getState().width, 200, "mini 200 px vaihdon jälkeen");
  assert.equal(header.style.display, "none", "otsikko piilossa taas");
  map.destroy();
});

test("paneeli: oletus-top on aivan ruudun yläreunassa (top 4 ilman mittausta, mitattu lattia kun #title mitattavissa) (korjauskierros 6)", () => {
  // Korjauskierros 4b (Mika 2026-12-24 09:17 — "kirjaimellisesti"):
  // oletus on aivan ylhäällä. Korjauskierros 6 (selaintarkistus
  // 2026-12-24 11:11–11:42, ylätunniste PARTIAL): top 4 jätti
  // paneelin ylärivin (⋯, −/×/⟲) ylätunnisteen (#hud, z 132)
  // peittoon. Oletus mitataan nyt otsikkorivistä (#title):
  // tiivistetyn tunnisteen alareuna + 8 px — paneeli on kiinni
  // yhden rivin inforivissä, eikä mikään peitä sen yläriviä.
  // Perustelu 08:46-ohjeeseen ("täysin ylhäällä, se yksi rivi
  // riittää"): ylhäällä ei ole mitään muuta kuin se yksi rivi.
  // Ilman mittausta (stub-DOM, ei #title-elementtiä) palautuu
  // yhä top 4 — kierroksen 4b lukitus on voimassa varalla.
  // Huom: stubin getBoundingClientRect palauttaa jokaiselle
  // elementille 1024×768, joten paneelin mitat korjataan
  // tyylistä johdetuiksi.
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
  // Todellinen tiivistetty geometria kapealla puhelimella:
  // #hud top 10 + #panel padding 10 + #title 44 = #title
  // alareuna 64 -> lattia 64 + 18 = 82.
  documentRef.querySelector = (sel) => {
    if (sel === "#title") return { getBoundingClientRect: () => ({ bottom: 64 }) };
    if (sel === "#hud") return { getBoundingClientRect: () => ({ bottom: 74 }) };
    return null;
  };
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  assert.equal(map.element.style.top, "82px", "mitattu lattia: #title 64 + 18 = 82");
  map.destroy();
  // Ilman #title-mittausta sama top 4.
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
  assert.equal(map2.element.style.top, "4px", "ilman mittausta top 4 px");
  map2.destroy();
});

test("oletus-top mitataan otsikkorivistä (korjauskierros 6)", () => {
  // #title alareuna 64 (kapea puhelin: top 10 + padding 10 +
  // otsikko 44) -> lattia 64 + 18 = 82. Leveä: #title 20 px
  // (top 10 + padding 10 + rivi 20 = 40) -> 40 + 18 = 58.
  assert.equal(KARTTAPOHJA_PANEL_TITLE_BOTTOM_GAP, 18, "alapadding 10 px + 8 px väli");
  assert.equal(karttapohjaPanelDefaultTopFromTitle(64, 4), 82, "kapea puhelin");
  assert.equal(karttapohjaPanelDefaultTopFromTitle(40, 4), 58, "leveä näkymä");
  assert.equal(karttapohjaPanelDefaultTopFromTitle(null, 4), 4, "ilman mittausta varalle 4");
  assert.equal(karttapohjaPanelDefaultTopFromTitle(undefined, 4), 4, "undefined -> 4");
  assert.equal(karttapohjaPanelDefaultTopFromTitle(0, 4), 4, "nolla -> 4");
  assert.equal(karttapohjaPanelDefaultTopFromTitle(-5, 4), 4, "negatiivinen -> 4");
  // Nipistyszoom: visual px jaetaan zoomauskertoimella, lattia
  // on layout-pikseleitä (kuten karttapohjaHudFloorLayout).
  assert.equal(karttapohjaPanelDefaultTopFromTitle(128, 4, { top: 10, scale: 2 }), 92, "zoom 2x: 10 + 64 + 18");
  // Lattia on max(mittaus + 18, oletus): pieni positiivinen
  // mittaus antaa 1 + 18 = 19 (alle oletuksen se ei mene).
  assert.equal(karttapohjaPanelDefaultTopFromTitle(1, 4), 19, "pieni mittaus -> 1 + 18");
});

test("paneeli: tallennettu top säilyy sellaisenaan — ei HUD-lattiaa (korjauskierros 4b)", () => {
  // Korjauskierros 4b: tallennettu top (50 px, ylätunnisteen
  // päällä) säilyy — käyttäjän valitsema sijainti, ei virhe.
  // Vain kokonaan ruudun ulkopuolella oleva sijainti
  // palautetaan oletukseen latauksessa.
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
  assert.equal(map.element.style.top, "50px", "tallennettu 50 px säilyy (myös HUD:n päällä)");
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
  // kartan päälle ja "Koko"-teksti leikkautui. Nyt säiliöt ovat
  // bodyn lapsia canvasin jälkeen normaalivirtauksessa, joten
  // ne vievät omat rivinsä eivätkä voi peittää karttaa.
  // Korjauskierros 6, kohta 6: Koko-rivi on bodyn SUORA lapsi
  // canvasin jälkeen (aina näkyvissä, myös minissä) — se oli
  // rullattavassa ohjainalueessa piilossa ilman ⋯-kiinnitystä,
  // joten karttapaneelissa ei näkynyt +-nappia lainkaan.
  // Zoom + observatorio jäävät rullattavaan ohjainalueeseen.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  const body = panel.children.find((c) => c.children.some((k) => k.dataset?.tool === "canvas-wrap"));
  assert.ok(body, "body on");
  const canvasIndex = body.children.findIndex((c) => c.dataset?.tool === "canvas-wrap");
  // Koko-rivi on bodyn suora lapsi heti canvasin jälkeen.
  const sizeRow = body.children[canvasIndex + 1];
  assert.ok(sizeRow, "Koko-rivi on canvasin jälkeen bodyssa");
  const toolsIn = (row) => row.children.filter((el) => el.dataset?.tool).map((el) => el.dataset.tool);
  assert.deepEqual(toolsIn(sizeRow), ["size-minus", "size-plus"], "Koko-rivi: −/+");
  assert.ok(sizeRow.children.some((el) => el.textContent === "Koko"), "Koko-teksti omalla rivillään");
  assert.equal(sizeRow.style["flex-wrap"], "wrap", "Koko-rivi rivittyy");
  assert.equal(sizeRow.style.position, undefined, "Koko-rivi ei ole absoluuttinen");
  // Laajennetun paneelin ohjainalue (controlsScroll, rullaa
  // sisäisesti) on Koko-rivin jälkeen normaalivirtauksessa;
  // zoom/observatorio ovat sen sisällä omassa säiliössään
  // (bottomControls) — eivät kartan päällä.
  const scroll = body.children[canvasIndex + 2];
  assert.ok(scroll, "ohjainalue on Koko-rivin jälkeen bodyssa");
  assert.equal(scroll.dataset?.tool, "controls-scroll", "ohjainalue on rullaava säiliö");
  assert.equal(scroll.style.position, undefined, "ohjainalue ei ole absoluuttinen");
  const hasTool = (el, tool) => el.dataset?.tool === tool || (el.children || []).some((c) => hasTool(c, tool));
  const bottom = scroll.children.find((c) => hasTool(c, "zoom-in"));
  assert.ok(bottom, "alacontrollien säiliö on ohjainalueessa");
  assert.equal(bottom.style.position, undefined, "säiliö ei ole absoluuttinen");
  assert.equal(bottom.style.right, undefined, "ei right-rajausta kahvaa varten (kahvaa ei ole)");
  assert.equal(bottom.children.length, 2, "kaksi riviä: zoom + observatorio (Koko on erillään)");
  const [zoomRow, observatoryRow] = bottom.children;
  assert.deepEqual(toolsIn(zoomRow), ["zoom-in", "zoom-out"], "zoom-rivi");
  assert.deepEqual(toolsIn(observatoryRow), ["observatory-link"], "observatorio-rivi");
  assert.equal(zoomRow.style["flex-wrap"], "wrap", "zoom-rivi rivittyy");
  map.destroy();
});

test("paneeli: Koko-rivi on aina näkyvissä (mini + laajennettu), +-nappi löytyy ilman ⋯-kiinnitystä (korjauskierros 6, kohta 6)", () => {
  // Selaintarkistus 2026-12-24 11:11–11:42: karttapaneelissa
  // ei ollut +-nappia (vain otsikon −-pienennys) — Koko-rivi
  // oli rullattavassa ohjainalueessa, joka näkyy vain
  // laajennetussa + ⋯-kiinnitettynä. Nyt rivi on bodyn suora
  // lapsi: näkyvissä minissäkin, ilman kiinnitystä.
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  assert.ok(tools["size-plus"], "+-nappi on");
  assert.equal(tools["size-plus"].textContent, "+", "+-napin merkki");
  assert.ok(tools["size-minus"], "−-nappi on");
  // Minissä: Koko-rivi näkyy (body on näkyvissä, controlsScroll piilossa).
  assert.equal(map.getState().expanded, false, "oletus on mini");
  const sizeRow = tools["size-plus"].parent;
  assert.equal(sizeRow.style.display, "flex", "Koko-rivi näkyy minissä (flex-rivi, ei piilotettu)");
  // Koko + kasvattaa minissäkin.
  tools["size-plus"].click();
  assert.equal(map.getState().width, 250, "250 px yhden +-painalluksen jälkeen");
  // Laajennetussa: rivi yhä näkyvissä, + toimii.
  tools["toggle-expand"].click();
  assert.equal(map.getState().expanded, true, "laajennettu");
  assert.equal(sizeRow.style.display, "flex", "Koko-rivi näkyy laajennetussa");
  tools["size-plus"].click();
  assert.equal(map.getState().width, 313, "313 px laajennetussa");
  // Koko ruudulla (vaihdettuna): rivi piilossa, napit eivät toimi (kuten ennenkin).
  map.setSwapped(true);
  assert.equal(sizeRow.style.display, "none", "koko ruudulla Koko-rivi piilossa");
  map.setSwapped(false);
  assert.equal(sizeRow.style.display, "flex", "palattaessa rivi näkyy taas rivinä (ei block-pinona)");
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

// --- Vaihto lennosta + kompassi + suuntima (2026-12-23, Mika) ---------
// Mobiili ensin: vaihto isolla painikkeella / tuplanapautuksella,
// kaikki uudet ohjaimet vähintään 44 px, kapea puhelin ensisijainen.

test("karttapohjaBearing: ilmansuunnat ja etäisyys taikurista", () => {
  const near = (b, deg, dist) => {
    assert.ok(Math.abs(b.degrees - deg) < 1e-9, `suuntima ${b.degrees}° ≈ ${deg}°`);
    assert.ok(Math.abs(b.distanceM - dist) < 1e-9, `etäisyys ${b.distanceM} m ≈ ${dist} m`);
  };
  near(karttapohjaBearing(0, 0, 0, -10), 0, 10); // pohjoinen
  near(karttapohjaBearing(0, 0, 10, 0), 90, 10); // itä
  near(karttapohjaBearing(0, 0, 0, 10), 180, 10); // etelä
  near(karttapohjaBearing(0, 0, -10, 0), 270, 10); // länsi
  near(karttapohjaBearing(20, 46, 30, 36), 45, Math.hypot(10, 10)); // koillinen
  near(karttapohjaBearing(5, 5, 5, 5), 0, 0); // sama piste
});

test("kompassi: yaw asteiksi + 8-suunnan tunnus", () => {
  assert.equal(karttapohjaYawToCompassDeg(0), 0);
  assert.equal(karttapohjaYawToCompassDeg(Math.PI / 2), 90);
  assert.equal(karttapohjaYawToCompassDeg(-Math.PI / 2), 270);
  assert.equal(karttapohjaCompassLabel(0), "N");
  assert.equal(karttapohjaCompassLabel(45), "NE");
  assert.equal(karttapohjaCompassLabel(90), "E");
  assert.equal(karttapohjaCompassLabel(180), "S");
  assert.equal(karttapohjaCompassLabel(270), "W");
  assert.equal(karttapohjaCompassLabel(359), "N");
  assert.equal(karttapohjaCompassLabel(337), "NW");
  assert.equal(karttapohjaCompassLabel(NaN), "–");
});

test("karttapohjaDefaultMini3dLayout: oikea reuna, 16:9, puhelimella kapeampi", () => {
  const d = karttapohjaDefaultMini3dLayout({ width: 1024, height: 768 });
  assert.equal(d.width, 260);
  assert.equal(d.height, Math.round(260 * 9 / 16));
  assert.equal(d.left, 1024 - 260 - 8);
  assert.equal(d.top, 4, "3D-minin oletus-top aivan ruudun yläreunassa (korjauskierros 4b)");
  const p = karttapohjaDefaultMini3dLayout({ width: 390, height: 844 });
  assert.equal(p.width, 180);
  assert.equal(p.left, 390 - 180 - 8);
});

test("prefsit: swapped + mini2d/mini3d tallentuvat ja palautuvat", () => {
  const storage = stubStorage();
  writeKarttapohjaPrefs(storage, {
    swapped: true,
    mini2d: { left: 12, top: 200 },
    mini3d: { left: 700, top: 150, width: 300, height: 169, minimized: false },
  });
  const back = readKarttapohjaPrefs(storage);
  assert.equal(back.swapped, true);
  assert.deepEqual(back.mini2d, { left: 12, top: 200 });
  assert.deepEqual(back.mini3d, { left: 700, top: 150, width: 300, height: 169, minimized: false });
  // Paneeli alkaa tallennetussa vaihdossa (2D koko ruudulla).
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  assert.equal(map.getState().swapped, true);
  assert.equal(map.element.style.position, "fixed");
  map.destroy();
});

test("drawKarttapohjaMap: taikuri + suuntimaviiva piirtyvät kun kohde on asetettu", () => {
  const ctx = recordingCtx();
  const layers = { base: {}, tracks: {}, park: {} };
  drawKarttapohjaMap(ctx, {
    width: W, height: H, layers,
    camera: { position: [0, 120, 185], target: [0, 5, -10] },
    view: {}, wizard: { x: 20, z: 46 }, bearingTarget: { x: 0, z: -6 },
  });
  assert.equal(ctx.calls.images, 3);
  // Kameramerkki (3 kaarta) + kohderengas (1) = 4; taikuri on
  // kolmio (korjauskierros 2: ympyrä korvattiin kolmiolla,
  // jotta se erottuu minikartalla kameran punaisesta kolmiosta).
  assert.equal(ctx.calls.arcs.length, 4, "merkki + kohde (taikuri on kolmio, ei kaari)");
  assert.ok(ctx.calls.lines.length >= 2, "suuntimaviiva + kohteen rasti");
  // Ilman kohdetta: vain taikurin kolmio (1 siirto + 2 viivaa), ei kaaria.
  const ctx2 = recordingCtx();
  drawKarttapohjaBearing(ctx2, { width: W, height: H, view: {}, wizard: { x: 20, z: 46 }, bearingTarget: null });
  assert.equal(ctx2.calls.arcs.length, 0, "taikurin kolmio ei ole kaari");
  assert.equal(ctx2.calls.moves.length, 1, "kolmion kärki");
  assert.equal(ctx2.calls.lines.length, 2, "kolmion sivut");
});

test("paneeli: taikurin kolmiomerkki seuraa liikettä ilman latausta (korjauskierros 2)", () => {
  // Tarkistaja näki merkin jumissa (20,46): punainen kolmio on
  // KAMERAN merkki (ei seuraa taikuria kun seuranta on katkaistu),
  // kultainen taikurin merkki oli ~2 px eikä erottunut. Nyt
  // taikurilla on iso kultainen kolmio — tämän testin on
  // seurattava liikkuvaa taikuria päivityskierroksella.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const wizardPos = { x: 20, z: 46 };
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
    getWizard: () => ({ ...wizardPos }),
  });
  // Jaettu tallentava konteksti (stub palauttaa muuten uuden
  // joka kutsulla, eikä piirtoa voisi verrata).
  const ctx = recordingCtx();
  map.canvas.getContext = () => ctx;
  const topVertex = () => {
    const p = karttapohjaWorldToMap(wizardPos.x, wizardPos.z, map.canvas.width, map.canvas.height, karttapohjaViewBounds({}));
    return [p.x, p.y - 12];
  };
  const lastMove = () => ctx.calls.moves.at(-1);
  map.update();
  const first = lastMove();
  const want1 = topVertex();
  assert.ok(first && Math.abs(first[0] - want1[0]) < 1 && Math.abs(first[1] - want1[1]) < 1,
    `kolmio lähtöpaikassa (20,46): ${JSON.stringify(first)} != ${JSON.stringify(want1)}`);
  ctx.calls.moves.length = 0; ctx.calls.lines.length = 0;
  wizardPos.x = 0; wizardPos.z = -61;
  map.update();
  const second = lastMove();
  const want2 = topVertex();
  assert.ok(second && Math.abs(second[0] - want2[0]) < 1 && Math.abs(second[1] - want2[1]) < 1,
    `kolmio seurasi taikuria (0,-61): ${JSON.stringify(second)} != ${JSON.stringify(want2)}`);
  assert.ok(Math.hypot(second[0] - first[0], second[1] - first[1]) > 10, "merkki liikkui");
  map.destroy();
});

test("drawKarttapohjaGameMarkers: palautuspiste (karuselli) piirtyy kultaisena renkaana (korjauskierros 2, r=14 korjauskierros 3)", () => {
  const ctx = recordingCtx();
  const drawn = drawKarttapohjaGameMarkers(ctx, {
    width: W, height: H, view: {},
    game: { crystals: [], people: [], delivery: { x: 11.5, z: 7.5 } },
  });
  assert.equal(drawn, true);
  const p = karttapohjaWorldToMap(11.5, 7.5, W, H, karttapohjaViewBounds({}));
  const ring = ctx.calls.arcs.find((a) => a[2] === 14);
  assert.ok(ring, "palautusrenkaan kaari piirtyy (r=14)");
  assert.ok(Math.abs(ring[0] - p.x) < 1 && Math.abs(ring[1] - p.y) < 1,
    `rengas karusellin kohdalla: ${JSON.stringify(ring)} != (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
  const ctx2 = recordingCtx();
  assert.equal(drawKarttapohjaGameMarkers(ctx2, { width: W, height: H, view: {}, game: { crystals: [], people: [], delivery: null } }), false, "ilman palautuspistettä ei piirretä");
});

// Korjauskierros 3 (kohta c + i): palautusmerkki piirretään
// VIIMEISEKSI (kristalli 2:n timantti peitti sen) ja jäässä
// oleva ihminen saa valkoisen ulkorenkaan r=9 (erottuu
// jahtirenkaasta r=8 ja normaalista r=5).
test("drawKarttapohjaGameMarkers: palautus viimeiseksi + jäädytetyn valkoinen rengas r=9", () => {
  const ctx = recordingCtx();
  const drawn = drawKarttapohjaGameMarkers(ctx, {
    width: W, height: H, view: {},
    game: {
      crystals: [{ x: 11.5, z: 2, color: "#35c8ff" }],
      people: [
        { x: 20, z: 40, chasing: false, frozen: true },
        { x: 30, z: 40, chasing: true, frozen: false },
        { x: 40, z: 40, chasing: false, frozen: false },
      ],
      delivery: { x: 11.5, z: 7.5 },
    },
  });
  assert.equal(drawn, true);
  const radii = ctx.calls.arcs.map((a) => a[2]);
  assert.ok(radii.includes(9), `jäädytetyn rengas r=9 piirtyy (kaaret: ${radii})`);
  assert.ok(radii.includes(8), `jahtaavan rengas r=8 piirtyy (kaaret: ${radii})`);
  assert.ok(radii.includes(5), `normaalin rengas r=5 piirtyy (kaaret: ${radii})`);
  const last = ctx.calls.arcs[ctx.calls.arcs.length - 1];
  assert.equal(last[2], 14, "palautusrengas (r=14) on viimeinen kaari — mikään ei peitä sitä");
  const p = karttapohjaWorldToMap(11.5, 7.5, W, H, karttapohjaViewBounds({}));
  assert.ok(Math.abs(last[0] - p.x) < 1 && Math.abs(last[1] - p.y) < 1, "palautusrengas karusellin kohdalla");
});

test("paneeli: kompassi näyttää kameran suunnan samassa päivityksessä kuin kartta", () => {
  // Kamera pohjoiseen: yaw 0 -> N 0°.
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  assert.equal(tools["compass-label"].textContent, "N · 0°");
  assert.equal(tools["compass-needle"].style.transform, "rotate(0deg)");
  assert.equal(tools["compass-dial"].style.width, "44px", "kompassikiekko 44 px (mobiili)");
  map.destroy();
  // alpha 0 -> yaw -90° -> W 270°.
  const documentRef2 = stubDocument();
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef: documentRef2, storage: stubStorage(),
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10], alpha: 0, beta: 1, radius: 100 }),
  });
  const tools2 = Object.fromEntries(documentRef2.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  assert.equal(tools2["compass-label"].textContent, "W · 270°");
  assert.equal(tools2["compass-needle"].style.transform, "rotate(270deg)");
  map2.destroy();
});

test("paneeli: vaihto lennosta — iso painike, prefsit, onSwapChange, takaisin", () => {
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const swaps = [];
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
    onSwapChange: (s) => swaps.push(s),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  assert.ok(tools["swap"], "vaihtopainike on");
  assert.equal(tools["swap"].textContent, "⇄ Vaihda näkymät");
  assert.equal(tools["swap"].style.minHeight, "44px", "vaihtopainike vähintään 44 px korkea (mobiili)");
  assert.equal(map.getState().swapped, false);
  tools["swap"].click();
  assert.equal(map.getState().swapped, true);
  assert.equal(map.element.style.position, "fixed", "2D koko ruudulla (fixed)");
  assert.equal(map.element.style.zIndex, "1", "2D jää #hud/#controls alle");
  assert.deepEqual(swaps, [true]);
  const prefs = JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"]);
  assert.equal(prefs.swapped, true);
  assert.ok(prefs.mini2d && Number.isFinite(prefs.mini2d.left), "mini2d-sijainti tallentuu");
  // Takaisin: mini palautuu, leveys säilyy istunnon koosta.
  tools["swap"].click();
  assert.equal(map.getState().swapped, false);
  assert.equal(map.element.style.position, "absolute");
  assert.equal(map.element.style.zIndex, "130");
  assert.deepEqual(swaps, [true, false]);
  assert.equal(map.getState().width, 200, "mini-leveys palautuu istunnon koosta");
  map.destroy();
});

// Napautus canvasilla (2026-12-23): pointerdown + pointerup,
// kosketus ensin — hiiren click-kuuntelijaa ei enää ole.
function tapCanvas(canvas, x, y) {
  canvas.fire("pointerdown", { offsetX: x, offsetY: y, clientX: x, clientY: y, button: 0 });
  canvas.fire("pointerup", { offsetX: x, offsetY: y, clientX: x, clientY: y, button: 0 });
}

test("paneeli: napautus canvasille asettaa kohteen, tuplanapautus vaihtaa (kohde säilyy)", () => {
  const documentRef = stubDocument();
  const storage = stubStorage();
  const host = stubElement("div");
  const walkTargets = [];
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
    getWizard: () => ({ x: 20, z: 46 }),
    onWalkTarget: (target) => walkTargets.push(target),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  assert.ok(canvas, "näkyvä canvas löytyy");
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  // Keskipiste (330, 290) -> maailma (0, -6); taikuri (20, 46).
  tapCanvas(canvas, 330, 290);
  assert.equal(map.getState().swapped, false, "yksi napautus ei vaihda");
  assert.ok(map.getState().bearing, "kohde asetettu");
  assert.equal(map.getState().bearing.degrees, 339);
  assert.equal(map.getState().bearing.distanceM, 55.7);
  assert.equal(tools["bearing-label"].textContent, "Suuntima: N 339° · 56 m");
  assert.deepEqual(walkTargets, [null], "napautus peruuttaa kävelyn (null)");
  // Tuplanapautus: toinen napautus < 350 ms vaihtaa, kohde säilyy.
  tapCanvas(canvas, 330, 290);
  assert.equal(map.getState().swapped, true, "tuplanapautus vaihtaa");
  assert.ok(map.getState().bearing, "kohde säilyy vaihdossa");
  map.destroy();
});

test("paneeli: tuplanapautus otsikkoon vaihtaa näkymät", () => {
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  const header = map.element.children[0];
  header.fire("click", { target: { tagName: "SPAN" } });
  assert.equal(map.getState().swapped, false, "yksi napautus otsikkoon ei vaihda");
  header.fire("click", { target: { tagName: "SPAN" } });
  assert.equal(map.getState().swapped, true, "tuplanapautus otsikkoon vaihtaa");
  map.destroy();
});

test("paneeli: suuntiman kohde tyhjentyy ✕-napista (44 px)", () => {
  const documentRef = stubDocument();
  const walkTargets = [];
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getWizard: () => ({ x: 20, z: 46 }),
    onWalkTarget: (target) => walkTargets.push(target),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  tapCanvas(canvas, 330, 290);
  assert.ok(map.getState().bearing, "kohde asetettu");
  assert.equal(tools["bearing-clear"].style.minHeight, "44px", "tyhjennysnappi vähintään 44 px");
  tools["bearing-clear"].click();
  assert.equal(map.getState().bearing, null);
  assert.equal(tools["bearing-label"].textContent, "");
  assert.deepEqual(walkTargets, [null, null], "✕ peruuttaa myös kävelyn");
  map.destroy();
});

test("paneeli: kapea puhelin (390×844) — koko ruudun 2D jää #hud:n alle ja #controls:n yläpuolelle", () => {
  const documentRef = stubDocument();
  documentRef.defaultView.innerWidth = 390;
  documentRef.defaultView.innerHeight = 844;
  // Stub-mitat tyylistä johdetuiksi (kuten "oletus-top"-testi):
  // muuten paneelin rect on 1024×768 ja minikartan canvasin
  // rajaus levennyttää paneelin 78 %:iin isännästä (304 px)
  // — todellisessa selaimessa rect on 200 px, täysi canvas
  // (176 px) mahtuu eikä levennystä tapahdu.
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  documentRef.querySelector = (sel) => {
    if (sel === "#hud") return { getBoundingClientRect: () => ({ bottom: 180 }) };
    if (sel === "#controls") return { getBoundingClientRect: () => ({ top: 560 }) };
    return null;
  };
  const host = stubElement("div");
  host.getBoundingClientRect = () => ({ width: 390, height: 844, left: 0, top: 0 });
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  assert.equal(map.getState().width, 200, "kapea puhelin: mini 200 px");
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  assert.equal(tools["swap"].style.minHeight, "44px", "vaihtopainike 44 px myös kapealla");
  tools["swap"].click();
  assert.equal(map.element.style.top, "188px", "top = HUD:n alareuna + 8");
  assert.equal(map.element.style.bottom, "292px", "bottom = controls-vara (844-560+8)");
  assert.equal(map.element.style.zIndex, "1", "#hud/#controls pysyvät 2D:n päällä");
  // Koko-napit eivät toimi koko ruudulla.
  tools["size-plus"].click();
  assert.equal(map.element.style.width, "auto", "leveys pysyy koko ruudulla");
  map.destroy();
});

// --- 2026-12-23, vaihe 2a (2D-navigointi) + zoom-bugi ---

test("näkyvä suorakulmio: visualViewport (zoom) vs koko layout-näkymä", () => {
  assert.deepEqual(
    karttapohjaVisibleRect({ innerWidth: 1024, innerHeight: 768, visualViewport: { offsetLeft: 100, offsetTop: 50, width: 300, height: 400, scale: 2 } }),
    { left: 100, top: 50, width: 300, height: 400, scale: 2 });
  assert.deepEqual(
    karttapohjaVisibleRect({ innerWidth: 1024, innerHeight: 768 }),
    { left: 0, top: 0, width: 1024, height: 768, scale: 1 });
  assert.deepEqual(
    karttapohjaVisibleRect({}),
    { left: 0, top: 0, width: 1024, height: 768, scale: 1 });
});

test("HUD-lattia layout-pikseleinä: visuaaliset px jaetaan zoomilla", () => {
  // HUD:n alareuna 180 VISUAALISTA px, näkyvä alue alkaa
  // layout-y:stä 50, zoom 2x -> lattia 50 + 90 + 8 = 148.
  assert.equal(karttapohjaHudFloorLayout(180, { top: 50, scale: 2 }, 140), 148);
  // Zoomaamattomana sama kuin ennen: 180 + 8 = 188.
  assert.equal(karttapohjaHudFloorLayout(180, null, 140), 188);
  assert.equal(karttapohjaHudFloorLayout(null, null, 140), 140);
});

test("rajaus näkyvään suorakulmioon: ikkunaa ei voi kadottaa ruudun ulkopuolelle", () => {
  const rect = { left: 100, top: 50, width: 300, height: 400, scale: 2 };
  assert.deepEqual(
    karttapohjaClampIntoVisibleRect({ left: -50, top: -20 }, { width: 200, height: 220 }, rect),
    { left: 104, top: 54 });
  assert.deepEqual(
    karttapohjaClampIntoVisibleRect({ left: 500, top: 600 }, { width: 200, height: 220 }, rect),
    { left: 196, top: 226 });
  // Ikkuna leveämpi kuin näkyvä alue: vasen reuna jää näkyvän
  // alueen reunaan, otsikkorivi tavoitettavissa.
  assert.deepEqual(
    karttapohjaClampIntoVisibleRect({ left: 0, top: 0 }, { width: 400, height: 500 }, rect),
    { left: 104, top: 54 });
});

test("paneelin rajaus: HUD-lattia + näkyvän alueen alareuna", () => {
  const rect = { left: 0, top: 0, width: 390, height: 844, scale: 1 };
  assert.deepEqual(
    karttapohjaClampPanel({ left: 8, top: 10 }, { width: 132, height: 260 }, rect, 188),
    { left: 8, top: 188 });
  // Lattia työntäisi paneelin alareunan yli: paneeli jää
  // näkyvän alueen alareunaan, otsikkorivi näkyy yhä.
  assert.deepEqual(
    karttapohjaClampPanel({ left: 8, top: 700 }, { width: 132, height: 260 }, rect, 700),
    { left: 8, top: 580 });
});

test("paneelin rajaus: käyttäjän veto saa viedä aivan ylös lattian ohi (korjauskierros 4)", () => {
  const rect = { left: 0, top: 0, width: 390, height: 844, scale: 1 };
  // Ilman vetoa lattia (188) koskee — kuten ennen.
  assert.deepEqual(
    karttapohjaClampPanel({ left: 8, top: 10 }, { width: 132, height: 260 }, rect, 188),
    { left: 8, top: 188 });
  // Vedossa lattia ei koske: top 4, myös ylätunnisteen päälle.
  // Tämä testi olisi paljastanut korjauskierroksen 2 virheellisen
  // väitteen ("veto ylös toimii jo") — silloin veto rajattiin
  // lattiaan eikä ikkuna päässyt tunnisteen yläpuolelle lainkaan.
  assert.deepEqual(
    karttapohjaClampPanel({ left: 8, top: 4 }, { width: 132, height: 260 }, rect, 188, { userDrag: true }),
    { left: 8, top: 4 });
  assert.deepEqual(
    karttapohjaClampPanel({ left: 8, top: 10 }, { width: 132, height: 260 }, rect, 188, { userDrag: true }),
    { left: 8, top: 10 });
  // Korjauskierros 4b (Mika 2026-12-24 09:17 — "kirjaimellisesti"):
  // vedossa ei ole MITÄÄN rajaa — osittain ruudun ulkopuolelle,
  // negatiivinen top, alareunan yli: sijainti jää sellaisenaan.
  assert.deepEqual(
    karttapohjaClampPanel({ left: -50, top: -20 }, { width: 132, height: 260 }, rect, 188, { userDrag: true }),
    { left: -50, top: -20 }, "veto osittain ruudun ulkopuolelle pysyy");
  assert.deepEqual(
    karttapohjaClampPanel({ left: 300, top: 900 }, { width: 132, height: 260 }, rect, 188, { userDrag: true }),
    { left: 300, top: 900 }, "veto alareunan yli pysyy");
  assert.deepEqual(
    karttapohjaClampPanel({ left: 500, top: 10 }, { width: 132, height: 260 }, rect, 188, { userDrag: true }),
    { left: 500, top: 10 }, "veto oikean reunan yli pysyy");
});

test("paneelin sovitus kattoon: mahtuu -> ei muutosta, liian matala -> ylös, ei koskaan yläreunan yli", () => {
  const rect = { left: 0, top: 0, width: 886, height: 1920, scale: 1 };
  assert.equal(karttapohjaPanelFitTop({ top: 84, panelHeight: 404, controlsTop: 1796, visibleRect: rect }), 84);
  assert.equal(karttapohjaPanelFitTop({ top: 1500, panelHeight: 388, controlsTop: 1796, visibleRect: rect }), 1400);
  // Paneeli kattoa korkeampi: yläreuna jää näkyvän alueen yläreunaan.
  assert.equal(karttapohjaPanelFitTop({ top: 100, panelHeight: 2000, controlsTop: 1796, visibleRect: rect }), 4);
  // Ilman kattoa ei sovitusta.
  assert.equal(karttapohjaPanelFitTop({ top: 1500, panelHeight: 388, controlsTop: null, visibleRect: rect }), 1500);
  assert.equal(karttapohjaPanelFitTop({ top: 1500, panelHeight: 388 }), 1500);
});

test("korjauskierros 4b: oletussijoittelu 886×1920 — apuikkuna aivan ylhäällä (top 4), kartta kokonaan näkyvissä", () => {
  const rect = { left: 0, top: 0, width: 886, height: 1920, scale: 1 };
  // Yhden rivin tunniste: #hud 10 px + paneeli 66 px = 76 px alareuna.
  // Lattia-apuri laskee sen yhä (84), mutta paneeli ei käytä lattiaa
  // enää: oletus on kirjaimellisesti aivan ylhäällä (top 4), ja
  // yhden rivin inforivi jää apuikkunan taakse.
  const floor = karttapohjaHudFloorLayout(76, rect, KARTTAPOHJA_PANEL_DEFAULT_TOP);
  assert.equal(floor, 84, "lattia yhden rivin tunnisteen alla (apuri yhä olemassa, paneeli ei käytä)");
  assert.equal(KARTTAPOHJA_PANEL_DEFAULT_TOP, 4, "oletus-top on 4, ei lattia");
  const pos = { left: 8, top: KARTTAPOHJA_PANEL_DEFAULT_TOP };
  assert.deepEqual(pos, { left: 8, top: 4 });
  // #controls: 112 px joystick + 12 px alareuna -> katto 1796.
  const controlsTop = 1920 - 12 - 112;
  // Laajennettu paneeli: otsikko 168 + kompassi/suuntima 60 + kartta 176 = 404.
  const capped = karttapohjaPanelCanvasHeight({
    panelHeight: 404, canvasHeight: 176, canvasFullHeight: 176,
    floorTop: pos.top, controlsTop,
  });
  assert.equal(capped, null, "kartta mahtuu täytenä — ei rajausta");
  assert.ok(pos.top + 404 <= controlsTop - 8, "paneeli mahtuu #controls-rivin yläpuolelle");
});

test("korjauskierros 4b: matalalle tallennettu paneeli jää siihen minne käyttäjä sen jätti", () => {
  const rect = { left: 0, top: 0, width: 886, height: 1920, scale: 1 };
  const controlsTop = 1796;
  // Paneeli tallennettu top 1500 (Mikan kuvakaappaus: matalalla) —
  // osittain näkyvissä (1500 + 388 = 1888 < 1920), joten se JÄÄ
  // siihen (kierros 4 siirsi sen katon alle 1400:ään; Mika korjasi
  // kirjaimelliseksi 2026-12-24 09:17). Vain kokonaan ulkopuolella
  // oleva sijainti palautetaan oletukseen.
  const kept = karttapohjaRecoverPanelPosition(
    { left: 8, top: 1500, width: 200, height: 388 }, rect, { left: 8, top: 4 });
  assert.deepEqual(kept, { left: 8, top: 1500 }, "osittain näkyvissä oleva matala sijainti jää");
  const reset = karttapohjaRecoverPanelPosition(
    { left: 8, top: 2000, width: 200, height: 388 }, rect, { left: 8, top: 4 });
  assert.deepEqual(reset, { left: 8, top: 4 }, "kokonaan alhaalla oleva sijainti palautuu oletukseen");
  // Kartan korkeusraja lasketaan yhä todellisesta topista.
  const capped = karttapohjaPanelCanvasHeight({
    panelHeight: 404, canvasHeight: 176, canvasFullHeight: 176,
    floorTop: 1500, controlsTop,
  });
  assert.equal(capped, 160, "288 käytettävissä - 228 muuta riviä = 60 -> minimi 160 px");
});

test("minikartta: veto ylös vie paneelin aivan ruudun yläreunaan (top 4), lattia ei palauta", () => {
  const documentRef = stubDocument();
  documentRef.defaultView.innerWidth = 886;
  documentRef.defaultView.innerHeight = 1920;
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  const storage = stubStorage();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const top0 = parseInt(panel.style.top, 10);
  assert.equal(top0, 4, "oletus-top aivan ruudun yläreunassa (korjauskierros 4b)");
  // Veto kompassikiekosta reilusti ylös (mini-tila, otsikko piilossa).
  // Korjauskierros 4b: vetoa ei rajata — paneeli jää siihen minne
  // käyttäjä sen veti, vaikka se menisi osittain (tässä kokonaan)
  // ruudun ulkopuolelle: 4 + (10 - 300) = -286.
  tools["compass-mini"].fire("pointerdown", { clientX: 100, clientY: 300, target: tools["compass-mini"], preventDefault: () => {} });
  documentRef.defaultView.fire("pointermove", { clientX: 100, clientY: 10 });
  documentRef.defaultView.fire("pointerup", {});
  assert.equal(parseInt(panel.style.top, 10), -286, "veto ylös: top -286 pysyy, ei takaisinrajausta");
  const prefs = readKarttapohjaPrefs(storage);
  assert.equal(prefs.mini2d.top, -286, "vedetty sijainti tallentui prefseihin");
  map.destroy();
  // Latausajan palautus: kokonaan ruudun ulkopuolelle vedetty
  // sijainti (-286 + 220 = -66 < 0) palautuu oletukseen, kun
  // sivu ladataan uudelleen samalla tallennetulla sijainnilla.
  const documentRef2 = stubDocument();
  documentRef2.defaultView.innerWidth = 886;
  documentRef2.defaultView.innerHeight = 1920;
  const origCreate2 = documentRef2.createElement;
  documentRef2.createElement = (tag) => {
    const el = origCreate2(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  const storage2 = stubStorage();
  writeKarttapohjaPrefs(storage2, { mini2d: { left: 8, top: -286, width: 200 } });
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef: documentRef2, storage: storage2,
  });
  assert.equal(parseInt(map2.element.style.top, 10), 4, "kokonaan ulkopuolella oleva tallennettu sijainti palautuu oletukseen latauksessa");
  map2.destroy();
});

test("korjauskierros 4b: Koko-napit eivät rajaa leveyttä — alle 100 px ja yli 40 % pysyvät", () => {
  const documentRef = stubDocument();
  documentRef.defaultView.innerWidth = 886;
  documentRef.defaultView.innerHeight = 1920;
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  const storage = stubStorage();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  const panel = map.element;
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  assert.equal(parseInt(panel.style.width, 10), 200, "oletusleveys 200");
  // Pienennys: 200 -> 160 -> 128 -> 102 -> 82 (alle 100 px, aiempi min).
  tools["size-minus"].click();
  tools["size-minus"].click();
  tools["size-minus"].click();
  tools["size-minus"].click();
  assert.equal(parseInt(panel.style.width, 10), 82, "alle 100 px pysyy");
  // Suurennus 82:sta (7 klikkausta): 82 -> 103 -> 129 -> 161 -> 201
  // -> 251 -> 314 -> 393. 40 % 886 px:stä on 354 — 393 ylittää sen.
  for (let i = 0; i < 7; i++) tools["size-plus"].click();
  assert.equal(parseInt(panel.style.width, 10), 393, "yli 40 % isännästä pysyy");
  const prefs = readKarttapohjaPrefs(storage);
  assert.equal(prefs.mini2d.width, 393, "valittu leveys tallentui prefseihin");
  map.destroy();
  // Tallennettu leveys palaa latauksessa sellaisenaan (ei [132, 280] -rajausta).
  const documentRef2 = stubDocument();
  documentRef2.defaultView.innerWidth = 886;
  documentRef2.defaultView.innerHeight = 1920;
  const origCreate2 = documentRef2.createElement;
  documentRef2.createElement = (tag) => {
    const el = origCreate2(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  const storage2 = stubStorage();
  writeKarttapohjaPrefs(storage2, { mini2d: { left: 8, top: 4, width: 393 } });
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef: documentRef2, storage: storage2,
  });
  assert.equal(parseInt(map2.element.style.width, 10), 393, "tallennettu leveys palaa sellaisenaan latauksessa");
  map2.destroy();
});

test("korjauskierros 4: laajennettu paneeli näyttää kartan — canvas näkyvissä, paneeli mahtuu", () => {
  const documentRef = stubDocument();
  documentRef.defaultView.innerWidth = 886;
  documentRef.defaultView.innerHeight = 1920;
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  // Yhden rivin tunniste (alareuna 76) + #controls (katto 1796).
  documentRef.querySelector = (sel) => {
    if (sel === "#hud") return { getBoundingClientRect: () => ({ bottom: 76 }) };
    if (sel === "#controls") return { getBoundingClientRect: () => ({ top: 1796 }) };
    return null;
  };
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
  });
  const panel = map.element;
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  tools["toggle-expand"].click();
  assert.equal(map.getState().expanded, true, "laajennettu");
  const body = panel.children.find((c) => c.children.some((k) => k.dataset?.tool === "canvas-wrap"));
  const wrap = body.children.find((c) => c.dataset?.tool === "canvas-wrap");
  const canvas = wrap.children.find((c) => c.tagName === "CANVAS");
  assert.notEqual(body.style.display, "none", "body näkyvissä laajennetussa — kartta ei saa puuttua");
  assert.equal(canvas.style.height, "auto", "kartta täydellä korkeudella, ei rajattuna");
  assert.equal(parseInt(panel.style.top, 10), 4, "oletus-top aivan ruudun yläreunassa (korjauskierros 4b)");
  assert.ok(4 + 220 <= 1796 - 8, "paneeli mahtuu #controls-rivin yläpuolelle");
  map.destroy();
  // Matalalle tallennettu sijainti (Mikan kuvakaappaus, top ~1180):
  // kartta näkyy yhä, paneeli mahtuu katon alle. Uusi stub-dokumentti,
  // jotta toisen kartan napit eivät sekoitu ensimmäisen kanssa.
  const documentRef2 = stubDocument();
  documentRef2.defaultView.innerWidth = 886;
  documentRef2.defaultView.innerHeight = 1920;
  const origCreate2 = documentRef2.createElement;
  documentRef2.createElement = (tag) => {
    const el = origCreate2(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  documentRef2.querySelector = (sel) => {
    if (sel === "#hud") return { getBoundingClientRect: () => ({ bottom: 76 }) };
    if (sel === "#controls") return { getBoundingClientRect: () => ({ top: 1796 }) };
    return null;
  };
  const storage2 = stubStorage();
  writeKarttapohjaPrefs(storage2, { mini2d: { left: 8, top: 1180, width: 200 } });
  const map2 = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef: documentRef2, storage: storage2,
  });
  const panel2 = map2.element;
  const tools2 = Object.fromEntries(documentRef2.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  tools2["toggle-expand"].click();
  const body2 = panel2.children.find((c) => c.children.some((k) => k.dataset?.tool === "canvas-wrap"));
  const wrap2 = body2.children.find((c) => c.dataset?.tool === "canvas-wrap");
  const canvas2 = wrap2.children.find((c) => c.tagName === "CANVAS");
  assert.notEqual(body2.style.display, "none", "body näkyvissä matalallakin tallennetulla topilla");
  assert.equal(canvas2.style.height, "auto", "kartta täydellä korkeudella matalallakin topilla");
  assert.ok(parseInt(panel2.style.top, 10) + 220 <= 1796 - 8, "paneeli mahtuu katon alle matalallakin topilla");
  map2.destroy();
});

test("koko ruudun 2D:n rajat layout-pikseleinä (zoom)", () => {
  // HUD 180 visuaalista px, controls 560, zoom 2x, näkyvä
  // alue y 50..450 -> top 148, bottom 128.
  assert.deepEqual(
    karttapohjaFullscreenBounds(180, 560, { top: 50, scale: 2, height: 400 }),
    { top: 148, bottom: 128 });
  assert.deepEqual(
    karttapohjaFullscreenBounds(180, 560, null),
    { top: 188, bottom: 216 });
});

test("kävelysuunta: yksikkövektori + etäisyys, perillä null", () => {
  assert.equal(KARTTAPOHJA_WALK_ARRIVE_M, 0.5);
  // 2026-12-23, selaintarkistus: 500 ms oli liian lyhyt harkitulle
  // napautukselle — pitkä painallus nyt 800 ms; tuplanapautus
  // 700 ms (korjauskierros, kohta D: 500 ms oli liian tiukka
  // tuplanapautukselle, se asetti suuntiman vaihtamisen sijaan).
  assert.equal(KARTTAPOHJA_LONG_PRESS_MS, 800);
  assert.equal(KARTTAPOHJA_DOUBLE_TAP_MS, 700);
  assert.equal(KARTTAPOHJA_DRAG_MOVE_PX, 12);
  assert.deepEqual(karttapohjaWalkDirection(0, 0, 3, 4), { x: 0.6, z: 0.8, distanceM: 5 });
  assert.equal(karttapohjaWalkDirection(0, 0, 0.3, 0), null, "alle 0,5 m: perillä");
  assert.equal(karttapohjaWalkDirection(10, 10, 10, 10), null, "sama piste: perillä");
  const d = karttapohjaWalkDirection(20, 46, 0, -6);
  assert.ok(Math.abs(Math.hypot(d.x, d.z) - 1) < 1e-9, "yksikkövektori");
  assert.ok(Math.abs(d.distanceM - 55.7) < 0.05, "etäisyys ~55,7 m");
});

test("karttapohjaSnapWalkTarget: kristalli 4 m sisällä vetää, kauempi ei (korjauskierros 5)", () => {
  // Minikartta on ~200 px 330 m kaupungille, joten napautus
  // kristallitimanttiin voi osua metrejä ohi; magneetti saa
  // taikurin kävelemään kristallin luo (2,5 m keräyssäde).
  const target = { x: 10, z: 10 };
  const crystals = [
    { x: 13, z: 10, state: "field" },      // 3 m
    { x: 10, z: 14, state: "field" },      // 4 m
    { x: 20, z: 10, state: "field" },      // 10 m
    { x: 11, z: 10, state: "carried" },    // 1 m mutta kannettu
    { x: 10, z: 11, state: "delivered" },  // 1 m mutta palautettu
  ];
  assert.deepEqual(karttapohjaSnapWalkTarget(target, crystals), { x: 13, z: 10 }, "lähin kenttäkristalli 3 m vetää");
  // Rajalla: tasan 4 m sisällä -> magneetti; 5 m -> muuttumaton (sama viite).
  assert.deepEqual(karttapohjaSnapWalkTarget(target, [{ x: 10, z: 14, state: "field" }]), { x: 10, z: 14 }, "tasan 4 m vetää");
  assert.equal(karttapohjaSnapWalkTarget(target, [{ x: 10, z: 15, state: "field" }]), target, "5 m ei vedä");
  // Ei kenttäkristalleja -> muuttumaton (sama viite).
  assert.equal(karttapohjaSnapWalkTarget(target, []), target, "ei kristalleja");
  assert.equal(karttapohjaSnapWalkTarget(target, [{ x: 11, z: 10, state: "carried" }]), target, "kannettu ei vedä");
  assert.equal(karttapohjaSnapWalkTarget(target, [{ x: 11, z: 10, state: "delivered" }]), target, "palautettu ei vedä");
  // Lähin voittaa, vaikka kauempi olisi listassa ensin.
  assert.deepEqual(karttapohjaSnapWalkTarget(target, [
    { x: 13, z: 10, state: "field" },
    { x: 11, z: 10, state: "field" },
  ]), { x: 11, z: 10 }, "lähin voittaa");
  // Mukautettu säde.
  assert.equal(karttapohjaSnapWalkTarget(target, [{ x: 13, z: 10, state: "field" }], 2), target, "säde 2 m ei yllä 3 m kristalliin");
  assert.deepEqual(karttapohjaSnapWalkTarget(target, [{ x: 13, z: 10, state: "field" }], 3), { x: 13, z: 10 }, "säde 3 m yltää");
  // Epäkelpo kohde palautuu sellaisenaan.
  assert.equal(karttapohjaSnapWalkTarget(null, crystals), null, "null-kohde");
  assert.equal(karttapohjaSnapWalkTarget(target, null), target, "null-kristallit");
});

test("karttapohjaInvulnerabilityScale: pulssittaa 1 / 0.92 8 Hz vain haavoittumattomana (korjauskierros 5)", () => {
  // Demon vilkkuminen piilotti aiemmin koko taikurin
  // setEnabled:llä (näytti "näkymättömältä"); skaalapulssi
  // pitää hänet näkyvissä.
  assert.equal(karttapohjaInvulnerabilityScale({ invulnerable: false, nowSec: 0.1 }), 1, "ei haavoittumaton");
  assert.equal(karttapohjaInvulnerabilityScale({ invulnerable: true, nowSec: NaN }), 1, "nowSec ei äärellinen");
  assert.equal(karttapohjaInvulnerabilityScale({ invulnerable: true, nowSec: undefined }), 1, "nowSec puuttuu");
  assert.equal(karttapohjaInvulnerabilityScale({}), 1, "tyhjä");
  assert.equal(karttapohjaInvulnerabilityScale(), 1, "ei argumenttia");
  // 8 Hz: jakso 0,125 s; 0–0,125 s -> 1, 0,125–0,25 s -> 0.92.
  assert.equal(karttapohjaInvulnerabilityScale({ invulnerable: true, nowSec: 0 }), 1);
  assert.equal(karttapohjaInvulnerabilityScale({ invulnerable: true, nowSec: 0.06 }), 1);
  assert.equal(karttapohjaInvulnerabilityScale({ invulnerable: true, nowSec: 0.125 }), 0.92);
  assert.equal(karttapohjaInvulnerabilityScale({ invulnerable: true, nowSec: 0.2 }), 0.92);
  assert.equal(karttapohjaInvulnerabilityScale({ invulnerable: true, nowSec: 0.25 }), 1);
  // Vuorottelu usean jakson yli.
  const seq = [0, 0.125, 0.25, 0.375, 0.5].map((t) => karttapohjaInvulnerabilityScale({ invulnerable: true, nowSec: t }));
  assert.deepEqual(seq, [1, 0.92, 1, 0.92, 1], "vuorottelee 8 Hz");
});

test("paneeli: pitkä painallus (~800 ms) lähettää kävelemään kohteeseen", async () => {
  const documentRef = stubDocument();
  const walkTargets = [];
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getWizard: () => ({ x: 20, z: 46 }),
    onWalkTarget: (target) => walkTargets.push(target),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  canvas.fire("pointerdown", { offsetX: 330, offsetY: 290, clientX: 330, clientY: 290, button: 0 });
  assert.deepEqual(walkTargets, [], "ajastin ei laukea heti");
  await new Promise((r) => setTimeout(r, KARTTAPOHJA_LONG_PRESS_MS + 50));
  assert.deepEqual(walkTargets, [{ x: 0, z: -6 }], "pitkä painallus: kohde (0, -6)");
  assert.ok(map.getState().bearing, "suuntima asetettu");
  // Demo ilmoittaa kävelyn: lukema näyttää tilan.
  map.setWalking(true);
  assert.equal(map.getState().walking, true);
  assert.deepEqual(map.getState().walkTarget, { x: 0, z: -6 });
  assert.equal(tools["bearing-label"].textContent, "Suuntima: N 339° · 56 m · Kävelee kohteeseen");
  map.setWalking(false);
  assert.equal(tools["bearing-label"].textContent, "Suuntima: N 339° · 56 m");
  // Nosto pitkän painalluksen jälkeen ei laukaise napautusta.
  canvas.fire("pointerup", { offsetX: 330, offsetY: 290, clientX: 330, clientY: 290, button: 0 });
  assert.equal(map.getState().swapped, false, "pitkä painallus ei vaihda näkymiä");
  assert.deepEqual(walkTargets, [{ x: 0, z: -6 }], "nosto ei peruuta kävelyä");
  map.destroy();
});

test("paneeli: veto siirtää 3D-kameraa, ei aseta kohdetta eikä kävele", async () => {
  const documentRef = stubDocument();
  const walkTargets = [];
  const pans = [];
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getWizard: () => ({ x: 20, z: 46 }),
    onWalkTarget: (target) => walkTargets.push(target),
    onMapPanTo: (x, z) => pans.push([x, z]),
  });
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  canvas.fire("pointerdown", { offsetX: 330, offsetY: 290, clientX: 330, clientY: 290, button: 0 });
  // Alle kynnyksen (5 px): ei vielä vetoa.
  canvas.fire("pointermove", { offsetX: 335, offsetY: 290, clientX: 335, clientY: 290, button: 0 });
  assert.deepEqual(pans, [], "alle 12 px: ei vetoa");
  // Yli kynnyksen: veto alkaa, kohde on vedetyn pisteen alla.
  canvas.fire("pointermove", { offsetX: 370, offsetY: 290, clientX: 370, clientY: 290, button: 0 });
  assert.equal(pans.length, 1, "veto kutsuu onMapPanToa");
  assert.ok(pans[0][0] > 0 && Math.abs(pans[0][1] - (-6)) < 1, "kohde kartan keskipisteen itäpuolella");
  assert.equal(map.getState().bearing, null, "veto ei aseta suuntimaa");
  canvas.fire("pointerup", { offsetX: 370, offsetY: 290, clientX: 370, clientY: 290, button: 0 });
  assert.equal(map.getState().bearing, null, "vedon nosto ei aseta suuntimaa");
  // Vedon peruuttama pitkä painallus ei laukea myöhemminkään.
  await new Promise((r) => setTimeout(r, KARTTAPOHJA_LONG_PRESS_MS + 50));
  assert.deepEqual(walkTargets, [], "veto peruutti pitkän painalluksen ajastimen");
  map.destroy();
});

test("paneeli: napautus peruuttaa käynnissä olevan kävelyn", () => {
  const documentRef = stubDocument();
  const walkTargets = [];
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getWizard: () => ({ x: 20, z: 46 }),
    onWalkTarget: (target) => walkTargets.push(target),
  });
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  map.setWalking(true);
  tapCanvas(canvas, 330, 290);
  assert.deepEqual(walkTargets, [null], "napautus -> onWalkTarget(null)");
  map.destroy();
});

test("eleet: pidon eteneminen 0..1 ja suuntimarivi ei siirrä canvasta", () => {
  // Pito: 0 ms -> 0, puolet kynnyksestä -> 0,5, kynnys -> 1, yli -> 1.
  assert.equal(karttapohjaHoldProgress(0), 0);
  assert.equal(karttapohjaHoldProgress(400), 0.5);
  assert.equal(karttapohjaHoldProgress(800), 1);
  assert.equal(karttapohjaHoldProgress(1600), 1);
  assert.equal(karttapohjaHoldProgress(-10), 0);
  // Suuntimarivi (2026-12-23): LAAJENNETUSSA rivi on aina
  // samassa paikassa (visibility), jotta tuplanapautuksen
  // toinen napautus ja veto osuvat canvakselle eivätkä rivin
  // päälle. Minissä rivi on piilossa (display:none) ja
  // suuntima näkyy kartan päällä olevassa kuplassa —
  // canvas ei siirry kummassakaan tilassa (minikartta-pienennys).
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
    getWizard: () => ({ x: 20, z: 46 }),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  // Minissä: rivi piilossa, kupla piilossa ilman kohdetta.
  assert.equal(tools["bearing-row"].style.display, "none", "rivi piilossa minissä");
  assert.equal(tools["bearing-pill"].style.display, "none", "kupla piilossa ilman kohdetta");
  assert.equal(map.getState().compassDeg, 0, "kompassi diagissa (kamera pohjoiseen)");
  tapCanvas(canvas, 330, 290);
  assert.equal(tools["bearing-pill"].style.display, "", "kupla näkyy minissä kohteen asetuksen jälkeen");
  assert.equal(tools["bearing-row"].style.display, "none", "rivi pysyy piilossa minissä");
  // Laajennetussa sama kohde näkyy rivissä, joka varaa tilan.
  tools["toggle-expand"].click();
  assert.equal(tools["bearing-row"].style.display, "flex", "rivi vie tilan laajennetussa");
  assert.equal(tools["bearing-row"].style.visibility, "visible", "kohde asetettu: rivi näkyy");
  assert.equal(tools["bearing-pill"].style.display, "none", "kupla piilossa laajennetussa");
  tools["bearing-clear"].click();
  assert.equal(tools["bearing-row"].style.visibility, "hidden", "tyhjennys piilottaa rivin");
  assert.equal(tools["bearing-row"].style.display, "flex", "display yhä flex tyhjennyksen jälkeen");
  map.destroy();
});

test("drawKarttapohjaMap: pidon rengas piirtyy vain painalluksen aikana", () => {
  const layers = { base: {}, tracks: {}, park: {} };
  const ctx = recordingCtx();
  drawKarttapohjaMap(ctx, { width: W, height: H, layers, hold: { x: 100, y: 100, progress: 0.5 } });
  const ring = ctx.calls.arcs.find((a) => a[0] === 100 && a[1] === 100 && a[2] === 18);
  assert.ok(ring, "rengas (100, 100, r 18) piirtyy");
  assert.ok(Math.abs(ring[3] - (-Math.PI / 2)) < 1e-9, "rengas alkaa ylhäältä");
  assert.ok(Math.abs(ring[4] - Math.PI / 2) < 1e-9, "puolikas rengas 50 % pidolla");
  const ctx2 = recordingCtx();
  drawKarttapohjaMap(ctx2, { width: W, height: H, layers });
  assert.deepEqual(ctx2.calls.arcs, [], "ilman pitoa ei renkaita");
  const ctx3 = recordingCtx();
  drawKarttapohjaMap(ctx3, { width: W, height: H, layers, hold: { x: 100, y: 100, progress: 0 } });
  assert.deepEqual(ctx3.calls.arcs, [], "0 % pito: ei rengasta");
});

test("paneeli: #controls-katto — korkea paneeli kutistaa canvasta, joystick ei jää taakse", () => {
  // Kapea puhelin 390×844: HUD 180, controls 560, katto 560.
  // Paneeli tallennettu matalalle (top 188, käytettävissä 364 px):
  // paneeli 200×420 (canvas 176) on liian korkea — canvas
  // rajataan 160 px:iin (minikartta: kartta ei koskaan kutistu
  // juovaksi, aiempi minimi 48 px). Oletus-top on nyt 4
  // (korjauskierros 4b), joten katon raja testataan tallennetulla
  // matalalla sijainnilla, joka säilyy sellaisenaan.
  const documentRef = stubDocument();
  documentRef.defaultView.innerWidth = 390;
  documentRef.defaultView.innerHeight = 844;
  documentRef.querySelector = (sel) => {
    if (sel === "#hud") return { getBoundingClientRect: () => ({ bottom: 180 }) };
    if (sel === "#controls") return { getBoundingClientRect: () => ({ top: 560 }) };
    return null;
  };
  const storage = stubStorage();
  writeKarttapohjaPrefs(storage, { mini2d: { left: 8, top: 188, width: 200 } });
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage,
  });
  assert.equal(map.element.style.top, "188px", "tallennettu matala sijainti säilyy");
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  map.element.getBoundingClientRect = () => ({ width: 200, height: 420, left: 8, top: 188 });
  canvas.getBoundingClientRect = () => ({ width: 200, height: 176, left: 8, top: 250 });
  documentRef.defaultView.fire("resize");
  assert.equal(canvas.style.height, "160px", "canvas ei kutistu alle 160 px:n");
  assert.equal(canvas.style.width, "auto", "kuvasuhde säilyy (width auto)");
  // Mahtuva paneeli (300 px) ei rajaudu: canvas takaisin täyteen.
  map.element.getBoundingClientRect = () => ({ width: 200, height: 300, left: 8, top: 188 });
  canvas.getBoundingClientRect = () => ({ width: 200, height: 176, left: 8, top: 250 });
  documentRef.defaultView.fire("resize");
  assert.equal(canvas.style.height, "auto", "mahtuva paneeli: ei rajausta");
  assert.equal(canvas.style.width, "100%", "leveys takaisin 100 %");
  map.destroy();
});

test("paneeli: #controls-katon puhtaat apurit", () => {
  // Visuaalinen px -> layout-px (zoom 2, näkyvän alueen top 50).
  assert.equal(karttapohjaControlsTopLayout(560, { top: 50, scale: 2 }), 330);
  assert.equal(karttapohjaControlsTopLayout(560, null), 560);
  assert.equal(karttapohjaControlsTopLayout(null), null);
  // Mahtuu: null. Liian korkea: canvasin korkeus, jolla mahtuu.
  assert.equal(karttapohjaPanelCanvasHeight({
    panelHeight: 300, canvasHeight: 176, canvasFullHeight: 176, floorTop: 188, controlsTop: 560,
  }), null);
  assert.equal(karttapohjaPanelCanvasHeight({
    panelHeight: 420, canvasHeight: 176, canvasFullHeight: 176, floorTop: 188, controlsTop: 560,
  }), 160, "364 käytettävissä - 244 muuta riviä = 120, mutta minimi 160 px");
  // Rajattu canvas ei heiluta tulosta: mitattu korkeus on jo
  // rajatun canvasin, täysi lasketaan kuvasuhteesta.
  assert.equal(karttapohjaPanelCanvasHeight({
    panelHeight: 364, canvasHeight: 120, canvasFullHeight: 176, floorTop: 188, controlsTop: 560,
  }), 160, "rajoitettu tila pysyy samana (minimi 160 px)");
  assert.equal(karttapohjaPanelCanvasHeight({
    panelHeight: 420, canvasHeight: 176, canvasFullHeight: 176, floorTop: 188, controlsTop: null,
  }), null, "ilman controls-mittausta ei rajausta");
  assert.equal(karttapohjaPanelCanvasHeight({
    panelHeight: 420, canvasHeight: 176, canvasFullHeight: 176, floorTop: 188, controlsTop: 300,
  }), 160, "minimi 160 px (kartta ei juovaksi)");
});

test("paneeli: nipistyszoom — zoom ei siirrä paneelia, avausnappi pysyy näkyvissä, prefsit eivät muutu (korjauskierros 4b)", () => {
  // Korjauskierros 4b (Mika 2026-12-24 09:17 — "kirjaimellisesti"):
  // zoom/scroll EI saa siirtää paneelia — sijainti on käyttäjän
  // valinta myös zoomattuna. Aiempi rajaus näkyvään alueeseen
  // poistettiin: paneeli jää siihen minne käyttäjä sen jätti,
  // vaikka se menisi zoomatun näkymän ulkopuolelle. Vain
  // avausnappi (🗺 Kartta) rajataan yhä näkyvään alueeseen.
  const documentRef = stubDocument();
  const storage = stubStorage();
  const vv = stubElement("visualviewport");
  vv.offsetLeft = 400; vv.offsetTop = 100; vv.width = 400; vv.height = 300; vv.scale = 2;
  documentRef.defaultView.visualViewport = vv;
  const host = stubElement("div");
  const map = createSenatintoriKarttapohjaMap({
    host, world: fakeWorld(), documentRef, storage,
  });
  const reopen = documentRef.elements.find((el) => el.textContent === "🗺 Kartta");
  // Luonnissa paneeli jää oletukseen (top 4) — zoom ei siirrä sitä.
  assert.equal(map.element.style.left, "8px", "paneeli jää oletukseen myös zoomattuna");
  assert.equal(map.element.style.top, "4px", "oletus-top 4 myös zoomattuna");
  assert.equal(reopen.style.left, "408px", "avausnappi näkyvissä (400+8)");
  assert.equal(reopen.style.top, "4px", "avausnappi oletus-topissa");
  assert.equal(storage.data["astral.senatintori.karttapohja.map.v1"], undefined, "luonti ei tallenna prefsejä");
  // visualViewport-resize: paneeli EI liiku, prefsit eivät muutu.
  map.element.style.left = "0px";
  vv.fire("resize", {});
  assert.equal(map.element.style.left, "0px", "zoom-muutos ei siirrä paneelia");
  assert.equal(storage.data["astral.senatintori.karttapohja.map.v1"], undefined, "zoom ei tallenna prefsejä");
  // visualViewport-scroll (sivun vieritys zoomattuna): sama.
  vv.fire("scroll", {});
  assert.equal(map.element.style.left, "0px", "vieritys zoomattuna ei siirrä paneelia");
  assert.equal(storage.data["astral.senatintori.karttapohja.map.v1"], undefined, "vieritys ei tallenna prefsejä");
  // Oikea window-resize tallentaa sijainnin sellaisenaan (kotipaikka).
  documentRef.defaultView.fire("resize", {});
  const prefs = JSON.parse(storage.data["astral.senatintori.karttapohja.map.v1"]);
  assert.equal(prefs.left, 0, "window-resize tallentaa sijainnin sellaisenaan");
  map.destroy();
});

test("tuplanapautus (D): dblclick vaihtaa, suoja estää kaksoisvaihdon", () => {
  // 2026-12-23 korjauskierros, kohta D: selaintarkistuksen
  // tuplanapautus asetti suuntiman vaihtamisen sijaan (500 ms
  // ikkuna liian tiukka). Ikkuna on nyt 700 ms, ja dblclick
  // toimii varmistuksena, kun osoitinpohjainen tuplanapautus
  // ei juuri vaihtanut — suoja (lastSwapAt) estää saman
  // napautusparin vaihtamasta kahdesti.
  assert.equal(KARTTAPOHJA_DOUBLE_TAP_MS, 700, "tuplanapautuksen ikkuna 700 ms");
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
    getWizard: () => ({ x: 20, z: 46 }),
  });
  const tools = Object.fromEntries(documentRef.elements.filter((el) => el.dataset?.tool).map((b) => [b.dataset.tool, b]));
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  // dblclick yksin vaihtaa.
  canvas.fire("dblclick", {});
  assert.equal(map.getState().swapped, true, "dblclick vaihtaa");
  // Toinen dblclick heti perään ei vaihda takaisin (suoja).
  canvas.fire("dblclick", {});
  assert.equal(map.getState().swapped, true, "dblclick-suoja estää kaksoisvaihdon");
  // Vaihto takaisin isosta napista, sitten osoitin-tuplanapautus.
  tools["swap"].click();
  assert.equal(map.getState().swapped, false, "vaihto takaisin");
  tapCanvas(canvas, 330, 290);
  tapCanvas(canvas, 330, 290);
  assert.equal(map.getState().swapped, true, "osoitin-tuplanapautus vaihtaa");
  // dblclick saman napautusparin perään ei vaihda takaisin.
  canvas.fire("dblclick", {});
  assert.equal(map.getState().swapped, true, "dblclick tuplanapautuksen perään ei vaihda takaisin");
  map.destroy();
});

test("tuplanapautus (D): pitkä painallus jättää vahvistusrenkaan näkyviin", async () => {
  // 2026-12-23 korjauskierros, kohta D: kultainen täyttörengas
  // ei näkynyt tarkistuksen kuvakaappauksissa — 800 ms pito
  // on liian lyhyt kuvattavaksi. Rengas jää nyt painalluskohtaan
  // täytenä 1,2 s kävelyn alkamisesta.
  const documentRef = stubDocument();
  const map = createSenatintoriKarttapohjaMap({
    host: stubElement("div"), world: fakeWorld(), documentRef, storage: stubStorage(),
    getCamera: () => ({ position: [0, 120, 185], target: [0, 5, -10] }),
    getWizard: () => ({ x: 20, z: 46 }),
  });
  const canvas = documentRef.elements.find((el) => el.tagName === "CANVAS" && el.listeners.pointerdown);
  canvas.getBoundingClientRect = () => ({ width: 660, height: 580, left: 0, top: 0 });
  // Jaettu tallentava konteksti: stubin getContext palauttaa
  // joka kerralla uuden, joten jaettu konteksti on asetettava
  // itse, jotta piirretty rengas on luettavissa.
  const shared = recordingCtx();
  canvas.getContext = () => shared;
  canvas.fire("pointerdown", { offsetX: 330, offsetY: 290, clientX: 330, clientY: 290, button: 0 });
  // 800 ms pito + päivitysväli 250 ms: odota, että pitkä
  // painallus laukeaa ja rengas piirretään.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const fullRing = shared.calls.arcs.some(([x, y, r, start, end]) => r === 18 && Math.abs((end - start) - Math.PI * 2) < 1e-9);
  assert.ok(fullRing, "täysi (progress 1) vahvistusrengas piirrettiin pitopainalluksen jälkeen");
  canvas.fire("pointerup", { offsetX: 330, offsetY: 290, clientX: 330, clientY: 290, button: 0 });
  map.destroy();
});

test("minimoitu apuikkuna (E): raahaus ylös siirtää ikkunaa ja +-nappi palauttaa kartan", () => {
  // Mika 2026-12-23 19:21 (vanha esikatselu): minimoitu ikkuna
  // ei mennyt ylemmäksi raahaamalla eikä kartta palannut
  // "+"-napista. Nykyisellä koodilla molemmat toimivat —
  // testi lukitsee käyttäytymisen.
  const documentRef = stubDocument();
  documentRef.defaultView.innerWidth = 390;
  documentRef.defaultView.innerHeight = 844;
  const origCreate = documentRef.createElement;
  documentRef.createElement = (tag) => {
    const el = origCreate(tag);
    el.getBoundingClientRect = () => ({
      width: parseInt(el.style.width, 10) || 200,
      height: 220, left: 0, top: 0,
    });
    return el;
  };
  documentRef.querySelector = (sel) => {
    if (sel === "#hud") return { getBoundingClientRect: () => ({ bottom: 180 }) };
    if (sel === "#controls") return { getBoundingClientRect: () => ({ top: 560 }) };
    return null;
  };
  const host = stubElement("div");
  host.getBoundingClientRect = () => ({ width: 390, height: 844, left: 0, top: 0 });
  const storage = stubStorage();
  writeKarttapohjaPrefs(storage, { mini2d: { left: 200, top: 450, width: 200 }, minimized: true });
  const map = createSenatintoriKarttapohjaMap({ host, world: fakeWorld(), documentRef, storage });
  const panel = map.element;
  assert.equal(map.getState().minimized, true, "minimoitu latauksessa");
  const top0 = parseInt(panel.style.top, 10);
  assert.equal(top0, 450, "tallennettu top 450 palautuu");
  const body = panel.children.find((c) => c.children.some((k) => k.dataset?.tool === "canvas-wrap"));
  assert.equal(body.style.display, "none", "runko piilossa minimoidussa");
  // Raahaus otsikosta ylös: top pienenee, rajaus HUD:n alle.
  const header = panel.children[0];
  header.fire("pointerdown", { clientX: 250, clientY: top0 + 10, target: header, preventDefault: () => {} });
  documentRef.defaultView.fire("pointermove", { clientX: 250, clientY: top0 + 10 - 200 });
  documentRef.defaultView.fire("pointerup", {});
  const top1 = parseInt(panel.style.top, 10);
  assert.ok(top1 < top0, `raahaus ylös siirsi ikkunaa (${top0} -> ${top1})`);
  assert.ok(top1 >= 188, `raahaus ei vienyt HUD:n alle (top ${top1} >= 188)`);
  assert.equal(readKarttapohjaPrefs(storage).mini2d.top, top1, "sijainti tallentui");
  // "+"-nappi (otsikossa, ei zoom-nappi) palauttaa kartan.
  const plusButton = header.children.find((el) => el.tagName === "BUTTON" && el.textContent === "+");
  assert.ok(plusButton, '"+-nappi on otsikossa minimoidussa');
  plusButton.click();
  assert.equal(map.getState().minimized, false, "kartta palautui +-napista");
  assert.notEqual(body.style.display, "none", "runko näkyy palautuksen jälkeen");
  map.destroy();
});

// --- Korjauskierros 3 -------------------------------------------------------

test("joystick: vastekäyrä — kuollut alue + lyhyt veto liikuttaa (kohta l)", () => {
  assert.equal(karttapohjaJoystickResponse(0), 0, "levossa 0");
  assert.equal(karttapohjaJoystickResponse(0.1), 0, "alle 0,15 ei liikettä (kuollut alue)");
  assert.equal(karttapohjaJoystickResponse(0.14), 0, "0,14 yhä kuollut");
  // Lyhyt veto 0,2 -> vaste ~0,29: 0,29 × 2,2 m/s ≈ 0,64 m/s,
  // eli 0,3 s vedolla ~0,2 m (ennen: 0,2 × 2,2 = 0,44 m/s -> 0,13 m,
  // joka pyöristyi 0 m:iin tarkistajan luvussa).
  const r02 = karttapohjaJoystickResponse(0.2);
  assert.ok(r02 >= 0.25 && r02 < 0.35, `0,2 -> ${r02.toFixed(2)} (vähintään 0,25)`);
  const r05 = karttapohjaJoystickResponse(0.5);
  assert.ok(r05 > 0.5 && r05 < 0.65, `0,5 -> ${r05.toFixed(2)}`);
  assert.equal(karttapohjaJoystickResponse(1), 1, "täysi veto = 1");
  assert.equal(karttapohjaJoystickResponse(1.5), 1, "yli 1 rajataan");
  // Monotoninen: isompi veto = isompi vaste.
  let prev = 0;
  for (let m = 0; m <= 1.01; m += 0.05) {
    const r = karttapohjaJoystickResponse(m);
    assert.ok(r >= prev, `vaste kasvaa (${m.toFixed(2)} -> ${r.toFixed(2)})`);
    prev = r;
  }
});

test("kamera: seurantasäde 6–15 m latauksen jälkeen (kohta d)", () => {
  // Tarkistaja mittasi 2–3 m, vaikka kierros 2 asetti 9 m —
  // sädettä ei rajattu missään. Seurantatilassa rajat 6–15 m.
  const follow = (radius) => karttapohjaCameraSafety({
    beta: Math.PI / 3, radius, target: [20, 1, 46],
    wizard: { x: 20, z: 46 }, minRadius: 6, maxRadius: 15,
  });
  assert.equal(follow(9).radius, 9, "9 m säilyy");
  assert.equal(follow(2).radius, 6, "2 m nostetaan 6 m:iin");
  assert.equal(follow(30).radius, 15, "30 m lasketaan 15 m:iin");
  // Vapaa katselu (ei seurantaa): rajat 1–300 m säilyvät.
  const free = karttapohjaCameraSafety({
    beta: Math.PI / 3, radius: 2, target: [20, 1, 46], wizard: { x: 20, z: 46 },
  });
  assert.equal(free.radius, 2, "vapaa katselu: 2 m sallittu");
});

test("POV: kohde rajataan maan yläpuolelle + kartan sisälle (kohta g)", () => {
  const eye = { x: 20, y: 1.6, z: 46 };
  // Katse alas jyrkästi: kohde maan alle -> y nostetaan 0,3 m:iin.
  const down = karttapohjaPovCameraClamp({
    wizard: eye, target: [20, 1.6 - 9.3, 46 - 3.5],
  });
  assert.ok(down.target[1] >= 0.3, `kohde y ${down.target[1]} >= 0,3`);
  assert.ok(down.distance < 10, `etäisyys lyheni (${down.distance.toFixed(1)} < 10)`);
  // Katse kartan ulkopuolelle (itään x 200) -> x rajataan 165:een.
  const east = karttapohjaPovCameraClamp({
    wizard: eye, target: [200, 1.6, 46],
  });
  assert.equal(east.target[0], 165, "kohde x rajataan kartan reunaan");
  // Normaali katse: ei muutosta.
  const ok = karttapohjaPovCameraClamp({
    wizard: eye, target: [20, 1.6, 36],
  });
  assert.deepEqual(ok.target, [20, 1.6, 36], "vapaa kohde säilyy");
  assert.equal(ok.distance, 10, "etäisyys 10 m");
  // Ääriraahaus joka suuntaan: kohde pysyy aina rajoissa.
  for (const [tx, ty, tz] of [[-500, -50, -500], [500, 100, 500], [0, -100, 0], [20, 50, 46]]) {
    const c = karttapohjaPovCameraClamp({ wizard: eye, target: [tx, ty, tz] });
    assert.ok(c.target[1] >= 0.3, `y >= 0,3 (${tx},${ty},${tz})`);
    assert.ok(c.target[0] >= -165 && c.target[0] <= 165, `x rajoissa (${tx})`);
    assert.ok(c.target[2] >= -151 && c.target[2] <= 139, `z rajoissa (${tz})`);
  }
});

test("kamera: pylväs kameran ja taikurin välissä tunnistetaan (kohta b)", () => {
  const poles = [{ x: 24, z: 33.5, r: 0.13, y0: 0, h: 4.3 }]; // lamp:11
  // Kamera etelästä (z 45), taikuri pohjoisessa (z 20): pylväs välissä.
  const blocked = karttapohjaCameraOcclusion({
    camera: [24, 3, 45], wizard: { x: 24, y: 1.1, z: 20 }, poles,
  });
  assert.ok(blocked, "pylväs välissä -> peitto");
  assert.ok(blocked.t > 0 && blocked.t < 1, `peitto matkalla (t=${blocked.t.toFixed(2)})`);
  // Pylväs sivussa (x 30): ei peittoa.
  assert.equal(karttapohjaCameraOcclusion({
    camera: [24, 3, 45], wizard: { x: 24, y: 1.1, z: 20 },
    poles: [{ x: 30, z: 33.5, r: 0.13, y0: 0, h: 4.3 }],
  }), null, "sivussa oleva pylväs ei peitä");
  // Pylväs taikurin takana (z 10): ei peittoa.
  assert.equal(karttapohjaCameraOcclusion({
    camera: [24, 3, 45], wizard: { x: 24, y: 1.1, z: 20 },
    poles: [{ x: 24, z: 10, r: 0.13, y0: 0, h: 4.3 }],
  }), null, "taikurin takana oleva pylväs ei peitä");
  // Matala pylväs (h 0,5) näkölinjan alapuolella: ei peittoa.
  assert.equal(karttapohjaCameraOcclusion({
    camera: [24, 3, 45], wizard: { x: 24, y: 1.1, z: 20 },
    poles: [{ x: 24, z: 33.5, r: 0.13, y0: 0, h: 0.5 }],
  }), null, "matala pylväs ei yllä näkölinjalle");
  // Terassin lamppu (y0 7,25): peittää vain terassilla olevan taikurin.
  const terracePole = [{ x: -30.5, z: -56.4, r: 0.09, y0: 7.25, h: 3.6 }];
  assert.ok(karttapohjaCameraOcclusion({
    camera: [-30.5, 10, -40], wizard: { x: -30.5, y: 8.35, z: -60 }, poles: terracePole,
  }), "terassin lamppu peittää terassin taikurin");
  assert.equal(karttapohjaCameraOcclusion({
    camera: [24, 3, 45], wizard: { x: 24, y: 1.1, z: 20 }, poles: terracePole,
  }), null, "terassin lamppu ei peitä torin taikuria");
});

test("camera radius cap is immediate when occluded and smooth when clear", () => {
  assert.equal(karttapohjaCameraRadiusStep(165, 165, 18), 18,
    "occlusion cap applies in one frame, not over ~1.5 seconds");
  assert.equal(karttapohjaCameraRadiusStep(20, 165, null), 27.25,
    "clear camera eases outward by 5 percent per frame");
});
