/**
 * Seikka Preview boot — opens the existing Liitutaulu 3D runtime directly
 * into the first Taivas field. This is a preview-only route flag.
 */
import { installSeikkaField01Geometry } from "./field01-geometry.mjs";
import { installSeikkaWatermark } from "./watermark.mjs";
import { installSeikkaFlightRuntime } from "./flight-runtime.mjs";
import { installSeikkaCrystalQuest, addSeikkaCrystalGeometry } from "./crystal-quest.mjs";

export function launchSeikkaPreview({
  windowRef = globalThis.window,
  documentRef = globalThis.document,
  geometryInstaller = installSeikkaField01Geometry,
  watermarkInstaller = installSeikkaWatermark,
  flightInstaller = installSeikkaFlightRuntime
} = {}) {
  if (!windowRef || !documentRef) return { ok: false, reason: "browser-unavailable" };
  if (windowRef.AstralSeikkaStorageIsolationFailed === true) {
    return { ok: false, reason: "preview-storage-isolation-failed" };
  }

  const button = documentRef.getElementById("board-3d-toggle");
  const editor = windowRef.Astral3MFEditorD12;
  const board = windowRef.AstralBoard3D;
  if (!button || !editor || typeof editor.addParts !== "function" || !board?.getStatus) {
    return { ok: false, reason: "shared-3d-runtime-unavailable" };
  }

  if (!board.getStatus().active) button.click();
  const status = board.getStatus();
  if (!status.active || !status.webglReady) {
    return { ok: false, reason: "shared-webgl-runtime-not-ready" };
  }

  const terrainSample = (x, z) => windowRef.AstralTerrainD14B?.sample?.(x, z);

  const canvas = documentRef.getElementById("astral-3d-canvas");
  if (canvas) canvas.setAttribute("aria-label", "Seikka – Taivaan 3D-kenttä");

  watermarkInstaller({ documentRef, target: documentRef.body });
  const ground = terrainSample(0, 4);
  const home = [0, (Number.isFinite(ground) ? ground : -.57) + .40, 4];
  const crystalQuest = installSeikkaCrystalQuest(editor, { home, windowRef, documentRef, deferGeometry: true });
  if (!crystalQuest.ok) return { ok: false, reason: crystalQuest.reason };
  // SEIKKA-START-CAMERA03: the flight runtime inserts the dragon, and
  // astralInsertDragon places it beside existing geometry
  // (dx = scene xmax + 1.13). Installing the Taivas field first
  // (xmax 22.75) put the actor origin at x ~23.79; the pilot offset
  // back to home (-23.79) exceeds the board placement clamp (+/-12),
  // so the dragon rendered at x ~11.79 — off-screen in portrait
  // (ndc x ~3.10), bottom edge in landscape. Start flight BEFORE the
  // field geometry so the dragon lands near home and renders at the
  // logical spawn. Field strokes appended after the dragon are never
  // deleted, so the CRYSTAL06 index rule below still holds.
  // SEIKKA-P0 (issue #69): startup success is truthful. A failed flight
  // runtime used to be ignored and boot still returned {ok:true}, so
  // the game looked started while the dragon could not move. The
  // failure reason reaches the error banner via the result below.
  let flight;
  try {
    flight = flightInstaller({ windowRef, documentRef, questRuntime: crystalQuest.quest });
  } catch (error) {
    return {
      ok: false,
      reason: "flight-runtime-install-failed",
      diagnostic: { code: "flight-runtime-install-failed", message: String(error?.message || error).slice(0, 160) }
    };
  }
  if (!flight?.ok) {
    return {
      ok: false,
      reason: flight?.reason || "flight-runtime-install-failed",
      diagnostic: flight?.diagnostic || null,
      flight: flight || null
    };
  }
  const installed = geometryInstaller(editor, { scope: "preview", terrainSample });
  if (!installed.ok) {
    // Mandatory step failed after the flight runtime started: stop it
    // so a failed boot never leaves a half-started game running.
    try { windowRef.AstralSeikkaFlightRuntime?.stop?.(true); } catch { /* already stopped */ }
    return { ok: false, reason: installed.reason || "field-geometry-failed" };
  }
  editor.invalidate?.();
  // SEIKKA-CAMERA-BOX07: wrap the shared camera bar in a movable,
  // translucent, minimizable box. The original DOM node is moved, so
  // every existing button listener (including the flight Eteen rewire)
  // keeps working exactly as before.
  // SEIKKA-CONTROL09: a camera-box UI failure must never block the
  // crystal geometry or the map below. The installer is fail-safe and
  // retries when the bar appears late; this guard is the second layer.
  let cameraControlBox = null;
  try { cameraControlBox = installSeikkaCameraControlBox({ windowRef, documentRef }); }
  catch { cameraControlBox = null; }
  // SEIKKA-CRYSTAL06: the crystal strokes are appended only AFTER the
  // flight runtime has inserted the dragon. Collecting a crystal deletes
  // its strokes from the shared array; strokes stored before the dragon
  // would shift the dragon's indices while the AnimationBridge still
  // caches the old ones, and the next animate() would throw and kill the
  // flight loop for good (v5 production freeze: 0/3 -> 1/3, then every
  // reading locked until reload). Strokes after the dragon are safe to
  // delete, so the crystals go last.
  if (!addSeikkaCrystalGeometry(editor, crystalQuest)) {
    // Mandatory step failed after the flight runtime started: stop it
    // so a failed boot never leaves a half-started game running.
    try { windowRef.AstralSeikkaFlightRuntime?.stop?.(true); } catch { /* already stopped */ }
    return { ok: false, reason: "crystal-geometry-insertion-failed" };
  }
  import("./dragon-map01.mjs").then(mapModule => {
    try {
      const mapHost = canvas?.parentElement;
      if (!mapHost || typeof mapModule?.createSeikkaDragonMap !== "function") return;
      const created = mapModule.createSeikkaDragonMap({host: mapHost, documentRef, terrainSample,
        setWaypoint: point => point ? (windowRef.AstralSeikkaFlightRuntime?.setWaypoint?.(point) ?? false) : (windowRef.AstralSeikkaFlightRuntime?.clearWaypoint?.() ?? false),
        getWaypoint: () => windowRef.AstralSeikkaFlightRuntime?.waypoint?.() ?? null,
        getDragon: () => windowRef.AstralSeikkaFlightRuntime?.status?.().state ?? null,
        getQuest: () => crystalQuest.quest, initiallyOpen: true});
      // Debug/test hook: the live map handle (panel, update, destroy).
      if (created) windowRef.AstralSeikkaDragonMap = created;
    } catch { /* map is optional: flight and quest keep working */ }
  }).catch(() => { /* map is optional */ });
  return {
    ok: true,
    world: "Avoin aloitusalue",
    entryGates: ["Taivas", "Helvetti"],
    firstRealm: "Taivas",
    renderer: "shared-Astral-WebGL",
    geometry: installed,
    flight,
    crystalQuest: { ok: crystalQuest.ok, total: crystalQuest.crystals.length, home: crystalQuest.home },
    cameraControlBox: cameraControlBox ? { ok: true, minimized: (() => { try { return cameraControlBox.getState().minimized; } catch { return true; } })() } : { ok: false },
    camera: "shared-free-orbit-camera"
  };
}

export const SEIKKA_CAMERA_BOX_PREFS_KEY = "astral.seikka.cameraBox.v1";

const clampBox = (value, min, max) => Math.max(min, Math.min(max, value));

export function seikkaCameraBoxDefaultPosition(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const height = Number.isFinite(viewport.height) ? viewport.height : 768;
  if (width <= 900 && height > width) {
    if (height >= 900) {
      // SEIKKA-FULLSCREEN10: the camera box starts minimized in every
      // viewport so the flight area stays full-screen; saved prefs may
      // still reopen it. Position stays below the small map, clear of
      // the HUD at top-left and the permanent thumb controls below.
      return { left: 8, top: 374, width: Math.min(360, width - 16), minimized: true };
    }
    // SEIKKA-CONTROL09: portrait heights under 900px (e.g. 360x800)
    // have no room for the open grid above the permanent Nouse /
    // Lennä eteen / Laskeudu column, so start minimized below the map
    // instead of covering the thumb controls. The permanent flight
    // buttons are outside the box either way.
    return { left: 8, top: 318, width: 220, minimized: true };
  }
  if (height >= width) {
    const boxWidth = Math.min(360, width - 24);
    return { left: Math.max(8, width - boxWidth - 12), top: 92, width: boxWidth, minimized: true };
  }
  if (height < 420) {
    // Short landscape: minimized and centred, clear of the map on the
    // left and the permanent flight column on the right.
    return { left: Math.max(8, Math.round((width - 220) / 2)), top: 72, width: 220, minimized: true };
  }
  // Landscape: centred between the map (ends ~x=204) and the permanent
  // flight column (right ~118px), never over either thumb control.
  const boxWidth = Math.min(360, width - 24);
  const centred = Math.round((width - boxWidth) / 2);
  const maxLeft = Math.max(8, width - boxWidth - 118);
  const left = Math.round(clampBox(centred, Math.min(212, maxLeft), maxLeft));
  return { left, top: 92, width: boxWidth, minimized: true };
}

export function clampSeikkaCameraBoxPosition(position = {}, viewport = {}, size = {}, options = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const height = Number.isFinite(viewport.height) ? viewport.height : 768;
  const boxWidth = Number.isFinite(size.width) ? size.width : 220;
  const boxHeight = Number.isFinite(size.height) ? size.height : 44;
  let left = clampBox(Number.isFinite(position.left) ? position.left : 8, 4, Math.max(4, width - boxWidth - 4));
  let top = clampBox(Number.isFinite(position.top) ? position.top : 92, 4, Math.max(4, height - boxHeight - 4));
  if (!options.minimized) {
    // SEIKKA-CONTROL09: an open box (default, dragged or restored from
    // saved prefs) is kept out of the permanent thumb-control reserve:
    // joystick bottom-left, Nouse/Lennä eteen/Laskeudu bottom-right.
    // Flight controls also render above the box (z-index 140 > 138);
    // the box renders above the map (138 > 130) so its pill stays
    // clickable even where a saved map position overlaps it (v11).
    if (width <= 900 && height > width) {
      const reserve = width <= 480 ? 334 : 290;
      top = Math.min(top, Math.max(4, height - boxHeight - reserve));
    } else if (width > height && left + boxWidth > width - 118 && top + boxHeight > height - 290) {
      left = Math.min(left, Math.max(4, width - boxWidth - 118));
    }
  }
  return { left: Math.round(left), top: Math.round(top) };
}

function readCameraBoxPrefs(storage) {
  try { return JSON.parse(storage?.getItem?.(SEIKKA_CAMERA_BOX_PREFS_KEY) || "null") || {}; }
  catch { return {}; }
}

function installSeikkaCameraControlBoxNow({
  windowRef = globalThis.window,
  documentRef = globalThis.document,
  storage = null
} = {}) {
  if (!windowRef || !documentRef?.getElementById || !documentRef?.createElement) return null;
  const existing = documentRef.getElementById("seikka-camera-control-box");
  if (existing && windowRef.AstralSeikkaCameraControlBox) return windowRef.AstralSeikkaCameraControlBox;
  const bar = documentRef.getElementById("astral-camera-nav-bar");
  const host = bar?.parentElement;
  if (!bar || !host?.append || !host?.insertBefore) return null;
  // SEIKKA-CONTROL09: installation is all-or-nothing. Any throw after
  // the bar has been moved rolls the bar back to its host with its
  // original style, removes the partial box and returns null, so a UI
  // failure can never leave the game without camera controls or block
  // the crystal geometry / map that boot installs after this.
  const barStyleProps = ["position", "left", "right", "bottom", "maxHeight", "overflow",
    "background", "border", "padding", "flexWrap", "touchAction", "display"];
  const originalBarStyle = {};
  for (const prop of barStyleProps) originalBarStyle[prop] = bar.style?.[prop] ?? "";
  const originalBarHidden = bar.hidden;
  let boxRef = null;
  let cleanup = () => {};
  try {
  if (!storage) {
    try { storage = windowRef.localStorage || null; } catch { storage = null; }
  }
  const prefs = readCameraBoxPrefs(storage);
  const viewport = () => {
    const rect = host.getBoundingClientRect?.();
    return {
      width: rect?.width || windowRef.innerWidth || documentRef.documentElement?.clientWidth || 1024,
      height: rect?.height || windowRef.innerHeight || documentRef.documentElement?.clientHeight || 768
    };
  };
  const defaults = seikkaCameraBoxDefaultPosition(viewport());
  let minimized = typeof prefs.minimized === "boolean" ? prefs.minimized : defaults.minimized;
  let left = Number.isFinite(prefs.left) ? prefs.left : defaults.left;
  let top = Number.isFinite(prefs.top) ? prefs.top : defaults.top;

  const box = documentRef.createElement("section");
  boxRef = box;
  box.id = "seikka-camera-control-box";
  box.className = "seikka-camera-control-box";
  box.setAttribute("aria-label", "Kameraohjaus");
  // SEIKKA-PERF08: translucency comes from the rgba background alone.
  // A backdrop blur over the continuously repainting WebGL canvas is
  // prohibitively expensive on phone GPUs (v7 froze the game page).
  box.style.cssText = "position:absolute;z-index:138;box-sizing:border-box;border:1px solid #d5bd85aa;border-radius:12px;background:rgba(8,25,42,.68);color:#f5e8c9;font:12px system-ui;box-shadow:0 6px 22px #0007;touch-action:none;overflow:hidden;";
  box.style.background = "rgba(8,25,42,.68)";
  box.style.width = defaults.width + "px";
  box.style.maxWidth = "calc(100% - 16px)";

  const header = documentRef.createElement("div");
  header.className = "seikka-camera-control-box-header";
  header.style.cssText = "display:flex;align-items:center;gap:8px;padding:6px 8px;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none;background:rgba(8,25,42,.42);";
  const title = documentRef.createElement("span");
  title.textContent = "📷 Kameraohjaus";
  title.style.cssText = "flex:1 1 auto;font-weight:750;letter-spacing:.02em;white-space:nowrap;";
  const minButton = documentRef.createElement("button");
  minButton.type = "button";
  minButton.style.cssText = "min-width:32px;min-height:32px;border:1px solid #ffffff77;border-radius:8px;background:rgba(16,35,45,.72);color:#fff;font:18px system-ui;touch-action:manipulation;";
  header.append(title, minButton);

  const body = documentRef.createElement("div");
  body.className = "seikka-camera-control-box-body";
  body.style.cssText = "padding:2px 6px 7px;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;";

  // Move (do not clone) the shared bar: all listeners survive. Its old
  // fixed strip positioning and 95/150px height cap are removed, so the
  // last row (Ylös/Alas/Palauta) is no longer cut off in portrait.
  host.insertBefore(box, bar);
  body.append(bar);
  box.append(header, body);
  bar.style.position = "static";
  bar.style.left = "auto";
  bar.style.right = "auto";
  bar.style.bottom = "auto";
  bar.style.maxHeight = "none";
  bar.style.overflow = "visible";
  bar.style.background = "transparent";
  bar.style.border = "none";
  bar.style.padding = "2px";
  bar.style.flexWrap = "wrap";
  bar.style.touchAction = "manipulation";

  const barVisible = () => !bar.hidden && bar.style.display !== "none";
  function savePrefs() {
    try {
      storage?.setItem?.(SEIKKA_CAMERA_BOX_PREFS_KEY, JSON.stringify({ left, top, minimized }));
    } catch { /* prefs are best-effort */ }
  }
  function clampIntoView() {
    const view = viewport();
    const rect = box.getBoundingClientRect?.();
    const size = {
      width: rect?.width || box.offsetWidth || defaults.width,
      height: rect?.height || box.offsetHeight || (minimized ? 44 : 240)
    };
    const next = clampSeikkaCameraBoxPosition({ left, top }, view, size, { minimized: minimized || !barVisible() });
    left = next.left;
    top = next.top;
    const nextLeft = left + "px";
    const nextTop = top + "px";
    if (box.style.left !== nextLeft) box.style.left = nextLeft;
    if (box.style.top !== nextTop) box.style.top = nextTop;
    const maxBody = Math.max(96, view.height - top - 118) + "px";
    if (body.style.maxHeight !== maxBody) body.style.maxHeight = maxBody;
  }
  // SEIKKA-PERF08: the MutationObserver below watches the bar's style
  // attribute, so applyState can be called for style writes that do not
  // change visibility at all. Re-applying would force layout through
  // getBoundingClientRect() every time; make unchanged state a no-op.
  // Drag and resize call clampIntoView() directly, so they still work.
  let appliedStateKey = null;
  function applyState() {
    const visible = barVisible();
    const stateKey = (visible ? "visible" : "hidden") + "|" + (minimized ? "min" : "open");
    if (stateKey === appliedStateKey) return false;
    appliedStateKey = stateKey;
    body.style.display = minimized || !visible ? "none" : "";
    box.style.width = minimized || !visible ? "auto" : defaults.width + "px";
    minButton.textContent = minimized || !visible ? "+" : "–";
    minButton.setAttribute("aria-label", minimized || !visible ? "Avaa kameraohjaus" : "Pienennä kameraohjaus");
    minButton.setAttribute("aria-expanded", String(!minimized && visible));
    clampIntoView();
    return true;
  }
  function setMinimized(value) {
    minimized = !!value;
    savePrefs();
    applyState();
    return minimized;
  }
  minButton.addEventListener("click", () => {
    if (!barVisible()) {
      // Piirrä hid the shared bar; the small box is the way back.
      try { windowRef.AstralCameraControlsD08e?.enable?.(true); } catch { /* bar stays hidden */ }
      setMinimized(false);
      return;
    }
    setMinimized(!minimized);
  });

  let drag = null;
  const onDragMove = event => {
    if (!drag) return;
    left = drag.left + (event.clientX - drag.x);
    top = drag.top + (event.clientY - drag.y);
    clampIntoView();
  };
  const onDragEnd = () => {
    if (!drag) return;
    drag = null;
    savePrefs();
    windowRef.removeEventListener?.("pointermove", onDragMove);
    windowRef.removeEventListener?.("pointerup", onDragEnd);
    windowRef.removeEventListener?.("pointercancel", onDragEnd);
    windowRef.removeEventListener?.("blur", onDragEnd);
  };
  header.addEventListener("pointerdown", event => {
    if (event.target === minButton) return;
    event.preventDefault?.();
    drag = { x: event.clientX, y: event.clientY, left, top };
    try { header.setPointerCapture?.(event.pointerId); } catch { /* window fallback */ }
    windowRef.addEventListener?.("pointermove", onDragMove);
    windowRef.addEventListener?.("pointerup", onDragEnd);
    windowRef.addEventListener?.("pointercancel", onDragEnd);
    windowRef.addEventListener?.("blur", onDragEnd);
  });
  header.addEventListener?.("lostpointercapture", onDragEnd);
  const onResize = () => { clampIntoView(); savePrefs(); };
  windowRef.addEventListener?.("resize", onResize);

  let observer = null;
  try {
    const Observer = documentRef.defaultView?.MutationObserver || globalThis.MutationObserver;
    if (typeof Observer === "function") {
      observer = new Observer(applyState);
      observer.observe(bar, { attributes: true, attributeFilter: ["style", "hidden"] });
    }
  } catch { observer = null; }
  cleanup = () => {
    onDragEnd();
    observer?.disconnect?.();
    windowRef.removeEventListener?.("resize", onResize);
  };

  applyState();
  const handle = Object.freeze({
    element: box,
    header,
    body,
    bar,
    setMinimized,
    getState: () => ({ left, top, minimized, barVisible: barVisible() }),
    destroy() {
      onDragEnd();
      observer?.disconnect?.();
      windowRef.removeEventListener?.("resize", onResize);
      if (box.parentElement === host) host.insertBefore(bar, box);
      box.remove?.();
      if (windowRef.AstralSeikkaCameraControlBox === handle) delete windowRef.AstralSeikkaCameraControlBox;
    }
  });
  windowRef.AstralSeikkaCameraControlBox = handle;
  return handle;
  } catch {
    try { cleanup(); } catch { /* rollback continues */ }
    try {
      if (boxRef?.parentElement === host) host.insertBefore(bar, boxRef);
      else if (bar.parentElement !== host) host.append(bar);
    } catch { /* bar stays where it is; flight controls are permanent */ }
    try { boxRef?.remove?.(); } catch { /* partial box stays inert */ }
    try {
      for (const prop of barStyleProps) bar.style[prop] = originalBarStyle[prop];
      bar.hidden = originalBarHidden;
    } catch { /* style restore is best-effort */ }
    try {
      if (windowRef.AstralSeikkaCameraControlBox?.element === boxRef) {
        delete windowRef.AstralSeikkaCameraControlBox;
      }
    } catch { /* global handle is only a debug hook */ }
    return null;
  }
}

/**
 * SEIKKA-CONTROL09: fail-safe camera-box installation. If the shared
 * camera bar is not in the DOM yet at boot (or its host is unusable),
 * a MutationObserver retries once it appears instead of giving up;
 * the returned pending handle keeps boot's result handling working.
 * A bar/host pair whose installation already failed is not retried
 * until a different bar or host appears, so rollback mutations cannot
 * loop. This function never throws.
 */
export function installSeikkaCameraControlBox({
  windowRef = globalThis.window,
  documentRef = globalThis.document,
  storage = null
} = {}) {
  try {
    if (!windowRef || !documentRef?.getElementById || !documentRef?.createElement) return null;
    if (windowRef.AstralSeikkaCameraControlBox) return windowRef.AstralSeikkaCameraControlBox;
    const barBefore = documentRef.getElementById("astral-camera-nav-bar");
    const hostBefore = barBefore?.parentElement;
    const installed = installSeikkaCameraControlBoxNow({ windowRef, documentRef, storage });
    if (installed) return installed;
    let failedBar = barBefore && hostBefore ? barBefore : null;
    let failedHost = barBefore && hostBefore ? hostBefore : null;
    let observer = null;
    let realHandle = null;
    let destroyed = false;
    const pending = Object.freeze({
      element: null,
      pending: true,
      setMinimized: value => realHandle ? realHandle.setMinimized(value) : true,
      getState: () => realHandle ? realHandle.getState()
        : { left: 0, top: 0, minimized: true, barVisible: false, pending: true },
      destroy() {
        destroyed = true;
        try { observer?.disconnect?.(); } catch { /* already gone */ }
        realHandle?.destroy?.();
        try {
          if (windowRef.AstralSeikkaCameraControlBox === pending) {
            delete windowRef.AstralSeikkaCameraControlBox;
          }
        } catch { /* debug hook only */ }
      }
    });
    const tryLater = () => {
      if (destroyed || realHandle) return;
      let bar = null, host = null;
      try {
        bar = documentRef.getElementById("astral-camera-nav-bar");
        host = bar?.parentElement;
      } catch { return; }
      if (!bar || !host?.append || !host?.insertBefore) return;
      if (bar === failedBar && host === failedHost) return;
      realHandle = installSeikkaCameraControlBoxNow({ windowRef, documentRef, storage });
      if (realHandle) {
        try { observer?.disconnect?.(); } catch { /* already gone */ }
        windowRef.AstralSeikkaCameraControlBox = realHandle;
      } else {
        failedBar = bar;
        failedHost = host;
      }
    };
    const Observer = documentRef.defaultView?.MutationObserver || globalThis.MutationObserver;
    const observeTarget = documentRef.body || documentRef.documentElement;
    if (typeof Observer !== "function" || !observeTarget) return null;
    observer = new Observer(tryLater);
    observer.observe(observeTarget, { childList: true, subtree: true });
    windowRef.AstralSeikkaCameraControlBox = pending;
    return pending;
  } catch {
    return null;
  }
}

/**
 * SEIKKA-FULLSCREEN10: Mika — "Lento alue täytyy saada koko ruutu
 * tilaan." The flight area fills the whole viewport, a ⛶ button asks
 * the browser for real fullscreen from the user's own tap, and the
 * editor chrome (bottom menu bar, Observatorio link, menu-skin header)
 * is hidden in game mode so nothing squeezes the flight area.
 */

// Editor chrome that must not squeeze the flight area in game mode.
// The menu bar/panel/quick tools are appended to <body> by the menu
// pilot, the skin header buttons live in #stage, and the Observatorio
// entry is the board signature / a plain link (handled by text below).
export const SEIKKA_EDITOR_CHROME_IDS = Object.freeze([
  "menu-core01-bar", "menu-core01-panel", "menu-core01-status",
  "menu-core02-quick", "menu-core02-quick-toggle",
  "menu-core02-header", "menu-core02-frame",
  "menu-core02-left", "menu-core02-title", "menu-core02-right",
  "menu-core02-structure", "menu-core02-views",
  "astral-board-observatory-signature", "astral-preset-launcher",
  "cz-dock",
  // SEIKKA-FULLSCREEN11: the white "Seikkailu01 · 0–120 s" animator
  // button (inline script in the board page, bottom-left) covered part
  // of the joystick in production. It is editor/adventure chrome, not
  // a flight control, so it leaves the game view entirely.
  "seikkailu01-opening"
]);

function hideChromeElement(el) {
  // SEIKKA-FULLSCREEN11: the menu skin re-shows the Observatorio
  // signature with an author-level `display:flex!important` rule whose
  // specificity beats both the v10 shell CSS and a plain inline
  // `display:none`. An inline !important declaration wins over author
  // !important, so hide that way (plain assignment as fallback).
  try {
    if (typeof el.style?.setProperty === "function") {
      el.style.setProperty("display", "none", "important");
    } else if (el.style) {
      el.style.display = "none";
    }
  } catch { if (el.style) el.style.display = "none"; }
  if (el.dataset) el.dataset.seikkaEditorChrome = "hidden";
}

export function hideSeikkaEditorChrome(documentRef) {
  let hidden = 0;
  try {
    for (const id of SEIKKA_EDITOR_CHROME_IDS) {
      const el = documentRef.getElementById?.(id);
      if (el && el.dataset?.seikkaEditorChrome !== "hidden") {
        hideChromeElement(el);
        hidden++;
      }
    }
    // The Observatorio entry has no stable id across builds; it is a
    // plain link/button with exactly that label. Hide only exact-label
    // elements outside the game overlays, never game controls.
    const candidates = documentRef.querySelectorAll?.("a,button") || [];
    for (const el of candidates) {
      const label = String(el.textContent || "").trim();
      if ((label === "Observatorio" || label === "Observatory") &&
          el.dataset?.seikkaEditorChrome !== "hidden" && !el.id?.startsWith?.("seikka-")) {
        hideChromeElement(el);
        hidden++;
      }
    }
  } catch { /* chrome hiding is cosmetic; the game must still boot */ }
  return hidden;
}

function installEditorChromeHiding(windowRef, documentRef) {
  hideSeikkaEditorChrome(documentRef);
  // The menu pilot appends its bar after boot; watch for late chrome
  // and hide it as it appears. Scans are coalesced per microtask and
  // the observer disconnects once the menu bar has been seen (or after
  // a bounded number of scans), so it never taxes the flight loop.
  try {
    const Observer = documentRef.defaultView?.MutationObserver || globalThis.MutationObserver;
    const target = documentRef.body || documentRef.documentElement;
    if (typeof Observer !== "function" || !target) return;
    let scans = 0, queued = false;
    const observer = new Observer(() => {
      if (queued) return;
      queued = true;
      const run = () => {
        queued = false;
        scans++;
        hideSeikkaEditorChrome(documentRef);
        // SEIKKA-FULLSCREEN11: the menu skin applies its class and the
        // Seikkailu01 button appears asynchronously; keep re-hiding
        // until the bar, the signature and the opening button have all
        // been seen hidden (bounded, coalesced per microtask).
        const seen = id => documentRef.getElementById?.(id)?.dataset?.seikkaEditorChrome === "hidden";
        if ((seen("menu-core01-bar") && seen("astral-board-observatory-signature") &&
             seen("seikkailu01-opening")) || scans >= 120) {
          try { observer.disconnect(); } catch { /* already gone */ }
        }
      };
      try { queueMicrotask(run); } catch { run(); }
    });
    observer.observe(target, { childList: true, subtree: true });
  } catch { /* CSS in the shell still hides the known ids */ }
}

function fullscreenElementOf(documentRef) {
  try {
    return documentRef.fullscreenElement || documentRef.webkitFullscreenElement || null;
  } catch { return null; }
}

function dispatchViewportResize(windowRef) {
  // The board's draw() reads the wrap rect and sets the canvas size and
  // gl.viewport from it, and it schedules on window resize. Fullscreen
  // and rotation usually fire resize themselves; dispatch one anyway
  // (next frame, after layout) so the canvas never keeps a stale size.
  const fire = () => {
    try {
      const EventCtor = windowRef.Event || globalThis.Event;
      windowRef.dispatchEvent?.(new EventCtor("resize"));
    } catch { /* board also redraws on its own schedule */ }
  };
  try {
    if (typeof windowRef.requestAnimationFrame === "function") {
      windowRef.requestAnimationFrame(fire);
    } else fire();
  } catch { fire(); }
}

/**
 * Toggle browser fullscreen for the game. Must be called from a user
 * gesture (the ⛶ button tap); without one the browser rejects and we
 * simply stay in the full-viewport layout. Never throws: unsupported
 * fullscreen (some in-app browsers) leaves the game exactly as it was.
 * Returns true when a fullscreen request/exit was issued.
 */
export function toggleSeikkaFullscreen({ windowRef = globalThis.window, documentRef = globalThis.document } = {}) {
  try {
    if (!windowRef || !documentRef) return false;
    if (fullscreenElementOf(documentRef)) {
      const exit = documentRef.exitFullscreen || documentRef.webkitExitFullscreen;
      if (typeof exit !== "function") return false;
      const result = exit.call(documentRef);
      if (result && typeof result.catch === "function") result.catch(() => {});
      return true;
    }
    const root = documentRef.documentElement || documentRef.body;
    const request = root?.requestFullscreen || root?.webkitRequestFullscreen;
    if (!root || typeof request !== "function") return false;
    let result;
    try {
      result = request.call(root, { navigationUI: "hide" });
    } catch {
      result = request.call(root);
    }
    if (result && typeof result.catch === "function") result.catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function installSeikkaFullscreenButton({
  windowRef = globalThis.window,
  documentRef = globalThis.document
} = {}) {
  try {
    if (!windowRef || !documentRef?.createElement || !documentRef.body?.append) return null;
    const existing = documentRef.getElementById?.("seikka-fullscreen-button");
    if (existing) return existing;
    const en = documentRef.documentElement?.lang === "en";
    const button = documentRef.createElement("button");
    button.id = "seikka-fullscreen-button";
    button.type = "button";
    button.textContent = "⛶";
    button.setAttribute("aria-label", en ? "Full screen" : "Koko ruutu");
    button.title = en ? "Full screen" : "Koko ruutu";
    // Top-right beside the stop button (right 12px, 36px wide). No
    // backdrop blur (v8 lesson); translucent rgba only.
    button.style.cssText = "position:fixed;right:calc(max(12px,env(safe-area-inset-right)) + 44px);top:max(12px,env(safe-area-inset-top));z-index:1500;width:36px;height:36px;border:1px solid #ffffff66;border-radius:50%;background:#10232d88;color:#fff;font:17px system-ui;touch-action:manipulation;";
    const sync = () => {
      const active = !!fullscreenElementOf(documentRef);
      button.textContent = active ? "🗗" : "⛶";
      button.setAttribute("aria-label", active
        ? (en ? "Exit full screen" : "Poistu koko ruudusta")
        : (en ? "Full screen" : "Koko ruutu"));
      button.setAttribute("aria-pressed", String(active));
      dispatchViewportResize(windowRef);
    };
    button.addEventListener("click", () => { toggleSeikkaFullscreen({ windowRef, documentRef }); });
    documentRef.addEventListener?.("fullscreenchange", sync);
    documentRef.addEventListener?.("webkitfullscreenchange", sync);
    windowRef.addEventListener?.("orientationchange", () => dispatchViewportResize(windowRef));
    documentRef.body.append(button);
    return button;
  } catch {
    return null;
  }
}

function installPreviewShell(documentRef) {
  if (documentRef.getElementById("seikka-preview-shell")) return;
  const style = documentRef.createElement("style");
  style.id = "seikka-preview-shell";
  style.textContent = `
    html,body{margin:0!important;padding:0!important;width:100%!important;height:100%!important;max-width:none!important;overflow:hidden!important;background:#081426!important}
    body{display:block!important;justify-content:initial!important}
    /* SEIKKA-FULLSCREEN11: the flight area fills the whole viewport in
       both orientations, with or without browser fullscreen. The
       selectors carry html/body + the menu-skin class because the
       menu skin insets the canvas with
       #stage.menu-core02-skin #board-wrap{left:var(--mc02-x)!important;
       top:var(--mc02-y)!important;width:var(--mc02-w)!important;
       height:var(--mc02-h)!important} — specificity (2,1,0), which
       beat v10's plain #board-wrap (1,0,0) despite !important on
       both sides, leaving ~115px/90px dark bars and side margins on
       Mika's phone. (2,1,2) wins regardless of stylesheet order. */
    html body #stage,html body #stage.menu-core02-skin{position:fixed!important;inset:0!important;left:0!important;top:0!important;right:0!important;bottom:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;background:#081426!important}
    :fullscreen html body #stage,:-webkit-full-screen html body #stage{width:100vw!important;height:100vh!important;height:100dvh!important}
    html body #stage>*:not(#board-wrap){display:none!important}
    html body #stage #board-wrap,html body #stage.menu-core02-skin #board-wrap{position:absolute!important;inset:0!important;left:0!important;top:0!important;right:0!important;bottom:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;z-index:1!important;background:#081426!important}
    html body #stage #board-wrap #astral-3d-canvas{position:absolute!important;inset:0!important;left:0!important;top:0!important;width:100%!important;height:100%!important;display:block!important}
    #board-wrap>svg,#board-wrap>#aim,#board-wrap>#selection{display:none!important}
    #back,#rabbit,#nose,#hint,#latest-note,#zoom-out,#zoom-in,#drawing-mode,#crop,#gyro-practice,#more,#status,#sheet,#board-3d-choice,#board-3d-toolbar,#board-3d-layers,#board-3d-state{display:none!important}
    /* SEIKKA-FULLSCREEN10: editor chrome leaves the game entirely — the
       bottom menu bar (Järjestä/Kamera/Mallit/Muokkaa/Animoi/
       Esiasetukset), its panel/quick tools, the menu-skin header and
       the Observatorio signature/link squeezed the flight area. They
       are hidden only by this game shell; the editor itself is
       untouched and returns when the Seikka route is left. */
    #menu-core01-bar,#menu-core01-panel,#menu-core01-status,#menu-core02-quick,#menu-core02-quick-toggle,#menu-core02-header,#menu-core02-frame,#menu-core02-left,#menu-core02-title,#menu-core02-right,#menu-core02-structure,#menu-core02-views,#astral-board-observatory-signature,#astral-preset-launcher,#cz-dock,#seikkailu01-opening{display:none!important}
    /* SEIKKA-FULLSCREEN11: the menu skin re-shows the signature with
       html.menu-core02-unified-entry body #stage.menu-core02-skin
       #astral-board-observatory-signature{display:flex!important;...}
       (specificity 2,2,2) — it appeared twice in production (top,
       under the SEIKKA pill, plus the intentional watermark pill at
       the bottom). This rule out-specifies it (2,2,4); the inline
       !important hide in hideSeikkaEditorChrome is the second layer.
       The white Seikkailu01 animator button covered the joystick. */
    html.menu-core02-unified-entry body main#stage.menu-core02-skin a#astral-board-observatory-signature,html body #stage a#astral-board-observatory-signature,html body button#seikkailu01-opening{display:none!important;visibility:hidden!important;pointer-events:none!important}
    /* SEIKKA-FLIGHT03: the title shared the top-left corner with the flight
       HUD and the Observatorio signature; it now sits top-right below the
       stop button, above every chrome layer, and never wraps. */
    /* SEIKKA-FULLSCREEN11: the SEIKKA title pill leaves the flight
       area clear in game mode; it only reappears (inline display) if
       the game fails to start, as the error banner. */
    #seikka-preview-title{display:none;position:fixed;right:max(12px,env(safe-area-inset-right));left:auto;top:52px;z-index:1500;padding:7px 11px;border:1px solid #d5bd85;border-radius:9px;background:#0c1c2cdd;color:#f5e8c9;font:700 12px/1.2 system-ui,sans-serif;letter-spacing:.08em;pointer-events:none;white-space:nowrap}
    [data-astral-seikka-watermark]{color:#4b2b19!important;text-shadow:0 0 2px #ffedc0,0 0 5px #ffedc0!important}
    /* SEIKKA-MOBILE01: camera bar re-based above the flight controls; watermark out of the control corner */
    [data-astral-seikka-watermark]{top:auto!important;bottom:max(8px,env(safe-area-inset-bottom))!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;z-index:122!important;font-size:12px!important;min-height:28px!important}
    /* SEIKKA-CAMERA-BOX07: the shared camera bar lives inside the
       draggable translucent box; inside it the bar is a wrapping grid
       with no height cap, so Palauta is never cut off in portrait. */
    #seikka-camera-control-box #astral-camera-nav-bar{display:flex!important;position:static!important;left:auto!important;right:auto!important;bottom:auto!important;max-height:none!important;overflow:visible!important;flex-wrap:wrap!important;background:transparent!important;border:none!important}
    #seikka-camera-control-box #astral-camera-nav-bar button{flex:1 1 68px!important;min-height:38px!important}
    #seikka-camera-control-box #astral-camera-nav-bar select{flex:1 1 118px!important;min-height:38px!important}
    #seikka-camera-control-box #astral-camera-nav-bar span{flex:1 1 54px!important;max-width:none!important;text-align:center}
    /* SEIKKA-FULLSCREEN10: the map is a small translucent overlay, not
       half the screen (see dragon-map01 default size). */
    @media(max-height:500px){.seikka-dragon-map{width:120px!important}}
    @media(max-height:500px){#astral-rabbit-eye-finder-d14f>div{max-height:150px!important}}
  `;
  documentRef.head.append(style);
  const title = documentRef.createElement("div");
  title.id = "seikka-preview-title";
  title.textContent = "SEIKKA · KRISTALLISEIKKAILU";
  title.setAttribute("aria-label", "Seikka – Lohikäärmeen kristalliseikkailu");
  documentRef.body.append(title);
  installEditorChromeHiding(globalThis.window, documentRef);
  installSeikkaFullscreenButton({ windowRef: globalThis.window, documentRef });
}

// Backward-compatible export: the existing Seikka test suite and legacy
// deep links still use this query-string predicate.
export function isSeikkaPreviewRequested(search = globalThis.location?.search || "") {
  const params = new URLSearchParams(search);
  return params.get("seikka") === "1" || params.get("seikkailu01") === "1";
}

export function isSeikkaStandaloneRequested(locationRef = globalThis.location) {
  return locationRef?.pathname === "/seikka" || locationRef?.pathname === "/seikka/" ||
    isSeikkaPreviewRequested(locationRef?.search || "");
}

if (isSeikkaStandaloneRequested()) {
  installPreviewShell(globalThis.document);
  const result = launchSeikkaPreview();
  const title = globalThis.document.getElementById("seikka-preview-title");
  if (title && !result.ok) {
    title.style.display = "block";
    title.textContent = "SEIKKA · " + (result.reason || "KÄYNNISTYSVIRHE");
    title.setAttribute("role", "status");
  }
  globalThis.AstralSeikkaPreview = Object.freeze(result);
}
