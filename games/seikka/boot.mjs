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
  const installed = geometryInstaller(editor, { scope: "preview", terrainSample });
  if (!installed.ok) return { ok: false, reason: installed.reason || "field-geometry-failed" };
  editor.invalidate?.();

  const canvas = documentRef.getElementById("astral-3d-canvas");
  if (canvas) canvas.setAttribute("aria-label", "Seikka – Taivaan 3D-kenttä");

  watermarkInstaller({ documentRef, target: documentRef.body });
  const ground = terrainSample(0, 4);
  const home = [0, (Number.isFinite(ground) ? ground : -.57) + .40, 4];
  const crystalQuest = installSeikkaCrystalQuest(editor, { home, windowRef, documentRef, deferGeometry: true });
  if (!crystalQuest.ok) return { ok: false, reason: crystalQuest.reason };
  const flight = flightInstaller({ windowRef, documentRef, questRuntime: crystalQuest.quest });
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
  if (!addSeikkaCrystalGeometry(editor, crystalQuest)) return { ok: false, reason: "crystal-geometry-insertion-failed" };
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
    camera: flight?.ok ? "shared-free-orbit-camera" : "shared-3D-camera"
  };
}

export const SEIKKA_CAMERA_BOX_PREFS_KEY = "astral.seikka.cameraBox.v1";

const clampBox = (value, min, max) => Math.max(min, Math.min(max, value));

export function seikkaCameraBoxDefaultPosition(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const height = Number.isFinite(viewport.height) ? viewport.height : 768;
  if (width <= 900 && height > width) {
    if (height >= 900) {
      // Tall portrait: below the map (which ends around y=362), clear of
      // the HUD at top-left and the permanent thumb controls below.
      return { left: 8, top: 374, width: Math.min(360, width - 16), minimized: false };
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
    return { left: Math.max(8, width - boxWidth - 12), top: 92, width: boxWidth, minimized: false };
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
  return { left, top: 92, width: boxWidth, minimized: false };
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
    // Flight controls also render above the box (z-index 140 > 132).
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
  box.style.cssText = "position:absolute;z-index:132;box-sizing:border-box;border:1px solid #d5bd85aa;border-radius:12px;background:rgba(8,25,42,.68);color:#f5e8c9;font:12px system-ui;box-shadow:0 6px 22px #0007;touch-action:none;overflow:hidden;";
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

function restoreMenuBarLabels(documentRef) {
  try {
    const bar = documentRef.getElementById?.("menu-core01-bar");
    if (!bar) return false;
    for (const b of bar.querySelectorAll?.("button[data-root]") || []) {
      const span = b.querySelector?.(".menu-core01-root-label");
      const full = b.getAttribute?.("aria-label");
      if (span && full && span.textContent !== full) span.textContent = full;
    }
    return true;
  } catch { return false; }
}

function installMenuBarLabelRestore(documentRef) {
  if (restoreMenuBarLabels(documentRef)) {
    try {
      const bar = documentRef.getElementById("menu-core01-bar");
      const Observer = documentRef.defaultView?.MutationObserver || globalThis.MutationObserver;
      if (bar && typeof Observer === "function") {
        new Observer(() => restoreMenuBarLabels(documentRef)).observe(bar, { childList: true, characterData: true, subtree: true });
      }
    } catch { /* one restore is enough */ }
    return;
  }
  try {
    const Observer = documentRef.defaultView?.MutationObserver || globalThis.MutationObserver;
    if (typeof Observer !== "function" || !documentRef.body) return;
    const observer = new Observer((_, obs) => {
      if (restoreMenuBarLabels(documentRef)) { obs.disconnect(); installMenuBarLabelRestore(documentRef); }
    });
    observer.observe(documentRef.body, { childList: true, subtree: true });
  } catch { /* labels stay as the menu code renders them */ }
}

function installPreviewShell(documentRef) {
  if (documentRef.getElementById("seikka-preview-shell")) return;
  const style = documentRef.createElement("style");
  style.id = "seikka-preview-shell";
  style.textContent = `
    html,body,#stage{width:100%!important;height:100%!important;max-width:none!important}
    body{display:block!important;justify-content:initial!important}
    #stage{width:100vw!important;height:100dvh!important;max-width:none!important;background:#081426!important}
    #stage>*:not(#board-wrap){display:none!important}
    #board-wrap{position:absolute!important;inset:0!important;left:0!important;top:0!important;width:100%!important;height:100%!important;border-radius:0!important;z-index:1!important;background:#081426!important}
    #astral-3d-canvas{width:100%!important;height:100%!important;display:block!important}
    #board-wrap>svg,#board-wrap>#aim,#board-wrap>#selection{display:none!important}
    #back,#rabbit,#nose,#hint,#latest-note,#zoom-out,#zoom-in,#drawing-mode,#crop,#gyro-practice,#more,#status,#sheet,#board-3d-choice,#board-3d-toolbar,#board-3d-layers,#board-3d-state{display:none!important}
    /* SEIKKA-FLIGHT03: the title shared the top-left corner with the flight
       HUD and the Observatorio signature; it now sits top-right below the
       stop button, above every chrome layer, and never wraps. */
    #seikka-preview-title{position:fixed;right:max(12px,env(safe-area-inset-right));left:auto;top:52px;z-index:1500;padding:7px 11px;border:1px solid #d5bd85;border-radius:9px;background:#0c1c2cdd;color:#f5e8c9;font:700 12px/1.2 system-ui,sans-serif;letter-spacing:.08em;pointer-events:none;white-space:nowrap}
    #astral-board-observatory-signature{display:none!important}
    [data-astral-seikka-watermark]{color:#4b2b19!important;text-shadow:0 0 2px #ffedc0,0 0 5px #ffedc0!important}
    /* SEIKKA-MOBILE01: camera bar re-based above the flight controls; watermark out of the control corner */
    [data-astral-seikka-watermark]{top:auto!important;bottom:max(8px,env(safe-area-inset-bottom))!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;z-index:122!important;font-size:12px!important;min-height:28px!important}
    /* SEIKKA-FLIGHT03: the editor dock and status row live in the same bottom
       strip as the game controls; they are editor chrome, not game UI. */
    #cz-dock{display:none!important}
    #menu-core01-status{display:none!important}
    /* SEIKKA-CAMERA-BOX07: the shared camera bar lives inside the
       draggable translucent box; inside it the bar is a wrapping grid
       with no height cap, so Palauta is never cut off in portrait. */
    #seikka-camera-control-box #astral-camera-nav-bar{display:flex!important;position:static!important;left:auto!important;right:auto!important;bottom:auto!important;max-height:none!important;overflow:visible!important;flex-wrap:wrap!important;background:transparent!important;border:none!important}
    #seikka-camera-control-box #astral-camera-nav-bar button{flex:1 1 68px!important;min-height:38px!important}
    #seikka-camera-control-box #astral-camera-nav-bar select{flex:1 1 118px!important;min-height:38px!important}
    #seikka-camera-control-box #astral-camera-nav-bar span{flex:1 1 54px!important;max-width:none!important;text-align:center}
    /* SEIKKA-FLIGHT03: on narrow screens the bottom menu bar wraps to two
       rows of three instead of scrolling sideways, the preset launcher
       (a duplicate of the bar's Esiasetukset root) leaves the camera-bar
       zone, and the dialog clears the taller bar. */
    @media(max-width:480px){#menu-core01-bar{grid-template-columns:repeat(3,minmax(0,1fr))!important;height:auto!important;overflow-x:visible!important;overflow-y:visible!important}#menu-core01-bar button{font-size:clamp(10px,2.7vw,12px)!important}#menu-core01-panel{bottom:116px!important}#astral-preset-launcher{display:none!important}}
    @media(max-height:700px){.seikka-dragon-map{width:180px!important}}
    @media(max-height:500px){#astral-rabbit-eye-finder-d14f>div{max-height:150px!important}}
  `;
  documentRef.head.append(style);
  const title = documentRef.createElement("div");
  title.id = "seikka-preview-title";
  title.textContent = "SEIKKA · KRISTALLISEIKKAILU";
  title.setAttribute("aria-label", "Seikka – Lohikäärmeen kristalliseikkailu");
  documentRef.body.append(title);
  // SEIKKA-FLIGHT03: the bottom menu bar's fitRootLabels shortens
  // "Esiasetukset" to "Esiaset." on narrow screens even though the wrapped
  // bar has room for the full label. Restore the full accessible names
  // whenever the menu code shortens them (also on later resizes).
  installMenuBarLabelRestore(documentRef);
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
    title.textContent = "SEIKKA · " + (result.reason || "KÄYNNISTYSVIRHE");
    title.setAttribute("role", "status");
  }
  globalThis.AstralSeikkaPreview = Object.freeze(result);
}
