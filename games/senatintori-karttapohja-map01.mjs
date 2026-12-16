/**
 * Senaatintori-karttapohjan apuikkuna (vaihe 1).
 *
 * Sama karttapohja, eri näkymä: päänäkymä näyttää kirjaston 3D:nä,
 * tämä ikkuna näyttää saman datan ylhäältä 2D-projektiona
 * (ortografinen, pohjoinen ylös). Pohja on Seikan dragon-map01.mjs
 * (tuotannossa todistettu raahattava/pienennettävä ikkuna + sama
 * D14B-geometria syöttää 3D:n ja 2D:n); koon muutos on uusi
 * vaatimus, jota Seikan ikkunassa ei ole.
 *
 * 2D-näkymä on projektio 3D-geometriasta (x,z-taso), ei erillinen
 * piirretty kartta: pohja esirenderöidään kerran kirjaston
 * faces()-kolmioista offscreen-canvasiin (kerroksittain:
 * pohja / kiskot / puisto, jotta kerrokset voi piilottaa), ja
 * päälle piirretään joka päivityksellä kameramerkki +
 * katselusuunta sekä valinnainen 9×9-ruudukko.
 *
 * Kristalleja ei näytetä tässä ikkunassa (korjauskierros
 * 2026-12-15, kohta 6): data jää kirjastoon, mutta näkymä ei
 * piirrä niitä eikä HUD ilmoita niitä.
 *
 * Ohjaimet: ikkuna näyttää oletuksena vain pienen zoom-klusterin
 * (+/−); muut ohjaimet (kerrokset, kameranäkymät) näkyvät vain
 * kun ikkunaa osoitetaan, siinä on näppäimistön kohdistus tai
 * ⋯-nappi on kiinnittänyt ne näkyviin (korjauskierros, kohta 7).
 *
 * Ei peliä tässä ikkunassa: ei pitkää painallusta, ei hahmon
 * ohjausta — vain kartan katselu + 3D-kameran ohjaus
 * (näkymät "Torin keskeltä" / "Kirkolta" / "Ylhäältä", Palauta).
 */
import { createSenatintori } from "./astral-world-senatintori01.mjs";

export const KARTTAPOHJA_MAP_BOUNDS = Object.freeze({ minX: -165, maxX: 165, minZ: -151, maxZ: 139 });
export const KARTTAPOHJA_MAP_PREFS_KEY = "astral.senatintori.karttapohja.map.v1";
export const KARTTAPOHJA_MAP_CANVAS_WIDTH = 660;
export const KARTTAPOHJA_MAP_CANVAS_HEIGHT = 580;

// Kameramerkin koko 2D-kartalla (canvas-pikseleinä, 660×580):
// aiempi 5 px piste + 14 px viiva oli ~1 px näytöllä, kun 150 px
// leveä ikkuna skaalaa canvasin 0,23-kertaiseksi — merkki ei
// erottunut lainkaan. Merkki on nyt 46 px kolmio + 7 px piste,
// punainen valkoisella reunalla, ja sen ympärillä puoliläpinäkyvä
// sektori (säde 110 px, kulma 60°), joka erottuu myös vaalealla
// maalla ja vihreällä puistolla.
export const KARTTAPOHJA_MAP_CAMERA_MARKER = Object.freeze({
  coneLength: 46,
  coneHalfAngle: Math.PI / 6,
  coneRadius: 110,
  coneAlpha: 0.35,
  dotRadius: 7,
  color: "#ff453a",
  outline: "#ffffff",
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Oletuskoko/sijainti (Seikan kartan tapaan: pieni, vasen yläkulma).
 * Korjauskierros 4, kohta 6: oletuskoko on LUKITTU — aiemmin se
 * vaihteli latausten välillä (280×290 vs 155×190 px), koska
 * tallennettu leveys (localStorage, aiemman istunnon veto) ja
 * näkymäkohtaiset leveydet (120/132/150) sekoittuivat
 * "oletukseksi". Nyt joka lataus alkaa samasta koosta: 200 px
 * (alle 768 px leveällä näytöllä 132 px, jotta ikkuna mahtuu)
 * ja top 140 px, jotta sivun ylätunniste (#hud, ~120 px)
 * ei peitä ikkunan yläreunaa. Koko muuttuu yhä vedolla ja
 * Koko-napeilla istunnon aikana, mutta sitä ei enää
 * palauteta latausten yli — oletus on aina sama.
 * Pienennetty-tila säilyy vain matalassa maisemanäkymässä. */
export function karttapohjaMapDefaultLayout(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const height = Number.isFinite(viewport.height) ? viewport.height : 768;
  if (width > height && height < 500) return { width: 200, top: 140, minimized: true };
  if (width < 768) return { width: 132, top: 140, minimized: false };
  return { width: 200, top: 140, minimized: false };
}

/** Rajaa ikkunan sijainti isäntään (ei HUD-varaa tässä näkymässä: yläreuna 4). */
export function karttapohjaMapClampPosition(position = {}, viewport = {}, size = {}) {
  const hostWidth = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const hostHeight = Number.isFinite(viewport.height) ? viewport.height : 768;
  const panelWidth = Number.isFinite(size.width) ? size.width : 132;
  const panelHeight = Number.isFinite(size.height) ? size.height : 220;
  const left = clamp(Number.isFinite(position.left) ? position.left : 8, 4,
    Math.max(4, hostWidth - panelWidth - 4));
  const top = clamp(Number.isFinite(position.top) ? position.top : 64, 4,
    Math.max(4, hostHeight - panelHeight - 4));
  return { left: Math.round(left), top: Math.round(top) };
}

/** Ikkunan leveyden rajaus: min 100 px, max 40 % isännän leveydestä. */
export function karttapohjaMapClampWidth(width, viewport = {}) {
  const hostWidth = Number.isFinite(viewport.width) ? viewport.width : 1024;
  return Math.round(clamp(Number.isFinite(width) ? width : 150, 100, Math.max(100, hostWidth * 0.4)));
}

export function karttapohjaWorldToMap(x, z, width, height, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  const fx = (x - bounds.minX) / (bounds.maxX - bounds.minX);
  const fz = (z - bounds.minZ) / (bounds.maxZ - bounds.minZ);
  return { x: clamp(fx, 0, 1) * width, y: clamp(fz, 0, 1) * height };
}

export function karttapohjaMapToWorld(mx, my, width, height, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  return {
    x: bounds.minX + clamp(mx / width, 0, 1) * (bounds.maxX - bounds.minX),
    z: bounds.minZ + clamp(my / height, 0, 1) * (bounds.maxZ - bounds.minZ),
  };
}

/** Kameran katselusuunta kartalla: yaw, jolla heading = (dx, dz). */
export function karttapohjaCameraYaw(position, target) {
  const dx = target[0] - position[0];
  const dz = target[2] - position[2];
  if (Math.hypot(dx, dz) < 1e-9) return 0;
  return Math.atan2(dx, -dz);
}

export function karttapohjaHeading(yaw) {
  return { x: Math.sin(yaw), y: -Math.cos(yaw) };
}

export function karttapohjaViewBounds(view = {}, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  const zoom = clamp(Number.isFinite(view.zoom) ? view.zoom : 1, 1, 4);
  const w = (bounds.maxX - bounds.minX) / zoom;
  const h = (bounds.maxZ - bounds.minZ) / zoom;
  const midX = (bounds.minX + bounds.maxX) / 2, midZ = (bounds.minZ + bounds.maxZ) / 2;
  const wantX = Number.isFinite(view.center?.x) ? view.center.x : midX;
  const wantZ = Number.isFinite(view.center?.z) ? view.center.z : midZ;
  const cx = clamp(wantX, bounds.minX + w / 2, bounds.maxX - w / 2);
  const cz = clamp(wantZ, bounds.minZ + h / 2, bounds.maxZ - h / 2);
  return { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - h / 2, maxZ: cz + h / 2 };
}

// Kerrosluokittelu 2D-projektioon: kiskot ja puisto omille
// canvaseilleen, jotta ne voi piilottaa; muu geometria pohjaan.
const TRACK_KINDS = new Set(["tram-bed", "tram-track", "tram-curve-bed", "tram-curve-rail", "tram"]);
const PARK_KINDS = new Set(["park", "park-tree", "tree-trunk", "tree-layer", "tree-canopy", "tree-glow"]);
function layerOf(kind) {
  if (TRACK_KINDS.has(kind)) return "tracks";
  if (PARK_KINDS.has(kind)) return "park";
  return "base";
}

function rgbCss(c) {
  return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
}

function drawFacesOnto(ctx, faces, width, height, bounds, wantLayer) {
  for (const face of faces) {
    if (layerOf(face.kind) !== wantLayer) continue;
    const p0 = karttapohjaWorldToMap(face.v[0][0], face.v[0][2], width, height, bounds);
    const p1 = karttapohjaWorldToMap(face.v[1][0], face.v[1][2], width, height, bounds);
    const p2 = karttapohjaWorldToMap(face.v[2][0], face.v[2][2], width, height, bounds);
    ctx.fillStyle = rgbCss(face.c);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath?.();
    ctx.fill();
  }
}

/**
 * Esirenderöi 2D-pohja kerroksittain. Palauttaa { base, tracks, park }
 * (canvas-elementit, documentRef:llä luodut). Kutsutaan kerran.
 */
export function renderKarttapohjaLayers(documentRef, world, width = KARTTAPOHJA_MAP_CANVAS_WIDTH, height = KARTTAPOHJA_MAP_CANVAS_HEIGHT) {
  const faces = world.faces();
  const layers = {};
  for (const layer of ["base", "tracks", "park"]) {
    const canvas = documentRef.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext?.("2d");
    if (ctx) drawFacesOnto(ctx, faces, width, height, KARTTAPOHJA_MAP_BOUNDS, layer);
    layers[layer] = canvas;
  }
  return layers;
}

/**
 * Piirrä kameramerkki + katselusuunta 2D-kartalle: puoliläpinäkyvä
 * katselusuuntasektori (kärki kameran kohdalla, aukeaa katselun
 * suuntaan, säde selvästi merkkiä pidempi) + punainen kolmio +
 * valkoinen keskipiste punaisella renkaalla. Koko on mitoitettu
 * niin, että merkki erottuu myös 132–150 px leveässä ikkunassa
 * (canvas skaalautuu ~0,23-kertaiseksi).
 */
export function drawKarttapohjaCameraMarker(ctx, {
  width, height, camera, view = {},
  marker = KARTTAPOHJA_MAP_CAMERA_MARKER,
}) {
  if (!camera?.position || !camera?.target) return false;
  const bounds = karttapohjaViewBounds(view);
  const p = karttapohjaWorldToMap(camera.position[0], camera.position[2], width, height, bounds);
  const h = karttapohjaHeading(karttapohjaCameraYaw(camera.position, camera.target));
  const len = marker.coneLength;
  const half = marker.coneHalfAngle;
  // Sektori ensin (alle): puoliläpinäkyvä, 60°, säde 110 px.
  // Pelkkä 46 px kolmio näytti samalta kuin merkki itse, eikä
  // katselusuuntakartiota erottanut (korjauskierros kohta 2).
  const headingAngle = Math.atan2(h.y, h.x);
  ctx.save?.();
  ctx.globalAlpha = marker.coneAlpha;
  ctx.fillStyle = marker.color;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.arc(p.x, p.y, marker.coneRadius, headingAngle - half, headingAngle + half);
  ctx.closePath?.();
  ctx.fill();
  ctx.restore?.();
  // Nuolikolmio (korjauskierros 4, kohta 7): aiemmin kolmion
  // KÄRKI oli kameran kohdalla ja kolmio leveni katselun
  // suuntaan — nuoli näytti osoittavan POIS katselusta
  // (kärki takana, leveä pää edessä), vaikka sektori avautui
  // oikein. Nyt kärki on edessä (kamera + suunta × pituus)
  // ja kanta kameran kohdalla: nuoli osoittaa katselun
  // suuntaan, kuten sektorikin. Kannan puolileveys on
  // pituus × tan(30°) ≈ 0,58 × pituus.
  const tip = { x: p.x + h.x * len, y: p.y + h.y * len };
  const perp = { x: -h.y, y: h.x };
  const halfBase = len * Math.tan(half);
  const baseLeft = { x: p.x + perp.x * halfBase, y: p.y + perp.y * halfBase };
  const baseRight = { x: p.x - perp.x * halfBase, y: p.y - perp.y * halfBase };
  ctx.fillStyle = marker.color;
  ctx.strokeStyle = marker.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(baseLeft.x, baseLeft.y);
  ctx.lineTo(baseRight.x, baseRight.y);
  ctx.closePath?.();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = marker.outline;
  ctx.beginPath();
  ctx.arc(p.x, p.y, marker.dotRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = marker.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, marker.dotRadius - 3, 0, Math.PI * 2);
  ctx.fill();
  return true;
}

/**
 * Piirrä 2D-näkymä: kerrokset (zoom-ikkuna) + kameramerkki.
 * ctx on näkyvän canvasin 2D-konteksti. Kristalleja ei piirretä
 * (poistettu näkymästä korjauskierroksella 2026-12-15).
 */
export function drawKarttapohjaMap(ctx, {
  width, height, layers, camera = null,
  showTracks = true, showPark = true, showGrid = false,
  view = {},
}) {
  ctx.clearRect(0, 0, width, height);
  const bounds = karttapohjaViewBounds(view);
  // Lähde-ikkuna esirenderöidyistä kerroksista (koko kartta 660×580).
  const sx = ((bounds.minX - KARTTAPOHJA_MAP_BOUNDS.minX) /
    (KARTTAPOHJA_MAP_BOUNDS.maxX - KARTTAPOHJA_MAP_BOUNDS.minX)) * KARTTAPOHJA_MAP_CANVAS_WIDTH;
  const sy = ((bounds.minZ - KARTTAPOHJA_MAP_BOUNDS.minZ) /
    (KARTTAPOHJA_MAP_BOUNDS.maxZ - KARTTAPOHJA_MAP_BOUNDS.minZ)) * KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  const sw = ((bounds.maxX - bounds.minX) /
    (KARTTAPOHJA_MAP_BOUNDS.maxX - KARTTAPOHJA_MAP_BOUNDS.minX)) * KARTTAPOHJA_MAP_CANVAS_WIDTH;
  const sh = ((bounds.maxZ - bounds.minZ) /
    (KARTTAPOHJA_MAP_BOUNDS.maxZ - KARTTAPOHJA_MAP_BOUNDS.minZ)) * KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  const drawLayer = (canvas) => {
    if (!canvas) return;
    if (typeof ctx.drawImage === "function") ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, width, height);
  };
  drawLayer(layers?.base);
  if (showTracks) drawLayer(layers?.tracks);
  if (showPark) drawLayer(layers?.park);

  if (showGrid) {
    // 9×9-ruudukko (x/z-jako, sama kuin 9×9×9-solujako tasossa).
    ctx.strokeStyle = "#ffffff55";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 9; i++) {
      const fx = (i / 9) * width, fz = (i / 9) * height;
      ctx.moveTo(fx, 0); ctx.lineTo(fx, height);
      ctx.moveTo(0, fz); ctx.lineTo(width, fz);
    }
    ctx.stroke();
  }
  if (camera?.position && camera?.target) {
    drawKarttapohjaCameraMarker(ctx, { width, height, camera, view });
  }
  return true;
}

function readPrefs(storage) {
  try {
    return JSON.parse(storage?.getItem?.(KARTTAPOHJA_MAP_PREFS_KEY) || "null") || {};
  } catch {
    return {};
  }
}

function writePrefs(storage, prefs) {
  try {
    storage?.setItem?.(KARTTAPOHJA_MAP_PREFS_KEY, JSON.stringify(prefs));
  } catch { /* prefs are best-effort */ }
}

/**
 * Luo apuikkuna isäntäelementtiin.
 * @param {object} args { host, world?, getCamera?, setCameraView?,
 *   documentRef?, storage?, initiallyOpen? }
 * getCamera() -> { position:[x,y,z], target:[x,y,z] } | null.
 * setCameraView(name) — "square" | "church" | "top" | "start".
 */
export function createSenatintoriKarttapohjaMap({
  host,
  world = createSenatintori(),
  getCamera = () => null,
  setCameraView = null,
  documentRef = globalThis.document,
  storage = globalThis.localStorage,
  initiallyOpen = true,
} = {}) {
  if (!host || !documentRef?.createElement) return null;
  const view = documentRef.defaultView || globalThis;
  const prefs = readPrefs(storage);
  // Kristalleja ei lueta tähän näkymään (poistettu 2026-12-15):
  // world.crystals() jää kirjastoon, näkymä ei käytä sitä.

  const hostRect0 = host.getBoundingClientRect?.();
  const mapLayout = karttapohjaMapDefaultLayout({
    width: hostRect0?.width || view.innerWidth || 1024,
    height: hostRect0?.height || view.innerHeight || 768,
  });
  // Oletussijainti sivun ylätunnisteen alle (korjauskierros 4,
  // kohta 6): #hud on kiinteä ylätunniste (~120 px työpöydällä,
  // korkeampi kapealla näytöllä), ja ikkunan top 64 px vei sen
  // yläreunan tunnisteen alle. Mitataan tunnisteen alareuna,
  // jos se on sivulla; muuten käytetään layoutin top-arvoa.
  let defaultTop = mapLayout.top;
  try {
    const hudBottom = documentRef.querySelector?.("#hud")?.getBoundingClientRect?.().bottom;
    if (Number.isFinite(hudBottom) && hudBottom > 0) defaultTop = Math.ceil(hudBottom) + 8;
  } catch { /* ei HUD-mittausta stub-DOMissa */ }
  const panel = documentRef.createElement("section");
  panel.className = "senatintori-karttapohja-map";
  panel.setAttribute("aria-label", "Senaatintori-kartta");
  // Oletusleveys on lukittu (korjauskierros 4, kohta 6):
  // tallennettua leveyttä ei enää palauteta latausten yli,
  // joten joka lataus alkaa samasta koosta.
  const panelWidth = mapLayout.width;
  panel.style.cssText = "position:absolute;left:8px;top:" + defaultTop + "px;z-index:130;width:" +
    panelWidth + "px;max-width:40vw;background:rgba(12,28,44,.84);border:1px solid #d5bd85;border-radius:10px;color:#f5e8c9;font:12px system-ui;box-shadow:0 4px 16px #0008;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;";
  if (Number.isFinite(prefs.left)) panel.style.left = prefs.left + "px";
  if (Number.isFinite(prefs.top)) panel.style.top = prefs.top + "px";

  const header = documentRef.createElement("div");
  header.style.cssText = "display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:grab;user-select:none;-webkit-user-select:none;";
  const title = documentRef.createElement("span");
  title.textContent = "🗺 Senaatintori";
  title.style.cssText = "flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;";
  const minButton = documentRef.createElement("button");
  minButton.type = "button";
  minButton.textContent = "–";
  minButton.setAttribute("aria-label", "Pienennä kartta");
  const controlsButton = documentRef.createElement("button");
  controlsButton.type = "button";
  controlsButton.textContent = "⋯";
  controlsButton.setAttribute("aria-label", "Näytä tai piilota kartan ohjaimet");
  if (controlsButton.dataset) controlsButton.dataset.tool = "toggle-controls";
  const closeButton = documentRef.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Sulje kartta");
  for (const b of [minButton, controlsButton, closeButton]) {
    b.style.cssText = "flex:0 0 auto;min-width:28px;min-height:28px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:16px system-ui;touch-action:manipulation;";
  }
  header.append(title, controlsButton, minButton, closeButton);

  const body = documentRef.createElement("div");
  body.style.cssText = "padding:0 6px 6px;";
  const canvas = documentRef.createElement("canvas");
  canvas.width = KARTTAPOHJA_MAP_CANVAS_WIDTH;
  canvas.height = KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  canvas.style.cssText = "display:block;width:100%;height:auto;border-radius:6px;background:#081426;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;";
  panel.append(header, body);

  const reopen = documentRef.createElement("button");
  reopen.type = "button";
  reopen.textContent = "🗺 Kartta";
  reopen.setAttribute("aria-label", "Avaa Senaatintori-kartta");
  reopen.style.cssText = "position:absolute;left:8px;top:" + defaultTop + "px;z-index:130;min-height:36px;padding:6px 10px;border:1px solid #d5bd85;border-radius:9px;background:rgba(12,28,44,.84);color:#f5e8c9;font:700 12px system-ui;box-shadow:0 4px 16px #0008;";
  reopen.style.display = "none";

  let open = prefs.open !== false && initiallyOpen !== false;
  let minimized = typeof prefs.minimized === "boolean" ? prefs.minimized : mapLayout.minimized;
  let destroyed = false;

  let showTracks = prefs.showTracks !== false;
  let showPark = prefs.showPark !== false;
  let showGrid = prefs.showGrid === true;
  let controlsPinned = prefs.controlsPinned === true;
  let mapView = {
    zoom: clamp(Number.isFinite(prefs.zoom) ? prefs.zoom : 1, 1, 4),
    center: null,
  };
  function saveViewPrefs() {
    prefs.zoom = mapView.zoom;
    prefs.showTracks = showTracks;
    prefs.showPark = showPark;
    prefs.showGrid = showGrid;
    prefs.controlsPinned = controlsPinned;
    writePrefs(storage, prefs);
  }

  // Ohjaimet (kerrokset + kameranäkymät) ovat oletuksena piilossa;
  // näkyvissä vain hoverissa, kohdistuksessa tai ⋯-kiinnityksellä.
  // Zoom (+/−) on aina näkyvissä omana pienenä klusterinaan
  // kartan alakulmassa, jotta karttaa voi lähentää ilman
  // ohjainrivin avaamista.
  const controlsWrap = documentRef.createElement("div");
  controlsWrap.style.cssText = "display:none;";
  const toolbar = documentRef.createElement("div");
  toolbar.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:6px 0;";
  const toolButtons = {};
  function makeTool(tool, text, label, toggle = false, parent = toolbar) {
    const b = documentRef.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    if (toggle) b.setAttribute("aria-pressed", "false");
    if (b.dataset) b.dataset.tool = tool;
    b.style.cssText = "flex:0 0 auto;white-space:nowrap;min-width:28px;min-height:28px;padding:2px 6px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:12px system-ui;touch-action:manipulation;";
    toolButtons[tool] = b;
    parent.append(b);
    return b;
  }
  const centerButton = makeTool("center", "◎", "Näytä koko kartta");
  const tracksButton = makeTool("tracks", "🛤", "Näytä tai piilota raitiotie", true);
  const parkButton = makeTool("park", "🌳", "Näytä tai piilota puisto", true);
  const gridButton = makeTool("grid", "▦", "Näytä tai piilota 9×9-ruudukko", true);
  const viewRow = documentRef.createElement("div");
  viewRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:0 0 6px;";
  function makeViewButton(tool, text, label) {
    const b = documentRef.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    if (b.dataset) b.dataset.tool = tool;
    b.style.cssText = "flex:1 1 auto;white-space:nowrap;min-height:28px;padding:2px 6px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:12px system-ui;touch-action:manipulation;";
    toolButtons[tool] = b;
    viewRow.append(b);
    return b;
  }
  const squareViewButton = makeViewButton("view-square", "Torin keskeltä", "Kamera: torin keskeltä");
  const churchViewButton = makeViewButton("view-church", "Kirkolta", "Kamera: kirkolta");
  const topViewButton = makeViewButton("view-top", "Ylhäältä", "Kamera: ylhäältä");
  const resetViewButton = makeViewButton("view-start", "Palauta", "Palauta aloituskuvakulma");
  controlsWrap.append(toolbar, viewRow);

  // Aina näkyvät alakontrollit kartan alakulmassa (body on
  // position:static, joten ne ankkuroidaan paneeliin).
  // Korjauskierros 4, kohta 6: aiemmin zoom- ja Koko-napit
  // olivat YHDELLÄ rivillä, joka oli leveämpi (~175 px) kuin
  // kapea ikkuna (150 px) — napit valuivat ikkunan reunan yli
  // ja menivät päällekkäin alareunassa. Nyt kaksi erillistä
  // riviä (zoom ylhäällä, Koko alla), jotka rivittyvät
  // (flex-wrap) eivätkä koskaan mene päällekkäin; säiliö on
  // rajattu oikealta (right:42px), jotta se ei osu
  // koonmuutoskahvaan oikeassa alakulmassa.
  const bottomControls = documentRef.createElement("div");
  bottomControls.style.cssText = "position:absolute;left:6px;right:42px;bottom:6px;z-index:2;display:flex;flex-direction:column;gap:4px;";
  const zoomRow = documentRef.createElement("div");
  zoomRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;";
  const zoomInButton = makeTool("zoom-in", "+", "Lähennä karttaa", false, zoomRow);
  const zoomOutButton = makeTool("zoom-out", "−", "Loitonna karttaa", false, zoomRow);
  const sizeRow = documentRef.createElement("div");
  sizeRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;";
  // Koon muutos napeilla (korjauskierros 3, kohta 1): kahvaveto
  // on ensisijainen tapa, mutta ikkunan koon on muututtava myös
  // silloin, jos vetoele ei syystä tai toisesta toimi selaimessa
  // (esim. osoitin kaapataan 3D-kameralle). Napit muuttavat
  // leveyttä ×1,25 / ÷1,25 samalla rajauksella (100 px .. 40 %
  // isännästä) istunnon ajaksi — aina näkyvässä alaklusterissa,
  // jotta ne löytyvät ilman ohjainrivin avaamista. Leveyttä ei
  // tallenneta latausten yli (korjauskierros 4, kohta 6).
  const sizeLabel = documentRef.createElement("span");
  sizeLabel.textContent = "Koko";
  sizeLabel.style.cssText = "align-self:center;color:#f5e8c9;font:12px system-ui;";
  sizeRow.append(sizeLabel);
  const sizeMinusButton = makeTool("size-minus", "−", "Pienennä apuikkunaa", false, sizeRow);
  const sizePlusButton = makeTool("size-plus", "+", "Suurenna apuikkunaa", false, sizeRow);
  bottomControls.append(zoomRow, sizeRow);
  body.append(controlsWrap, canvas);
  panel.append(bottomControls);

  // Koon muutos: kahva oikeassa alakulmassa (uusi vs. Seikan ikkuna).
  // Korjauskierros 4, kohta 5: EI pointer-capturea — se oli
  // syy, miksi veto ei toiminut selaimessa kierroksilla 1 ja 3
  // (ks. startResize-kommentti). Veto on nyt täysin otsikon
  // raahauksen kaltainen (ikkunan + kahvan kuuntelijat,
  // mousemove-varmistus). Jos veto ei tälläkään toimi
  // selaimessa, kahva poistetaan ja jäljelle jäävät vain
  // toimivat Koko-napit. Pienennettynä kahva piilotetaan:
  // silloin se osuisi otsikon päälle ja sen veto aloittaisi
  // raahauksen.
  const resizeHandle = documentRef.createElement("div");
  resizeHandle.setAttribute("aria-label", "Muuta ikkunan kokoa");
  resizeHandle.style.cssText = "position:absolute;right:2px;bottom:2px;z-index:3;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border:1px solid #d5bd85;border-radius:6px;background:rgba(16,35,45,.85);color:#f5e8c9;font-size:18px;cursor:nwse-resize;touch-action:none;pointer-events:auto;";
  resizeHandle.textContent = "⤢";
  panel.append(resizeHandle);

  function updateToolStates() {
    const setPressed = (button, on) => {
      try { button.setAttribute("aria-pressed", on ? "true" : "false"); } catch { /* stub DOM */ }
      button.style.background = on ? "#315c6b" : "#10232d88";
    };
    setPressed(tracksButton, showTracks);
    setPressed(parkButton, showPark);
    setPressed(gridButton, showGrid);
    try { controlsButton.setAttribute("aria-pressed", controlsPinned ? "true" : "false"); } catch { /* stub DOM */ }
  }

  // Ohjaimet näkyviin hoverissa / kohdistuksessa, piiloon kun
  // osoitin poistuu — paitsi ⋯-kiinnitettynä ne pysyvät.
  let controlsHover = false;
  function applyControlsVisibility() {
    const show = controlsPinned || controlsHover;
    controlsWrap.style.display = show ? "" : "none";
    bottomControls.style.display = minimized ? "none" : "";
  }
  panel.addEventListener("mouseenter", () => { controlsHover = true; applyControlsVisibility(); });
  panel.addEventListener("mouseleave", () => { controlsHover = false; applyControlsVisibility(); });
  panel.addEventListener("focusin", () => { controlsHover = true; applyControlsVisibility(); });
  panel.addEventListener("focusout", (event) => {
    const next = event?.relatedTarget;
    if (next && panel.contains?.(next)) return;
    controlsHover = false;
    applyControlsVisibility();
  });
  controlsButton.addEventListener("click", () => {
    controlsPinned = !controlsPinned;
    saveViewPrefs();
    updateToolStates();
    applyControlsVisibility();
  });
  zoomInButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom * 1.5, 1, 4); saveViewPrefs(); update(); });
  zoomOutButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom / 1.5, 1, 4); saveViewPrefs(); update(); });
  // Koon muutos napeilla: sama rajaus kuin kahvavedolla.
  // Leveyttä ei tallenneta (korjauskierros 4, kohta 6):
  // oletuskoko on lukittu, eikä istunnon koko saa vuotaa
  // seuraavaan lataukseen.
  function applyPanelWidth(next) {
    const hostRect = host.getBoundingClientRect?.();
    const hostWidth = hostRect?.width || view.innerWidth || 1024;
    const width = karttapohjaMapClampWidth(next, { width: hostWidth });
    panel.style.width = width + "px";
    clampPanelIntoHost();
    return width;
  }
  sizeMinusButton.addEventListener("click", () => {
    applyPanelWidth((parseInt(panel.style.width, 10) || mapLayout.width) / 1.25);
  });
  sizePlusButton.addEventListener("click", () => {
    applyPanelWidth((parseInt(panel.style.width, 10) || mapLayout.width) * 1.25);
  });
  centerButton.addEventListener("click", () => { mapView.zoom = 1; mapView.center = null; saveViewPrefs(); update(); });
  tracksButton.addEventListener("click", () => { showTracks = !showTracks; saveViewPrefs(); updateToolStates(); update(); });
  parkButton.addEventListener("click", () => { showPark = !showPark; saveViewPrefs(); updateToolStates(); update(); });
  gridButton.addEventListener("click", () => { showGrid = !showGrid; saveViewPrefs(); updateToolStates(); update(); });
  const viewClick = (name) => () => {
    try { setCameraView?.(name); }
    catch (error) { console?.warn?.("Senaatintori-kartta: kameranäkymä epäonnistui", error); }
  };
  squareViewButton.addEventListener("click", viewClick("square"));
  churchViewButton.addEventListener("click", viewClick("church"));
  topViewButton.addEventListener("click", viewClick("top"));
  resetViewButton.addEventListener("click", viewClick("start"));

  function applyVisibility() {
    panel.style.display = open ? "" : "none";
    if (open) clampPanelIntoHost();
    reopen.style.display = open ? "none" : "";
    body.style.display = minimized ? "none" : "";
    minButton.textContent = minimized ? "+" : "–";
    // Pienennettynä kahva ja zoom-klusteri piiloon: ne osuisivat
    // otsikon päälle (kahvan veto aloittaisi silloin raahauksen).
    resizeHandle.style.display = minimized ? "none" : "";
    applyControlsVisibility();
  }
  function setOpen(value) {
    open = !!value;
    prefs.open = open;
    writePrefs(storage, prefs);
    applyVisibility();
    if (open) update();
    return open;
  }
  function setMinimized(value) {
    minimized = !!value;
    prefs.minimized = minimized;
    writePrefs(storage, prefs);
    applyVisibility();
    return minimized;
  }
  minButton.addEventListener("click", () => setMinimized(!minimized));
  closeButton.addEventListener("click", () => setOpen(false));
  reopen.addEventListener("click", () => setOpen(true));

  function clampPanelIntoHost() {
    const hostRect = host.getBoundingClientRect?.();
    const rect = panel.getBoundingClientRect?.();
    const pos = karttapohjaMapClampPosition(
      { left: parseInt(panel.style.left, 10), top: parseInt(panel.style.top, 10) },
      { width: hostRect?.width || view.innerWidth || 1024,
        height: hostRect?.height || view.innerHeight || 768 },
      { width: rect?.width || panel.offsetWidth || mapLayout.width,
        height: rect?.height || panel.offsetHeight || 220 });
    panel.style.left = pos.left + "px";
    panel.style.top = pos.top + "px";
    return pos;
  }
  const onMapResize = () => {
    const pos = clampPanelIntoHost();
    prefs.left = pos.left;
    prefs.top = pos.top;
    writePrefs(storage, prefs);
  };
  view.addEventListener?.("resize", onMapResize);

  let drag = null;
  const onDragMove = (event) => {
    if (!drag) return;
    panel.style.left = Math.round(drag.left + (event.clientX - drag.x)) + "px";
    panel.style.top = Math.round(drag.top + (event.clientY - drag.y)) + "px";
    clampPanelIntoHost();
  };
  const onDragEnd = () => {
    if (!drag) return;
    drag = null;
    prefs.left = parseInt(panel.style.left, 10);
    prefs.top = parseInt(panel.style.top, 10);
    writePrefs(storage, prefs);
    view.removeEventListener?.("pointermove", onDragMove);
    view.removeEventListener?.("pointerup", onDragEnd);
    view.removeEventListener?.("pointercancel", onDragEnd);
  };
  header.addEventListener("pointerdown", (event) => {
    // Napit (pienennä/⋯/sulje) eivät aloita raahausta.
    if (event.target && event.target.tagName === "BUTTON") return;
    // Kahva ei ole otsikossa, mutta jos se joskus osuu sen päälle
    // (pienennetty ikkuna), sen veto ei saa siirtää ikkunaa.
    if (event.target === resizeHandle || resizeHandle.contains?.(event.target)) return;
    event.preventDefault?.();
    drag = {
      x: event.clientX, y: event.clientY,
      left: parseInt(panel.style.left, 10) || 8,
      top: parseInt(panel.style.top, 10) || mapLayout.top,
    };
    view.addEventListener?.("pointermove", onDragMove);
    view.addEventListener?.("pointerup", onDragEnd);
    view.addEventListener?.("pointercancel", onDragEnd);
  });

  // Koon muutos kahvasta vetämällä (leveys 100 px .. 40 % isännästä).
  // Korjauskierros 4, kohta 5 — LOPULLINEN SYY: kahva otti
  // pointer-capturen (setPointerCapture) vedon alussa.
  // Kierros 1 (kahvan omat kuuntelijat + capture) ja kierros 3
  // (ikkunan kuuntelijat + capture) testattiin selaimessa ja
  // molemmat epäonnistuivat; kierros 2 (ikkunan kuuntelijat
  // ILMAN capturea) ei koskaan päässyt selaimeen asti, koska
  // sitä ei ollut pushattu. Capture on ainoa yhteinen tekijä
  // molemmissa selaimessa epäonnistuneissa versioissa — se
  // uudelleenkohdistaa vedon tapahtumat kahvalle, eivätkä ne
  // päädy ikkunan kuuntelijoihin testatussa selaimessa, kun
  // taas toimiva otsikon raahaus ei ota capturea lainkaan.
  // Siksi veto on nyt TÄYSIN otsikon raahauksen kaltainen:
  // ei capturea, liike kuunnellaan ikkunalla — ja varmuudeksi
  // myös kahvalla itsellään sekä hiiren mousemove/mouseup
  // -varmistuksena, jotta yksikään tapahtumavirta ei katoa.
  // Jos veto ei tälläkään toimi selaimessa, kahva poistetaan
  // ja jäljelle jäävät vain toimivat Koko-napit — rikkinäistä
  // ohjainta ei jätetä näkyviin. Leveyttä ei tallenneta
  // latausten yli (korjauskierros 4, kohta 6).
  let resizing = null;
  const onResizeMove = (event) => {
    if (!resizing) return;
    const hostRect = host.getBoundingClientRect?.();
    const hostWidth = hostRect?.width || view.innerWidth || 1024;
    const next = karttapohjaMapClampWidth(resizing.startWidth + (event.clientX - resizing.x), { width: hostWidth });
    panel.style.width = next + "px";
  };
  const onResizeEnd = () => {
    if (!resizing) return;
    resizing = null;
    view.removeEventListener?.("pointermove", onResizeMove);
    view.removeEventListener?.("pointerup", onResizeEnd);
    view.removeEventListener?.("pointercancel", onResizeEnd);
    view.removeEventListener?.("mousemove", onResizeMove);
    view.removeEventListener?.("mouseup", onResizeEnd);
    resizeHandle.removeEventListener?.("pointermove", onResizeMove);
    resizeHandle.removeEventListener?.("pointerup", onResizeEnd);
    resizeHandle.removeEventListener?.("pointercancel", onResizeEnd);
    clampPanelIntoHost();
  };
  function startResize(event) {
    if (resizing) return false;
    event.preventDefault?.();
    event.stopPropagation?.();
    resizing = { x: event.clientX, startWidth: parseInt(panel.style.width, 10) || mapLayout.width };
    view.addEventListener?.("pointermove", onResizeMove);
    view.addEventListener?.("pointerup", onResizeEnd);
    view.addEventListener?.("pointercancel", onResizeEnd);
    view.addEventListener?.("mousemove", onResizeMove);
    view.addEventListener?.("mouseup", onResizeEnd);
    resizeHandle.addEventListener?.("pointermove", onResizeMove);
    resizeHandle.addEventListener?.("pointerup", onResizeEnd);
    resizeHandle.addEventListener?.("pointercancel", onResizeEnd);
    return true;
  }
  resizeHandle.addEventListener("pointerdown", (event) => { startResize(event); });
  // Delegointi: jos kahvan oma kuuntelija ei osu (peittävä
  // elementti kaappaa osuman), paneeli aloittaa vedon yhä, kun
  // kohde on kahva tai sen sisällä. Otsikon veto ei osu tähän
  // (kohde ei ole kahva), eikä kahvan veto aloita raahausta
  // (otsikon kuuntelija ohittaa kahvan kohteen).
  panel.addEventListener("pointerdown", (event) => {
    if (resizing) return;
    const t = event.target;
    if (t === resizeHandle || resizeHandle.contains?.(t)) startResize(event);
  });

  const layers = renderKarttapohjaLayers(documentRef, world);

  function update() {
    if (destroyed || !open) return false;
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return false;
    let camera = null;
    try { camera = getCamera?.() || null; } catch { camera = null; }
    if (minimized) return false;
    return drawKarttapohjaMap(ctx, {
      width: canvas.width, height: canvas.height,
      layers, camera,
      showTracks, showPark, showGrid,
      view: mapView,
    });
  }

  const timer = setInterval(update, 250);
  host.append(panel, reopen);
  if (open) clampPanelIntoHost();
  applyVisibility();
  updateToolStates();
  update();

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearInterval(timer);
    view.removeEventListener?.("resize", onMapResize);
    onDragEnd();
    onResizeEnd();
    panel.remove?.();
    reopen.remove?.();
  }

  return Object.freeze({
    element: panel, canvas, update, setOpen, setMinimized, destroy,
    getState: () => ({
      open, minimized,
      width: parseInt(panel.style.width, 10),
      view: { zoom: mapView.zoom, center: mapView.center ? { ...mapView.center } : null },
      showTracks, showPark, showGrid, controlsPinned,
    }),
  });
}
