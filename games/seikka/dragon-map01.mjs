/**
 * Seikka dragon map 01 — interactive top-down map of the Taivas field.
 *
 * Shows the route graph (games/seikka/field01.mjs), the dragon as a white
 * dot with a heading line, the three crystals and home. v2 is interactive:
 * - A long-press (touch or mouse hold) on the map sets a destination and
 *   the dragon flies there itself through the flight runtime — no teleport.
 *   Long-press navigation is ON by default and can be turned off in the
 *   map prefs (the SEIKKA_MAP_PREFS_KEY localStorage entry, longPressNav).
 * - Real tools: zoom in/out, centre on the dragon, show/hide crystals,
 *   show/hide the route graph, cancel the journey, follow the dragon.
 *
 * The module is deliberately independent of the hybrid companion
 * (games/astral-chase/pupu-hybrid-companion01.mjs): it only reads Seikka
 * state through the getters passed to createSeikkaDragonMap, and a map
 * failure must never fail the boot (see the guarded import in boot.mjs).
 */
import { SEIKKA_FIELD01, buildRealmRouteProjection } from "./field01.mjs";

export const SEIKKA_MAP_BOUNDS = Object.freeze({ minX: -24, maxX: 24, minZ: -30, maxZ: 22 });
export const SEIKKA_MAP_PREFS_KEY = "astral.seikka.map.v1";
export const SEIKKA_MAP_CRYSTAL_IDS = Object.freeze(["azure", "violet", "gold"]);
export const SEIKKA_MAP_CRYSTAL_COLORS = Object.freeze(["#65dcff", "#c59aff", "#ffe18a"]);
export const SEIKKA_MAP_LONG_PRESS_MS = 600;
export const SEIKKA_MAP_LONG_PRESS_MOVE_PX = 12;
// A fingertip's contact centroid drifts far more than a mouse cursor
// while holding still on a small map; the mouse threshold cancelled
// real touch long-presses on Mika's phone before the timer fired.
export const SEIKKA_MAP_LONG_PRESS_TOUCH_MOVE_PX = 28;
/** Arrival radius used to clear the destination marker (matches the flight runtime). */
export const SEIKKA_MAP_ARRIVAL_RADIUS = 1.2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * SEIKKA-FULLSCREEN10/11: default map footprint. The map is a small
 * translucent overlay below the HUD, never half the screen. v10's
 * 150px panel was still ~34% of Mika's 443 CSS-px portrait width and
 * ~30% of its height, covering the HUD's third row and the camera
 * box pill in production. v11: 132px portrait / 150px larger, top 64
 * (below the two-row HUD), and max-width caps any saved/oversized
 * panel at 36vw. Short landscape starts minimized so the panel can
 * never reach the stick; saved position prefs are clamped by
 * seikkaMapClampPosition so they cannot cover the HUD either.
 */
export function seikkaMapDefaultLayout(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const height = Number.isFinite(viewport.height) ? viewport.height : 768;
  if (width > height && height < 500) return { width: 120, top: 64, minimized: true };
  if (width <= 480) return { width: 132, top: 64, minimized: false };
  return { width: 150, top: 64, minimized: false };
}

/**
 * SEIKKA-FULLSCREEN11: clamp a (possibly saved) map position inside
 * the host and out of the top-left HUD reserve (HUD is two rows,
 * ~54px tall, up to ~250px wide). A saved position from an older,
 * larger layout must not park the panel over the HUD readings or the
 * camera-box pill; the box also renders above the map (z 138 > 130).
 */
export function seikkaMapClampPosition(position = {}, viewport = {}, size = {}) {
  const hostWidth = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const hostHeight = Number.isFinite(viewport.height) ? viewport.height : 768;
  const panelWidth = Number.isFinite(size.width) ? size.width : 132;
  const panelHeight = Number.isFinite(size.height) ? size.height : 220;
  const left = clamp(Number.isFinite(position.left) ? position.left : 8, 4,
    Math.max(4, hostWidth - panelWidth - 4));
  let top = clamp(Number.isFinite(position.top) ? position.top : 64, 4,
    Math.max(4, hostHeight - panelHeight - 4));
  if (left < 260 && top < 64) top = Math.min(64, Math.max(4, hostHeight - panelHeight - 4));
  return { left: Math.round(left), top: Math.round(top) };
}

export function worldToMap(x, z, width, height, bounds = SEIKKA_MAP_BOUNDS) {
  const fx = (x - bounds.minX) / (bounds.maxX - bounds.minX);
  const fz = (z - bounds.minZ) / (bounds.maxZ - bounds.minZ);
  return { x: clamp(fx, 0, 1) * width, y: clamp(fz, 0, 1) * height };
}

export function mapToWorld(mx, my, width, height, bounds = SEIKKA_MAP_BOUNDS) {
  return {
    x: bounds.minX + clamp(mx / width, 0, 1) * (bounds.maxX - bounds.minX),
    z: bounds.minZ + clamp(my / height, 0, 1) * (bounds.maxZ - bounds.minZ)
  };
}

/** Map heading for a flight yaw (yaw 0 points toward -Z, i.e. map up). */
export function dragonHeading(yaw) {
  return { x: Math.sin(yaw), y: -Math.cos(yaw) };
}

export function seikkaMapRoute() {
  return buildRealmRouteProjection(SEIKKA_FIELD01.realms[0]);
}

/**
 * Visible world window for a map view ({zoom, center:{x,z}}).
 * zoom 1 shows the whole field; higher zoom narrows the window around the
 * centre (the dragon when follow mode is on), always clamped inside the
 * field bounds.
 */
export function viewBounds(view = {}, bounds = SEIKKA_MAP_BOUNDS) {
  const zoom = clamp(Number.isFinite(view.zoom) ? view.zoom : 1, 1, 4);
  const w = (bounds.maxX - bounds.minX) / zoom;
  const h = (bounds.maxZ - bounds.minZ) / zoom;
  const midX = (bounds.minX + bounds.maxX) / 2, midZ = (bounds.minZ + bounds.maxZ) / 2;
  const wantX = Number.isFinite(view.center?.x) ? view.center.x : midX;
  const wantZ = Number.isFinite(view.center?.z) ? view.center.z : midZ;
  // Follow mode centres exactly on the dragon, even near the field edge:
  // clamping the window inside the field pushed the dragon to the edge
  // instead (v5 test: top edge on enable, right edge after landing).
  // Without follow the window stays inside the field as before.
  const cx = view.follow === true ? wantX : clamp(wantX, bounds.minX + w / 2, bounds.maxX - w / 2);
  const cz = view.follow === true ? wantZ : clamp(wantZ, bounds.minZ + h / 2, bounds.maxZ - h / 2);
  return { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - h / 2, maxZ: cz + h / 2 };
}

function heightColor(h) {
  if (!Number.isFinite(h)) return null;
  const t = clamp((h + 1) / 6, 0, 1);
  const lo = [24, 58, 74], hi = [127, 176, 105];
  const c = lo.map((v, i) => Math.round(v + (hi[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function drawSeikkaMap(ctx, { width, height, terrainSample, route, dragon, crystals, home, destination = null, routePath = null, showCrystals = true, showRoute = true, bounds = SEIKKA_MAP_BOUNDS }) {
  ctx.clearRect(0, 0, width, height);
  const cols = 24, rows = 20, cw = width / cols, ch = height / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const w = mapToWorld((c + .5) * cw, (r + .5) * ch, width, height, bounds);
      const color = heightColor(typeof terrainSample === "function" ? terrainSample(w.x, w.z) : null);
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(c * cw, r * ch, cw + .5, ch + .5);
    }
  }
  if (showRoute && route) {
    ctx.strokeStyle = "#d5bd85";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const e of route.edges) {
      const a = route.nodes.find(n => n.id === e.from), b = route.nodes.find(n => n.id === e.to);
      if (!a || !b) continue;
      const pa = worldToMap(a.x, a.z, width, height, bounds), pb = worldToMap(b.x, b.z, width, height, bounds);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();
    for (const n of route.nodes) {
      const p = worldToMap(n.x, n.z, width, height, bounds);
      ctx.fillStyle = n.kind === "entry" || n.kind === "exit" ? "#ffe18a" : "#8fa8bf";
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
  }
  if (home) {
    const p = worldToMap(home[0], home[2], width, height, bounds);
    ctx.fillStyle = "#cda95d";
    ctx.fillRect(p.x - 5, p.y - 5, 10, 10);
  }
  if (showCrystals) {
    for (const c of crystals || []) {
      const p = worldToMap(c.x, c.z, width, height, bounds);
      ctx.fillStyle = c.got ? "#555a63" : c.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The active navigation path + marker are only drawn while the route
  // display is on: hiding the route must really hide them (v4: the toggle
  // changed state but the dashed path and diamond stayed visible).
  if (destination && dragon && showRoute) {
    // Active navigation path: dragon -> planned legs -> destination.
    const start = worldToMap(dragon.x, dragon.z, width, height, bounds);
    const dp = worldToMap(destination.x, destination.z, width, height, bounds);
    ctx.strokeStyle = "#ffb84d";
    ctx.lineWidth = 2;
    ctx.setLineDash?.([5, 4]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    for (const leg of routePath || []) {
      const p = worldToMap(leg.x, leg.z, width, height, bounds);
      ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(dp.x, dp.y);
    ctx.stroke();
    ctx.setLineDash?.([]);
    // Destination marker: amber diamond + ring.
    ctx.fillStyle = "#ffb84d";
    ctx.beginPath();
    ctx.moveTo(dp.x, dp.y - 8);
    ctx.lineTo(dp.x + 7, dp.y);
    ctx.lineTo(dp.x, dp.y + 8);
    ctx.lineTo(dp.x - 7, dp.y);
    ctx.closePath?.();
    ctx.fill();
    ctx.strokeStyle = "#ffb84d";
    ctx.beginPath();
    ctx.arc(dp.x, dp.y, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (dragon) {
    const p = worldToMap(dragon.x, dragon.z, width, height, bounds);
    const h = dragonHeading(dragon.yaw || 0);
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
    return JSON.parse(storage?.getItem?.(SEIKKA_MAP_PREFS_KEY) || "null") || {};
  } catch {
    return {};
  }
}

function writePrefs(storage, prefs) {
  try {
    storage?.setItem?.(SEIKKA_MAP_PREFS_KEY, JSON.stringify(prefs));
  } catch { /* prefs are best-effort */ }
}

export function createSeikkaDragonMap({
  host,
  documentRef = globalThis.document,
  storage = globalThis.localStorage,
  terrainSample = null,
  getDragon = () => null,
  getQuest = () => null,
  setWaypoint = null,
  getWaypoint = null,
  longPressMs = SEIKKA_MAP_LONG_PRESS_MS,
  initiallyOpen = true
} = {}) {
  if (!host || !documentRef?.createElement) return null;
  const view = documentRef.defaultView || globalThis;
  const prefs = readPrefs(storage);
  const route = seikkaMapRoute();
  // Long-press navigation is ON by default; the pref only ever turns it off.
  const longPressNav = prefs.longPressNav !== false;

  const hostRect0 = host.getBoundingClientRect?.();
  const mapLayout = seikkaMapDefaultLayout({
    width: hostRect0?.width || view.innerWidth || 1024,
    height: hostRect0?.height || view.innerHeight || 768
  });
  const panel = documentRef.createElement("section");
  panel.className = "seikka-dragon-map";
  panel.setAttribute("aria-label", "Seikka-kartta");
  // Small + translucent by default (rgba only, no backdrop blur — v8
  // lesson); the flight area shows through and around it.
  // z-index 130: below the camera box (138) so its pill stays
  // clickable, below the flight controls (140), above the HUD (120).
  panel.style.cssText = "position:absolute;left:8px;top:" + mapLayout.top + "px;z-index:130;width:" +
    mapLayout.width + "px;max-width:min(" + mapLayout.width + "px,36vw);background:rgba(12,28,44,.84);border:1px solid #d5bd85;border-radius:10px;color:#f5e8c9;font:12px system-ui;box-shadow:0 4px 16px #0008;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;";
  if (Number.isFinite(prefs.left)) panel.style.left = prefs.left + "px";
  if (Number.isFinite(prefs.top)) panel.style.top = prefs.top + "px";

  const header = documentRef.createElement("div");
  header.style.cssText = "display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:grab;user-select:none;-webkit-user-select:none;";
  const title = documentRef.createElement("span");
  title.textContent = "🐉 Kartta";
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
  canvas.width = 220;
  canvas.height = 200;
  // SEIKKA-P0: the canvas itself (not only the panel ancestor) must
  // opt out of browser touch gestures, text selection and the long-
  // press callout/context menu; otherwise Android Chrome can take the
  // gesture over (pointercancel) before the 600 ms timer fires, which
  // is what happened on Mika's phone while mouse long-press worked.
  canvas.style.cssText = "display:block;width:100%;height:auto;border-radius:6px;background:#081426;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;";
  // The canvas is appended together with the toolbar below (toolbar
  // first): in portrait the camera bar covers the panel's bottom, where
  // the toolbar used to sit, and its buttons were unclickable (v5 test).
  panel.append(header, body);

  const reopen = documentRef.createElement("button");
  reopen.type = "button";
  reopen.textContent = "🗺 Kartta";
  reopen.setAttribute("aria-label", "Avaa Seikka-kartta");
  reopen.style.cssText = "position:absolute;left:8px;top:" + mapLayout.top + "px;z-index:130;min-height:36px;padding:6px 10px;border:1px solid #d5bd85;border-radius:9px;background:rgba(12,28,44,.84);color:#f5e8c9;font:700 12px system-ui;box-shadow:0 4px 16px #0008;";
  reopen.style.display = "none";

  let open = prefs.open !== false && initiallyOpen !== false;
  let minimized = typeof prefs.minimized === "boolean" ? prefs.minimized : mapLayout.minimized;
  let destroyed = false;

  // --- map view + tool state (v2) -------------------------------------------
  let destination = null; // {x, z} world coords, or null when no journey
  let routePath = []; // planned legs from the flight runtime, without the target
  let runtimeHasWaypoint = false; // the runtime still flies a journey (updated each tick)
  let showCrystals = prefs.showCrystals !== false;
  let showRoute = prefs.showRoute !== false;
  let mapView = {
    zoom: clamp(Number.isFinite(prefs.zoom) ? prefs.zoom : 1, 1, 4),
    center: null, // null = field centre; set by centre/follow
    follow: prefs.follow === true
  };
  function saveViewPrefs() {
    prefs.zoom = mapView.zoom;
    prefs.follow = mapView.follow;
    prefs.showCrystals = showCrystals;
    prefs.showRoute = showRoute;
    writePrefs(storage, prefs);
  }

  // Toolbar: every button really does what it says.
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
  const centerButton = makeTool("center", "◎", "Keskitä lohikäärmeeseen");
  const crystalsButton = makeTool("crystals", "💎", "Näytä tai piilota kristallit", true);
  const routeButton = makeTool("route", "🛣", "Näytä tai piilota reitti", true);
  const cancelButton = makeTool("cancel", "✕ Peruuta", "Peruuta matka");
  const followButton = makeTool("follow", "👁", "Seuraa lohikäärmettä", true);
  // Toolbar first, canvas below it: the toolbar must stay clickable in
  // portrait, where the camera bar covers the panel's bottom edge.
  body.append(toolbar, canvas);

  function updateToolStates() {
    const setPressed = (button, on) => {
      try { button.setAttribute("aria-pressed", on ? "true" : "false"); } catch { /* stub DOM */ }
      button.style.background = on ? "#315c6b" : "#10232d88";
    };
    setPressed(crystalsButton, showCrystals);
    setPressed(routeButton, showRoute);
    setPressed(followButton, mapView.follow);
    // The cancel button is live whenever a journey exists — either the
    // map holds a destination or the runtime is still flying one.
    cancelButton.disabled = !destination && !runtimeHasWaypoint;
    cancelButton.style.opacity = (destination || runtimeHasWaypoint) ? "1" : ".45";
  }
  zoomInButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom * 1.5, 1, 4); saveViewPrefs(); update(); });
  zoomOutButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom / 1.5, 1, 4); saveViewPrefs(); update(); });
  centerButton.addEventListener("click", () => {
    const snap = snapshot();
    if (snap.dragon) mapView.center = { x: snap.dragon.x, z: snap.dragon.z };
    saveViewPrefs();
    update();
  });
  crystalsButton.addEventListener("click", () => { showCrystals = !showCrystals; saveViewPrefs(); updateToolStates(); update(); });
  routeButton.addEventListener("click", () => { showRoute = !showRoute; saveViewPrefs(); updateToolStates(); update(); });
  followButton.addEventListener("click", () => {
    mapView.follow = !mapView.follow;
    // At zoom 1 the whole field is visible, so centring on the dragon is
    // a no-op and follow looks broken (v4 test). Following therefore
    // zooms in enough for the window to really track the dragon.
    if (mapView.follow && mapView.zoom < 2) mapView.zoom = 2;
    saveViewPrefs(); updateToolStates(); update();
  });
  cancelButton.addEventListener("click", () => cancelDestination());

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

  // SEIKKA-MAP-FIT07/FULLSCREEN11: the small portrait default (left 8,
  // top 64 below the HUD, width 132px/36vw) ends above the camera
  // control box. Dragging, resizes and the initial saved position all
  // clamp through seikkaMapClampPosition: inside the host and out of
  // the HUD reserve, never over the readings or the box pill.
  function clampPanelIntoHost() {
    const hostRect = host.getBoundingClientRect?.();
    const rect = panel.getBoundingClientRect?.();
    const pos = seikkaMapClampPosition(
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
  const onDragMove = event => {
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
  header.addEventListener("pointerdown", event => {
    if (event.target === minButton || event.target === closeButton) return;
    event.preventDefault?.();
    drag = {
      x: event.clientX, y: event.clientY,
      left: parseInt(panel.style.left, 10) || 8,
      top: parseInt(panel.style.top, 10) || mapLayout.top
    };
    view.addEventListener?.("pointermove", onDragMove);
    view.addEventListener?.("pointerup", onDragEnd);
    view.addEventListener?.("pointercancel", onDragEnd);
  });

  // --- long-press destination (v2, touch-hardened in P0) -------------------
  let pressTimer = null, pressStart = null, pressFeedbackTimer = null;
  function clearPress() {
    if (pressTimer !== null) { clearTimeout(pressTimer); pressTimer = null; }
    pressStart = null;
    try { canvas.style.outline = ""; } catch { /* stub DOM */ }
  }
  function pressRejected() {
    // Visible, bounded feedback: a recognised long-press whose waypoint
    // the runtime refused must not look like "nothing happened".
    try {
      canvas.style.outline = "2px solid #ff8a7a";
      title.textContent = "⚠ Ei kelpaa";
    } catch { /* stub DOM */ }
    if (pressFeedbackTimer !== null) clearTimeout(pressFeedbackTimer);
    pressFeedbackTimer = setTimeout(() => {
      pressFeedbackTimer = null;
      try {
        canvas.style.outline = "";
        title.textContent = "🐉 Kartta";
      } catch { /* stub DOM */ }
    }, 1200);
  }
  function refreshRoutePath() {
    routePath = [];
    if (!destination) return;
    try {
      const wp = getWaypoint?.();
      const legs = Array.isArray(wp?.legs) ? wp.legs.slice(Number.isFinite(wp.index) ? wp.index : 0) : [];
      routePath = legs
        .filter(l => Number.isFinite(l?.x) && Number.isFinite(l?.z) &&
          Math.hypot(l.x - destination.x, l.z - destination.z) > 0.5)
        .map(l => ({ x: l.x, z: l.z }));
    } catch { routePath = []; }
  }
  function handleLongPress(point) {
    if (destroyed || !open || !longPressNav) return false;
    if (typeof setWaypoint !== "function") return false;
    const rect = canvas.getBoundingClientRect?.() ||
      { left: 0, top: 0, width: canvas.width, height: canvas.height };
    const sx = canvas.width / (rect.width || canvas.width);
    const sy = canvas.height / (rect.height || canvas.height);
    const world = mapToWorld(
      (point.x - (rect.left || 0)) * sx,
      (point.y - (rect.top || 0)) * sy,
      canvas.width, canvas.height, viewBounds(mapView));
    // A press on/near a crystal marker carries the crystal's height, so
    // the autopilot climbs to collect altitude (the violet crystal is
    // unreachable at the old groundY+3 cruise). Plain map points stay
    // two-dimensional and keep the old descent behaviour.
    try {
      const near = snapshot().crystals
        .filter(c => !c.got && Number.isFinite(c.y))
        .sort((a, b) => Math.hypot(a.x - world.x, a.z - world.z) -
          Math.hypot(b.x - world.x, b.z - world.z))[0];
      if (near && Math.hypot(near.x - world.x, near.z - world.z) <= 2.5) world.y = near.y;
    } catch { /* height is an enhancement; XZ navigation still works */ }
    let accepted = false;
    try { accepted = setWaypoint(world); } catch { accepted = false; }
    if (!accepted) { pressRejected(); return false; }
    destination = Number.isFinite(world.y)
      ? { x: world.x, y: world.y, z: world.z }
      : { x: world.x, z: world.z };
    refreshRoutePath();
    updateToolStates();
    update();
    return true;
  }
  canvas.addEventListener("pointerdown", event => {
    if (pressStart) return; // a second finger must not cancel the first
    if (event.isPrimary === false) return;
    if (event.pointerType === "mouse" && event.button > 0) return;
    // Claim the gesture before the browser can turn it into a scroll,
    // zoom, selection or long-press callout (pointercancel).
    event.preventDefault?.();
    let captured = false;
    try { canvas.setPointerCapture?.(event.pointerId); captured = true; } catch { captured = false; }
    pressStart = {
      x: event.clientX, y: event.clientY,
      pointerId: event.pointerId,
      pointerType: event.pointerType || "mouse",
      captured
    };
    try { canvas.style.outline = "2px solid #ffd97a"; } catch { /* stub DOM */ }
    pressTimer = setTimeout(() => {
      pressTimer = null;
      if (!pressStart) return;
      const point = pressStart;
      pressStart = null;
      try { canvas.style.outline = ""; } catch { /* stub DOM */ }
      handleLongPress(point);
    }, longPressMs);
  });
  canvas.addEventListener("pointermove", event => {
    if (!pressStart || event.pointerId !== pressStart.pointerId) return;
    if (pressStart.pointerType === "mouse" && event.buttons === 0) { clearPress(); return; }
    const limit = pressStart.pointerType === "touch" || pressStart.pointerType === "pen"
      ? SEIKKA_MAP_LONG_PRESS_TOUCH_MOVE_PX
      : SEIKKA_MAP_LONG_PRESS_MOVE_PX;
    if (Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) > limit) clearPress();
  });
  for (const name of ["pointerup", "pointercancel"]) {
    canvas.addEventListener(name, event => {
      if (pressStart && event.pointerId === pressStart.pointerId) clearPress();
    });
  }
  // With pointer capture a touch that slides off the small canvas still
  // belongs to this press; only an uncaptured mouse leaving cancels.
  canvas.addEventListener("pointerleave", event => {
    if (pressStart && event.pointerId === pressStart.pointerId &&
        pressStart.pointerType === "mouse" && !pressStart.captured) clearPress();
  });
  const preventContextMenu = event => event.preventDefault?.();
  canvas.addEventListener("contextmenu", preventContextMenu);
  panel.addEventListener("contextmenu", preventContextMenu);

  function cancelDestination() {
    // Cancel always reaches the runtime: the marker can already be gone
    // (arrival / stale-marker checks) while the runtime is still flying,
    // and then the button must still stop the journey. In v4 this early
    // return left the navigator flying (throttle stuck at 100%).
    const had = !!destination || runtimeHasWaypoint;
    destination = null;
    routePath = [];
    try { setWaypoint?.(null); } catch { /* runtime already gone */ }
    updateToolStates();
    update();
    return had;
  }

  function snapshot() {
    let dragon = null, quest = null;
    try { dragon = getDragon?.() || null; } catch { dragon = null; }
    try { quest = getQuest?.() || null; } catch { quest = null; }
    const state = dragon?.state ?? dragon;
    const pos = state?.position;
    const dragonPoint = Array.isArray(pos) && pos.length === 3
      ? { x: pos[0], y: pos[1], z: pos[2], yaw: state.yaw || 0 }
      : null;
    let crystals = [], home = null;
    try {
      const points = quest?.framePoints?.() || null;
      const status = quest?.status?.() || null;
      if (points && points.length >= 4) {
        home = points[0];
        crystals = points.slice(1, 4).map((p, i) => ({
          x: p[0], y: p[1], z: p[2],
          color: SEIKKA_MAP_CRYSTAL_COLORS[i],
          got: status ? (status.collectedIds || []).includes(SEIKKA_MAP_CRYSTAL_IDS[i]) : false
        }));
      }
    } catch { crystals = []; home = null; }
    return { dragon: dragonPoint, crystals, home };
  }

  function update() {
    if (destroyed || !open) return false;
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return false;
    const snap = snapshot();
    if (mapView.follow && snap.dragon) {
      mapView.center = { x: snap.dragon.x, z: snap.dragon.z };
    }
    // One read of the live journey state per tick: the cancel button and
    // the marker logic both use it, so a journey the runtime still flies
    // is never mistaken for "nothing to cancel".
    let wp = undefined;
    try { wp = getWaypoint?.(); } catch { wp = undefined; }
    runtimeHasWaypoint = wp !== null && wp !== undefined;
    if (destination) {
      if (snap.dragon && Math.hypot(destination.x - snap.dragon.x, destination.z - snap.dragon.z) < SEIKKA_MAP_ARRIVAL_RADIUS &&
          (!Number.isFinite(destination.y) || Math.abs(destination.y - snap.dragon.y) <= 2.2)) {
        // Arrived: the marker goes away (the runtime clears its waypoint too).
        destination = null;
        routePath = [];
        try { setWaypoint?.(null); } catch { /* already cleared */ }
      } else {
        // The flight runtime may have dropped the waypoint (manual input
        // took over mid-journey): a stale marker must not stay on the map.
        if (typeof getWaypoint === "function" && wp === null) {
          destination = null;
          routePath = [];
        } else {
          refreshRoutePath();
        }
      }
    }
    updateToolStates();
    if (minimized) return false;
    return drawSeikkaMap(ctx, {
      width: canvas.width, height: canvas.height,
      terrainSample, route, ...snap,
      destination, routePath,
      showCrystals, showRoute,
      bounds: viewBounds(mapView)
    });
  }

  const timer = setInterval(update, 100);
  host.append(panel, reopen);
  // SEIKKA-FULLSCREEN11: a saved position from an older layout is
  // clamped on install too, not only on drag/resize.
  if (open) clampPanelIntoHost();
  applyVisibility();
  updateToolStates();
  update();

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearInterval(timer);
    if (pressFeedbackTimer !== null) { clearTimeout(pressFeedbackTimer); pressFeedbackTimer = null; }
    view.removeEventListener?.("resize", onMapResize);
    clearPress();
    onDragEnd();
    panel.remove?.();
    reopen.remove?.();
  }

  return Object.freeze({
    element: panel, canvas, update, setOpen, setMinimized, destroy,
    cancelDestination,
    getState: () => ({
      open, minimized,
      destination: destination ? { ...destination } : null,
      routePath: routePath.map(p => ({ ...p })),
      view: { zoom: mapView.zoom, center: mapView.center ? { ...mapView.center } : null, follow: mapView.follow },
      showCrystals, showRoute, longPressNav
    })
  });
}
