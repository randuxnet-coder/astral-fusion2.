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
    camera: flight?.ok ? "shared-free-orbit-camera" : "shared-3D-camera"
  };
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
    #astral-camera-nav-bar{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 212px)!important;left:124px!important;right:84px!important;max-height:95px!important;z-index:130!important}
    @media(max-width:480px){#astral-camera-nav-bar{left:8px!important;right:8px!important;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 244px)!important;flex-wrap:wrap!important;overflow-x:hidden!important;overflow-y:auto!important;max-height:150px!important}}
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
