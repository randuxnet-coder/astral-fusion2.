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
 * päälle piirretään joka päivityksellä kristallit, kameramerkki
 * + katselusuunta sekä valinnainen 9×9-ruudukko.
 *
 * Ei peliä tässä ikkunassa: ei pitkää painallusta, ei hahmon
 * ohjausta — vain kartan katselu + 3D-kameran ohjaus
 * (näkymät "Torin keskeltä" / "Kirkolta" / "Ylhäältä", Palauta).
 */
import { createSenatintori } from "./astral-world-senatintori01.mjs";

export const KARTTAPOHJA_MAP_BOUNDS = Object.freeze({ minX: -165, maxX: 165, minZ: -151, maxZ: 139 });
export const KARTTAPOHJA_MAP_PREFS_KEY = "astral.senatintori.karttapohja.map.v1";
export const KARTTAPOHJA_MAP_CRYSTAL_COLORS = Object.freeze({
  "crystal:blue": "#35c8ff",
  "crystal:gold": "#ffd23e",
  "crystal:violet": "#b45cff",
});
export const KARTTAPOHJA_MAP_CANVAS_WIDTH = 660;
export const KARTTAPOHJA_MAP_CANVAS_HEIGHT = 580;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Oletuskoko/sijainti (Seikan kartan tapaan: pieni, vasen yläkulma). */
export function karttapohjaMapDefaultLayout(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const height = Number.isFinite(viewport.height) ? viewport.height : 768;
  if (width > height && height < 500) return { width: 120, top: 64, minimized: true };
  if (width <= 480) return { width: 132, top: 64, minimized: false };
  return { width: 150, top: 64, minimized: false };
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
 * Piirrä 2D-näkymä: kerrokset (zoom-ikkuna) + kristallit + kameramerkki.
 * ctx on näkyvän canvasin 2D-konteksti.
 */
export function drawKarttapohjaMap(ctx, {
  width, height, layers, crystals = [], camera = null,
  showCrystals = true, showTracks = true, showPark = true, showGrid = false,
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
  if (showCrystals) {
    for (const c of crystals) {
      const p = karttapohjaWorldToMap(c.position[0], c.position[2], width, height, bounds);
      ctx.fillStyle = KARTTAPOHJA_MAP_CRYSTAL_COLORS[c.id] || "#ffffff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (camera?.position && camera?.target) {
    const p = karttapohjaWorldToMap(camera.position[0], camera.position[2], width, height, bounds);
    const h = karttapohjaHeading(karttapohjaCameraYaw(camera.position, camera.target));
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + h.x * 14, p.y + h.y * 14);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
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
  const crystals = world.crystals();

  const hostRect0 = host.getBoundingClientRect?.();
  const mapLayout = karttapohjaMapDefaultLayout({
    width: hostRect0?.width || view.innerWidth || 1024,
    height: hostRect0?.height || view.innerHeight || 768,
  });
  const panel = documentRef.createElement("section");
  panel.className = "senatintori-karttapohja-map";
  panel.setAttribute("aria-label", "Senaatintori-kartta");
  const savedWidth = karttapohjaMapClampWidth(prefs.width, {
    width: hostRect0?.width || view.innerWidth || 1024,
  });
  const panelWidth = Number.isFinite(prefs.width) ? savedWidth : mapLayout.width;
  panel.style.cssText = "position:absolute;left:8px;top:" + mapLayout.top + "px;z-index:130;width:" +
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
  const closeButton = documentRef.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Sulje kartta");
  for (const b of [minButton, closeButton]) {
    b.style.cssText = "flex:0 0 auto;min-width:28px;min-height:28px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:16px system-ui;touch-action:manipulation;";
  }
  header.append(title, minButton, closeButton);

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
  reopen.style.cssText = "position:absolute;left:8px;top:" + mapLayout.top + "px;z-index:130;min-height:36px;padding:6px 10px;border:1px solid #d5bd85;border-radius:9px;background:rgba(12,28,44,.84);color:#f5e8c9;font:700 12px system-ui;box-shadow:0 4px 16px #0008;";
  reopen.style.display = "none";

  let open = prefs.open !== false && initiallyOpen !== false;
  let minimized = typeof prefs.minimized === "boolean" ? prefs.minimized : mapLayout.minimized;
  let destroyed = false;

  let showCrystals = prefs.showCrystals !== false;
  let showTracks = prefs.showTracks !== false;
  let showPark = prefs.showPark !== false;
  let showGrid = prefs.showGrid === true;
  let mapView = {
    zoom: clamp(Number.isFinite(prefs.zoom) ? prefs.zoom : 1, 1, 4),
    center: null,
  };
  function saveViewPrefs() {
    prefs.zoom = mapView.zoom;
    prefs.showCrystals = showCrystals;
    prefs.showTracks = showTracks;
    prefs.showPark = showPark;
    prefs.showGrid = showGrid;
    writePrefs(storage, prefs);
  }

  // Työkalut + kameranäkymät.
  const toolbar = documentRef.createElement("div");
  toolbar.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:6px 0;";
  const toolButtons = {};
  function makeTool(tool, text, label, toggle = false) {
    const b = documentRef.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    if (toggle) b.setAttribute("aria-pressed", "false");
    if (b.dataset) b.dataset.tool = tool;
    b.style.cssText = "flex:0 0 auto;white-space:nowrap;min-width:28px;min-height:28px;padding:2px 6px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:12px system-ui;touch-action:manipulation;";
    toolButtons[tool] = b;
    toolbar.append(b);
    return b;
  }
  const zoomInButton = makeTool("zoom-in", "+", "Lähennä karttaa");
  const zoomOutButton = makeTool("zoom-out", "−", "Loitonna karttaa");
  const centerButton = makeTool("center", "◎", "Näytä koko kartta");
  const crystalsButton = makeTool("crystals", "💎", "Näytä tai piilota kristallit", true);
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
  body.append(toolbar, viewRow, canvas);

  // Koon muutos: kahva oikeassa alakulmassa (uusi vs. Seikan ikkuna).
  const resizeHandle = documentRef.createElement("div");
  resizeHandle.setAttribute("aria-label", "Muuta ikkunan kokoa");
  resizeHandle.style.cssText = "position:absolute;right:2px;bottom:2px;width:18px;height:18px;cursor:nwse-resize;touch-action:none;";
  resizeHandle.textContent = "⤢";
  panel.append(resizeHandle);

  function updateToolStates() {
    const setPressed = (button, on) => {
      try { button.setAttribute("aria-pressed", on ? "true" : "false"); } catch { /* stub DOM */ }
      button.style.background = on ? "#315c6b" : "#10232d88";
    };
    setPressed(crystalsButton, showCrystals);
    setPressed(tracksButton, showTracks);
    setPressed(parkButton, showPark);
    setPressed(gridButton, showGrid);
  }
  zoomInButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom * 1.5, 1, 4); saveViewPrefs(); update(); });
  zoomOutButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom / 1.5, 1, 4); saveViewPrefs(); update(); });
  centerButton.addEventListener("click", () => { mapView.zoom = 1; mapView.center = null; saveViewPrefs(); update(); });
  crystalsButton.addEventListener("click", () => { showCrystals = !showCrystals; saveViewPrefs(); updateToolStates(); update(); });
  tracksButton.addEventListener("click", () => { showTracks = !showTracks; saveViewPrefs(); updateToolStates(); update(); });
  parkButton.addEventListener("click", () => { showPark = !showPark; saveViewPrefs(); updateToolStates(); update(); });
  gridButton.addEventListener("click", () => { showGrid = !showGrid; saveViewPrefs(); updateToolStates(); update(); });
  const viewClick = (name) => () => { try { setCameraView?.(name); } catch { /* kamera jo poissa */ } };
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
    if (event.target === minButton || event.target === closeButton) return;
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
    prefs.width = parseInt(panel.style.width, 10);
    writePrefs(storage, prefs);
    view.removeEventListener?.("pointermove", onResizeMove);
    view.removeEventListener?.("pointerup", onResizeEnd);
    view.removeEventListener?.("pointercancel", onResizeEnd);
    clampPanelIntoHost();
  };
  resizeHandle.addEventListener("pointerdown", (event) => {
    event.preventDefault?.();
    event.stopPropagation?.();
    resizing = { x: event.clientX, startWidth: parseInt(panel.style.width, 10) || mapLayout.width };
    view.addEventListener?.("pointermove", onResizeMove);
    view.addEventListener?.("pointerup", onResizeEnd);
    view.addEventListener?.("pointercancel", onResizeEnd);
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
      layers, crystals, camera,
      showCrystals, showTracks, showPark, showGrid,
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
      showCrystals, showTracks, showPark, showGrid,
    }),
  });
}
